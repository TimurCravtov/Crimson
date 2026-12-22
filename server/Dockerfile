# Build from the repository root: docker build -f server/Dockerfile .
FROM --platform=$BUILDPLATFORM node:24-alpine AS web
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html tsconfig.json svelte.config.js vite.config.ts ./
COPY public public
COPY src src
RUN npm run build:web

FROM --platform=$BUILDPLATFORM golang:1.27-alpine AS server
ARG TARGETOS TARGETARCH
WORKDIR /src
COPY server/go.mod server/*.go ./
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -trimpath -ldflags="-s -w" -o /out/crimson . && mkdir /out/data

FROM scratch
COPY --from=server /out/crimson /crimson
COPY --from=web /src/dist-web /web
COPY --from=server --chown=65532:65532 /out/data /data
ENV CRIMSON_DATA=/data CRIMSON_WEB=/web
USER 65532:65532
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s CMD ["/crimson", "health"]
ENTRYPOINT ["/crimson"]
