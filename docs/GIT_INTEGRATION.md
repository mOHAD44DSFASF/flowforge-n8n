# Git Integration

FlowForge can review workflow revisions before they merge.

## Local Review

```bash
flowforge diff old.workflow.json new.workflow.json --markdown
flowforge review old.workflow.json new.workflow.json --out flowforge-review.md
```

`review` includes semantic workflow changes, introduced static-analysis findings, and rough cost-finding deltas.

## Pre-commit Hook

Use the offline CI preset before committing workflow changes:

```bash
FLOWFORGE_OFFLINE=1 flowforge ci .
```

## GitHub Action

External repositories can use the reusable root Action:

```yaml
- uses: mOHAD44DSFASF/flowforge-n8n@v0.2.0
  with:
    path: workflows/
    fail-on: warning
```

The Action accepts a workflow file, directory, or glob and aggregates JSON or SARIF reports. See `.github/examples/flowforge.yml` for standard CI and `.github/examples/flowforge-code-scanning.yml` for optional GitHub Code Scanning upload.
