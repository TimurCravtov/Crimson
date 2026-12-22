# Releasing

1. Write the new version in `package.json`, `package-lock.json`, `src-tauri/Cargo.toml` and `src-tauri/Cargo.lock`, and what changed under `## X.Y.Z` in `CHANGELOG.md`.
2. Push the commit to a `release/X.Y.Z` branch. The Release workflow builds everything without publishing it.
3. When it passes, put the commit on `main` and push the tag `vX.Y.Z`. The workflow builds again and publishes the release.

## Signing

**Every file** gets a signed build attestation, which proves it was built from this repository by GitHub Actions. It needs no keys. Check a download with:

```bash
gh attestation verify <file> --repo TimurCravtov/Crimson
```

**Android** only installs signed apps, and only updates an app when the new version has the same signature. Make the key once:

```bash
npm run android-key
```

It needs Java's `keytool` and the [GitHub CLI](https://cli.github.com). The key is saved in `crimson-android-key` in your home folder and stored in the repository's Actions secrets. Back that folder up and never commit it: without it, phones that have the app can never be updated. Until the key exists, releases go out without an APK. To add the APK to a release that is already out, open Actions, Release, "Run workflow", and enter its tag.

**Windows** still shows "Windows protected your PC" on first run, because the installer has no code signing certificate. Those are sold by certificate authorities. The attestation does not remove the warning.
