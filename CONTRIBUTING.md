# Contributing to FlowForge n8n

Thanks for improving FlowForge n8n. Contributions should preserve its local-first, deterministic behavior and remain compatible with supported v0.2 workflows unless a breaking change is explicitly discussed.

## Prerequisites

- Node.js 20 or newer
- pnpm 10.33.0 (the version in `package.json`)
- Git

Enable Corepack if pnpm is not already installed:

```bash
corepack enable
corepack prepare pnpm@10.33.0 --activate
```

## Local setup

```bash
git clone https://github.com/mOHAD44DSFASF/flowforge-n8n.git
cd flowforge-n8n
pnpm install --frozen-lockfile
pnpm build
node dist/cli.js --help
```

Create a focused branch from `main`. Do not commit `node_modules/`, `dist/`, `.flowforge/` reports, local environment files, or generated test artifacts.

## Project structure

- `src/commands/`: CLI adapters and exit behavior.
- `src/core/`: parsing, validation, findings, configuration, and workflow utilities.
- `src/analysis/`: static-analysis engine and rule families.
- `src/testing/`, `src/eval/`, `src/healing/`: deterministic tests, eval replay, and repairs.
- `src/ci/`, `src/mcp/`, `src/reporting/`: CI orchestration, MCP integration, and report formats.
- `schemas/`: public FlowForge configuration and test schemas.
- `templates/`: shipped n8n workflow templates and safe sample payloads.
- `tests/unit/` and `tests/fixtures/`: automated coverage and sanitized fixtures.
- `.github/`: CI, release automation, examples, and contributor templates.

See [ARCHITECTURE.md](ARCHITECTURE.md) for component boundaries and [SPEC.md](SPEC.md) for workflow conventions.

## Development commands

| Command | Purpose |
| --- | --- |
| `pnpm dev -- --help` | Run the TypeScript CLI during development. |
| `pnpm format` | Format TypeScript and tests. |
| `pnpm format:check` | Check formatting without changing files. |
| `pnpm lint` | Run ESLint. |
| `pnpm typecheck` | Run strict TypeScript checks. |
| `pnpm test` | Run the complete Vitest suite. |
| `pnpm build` | Build CLI and library bundles plus declarations. |
| `pnpm package:check` | Inspect the npm tarball contents. |

Run the full quality gate before opening a pull request:

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm package:check
```

## Analysis rules

Rules implement the `AnalysisRule` contract in `src/analysis/types.ts` and belong in the relevant file under `src/analysis/rules/`. Use a stable, descriptive rule code, return shared `Finding` objects, and keep results deterministic. Add unit coverage for positive and negative cases. Do not weaken an existing rule or severity simply to make a fixture pass.

If a safe correction can be deterministic, use the existing `FindingFix` contract and add healing coverage. Do not attach a fix that requires guessing credentials, business intent, or live service state.

## Templates and tests

Template workflow data belongs under `templates/workflows/<name>/` and must contain placeholders rather than credentials or real customer data. Keep the generated README, credential checklist, diagram, and sample payloads consistent with the workflow.

Tests use Vitest. Prefer small unit fixtures and temporary directories. Default tests must not call live n8n instances or third-party services. Regression fixtures use `*.flowforge.test.json`; eval fixtures use recorded `*.flowforge.eval.json` evidence. Add snapshots only when the output is intentional and stable.

## Pull requests

- Explain the user-visible behavior and why the change is needed.
- Keep unrelated refactors out of the same pull request.
- Update documentation, schemas, and the changelog when behavior changes.
- Include real verification results and note anything you could not run.
- Preserve backwards compatibility where practical and call out any migration impact.
- Use concise, imperative commit subjects. A clean logical commit series is welcome, but not required.

Bug reports and feature requests may use the repository's structured issue templates. Security vulnerabilities must follow [SECURITY.md](SECURITY.md), not a public issue.

## Secrets and privacy

Never commit API keys, webhook tokens, credentials, private workflow payloads, or `.env` files. Sanitize workflows before attaching them to issues or tests:

```bash
npx @flowforge-n8n/cli sanitize workflow.json --strict
```

Review the sanitized result manually; automated redaction is a defense in depth, not permission to publish private data.
