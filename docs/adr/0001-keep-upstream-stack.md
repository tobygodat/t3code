# 0001. Keep upstream's stack

Status: Accepted, 2026-12-01

## Context

Toby's default web stack is bun, Vite, Cloudflare Workers and Supabase. This repo is a fork of `pingdotgg/t3code` and merges upstream every day (see `FORK.md`). Upstream uses pnpm through Vite+ (`vp`), a Node WebSocket server, Electron for desktop, Expo for mobile, and no hosted backend of its own.

## Decision

The fork keeps upstream's package manager, runtime, build and hosting. It adds no bun lockfile, Cloudflare config or Supabase project.

## Consequences

- Daily merges stay mechanical. A second package manager or lockfile would conflict on every sync.
- Commands come from upstream's `AGENTS.md`: `vp i`, `vp run dev`, `vp run check:changed`.
- A fork feature that needs a hosted service has to justify it in a new ADR.
