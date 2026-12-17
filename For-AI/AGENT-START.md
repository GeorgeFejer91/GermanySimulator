# Agent start

Read this routing page before repository work. Use [`README.md`](./README.md) only when you need its subject index. Read only sections relevant to the request; do not read whole historical logs by default. The user's current request has priority.

For release state, read the newest entry in [the project handoff](./PROJECT-HANDOFF.md).
Apply [automatic integrated releases](#automatic-integrated-releases) at session
entry and before closing every feature, fix or asset change.

## Authority and product

Root [`AGENTS.md`](../AGENTS.md) defines repository-wide rules. This directory owns shared context; [`LEVELS.md`](./LEVELS.md) routes scoped level context. Runtime authority remains the canonical root game: `index.html`, `game.js`, `styles.css`, `world3d.js`, and `assets/`. The public `3d.html` path is a compatibility entry to `index.html`, preserving query and hash; it has no separate game controller. Level directories belong to this same tree; their presence does not mean existing source has moved.

This is the standalone 3D “Grand Theft Amt” game, with keyboard and touch controls, a fictional three-day administration deadline, regional Berlin Denglisch, forms, wanted levels, and police. Extend it in place. Do not replace it with the retired flat Canvas prototype or a different game direction. `world3d.js` is the renderer; registered character sprites remain intentional 3D assets. Device-tilt control was removed.

## Task reading routes

- Architecture loading, cancellation, transition ownership or keyboard-access follow-up: read the [architecture implementation record](../docs/engineering/ARCHITECTURE-IMPROVEMENTS.md) for the accepted scope, evidence and remaining device limits. Lasting contracts live in the subject documents below.
- AI-agent browser stress tests or development-tool efficiency: use [AI browser testing](./SKILLS.md#ai-browser-testing). Apply `$ponytail`, reuse the smallest relevant scenario, and inspect the compact result before opening diagnostic artifacts.
- New levels, named-area direct links, entry URLs, share previews or hosting changes: read [`LEVEL-URLS.md`](./LEVEL-URLS.md). Every level requires a maintained permanent direct URL and unique comical share image; update and verify the catalogue before release.
- Building intros/outros or indoor scene handoffs: read [`LEVEL-TRANSITIONS.md`](./LEVEL-TRANSITIONS.md), both affected level guides and the applicable performance/object gates. Every indoor level uses its three shared transition types; outdoor scenes keep their existing flow.
- Named level, interior or area, including work in root modules: resolve [`LEVELS.md`](./LEVELS.md), read the selected level's `AGENTS.md` and `For-AI/README.md`, then only their matching subject sections. City-to-interior changes read both scopes. Global-only tooling/documentation work can skip level context.
- Gameplay, mission, or player-facing copy: read the applicable section of [`GAMEPLAY.md`](./GAMEPLAY.md), using its existing headings such as `Core loop`, `First Bürgeramt visit`, `Systems`, `World identity`, `Satirical voice and dialogue`, or `In-world copy: no explanatory disclaimers`.
- Bürgeramt episode: its [level guide](../levels/buergeramt/For-AI/README.md) selects the relevant `BUERGERAMT.md` beat, source owners and focused checks.
- Gameplay event chains, mission gates or story progression: use [`game-event-logic`](../.agents/skills/game-event-logic/SKILL.md) and the causal review route in [`SKILLS.md`](./SKILLS.md). Map intended content to actual triggers, mediators, guards and consequences; verify consequential dependencies before acceptance.
- Art, models, asset loading, performance, or hosting: read the applicable rules in [`ASSET-POLICY.md`](./ASSET-POLICY.md). Painted open-city characters also follow [`CITY-CHARACTER-STYLE.md`](./CITY-CHARACTER-STYLE.md); the player remains 3D and the current police paint exception is owned by `ASSET-POLICY.md`. For 2D character motion or atlases, also read [`SPRITE-GENERATION-PROTOCOL.md`](./SPRITE-GENERATION-PROTOCOL.md) and the relevant animation skill route in [`SKILLS.md`](./SKILLS.md).
- Asset, loader, rendering, input, UI or background-work changes: apply the [browser playability gate](./ASSET-POLICY.md#browser-playability-gate) and its [maintenance procedure](./ASSET-POLICY.md#maintaining-browser-playability) before acceptance. Include the applicable responsiveness/starting-and-approach contract in affected handoffs. Run the relevant executable checks and record comparable browser evidence; source checks alone cannot establish device playability.
- World objects, placement, collision, pedestrian routes, movement, animation, camera, sprite depth or scale: read [`OBJECT-CONSISTENCY.md`](./OBJECT-CONSISTENCY.md). Assign its two independent read-only specialist subagents to the same integrated candidate before acceptance; a general QA reviewer does not replace them.
- For spoken text, subtitles or voice, read [the audio library](./AUDIO-TEXT-LIBRARY.md) and follow [the audio synthesis reality check](./VOICE-SYNTH-PROTOCOL.md#audio-synthesis-reality-check-before-publication). Use the fixed profiles in `VOICE-CAST.json`. Before publishing changed speech, run the full unprompted Whisper controls, listen for extra or missing syllables, repair and retest, then run `node tools/curate-voice-library.mjs --check`.
- Music, sound effects, soundscape, mix, or a timing-sensitive sound beat: read [`MUSIC-SOUND-DESIGN.md`](./MUSIC-SOUND-DESIGN.md), then the affected `GAMEPLAY.md` or `BUERGERAMT.md` section. For spoken text, also use the audio-text route above.
- Any code or instruction change: use the relevant routes in [`SKILLS.md`](./SKILLS.md).
- Uncertain design, mission reachability, tuning, state properties or playtest claims: use the matching selective routes in [`SKILLS.md`](./SKILLS.md) and the affected gameplay/episode owner. Read only needed skill references.
- Durable architecture or product-direction change: search [`DECISIONS.md`](./DECISIONS.md) for directly relevant history. Read only matching entries; update the owning current document and add a concise decision only when rationale needs to persist.

## Invariants

- Preserve unrelated user changes. Keep one deployable runtime tree at repository root and one asset authority under `assets/`.
- Keep the accepted static JavaScript and vanilla Three.js architecture. Add infrastructure only for a demonstrated need.
- Follow [`GAMEPLAY.md`](./GAMEPLAY.md#satirical-voice-and-dialogue) for regional dialogue, character voice, and satire. Berlin is behind the Brandmauer and speaks Denglisch; characters outside it speak German, even when the UI is English. Preserve browser-generated dialogue unless the user changes that feature.
- Keep speech paired with its exact visible text. Preserve speaker, quote, textbox, and voice ownership. The current rules are in [`GAMEPLAY.md`](./GAMEPLAY.md#systems) and [`BUERGERAMT.md`](./BUERGERAMT.md); do not copy their detailed timing values into this router.
- Follow [`GAMEPLAY.md`](./GAMEPLAY.md#in-world-copy-no-explanatory-disclaimers) for player-facing copy. Keep production provenance and source notes in project documentation and `CREDITS.md`.

## Validation and publication

Prefer standard deterministic checks first. For browser-visible changes, the expected browser scope is Chromium desktop and Android mobile, in isolated, silent sessions. Use a physical Android device when available; if only emulation is available, label that evidence and report device coverage as outstanding. If browser tooling or a device is unavailable, report the uncovered scope.

World-affecting candidates also need the physics and camera/scale gates in [`OBJECT-CONSISTENCY.md`](./OBJECT-CONSISTENCY.md), with source checks and actual rendered evidence reported separately. Keep any required `FAIL` or `NOT RUN` check outstanding. A task unrelated to world behavior may omit those reviewers only with a recorded scope reason.

Use the [shared review format and evidence modes](./chatdev/README.md#shared-contracts-and-convergence). A forced scene does not prove the natural mission chain; packaging checks establish neither game performance nor skill effectiveness.

For changed action/reaction dependencies, include the scoped causal map and verdict from `$game-event-logic`. Distinguish intended story requirements, source reasoning and executed gameplay evidence; leave required unproved links outstanding. Keep this evidence with the task, rather than adding a second event ledger to `For-AI/`.

### Silent background browser tests

Keep the game’s audio logic enabled when checking scheduling. Before navigation or interaction, mute the isolated test session across media elements, Web Audio, and browser speech synthesis, and keep it muted throughout. Never mute the user’s PC, steal focus, or bring a test tab/window to the foreground. No audible playback or foreground testing without the user’s explicit request. Report whether audio was state-checked silently or perceptually listened to; silent checks cannot establish perceived sound quality. Do not claim device or listening evidence that was not collected.

## Automatic integrated releases

George authorized this project’s integrator to publish completed game work on
11 October 2026. On 17 December 2026 he explicitly requested a commit and
verified live update after **every new feature**, including small changes.
Run this loop for each completed feature, fix or asset change without a new
release prompt. A later explicit hold or local-only request takes precedence.
Workers return their changes and evidence to one integrator.

If the attached checkout cannot hydrate, use a healthy existing worktree after
checking that its origin is `GeorgeFejer91/GermanySimulator` on GitHub and that
the candidate descends from current `origin/main`. The standing instruction
applies there too. Leave unreadable files alone. Keep each release on its own
candidate and coordinate through the shared Git history when work overlaps.
The finish line is the new behavior on [germanysimulator.de](https://germanysimulator.de/).
Include changed runtime modules in `tools/verify-pages.mjs`, update the affected
browser cache keys, and exercise the feature from the ordinary public URL
without a cache-busting query. A local preview or a green build alone cannot
establish that a returning player receives the change.

1. At entry and again after the last development commit, run
   `node tools/release.mjs --audit` from the healthy repository root. It fetches
   `origin/main` and reports unmerged local tips, detached work, worktree edits
   and unreviewed stashes. Check related independent checkouts and active
   remote development branches separately. If a cloud checkout is unreadable,
   record its path and limits and continue from a verified checkout.
2. Compare each pending change with the current game. Reconcile completed
   features, assets, tests and owning docs together on a branch based on
   current main. Preserve newer behavior at shared call sites. Compare stash
   contents including the index and untracked files. When a stash is fully
   incorporated or superseded, explain the disposition in the release commit
   and add a `Reviewed-stash: <full object ID>` trailer. Keep the original.
   Preserve work in progress, private inputs and local evidence outside the
   release. Resolve audit findings at their source. Never sweep up a dirty
   tree or overwrite someone else's work.
   If a separate worktree contains a concurrent unfinished feature, check
   the current diff and missing inputs. Record its reason and the exact
   `In-progress-worktree: refs/heads/<branch> <base SHA>` trailer on this
   candidate only. This leaves its uncommitted edits intact. Recheck before
   pushing and integrate any completed tip. The exception expires with this
   commit and never covers the release checkout or an unmerged branch.
3. Review the combined diff against `origin/main`. Run the relevant checks
   above, the Pages gates, `node --test --test-concurrency=5 "tests/*.test.mjs"`
   for cross-system releases, and `node tools/build-level-pages.mjs`. Run the
   [speaker verification subroutine](./SPEAKER-CHECKS.md) every release,
   including rendered checks and visual inspection. Verify
   the actual package, including startup, campaign progression, affected direct
   links and keyboard/touch paths. Update the existing project handoff with
   scope, evidence and outstanding coverage. Commit and repeat the audit.
4. On the clean, validated candidate run `node tools/release.mjs --publish`.
   It reruns the speaker tests and package build, checks for pending work
   again, pushes the exact commit to
   `origin/main` by fast-forward and waits for that commit's Pages run.
   If main moves, integrate it and rerun affected checks. Diagnose failures,
   repair and retry. Use `node tools/release.mjs --verify` to resume watching
   an already-pushed commit. Preserve the commit and report a concrete blocker
   if publication cannot finish. Never force-push or bypass branch protection.
5. The Pages workflow compares the deployed root, `3d.html`, game modules,
   level catalogue and representative assets with the built artifact. Confirm
   the affected live behavior in silent Chromium, including compatibility
   redirect and query/hash retention. Report the exact SHA, run URL, live
   links, checks, remaining work and any limits in the task receipt. A receipt
   alone does not start another development release.
