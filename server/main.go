// Crimson's self-hosted server: the web app, calendar links and the partner page.
package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
)

const minPassword = 12

func env(name, fallback string) string {
	if v := os.Getenv(name); v != "" {
		return v
	}
	return fallback
}

func main() {
	addr := env("CRIMSON_ADDR", ":8080")

	// The image has no shell or curl, so the binary is its own health check.
	if len(os.Args) > 1 && os.Args[1] == "health" {
		if err := checkHealth(addr); err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
		return
	}

	password := os.Getenv("CRIMSON_PASSWORD")
	if len(password) < minPassword {
		log.Fatalf("CRIMSON_PASSWORD must be set to at least %d characters", minPassword)
	}
	store, err := OpenStore(env("CRIMSON_DATA", "data"))
	if err != nil {
		log.Fatalf("open data folder: %v", err)
	}

	srv := &http.Server{
		Addr:              addr,
		Handler:           NewServer(store, password, env("CRIMSON_WEB", "../dist-web")),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       2 * time.Minute,
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	go func() {
		<-ctx.Done()
		grace, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = srv.Shutdown(grace)
	}()

	log.Printf("Crimson server listening on %s", addr)
	if err := srv.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		log.Fatal(err)
	}
}

func checkHealth(addr string) error {
	if addr[0] == ':' {
		addr = "127.0.0.1" + addr
	}
	client := http.Client{Timeout: 3 * time.Second}
	res, err := client.Get("http://" + addr + "/healthz")
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return fmt.Errorf("unhealthy: %s", res.Status)
	}
	return nil
}
