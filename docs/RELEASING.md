# Releasing FlowForge n8n

Releases are intentional tag builds. Normal pushes and pull requests never publish packages.

## One-time npm owner setup

Configure npm trusted publishing for `@flowforge-n8n/cli` with these exact values:

- Provider: GitHub Actions
- Organization or user: `mOHAD44DSFASF`
- Repository: `flowforge-n8n`
- Workflow filename: `release.yml`
- Allowed action: `npm publish`

The workflow uses a GitHub-hosted runner, Node.js 24, npm's OIDC exchange, and `id-token: write`. No long-lived `NPM_TOKEN` is required. npm automatically attaches provenance for a public package published from this public repository through trusted publishing.

If this is the package's first publication and npm does not permit configuring a trusted publisher until the package exists, the package owner must make the initial public publish from a secure owner session, then configure the trusted publisher before subsequent tags.

## Release procedure

1. Confirm `package.json`, `CHANGELOG.md`, and `docs/releases/v0.2.0.md` describe the same version.
2. Run `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm package:check`.
3. Merge the release-readiness pull request to `main`.
4. Create and push the signed or annotated tag `v0.2.0` from the reviewed merge commit.
5. Watch the `Release` workflow. It rejects a tag that does not exactly match the package version, reruns all quality gates, publishes npm through OIDC, and then creates the GitHub release.

Do not recreate or move a published release tag. If publication fails, correct the configuration or code and prepare a new version according to npm's immutable-version rules.
