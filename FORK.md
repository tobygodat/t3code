# Fork notes

This is Toby's fork of [pingdotgg/t3code](https://github.com/pingdotgg/t3code), kept for UI changes. Upstream features keep flowing in; the fork's own commits sit on top.

## For agents

- Read upstream's `AGENTS.md` for how the codebase works, then this file, then the Linear issue. `CLAUDE.md` loads both files; other agents should read this one by hand.
- Work is tracked in the Linear project [mobile-fork](https://linear.app/tobygodat/project/mobile-fork-5a9ef31a7de7) (team TOB). Put the issue ID in the branch name and at the end of the PR title. Research and plans go on the [Notion page](https://app.notion.com/p/429935c51fac8113bd7fe95550dcbb4a).
- Fork-only docs: [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md) and the decisions in [docs/adr/](docs/adr/). The code map is upstream's [docs/internals/overview.md](docs/internals/overview.md).
- Before a PR, `vp run check:changed` must pass.
- For a UI change, drive it in a real client (upstream's `test-t3-app` or `test-t3-mobile` skill, or `agent-browser` against `vp run dev`): the default dark theme, each switch in Settings > Appearance > Customize, and the composer and sidebar. Attach before/after captures.

## Branches and remotes

- `origin` is `tobygodat/t3code`. `upstream` is `pingdotgg/t3code`, fetching only `main`.
- `main` is upstream `main` plus the fork's changes. Upstream is merged in, never rebased, so `main` is never force-pushed.
- Fork changes land on `main` through PRs within this repo. Open them with `--repo tobygodat/t3code` so they never target upstream.
- GitHub Actions are off for this fork. Upstream's workflows are built for pingdotgg, so they would only fail or spam here. Run `vp run check:changed` before you push.

## Syncing with upstream

`scripts/fork/sync-upstream.sh` fetches upstream and merges it into `origin/main`. It works on refs only, so your checkout and current branch stay as they are. A T3 Code scheduled task runs it every morning.

- Exit 0: already up to date, or the merge was pushed. Run `git pull` on your local `main` to catch up.
  After a merge it lists the upstream commits that touched fork-owned files (see below), so you can port what you want.
- Exit 2: the merge conflicts. It lists the conflicted files and pushes nothing. To resolve by hand:

  ```sh
  git fetch upstream main
  git switch -c sync/upstream origin/main
  git merge upstream/main
  # fix conflicts, keeping upstream's behavior and the fork's look
  vp run check:changed
  git push -u origin sync/upstream
  gh pr create --repo tobygodat/t3code --base main
  ```

- Any other non-zero exit: git itself failed, such as a fetch error or a push rejected because `origin/main` moved mid-run. Run it again.

## The fork as a desktop app

The fork installs as **T3 Code Fork** (`~/Applications/T3 Code Fork.app`, bundle ID `com.tobygodat.t3code.fork`) and runs beside the official app. It keeps its T3 home in `~/.t3-fork` and its Electron profile in `~/Library/Application Support/t3code-fork`, so it shares no threads, settings or keychain item with the official install.

`scripts/fork/release-desktop.sh` builds and installs it. It needs Rust, which the desktop build compiles its resource monitor with: `brew install rustup`, then `rustup default stable`.

- By default it builds `origin/main`. It skips the build when the installed app, or a build staged to replace it, already carries that commit (`T3ForkCommit` in its `Info.plist`), so a deleted or replaced app gets rebuilt. `--ref <commit-ish>` builds another commit, and `--force` rebuilds.
- It refuses a commit that does not contain the commit completing the isolation code (`isolation_commit` in the script), and checks the built `app.asar` for `T3CODE_DESKTOP_STAGE_LABEL` and `desktop-env.json`. Merge the PR that adds the desktop app into `main` with a merge commit, not a squash or rebase, so that commit stays in `main`'s history. If it was squashed or rebased anyway, every build is refused until you set `isolation_commit` to the commit on `main` that holds the isolation code.
- It builds in a detached `t3code-release` worktree next to the main checkout, or at `T3_FORK_RELEASE_WORKTREE`, which must be an absolute path. It marks a worktree it creates with a `t3-fork-release` file in that worktree's git dir, and refuses any existing worktree without the marker or with a branch checked out, so it never resets someone else's work. Before it resets the worktree, it lists every process's working directory with `lsof`. It exits 74 and names each process still working there, such as a terminal tab left open in it. If `lsof` fails or takes over a minute, it refuses rather than guess.
- It patches the bundle: its own bundle ID, no URL schemes or document types, and `Contents/Resources/desktop-env.json`, which sets the T3 home, turns off electron-updater and sets `T3CODE_DESKTOP_STAGE_LABEL=Fork`. The packaged app reads that file at startup however it is launched, even when its executable is run directly. All three values are required and replace inherited ones, and it ignores any other name. `T3CODE_HOME` must be an absolute path and the stage label a known one. If the file cannot be read or parsed, or a value is missing or invalid, the app shows an error and quits rather than start with the official app's home and keychain item. An app without the file, such as an upstream build, starts as before. The build itself uses the product name T3 Code Fork, so the bundle, its helpers and the menu bar carry that name.
- It also writes `Contents/Resources/fork-release.json` with the main checkout, the commit, the install path and the releases folder. Its presence is what makes the app update itself from source. An app without it, such as an upstream build, uses electron-updater as before.
- While T3 Code Fork runs, the new build waits in `~/.t3-fork/releases` and the script exits 75. Quit the app and run `scripts/fork/release-desktop.sh --install-staged`, or let the next run install it. The bundle it replaced stays in `~/.t3-fork/releases/previous`. While a copy runs from there, the script fails before building, because that copy blocks the swap.
- One run at a time: the script opens `~/.t3-fork/releases/.release.lock` on a file descriptor and locks it with `lockf`. Every process it starts keeps the lock, so a run whose shell was killed holds it until its last process ends, and the kernel releases it then. The build runs without the descriptor, so a daemon it leaves behind cannot hold the lock. Neither can build processes that outlive a stopped run; the working-directory check makes the next run exit 74 until they end.
- Exit 0 means installed or already up to date, 64 bad arguments or a bad path setting, 73 another run holds the lock, 74 a process still works in the release worktree, and 75 staged. Any other code is a failure, including 129, 130 and 143 for SIGHUP, SIGINT and SIGTERM. Every exit except 0, 73 and 75 posts a notification; `~/.t3-fork/releases/build.log` has the build output. If the run unlocked the signing keychain, it locks it again on the way out.

Run it on a schedule, such as a T3 Code scheduled task after the morning upstream sync. The scheduled form runs `origin/main`'s copy of the script, so a fix to the script reaches the schedule once it merges. `T3_FORK_REPO` tells it which checkout to run git in:

```sh
git -C /Users/tobygodat/t3code fetch origin main
T3_FORK_REPO=/Users/tobygodat/t3code sh <(git -C /Users/tobygodat/t3code show origin/main:scripts/fork/release-desktop.sh)
```

`T3_FORK_REPO` must be an absolute path to any checkout of the fork, and defaults to the checkout holding the script. The `<(…)` form needs bash or zsh; from plain `sh`, write the script to a temp file first. Each run fetches `origin/main` and posts a macOS notification when it installs or stages a build, or fails.

### Updating from the app

T3 Code Fork checks for a new build 15 seconds after it starts and every 4 minutes after that. A check reads `origin/main` with `git ls-remote` from the checkout named in `fork-release.json`, and fetches only when that commit is not in the checkout yet. When `origin/main` is ahead of the app's commit, the sidebar and Settings > About offer the update, named by its first 12 commit characters.

- Download runs the offered commit's copy of the script with `--ref` set to that commit, in the background. Progress reads 10% when the build starts and 90% when it is built. It takes minutes.
- Once the build is staged, restart from the sidebar or Settings. The app quits, and a helper waits for every fork process to end, runs `--install-staged` and opens the app again. While another release run holds the lock or a fork process still runs, the helper waits and retries for up to 10 minutes. Its output goes to `~/.t3-fork/releases/install.log`. If the install fails, the old app opens and says the update did not apply.
- A build the schedule staged while the app ran shows as ready to restart at the next check, if it contains the app's commit. A staged build that does not is ignored.
- The app only moves forward. If `origin/main` no longer contains the app's commit, the check fails. A failed check shows its reason in the sidebar tooltip and in Settings > About.
- If another run holds the lock, such as the schedule, the download or restart fails and asks you to try again when it ends. The app checks the lock before it stops anything, so the app and its running agents carry on.
- Remote clients cannot update a fork host. Update it on that Mac.
- Settings hides the update track. The fork follows `origin/main` only.

An app built before in-app updates has no `fork-release.json`, so it reports updates as unavailable. Build once with the script, or let the schedule run. Every build after that updates itself.

### Signing

By default each build gets a new ad-hoc signature, so macOS treats every rebuild as a new app: it asks again for the "T3 Code Fork Safe Storage" keychain item and for privacy permissions. To stop that, run `scripts/fork/create-signing-identity.sh` once. It makes a self-signed code-signing identity in its own keychain under `~/.t3-fork/signing`, and later builds sign with it, so their designated requirement stays the same. It needs no admin rights and leaves the login keychain and the keychain search list alone. The first build signed this way asks for the keychain item one last time; choose Always Allow.

The keychain's random password sits beside it in `keychain-password`, readable only by you (mode 0600). The release script unlocks the keychain to sign and locks it again straight after, or on exit if the run fails or is stopped mid-sign. Only a SIGKILL mid-sign leaves it unlocked until you log out. Delete `~/.t3-fork/signing` to go back to ad-hoc signatures.

What to expect:

- Without the signing identity, macOS may ask for permissions again after each rebuild.
- `t3code://` links and sign-in callbacks open the official app, so cloud sign-in does not work in the fork app. The fork never registers itself as a link handler: its bundle declares no URL types, and it turns off the runtime registration Clerk does at startup.
- SSH remote environments may fail. The remote side downloads the T3 server archive for the app's version, and the fork's preview versions have no published archive.
- Settings > About shows the official app's `t3` command as another app's and leaves it alone. The fork's own launcher is `~/.t3-fork/bin/t3`.
- Never run `t3 service install` from the fork. The background service shares the official app's launchd label, `com.t3tools.t3code.service`, so it would replace the official service.
- `open` passes your shell's environment to the app. From a shell inside T3 Code that includes `ELECTRON_RUN_AS_NODE`, so the app runs as plain Node and quits at once. Launch it from the Dock or Finder, or with `env -i HOME="$HOME" open -a "T3 Code Fork"`.

## Owning files, and keeping conflicts rare

Upstream lands thousands of commits a month, so the fork merges it daily rather than porting by hand. Every line the fork changes in an upstream file can conflict.

For small changes:

- Put styling in new files where you can. For the web app, override the design tokens from `apps/web/src/index.css` in a fork-only stylesheet imported right after it in `apps/web/src/main.tsx`, rather than editing `index.css` in place.
- Fork-only web UI files, such as that stylesheet and fork components, live in `apps/web/src/fork/`.
- When you must edit an upstream component, keep the diff small and focused on the UI.
- Leave upstream docs such as `AGENTS.md` alone. Fork notes go here.

When the fork rewrites an upstream file outright, mark it fork-owned in `.gitattributes`:

```gitattributes
apps/web/src/fork/rewritten/Example.tsx merge=fork-owned
```

The sync script defines `fork-owned` as "keep ours". When both sides changed an owned file, the merge keeps the fork's version without a conflict, and the script lists the upstream commits it left out. Port any you want by hand. It reads attributes from `origin/main`'s tree (`git --attr-source`, git 2.42 or newer), so the checkout it runs in doesn't matter.

An owned file still sits among upstream's code. When upstream renames a prop, an import or a type the file uses, the merge stays clean but the file no longer builds. `vp run typecheck` or the release build catches that. Fix it in a follow-up PR on `main`. Own as few files as the change needs, and drop the mark if the fork's version goes back to matching upstream's.
