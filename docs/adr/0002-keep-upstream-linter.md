# 0002. Keep upstream's oxlint setup instead of anti-slop

Status: Accepted, 2026-12-01

## Context

New projects get oxlint with the anti-slop plugin. This repo already lints with oxlint through `vp lint`, configured in `vite.config.ts` with upstream's own `oxlint-plugin-t3code` rules (test timing, low-value comments, effect sync, UI restyling) and `@shadcn/lint`.

## Decision

Keep upstream's lint config as it is. Don't add the anti-slop plugin.

## Consequences

- `vite.config.ts` and the lint plugin stay identical to upstream, so syncs don't conflict there.
- The `t3code/*` rules already cover most of what anti-slop targets in this codebase.
- If Toby asks for anti-slop later, add it in a fork-owned config file rather than by editing upstream's lint block.
