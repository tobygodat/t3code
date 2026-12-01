# 0003. Fork docs live in fork-owned files

Status: Accepted, 2026-12-01

## Context

Toby's standard puts agent rules in a short `AGENTS.md`, with `CLAUDE.md` as a symlink to it, plus `docs/ARCHITECTURE.md` and `docs/CONVENTIONS.md`. Here `AGENTS.md`, `README.md` and `docs/internals/` belong to upstream and change often. Rewriting them would conflict on most syncs.

## Decision

- Upstream's files stay untouched. Fork rules and notes go in `FORK.md`.
- `CLAUDE.md` imports `AGENTS.md` and then `FORK.md`. It is marked `merge=fork-owned` in `.gitattributes`, so syncs keep the fork's copy.
- `PRODUCT.md`, `DESIGN.md` and `docs/adr/` are fork-only.
- Architecture and conventions are not copied. `docs/internals/overview.md` is the code map, and upstream's `AGENTS.md` with `docs/operations/development.md` are the conventions.

## Consequences

- Claude Code reads the fork's rules. Codex and other agents that read only `AGENTS.md` miss them unless pointed at `FORK.md`.
- `AGENTS.md` stays at upstream's length, past the 80-line target.
- If upstream changes `CLAUDE.md`, the sync script lists the dropped commit for a manual port.
