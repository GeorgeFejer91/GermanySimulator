# Integrated release · 18 December 2026

**Release goal** Keep one launchable game on main, reconcile the linked
development branches at every major delivery, and keep speakers clearly
visible on desktop and phones. Follow [the release loop](./AGENT-START.md#automatic-integrated-releases)
and [speaker verification](./SPEAKER-CHECKS.md) before closing a milestone.

### Tabletop cue timing · 1 January 2027

- [x] Started on published main `b8b7120` in the healthy `GermanySimulator-Windows` checkout. The cloud copy at `Documents/GitHub/GermanySimulator` remained unreadable and untouched. Replaced all 800 spoken cues and 16 portrait auditions in the standalone companion. No shared gameplay, 3D speaker or renderer changed. See the [cue comparison](./SECRET-HITLER-CUES.md) for all 25 announcements and the portrait previews.
- [x] Both editions give the action once. The two role tracks preserve timed silence within 16.8 seconds and their progress and script use the selected rate. At 0.85× the longest playback takes 19.76 seconds. The mobile board reserves room for the speaker and longest caption. Cache 6 replaces all 816 files and preserves language, voice selections and speed. On an existing installation, reload after the connected download to pick up the matching player.
- [x] Assistant listening and retakes covered both languages and all eight profiles. Full-file Whisper large-v3 transcription included positive and spelled negative controls. Local evidence under `Music/GermanySimulator voice references/SH - Weimar/Tempo` includes the old and new timings, references to exact file hashes, readings, differences and sample reels. Optional playback rates use pitch-preserving offline approximations for recognition. Some accents and compounds transcribe inconsistently. There is no human listening, emotion rating or physical phone sign-off.
- [x] Verified the staged companion on desktop and Android emulation with muted playback. Checked all 826 media digests, decoded audio durations, action windows, missing recordings, controls, caption placement, direct Settings, both languages, offline installation and upgrades from caches 2, 4 and 5. Scripted checks reached the game start, compatibility redirect, street dialogue and the three-day campaign at 200% zoom. All 3,039 Node tests passed. Local logs and captures are under `output/secret-hitler/`.
- [ ] Record the deployment SHA, speaker checks, Pages job and public verification in the task receipt.

### Regional streets and character close-ups · 31 December 2026

- [x] Started at published main `75f710e` in the healthy `GermanySimulator-Windows` checkout. The attached `Documents/GitHub/GermanySimulator` cloud checkout remained unreadable and untouched. [Regional streets](../docs/engineering/REGIONAL-STREETS.md) links the photographs, modelling notes, editable Blender collection, build commands and measurements. Twenty exterior studies represent all sixteen states. Seventy parcels are solid. Thirty distant houses stand across the canal. Keep playable parks, rail access, mission approaches and the garden clear.
- [x] Regional detail and the full train coach wait for play and proximity or visibility. Shared jobs respect the existing concurrency limits. A failed transfer leaves a correctly oriented, solid shell. The grid indexes stationary buildings for people and cars. Three cold samples per viewport on Intel Iris Xe cut median startup bytes from 16.07 to 14.55 MB on desktop and 15.68 to 14.16 MB in phone emulation. The final desktop p95 frame interval was 19.2 ms and the phone result was 18.3 ms. Desktop readiness varied and its median rose from 1.80 to 2.11 s in the final sample. Phone emulation improved from 1.24 to 0.85 s. The desktop had two intervals over 50 ms per sample. See the measurement scope in the linked notes.
- [x] The camera preserves the listener turn during pullback and eases speaker changes in the office. Single-cell detail fronts use mipmaps. Reviewed all 102 staged captures, including the 40 street identities, under `output/browser-ci/speakers/`. The report records viewport, texture, framing and source. Both caption languages, reduced motion, delayed detail, eight distinct officer gesture samples, failed requests and return to normal resolution have separate probes. The three-day campaign passed through the final desk at 200% zoom. Browser checks ran silently with controlled placement and Android emulation.
- [x] Independent physics and camera reviews covered runtime `6fe5a8b`. The routing probe reached all 70 frontages, stations and existing doors from spawn. Moving the northern row back cleared the original station obstruction. All 104,112 stationary and moving sightlines cleared the skyline and canal. All 140 shell and loaded-building fade probes restored the original materials.
- [x] All 3,038 Node tests, the eight Python suites in Pages, two neighbor voice audits, 153 object checks, six WebGL depth cases and both ten-stop routes passed. All 13 startup, input and keyboard cases passed, followed by all three transition reruns with the corrected door list. The object report matches the final renderer hash. Standalone Edge 159 and Playwright WebKit 27.2 showed the southern street and northern station. The door check now matches all 44 original owners by ID and rejects new interactive doors on scenic lots. Local reports are under `output/regional/`, `output/object-consistency/` and `output/browser-ci/`.
- [ ] Record the deployment SHA, Pages job and public checks in the task receipt. A physical phone, a low-end laptop, a long battery run and a full natural walkthrough of every line remain unverified. Geometry and scripted playback do not establish that coverage.

### Tabletop language menu · 31 December 2026

- [x] Started from published main `eed656aa` in the healthy Windows checkout. The gear opens Settings with English and Deutsch flag buttons above all sections. Both selectors share their state, including the lock on a running or paused reveal. No recordings, profiles, shared gameplay, world objects, camera or 3D assets changed.
- [x] [Direct settings](https://germanysimulator.de/secret-hitler/settings.html) opens the same controls even on a connected browser with the old Playback menu. See [the build and cache notes](./LEVEL-URLS.md#standalone-tabletop-companion). Tested upgrades from cache 2 and cache 4 to cache 5. Both showed the language buttons before installation finished, saved German and played Lotti offline. The cache 4 test reused all 816 recordings with zero MP3 downloads. Remove this version-specific reuse when changing recordings.
- [x] Eleven package and radio tests, 31-page build, packaged startup, compatibility redirect and silent desktop and Android-emulated companion checks passed. Verified 847 cached responses, 826 media digests, touch, keyboard, persisted selection, offline direct entry and reveal locks. Inspected both languages at 384 × 724. Checked 320–1920 CSS px, landscape, 200% text and a spacing override. Large type can need vertical scrolling. Logs and captures are local under `output/secret-hitler/`.
- [ ] Record the deployment SHA, Pages run and live results in the task receipt. A physical phone check remains outstanding.

### Tabletop radio cast and cabaret · 31 December 2026

- [x] Started from main `192e6432` in the healthy Windows checkout. Changes are scoped to [the standalone companion](./LEVEL-URLS.md#standalone-tabletop-companion), its media, tests, release checks and documentation. No campaign, game character, street voice, camera or shared PWA changes.
- [x] Language & voices opens a separate portrait dialog. The eight voices are Otto Originalton, Fritz von Rampensau, Dr. Horst Stempelwut, Günther Knisterfunk, Egon Ätherknall, Wolfram von Donnerkeil, Lotti von Kaffeeklatsch and Hildegard Dienstvorschrift. The last seven correspond to Secret Tunnel Weimar 1–4, Kanzler and Weimar 5–6. See [credits](../CREDITS.md#secret-hitler-audio-companion) for the sources and the distinction between historical material and the fictional cabaret. Keep all reference recordings and account IDs off Pages.
- [x] English and German each offer 25 short and 25 continuous cabaret tracks per speaker, plus one distinct preview per speaker. Otto preserves the previously released short cues. The new English and German readings use local OmniVoice, with the original synthetic session as the reference for Otto's additions. Long instructions finish before the secret phase. Policy results precede the mock statutes. Captions inside a comic passage use approximate sentence timing. Reveals still follow their fixed cue and pause schedule.
- [x] Cache 4 contains 847 responses including 816 MP3s and 10 SVGs. Muted packaged Chromium verified the entire offline media set against disk, per-button and global choices, language, the dice, a paused reveal, all portrait auditions, captions, keyboard, touch and 200% text. Also tested a cache 3 installation with a transient HTTP 503, retained settings and an offline preview after activation. Narrow windows at large text sizes allow vertical dialog scrolling. Phone coverage used Chromium emulation. No hardware phone or human listening sign-off.
- [x] The 3,029 base tests and three companion tests passed. The staged campaign, package startup, 3D redirect with query and fragment, street playback, 31-level build and 102-frame speaker check passed. Inspected sample street, office, quiz and landscape captures. Local logs and captures stay under `output/secret-hitler/`. Release validation reruns the integrated speaker gate and Pages byte checks.
- [x] Local multilingual Whisper large-v3, temperature zero, no text prompt or history. Checked all final encoded files at the default playback speed, including joins, against the scripts in their respective languages. Both independent whole-word and spelled controls passed. All 16 auditions matched after case and punctuation normalization. Assistant listening covered auditions, short takes, selected cabaret passages, joins and flagged lines. Used new takes for clipped starts, additions, omissions and unclear policy names. Remaining transcription differences include proper names, numbers, German compounds and accented words. No exhaustive listening pass on every monologue or transcription at optional speed settings.
- [x] [Pages run for eed656aa](https://github.com/GeorgeFejer91/GermanySimulator/actions/runs/53038031957) succeeded. The task receipt includes final playback and transcription evidence. The physical device and human listening follow-ups remain open.

### English and German audio companion · 31 December 2026

- [x] Starting from published main `61b462bd`, added a persistent EN/DE switch to [the companion](./LEVEL-URLS.md#standalone-tabletop-companion). Both languages include menus, captions, setup scripts, two timed reveals, a sound check and 22 announcements. Switching keeps the chosen category, player count and audio settings. An active or paused reveal locks the switch. No changes to the game world, characters, cameras, physics or shared PWA.
- [x] Cache 3 saved 68 responses (6,066,013 bytes). Muted packaged Chromium passed desktop and emulated Android offline reloads, all 50 recordings, policy playback, pause and reset, keyboard and touch, doubled type and the settings accordion. Also checked missing German audio, translated accessible names, preference retention and 44 px language controls at 11 widths. Fresh Chromium reported no installation errors. No physical phone test.
- [x] The assistant listened to the German recordings, replaced four unclear lines and checked the final joins. Local Whisper small provided a separate transcription check with German whole-word and spelled controls. The large-v3 model was unavailable. No human listening sign-off. Kept raw readings, screenshots and logs in `output/secret-hitler/`.
- [x] All 3,029 base tests, voice curator, 31-level build, 102 speaker captures, staged campaign, root and compatibility redirect passed. Unrelated September and October safety branches and the replaced city branch still flag the integrated audit. Keep them out of this scoped publication.
- [ ] Record the pushed revision, Pages result, public mobile and returning installation checks in the release receipt. Keep the hardware follow-ups open.

### Dialogue resolution · 31 December 2026

- [x] All 3,029 tests passed on `1575ce08`. Pages then sampled Schwabingen's 96 × 192 standing image before her sheet loaded. The staged approach now waits for her animated body before holding the priority request. On compact Chromium the same mesh changed from 16 columns to one, with a different texture. Both images measured 1024 × 1536. Keep the existing identity and pose checks.

- [x] On `codex/dialogue-resolution` from `a7aa24a6`, the current speaker gets priority in the existing loading queue. Match zoom to one painted pose, preserve the counter resolution and release the stationary front on the first turn, movement or reaction. Keep reduced-motion framing steady through image swaps. The original action sheets remain necessary for unmatched gestures. No new downloads at startup.
- [x] Used a verified worktree of GermanySimulator-offline because the attached `C:\Users\cogpsy-vrlab\Documents\GitHub\GermanySimulator` cloud files could not hydrate. Joined the patrol arm, color and Anmeldung changes with public main `112821fc`. Ignore the extra arm vertices when measuring the officer's painted cell.
- [x] Independent camera and physics reviews confirmed the reduced-motion and turn fixes. Muted Chromium covered 102 staged speakers, the three-day campaign with supplied setup, six depth cases and 153 geometry checks. On a busy host the geometry retry waited longer for scenery and for the startup overlay to clear. Forced slow loading verified that Klein's 128 × 160 front switched to 1024 × 1280 on the same body. At 1280 × 800 and maximum pressure the walking buffer returned to 607 × 379. See `output/focus-pressure.json` and `output/playwright/detail-after/`.
- [x] Three cold starts per profile on the base and zoom branch passed the desktop and Android-emulated browser budgets. All nine movement inputs registered each run. Startup grew by about 2.9 KB. See `output/bench-before/` and `output/bench-after/`. Concurrent host load prevents a timing comparison.
- [ ] Record the final integrated checks, Pages run and ordinary live URLs in the release receipt. Physical Android, perceptual listening and the existing hardware performance follow-up remain open.

### Anmeldung lip movement · 31 December 2026

- [x] On `codex/anmeldung-lips` from a7aa24a6, c3ae2603 fits 67 native poses, 41 atlas poses and 24 facing profiles across all twelve office character sets. The crease and corner measurements follow each painting. During motion both sources now sample the same local lip coordinates. Kept the original paint, recordings, cue timing and street mouth shader. Integrated the separate color and active speaker change from cbc6b648.
- [x] Reviewed the enlarged paint and mouth shapes, including Frau Knick before and after. The isolated WebGL check passed 67 native poses. Silent Chromium captured 72 desktop gesture samples in both directions and six samples each in emulated portrait and desktop reduced motion. Eight forced German Knick recordings passed cue, pause, rate and cancellation checks. The staged campaign passed, including 200% zoom. All 98 focused tests and a repeat of the 72 desktop samples passed with the color change. A separate 143-frame capture reached full closure at the end of a Knick line. See local `output/lips/` in the anmeldung-lips worktree.
- [x] Independent source reviews of the mouth change found no movement or camera edits. Pose probes held foot position. Some upper-face softness remains in the original stamp blend. No physical Android, listening, full obstruction matrix or exhaustive walk-up coverage claimed.
- [ ] Main was a7aa24a6 at integration. Check the combined package, speaker images, Pages and public entry in the release receipt. Keep the existing performance follow-up open.

### Patrol reprimands · 31 December 2026

- [x] On `codex/police-arm` from a7aa24a6, 687df54f replaces the repeating one-second pose changes with an eased lift and small follow-up gestures. The receipt stays in the issuing hand. No additional artwork, downloads or clock. The attached cloud checkout was unreadable, so the change uses a linked worktree of the verified offline repository.
- [x] Integrated the character color change and checked tree 558756fd. All 138 focused tests and eight packaged street detail cases passed. Silent desktop and emulated phone captures covered both action sheets, rotation, blocked detail and dismissal. Each encounter showed 17–47 distinct positions during the sample with a fixed root. Inspect `output/arm/` and `output/playwright/detail-after/` locally. The first city pass exposed interference between sleeve and arm. A 1 cm foreground depth separation cleared it.
- [x] Independent Physics and Camera reviews passed for the planted gesture and depth. The movement review covered 15–120 Hz and the geometry review checked 6,000 updates. No changes to collision, routes, cars, buildings, fades, camera or world scale. The player can obscure the ticket at some angles. No physical Android or listening test.
- [ ] At integration origin/main was a7aa24a6. Confirm the final combined release, Pages and public close-ups in the release receipt.

### Stable character color and Anmeldung glow · 31 December 2026

- [x] Started from verified main a7aa24a6 in the sprite-saturation worktree. The attached `C:\Users\cogpsy-vrlab\Documents\GitHub\GermanySimulator` cloud checkout could not hydrate and was left untouched.
- [x] One 1.18× saturation setting follows the street, detail, office, mouth and Gaussian paint. Wide scenery keeps the former close-up color. Breathing and zoom no longer change color. The active Anmeldung speaker gets a 4.8 s sinusoid with a soft halo and eased entrance and release. Respect reduced motion, disabled cinematics and the authored mood cues.
- [x] Checked 3,016 Node tests during development, reran the affected tests after tuning, built 31 pages, reviewed 102 speaker views and passed 153 object checks, eight street detail cases, three-day progression and character delivery. Across six WebGL runs all 24 color samples matched through zoom and texture replacement. The halo left 401 projected picker samples unchanged.
- [x] Checked refusals at all four counters, assigned Schalter 3 on desktop and Schalter 2 in phone emulation, a walking speaker, reduced motion and return to walking. The local registration harness followed the current QR ticket to the walking prompt. No physical phone or listening check. Confirm publication and live checks in the release receipt.

### Secret Hitler audio companion · 31 December 2026

- [x] Newspaper revision from 112821fc. Soundboard opens first. Both policy controls stay above all five categories, reusing the original events. The settings accordion owns instructions and credits. Cache version 2 includes the masthead font. The package saved 43 files (3,734,795 bytes). Desktop and Android-emulated Chromium passed all 22 offline cues and two complete, consecutive plays of each policy. The manifest and installability check passed in a fresh non-private Chromium profile. All 3,015 project tests passed with Python UTF-8 before the layout change. The earlier Pages run was still in progress at the revision freeze.

- [x] Added the [standalone PWA](./LEVEL-URLS.md#standalone-tabletop-companion) on main based on published a7aa24a6. No changes to the game, shared phone PWA, 3D scene, physics or cameras. The two world reviews do not apply.
- [x] Reviewed all 25 final audio files. In muted packaged Chromium on desktop and emulated Android, both reveals, all six player counts, 22 event controls, offline reload, audio byte ranges, keyboard, touch, settings persistence, narrow reflow and doubled text passed. Saved 42 files (3,718,163 bytes) for offline playback. Audio decoding starts on user action. No timers run at idle. Evidence under output/secret-hitler/. Physical phone installation and listening through device speakers remain untested.
- [x] Static voice check, 31-level build, 102 speaker captures and the supplied-state campaign passed. The Windows city voice fixture needs PYTHONUTF8=1. Its 22 checks passed with UTF-8. Historical September/October safety refs and the superseded city asset branch trip the integrated branch audit. Leave those unrelated branches untouched for this explicitly scoped publication.
- [ ] Verify the pushed SHA, Pages job, public companion and both game entry points in the release receipt. Keep the existing device and performance follow-ups open.

### Pedestrian emotion and street dialogue · 31 December 2026

- [x] On `codex/street-emotion` from the verified offline repository, added 15 same-performer anger profiles using the installed Secret Tunnel 6 CLI. The attached cloud checkout was unreadable. Verified all selected profiles against 160 live entries, original bytes and normalized references. The 67 ordinary voices and 656 recording entries were unchanged. No office dialogue, movement, camera, scale or world change.
- [x] [Street emotion audit](./VOICE-SYNTH-PROTOCOL.md#street-warnings-and-calmer-dialogue) covered 990 texts and 3,581 potential speaker and scene assignments. All 41 speakers with player-directed shouts or forceful reprimands have verified anger selections. There are 40 recorded and 1,219 caption-only assignments in that group. No new game audio. The assistant listened to the 15 new references and 94 street review recordings, plus police and traffic. No human listening or measured valence/arousal claimed.
- [x] Passed inventory, live curator, fixture, quiz and street checks. Muted desktop and phone-sized Chromium decoded all 20 lawn calls. Monika's road warning selected her anger profile with captions, then her ordinary conversation played in her original voice. See `output/emotion/`.
- [ ] Verify the integrated Pages revision. The remaining 137 distinct caption-only warning texts need individual renders and listening before any audio admission. Physical-device checks remain open.

### Schalter recordings · 20 December 2026

- [x] Reconciled the grass zoom and opening playback changes through 3be17f1e. Screened 287 clips and replaced 100 Knick and 56 player lines using their saved Secret Tunnel profiles. All other 500 entries in the recording table retained their full metadata. No changes to phone triggers or interruption logic. See [retake approval and listening](./VOICE-SYNTH-PROTOCOL.md#schalter-audio-retakes--20-december-2026).
- [x] 144 live profiles verified. The assistant listened to every replacement. The 156 encoded files passed level, transcript and timing checks, including three documented second readings. Regenerated 100 mouth tracks and verified 133 unchanged. Updated seven shared catalog checksums after separately comparing every unmodified recording and the original cast. 3,015 tests passed with concurrency five.
- [x] Built 31 direct levels and exercised the three-day campaign with supplied interview and tour state. The browser decoded all 156 files through the actual counter preparation function. Earliest onset 67.6 ms, shortest tail 210.3 ms and maximum PCM magnitude 25,123 of 32,767. Five muted Chromium office cases passed including 52 questions at 320 pixels. The desktop exchange held camera pose for 1,158 frames across three poses. All three native clips ended at full duration. See output/retakes/ and output/playwright/retakes-package/.
- [ ] At freeze the public branch was 3be17f1e. Verify the Pages run, live bytes and entry points in the release receipt. Physical phone pairing, device speaker tests and human listening are open. Continue the existing performance follow-up below.

### Opening and gameplay audio · 20 December 2026

- [x] On `codex/intro-playback` from `57f75806`, official readings wait for the requested language through partial system lists. If eligible browser speech cannot start, the game renders the exact text locally in a worker. The existing foreground bus owns the clip, caption clock, cancellation and completion. Fixed actors and trains retain their own recordings and caption policies. Transient downloads can retry once. No new recorded takes, speaker reassignment, world geometry, movement or camera changes. Physics and camera reviews are outside this audio change.
- [x] In muted Chrome, Start produced three consecutive native German readings. With browser speech disabled, both form languages produced three non-silent native buffers. Early submission on both English sheets cancelled the reader, played the reprimand and started the next reading. The S shortcut and both page turns passed with native narration and with forced rejection on an emulated phone. The latter started a single fallback per page. A staged partial list recovered without loading the fallback. See `tools/playtest-speech-recovery.mjs output/site --catalog` and local `output/audio/`.
- [x] All 656 catalog recordings decoded with signal, including 618 with verified SHA-256. Curation passed. The staged station, track, interruption and neighbor checks passed ten cases per desktop, portrait and landscape profile. The test now dismisses the first order and checks the neighbor objective on day two. The three-day campaign passed with staged travel, interview and introductions. Reviewed the form, mobile welcome and campaign captures. No physical Android device was connected. Silent checks cover scheduling and signal, with no perceptual speech assessment.
- [x] All 3,013 Node tests passed on the rerun after fixing a visibility handler for environments without a window. The 31-entry package matched the source game script (SHA-256 `d0d44cfc0907a0a5d1f5406f5492ea8b126d931d9150131a0858762bb6b560f3`). Reviewed 102 staged speaker frames. Packaged street playback, deliberate missing media, interruption and 20 witness decodes passed via the compatibility redirect.
- [ ] At handoff, main was `57f75806`. Complete the Pages checks and verify both opening routes on the public URL. The attached cloud folder could not hydrate. The healthy `GermanySimulator-offline` repository owns this worktree. Concurrent counter retakes remain separate.

### Living grass through city zooms · 20 December 2026

- [x] On `codex/grass-zoom`, runtime 86d4fb9c keeps the same four blades per tuft and adds curvature smoothly from 2× to 4.5×. Flowers follow the stem, wind uses the pausable exterior animation clock during dialogue, and damage stays on simulation time. The city lights tint the lawn through dusk. No simulation, solid, route, actor or camera changes.
- [x] Passed 3,007 Node tests, the delivery check, 31 page builds, 153 geometry checks, eight street detail cases and the staged three-day campaign. Both independent reviewers passed the affected scope. The camera reviewer also inspected supplied frames. Full unrelated pedestrian and vehicle scenarios were outside this rendering change.
- [x] Silent packaged Chromium with staged lawn placement and conversation reached 10.69× on desktop and 6.69× on forced compact portrait. Over 310 and 294 sampled frames respectively, the wind clock advanced with damage held and the wide index ranges returned. Reviewed close, intermediate, mown, trampled, dusk and landscape views. Reduced-motion lawn frames matched byte for byte. Evidence in local `output/grass/` and `output/playwright/grass-after/`. Android emulation only. No listening review.
- [x] Cold local Chrome 159 on Intel Iris Xe, DPR 2, seed 1, three runs per profile. Compared with 844291f1, startup added 4,131 bytes and no requests (desktop 16.02 MB, portrait 15.63 MB). Median gameplay p95 sync intervals were 28.1 ms (22.1–49.1) vs 29.8 ms (28.1–50.8) desktop and 22.3 ms (22.0–22.5) vs 22.5 ms (21.8–180.1) portrait. Repeated the last baseline phone sample from pinned source after a mid-run edit. All nine movement inputs registered in each run. These figures cover ordinary play. Close views spend more triangles on fewer visible tiles.
- [x] The local release check passed 102 speaker frames. A new intro playback worktree appeared during the check and stopped the first audit before push. Both the speech fallback and Knick retakes are still being developed in separate worktrees.
- [ ] At handoff, main was 844291f1. The attached cloud checkout could not hydrate, so the verified offline repository owns this worktree. Complete the Pages gate, then repeat the zoom on the public root and compatibility entry.

### Face-to-face street conversations · 20 December 2026

- [x] On codex/conversation-facing the player turns by the short arc and the camera settles over one shoulder chosen from the approach. The speaking painting turns toward the player within the 45° limit, including police, neighbors, Sandales during gestures and loading fallbacks. Feet, route headings, collisions and dialogue clocks stay authoritative. Background lines and walk-and-talk tours retain their own framing. Each Görlitzer Park sign and backing can fade independently of the fence. This fixed Herr DIN's obstructed reverse angle.
- [x] 3,004 Node tests passed on the combined 6990b617 rendering code. The roster check now measures the player and speaker directions independently, samples the shifted face and checks that the listener stays in view. Silent Chromium on the initial camera build passed 103 frames, including a recorded German sample for all 52 street speakers. Reviewed output/browser-ci/voiced-speakers and output/lip-study/facingall.jpg. Objects passed 51 checks per view, plus street detail, three days and street voices. Emulation only. No listening review or physical Android device.
- [x] Repeated controlled keyboard and touch interactions in German and English on the integrated runtime, with a starting heading away from the speaker, a side approach and a Sandale. Both bearings matched and neither position nor the player simulation heading changed. See output/lip-study/approach-after. The close-up still uses the active quality tier and existing painted fronts. A person or a prop can briefly cross the sightline during the camera move.
- [x] Integrated b72074ec and the Web Audio fallback from 456d2f04. Independent physics and camera reviews passed the affected scope at 1e068ef5. All 52 focused tests, the campaign and 153 geometry checks passed. One police texture cleanup assertion failed under contention. Clean reruns passed all eight cases both with adaptive quality and forced level 2, including eight empty close-up lists after dismissal (output/lip-study/pressure.out).
- [x] An initial release check sampled the Bavarian speaker's hair and the top HUD. The diagnostic now projects the face from the measured front lips. Unchanged detail thresholds passed on 103 views and all 52 recorded street speakers on the integrated runtime (output/lip-study/measured.out). This last adjustment changes only the diagnostic and handoff.
- [x] All 3,005 tests passed at d12c2a67. Its Pages run 50653163053 stopped at the delayed Schwabingen texture check. Compact animation and detail images share dimensions. The diagnostic checks a transition from 16 columns for Schwabingen or eight for the two Sandales to one full image, a different texture and an unchanged mesh. Forced compact Chromium passed all 102 cases (output/lip-study/compacttest2.out). No game or asset changes since the independent reviews.
- [x] Run 50654947471 at 0d20b0f8 passed both texture transitions, then rejected the pressure-2 buffer in the reduced-motion shot. Both speaker diagnostics now require exact dimensions for the active tier. All 102 frames passed with forced compact delivery and sustained pressure 2, including 900 × 600 in a 960 × 640 viewport. See output/lip-study/max-check.out and buffer-tests.txt. Tests and diagnostics only, same reviewed game and assets.
- [x] [Pages run 50656757520](https://github.com/GeorgeFejer91/GermanySimulator/actions/runs/50656757520) published 844291f1. Verified 241 live files, ordinary root, compatibility redirect, eight street speaker cases and both office views. The camera held across 1,258 frames and three poses. Three recordings played to their ends in muted Chromium. See output/consolidation-receipt.md.

### Low-power rendering and loading · 20 December 2026

- [x] Runtime 6990b617 on codex/smooth-streaming from 867f6e13. See [older laptops and real-time loading](./ASSET-POLICY.md#older-laptops-and-real-time-loading) for profile hints, two resolution reductions, streaming priorities and bounds. Simulation, controls and DOM text keep their original timing and scale. The smallest world buffer visibly softens the scene. Reload with `?quality=low` to force compact delivery or `?quality=high` to opt out.
- [x] Fixed-view Chromium comparison against 867f6e13, 1366 × 768, DPR 1, seed 91, eight logical processors and 4 GiB reported, idle callbacks and Intl.Segmenter disabled. Measured opening character and walking WebP transfers fell from 4,901,186 to 1,478,008 bytes, draw calls from 749 to 671 and triangles from 820,200 to 287,258. Both builds accepted movement, with no failed startup assets or page errors. Injected slow frames drove the new world buffer down to 229,760 pixels. These counts do not measure displayed frame rate or total GPU memory. See output/compare.json and the two captures.
- [x] Packaged 31 levels. Compact delivery, voice curation and focused tests passed. Silent hardware Chromium passed all 12 quick cases across desktop and Android emulation in both orientations after retrying a portrait navigation timeout. Geometry passed 51 checks per view. Independent physics and camera reviews covered the changed paths. The first object run timed out during loading. The full object run on identical 6990b617 in knick-schalter passed all three views (output/stream-objects.log).
- [x] All 3,002 Node tests passed with concurrency five. The packaged three-day campaign on 6990b617 passed in knick-schalter (output/stream-campaign.log). Street-detail verification now checks the exact width and height at the current pressure tier during speech and after it ends. The prior fixed 1918 × 1078 assertion failed on the intentionally reduced 1207 × 678 desktop view. All eight adaptive cases passed, including both desktop sizes (output/adaptive-detail.log). The separate high-quality run retained full size (knick-schalter/output/stream-high.log).
- [x] Windows Playwright WebKit 27.2 in a 390 × 844 phone viewport at DPR 2 exposed a Start failure without AudioContext. Made native Web Audio optional. The rebuilt compact package reached the first day and accepted movement, with 92 startup models, no failed jobs and no page errors. See output/webkit-smooth.json and output/webkit-smooth.jpg. This is a silent browser check, with no listening or physical iOS claim.
- [x] At 844291f1 the published compact profile passed startup, movement and 18 of 18 background preparations. The compatibility redirect kept its query and fragment. See smooth-streaming output/live-smooth.log.
- [ ] The 30 Hz timing check failed on two of three final cold runs on a busy Windows Iris Xe host. Chromium, local HTTP, 1366 × 768, DPR 1, simulated 4 cores and 4 GiB, seeds 91–93, 10 s or until office preparation completed. Old and new builds both used compact delivery here. Median updates/s went from 43 (41–43) to 38 (35–46), gameplay p95 from 34.2 (33.6–34.3) to 38.3 ms (33.2–45.5), loading p95 from 34.6 (33.9–36.2) to 38.6 ms (33.2–48.3). Median preparation grew from 7.7 to 9.5 s. All new runs had movement, nine accepted input probes, 10.97 MB startup traffic, and zero browser errors. The host stayed at 100% CPU during the four-minute preflight. Compare output/clean-before, output/candidate-2 and output/final-air. Repeat under controlled load before inferring a timing change.
- [ ] Physical 2013 MacBook Air and Android runs remain open. No attached Android device. Run the linked cold, warm, hidden and resumed hardware procedure including speech and entry before claiming the 30 Hz target. The cloud checkout at Documents/GitHub/GermanySimulator could not hydrate. The managed worktree uses the verified GermanySimulator-offline repository.

### Fitted speaker close-ups · 20 December 2026

- [x] On codex/individual-closeup-lips from 1b3a3a62, each of 50 street paintings and eight police gesture cells has its own measured mouth registration. The original source mouth drives the crease and spread. Alice keeps her painted teeth and tongue. Street, counter, applicant and Jobcenter focus use the higher drawing budget. No new voice or replacement portraits.
- [x] Regenerate 280 SHA-bound tracks with tools/build-closeup-cues.py, Rhubarb 1.14.0 phonetic mode and ffmpeg. tests/closeup-mouths.test.mjs checks every file, cue joins, segment gaps and ownership. Synthesized lines depend on browser word events. Missing media or textures still use the available fallback. Source softness remains visible in some enlarged crops.
- [x] Silent Chromium, controlled placement. tools/check-speakers.mjs output/lip-study/site --speech passed 103 views and real MP3 samples on all 52 street meshes (German catalog, one clip each). See output/browser-ci/voiced-speakers for per-actor files and viewport report, output/closeup-speech for six shapes per street pose, output/lip-study/office for 67 office pose checks, and output/lip-study/recorded for 233 forced clerk timing, pause and rate checks. Office clerk art is shared across counters. Caption-only applicants have no recorded speech. Street voices, three days, street detail and object consistency passed locally. No listening review or physical Android. Local static staging uses verified hardlinks for space with independent gap manifests.
- [x] [Pages deployed the fitted speakers](https://github.com/GeorgeFejer91/GermanySimulator/actions/runs/50640577442) at `867f6e13`. The consolidation audit matched 241 published files. The live Schalter probe completed ten turns on desktop and ten on an emulated phone. The camera held across three clerk poses and all three sampled recordings reached their natural ends. The probe used simulated pairing, a seeded approach, accelerated captions and muted playback.
- [x] On the deployed revision, 114 focused checks passed. The wider run passed 2,986 checks and three failed under memory pressure. Rerunning the three affected files sequentially passed all 17 of their checks. The local consolidation receipt records the cloud checkout limits and branch review.
- [x] The streaming update in `6990b617` passed 113 focused regression checks and 51 geometry checks per view on desktop, portrait and landscape. Independent physics and camera reviews compared 4,282 objects and 600 sightlines with the deployed renderer. The camera and physics comparisons passed. These results cover the streaming revision before any later conversation changes.

### Frau Knick at the Schalter · 19 December 2026

- [x] On `codex/knick-schalter` from `bb23b9f3`, counter recordings taper at the sample boundaries. Ordinary turns keep at least 160 ms of quiet at the end. The on-demand WAV stays below 1.55 MB in the tested set. No new shipped assets. Intentional call interruptions, source MP3s, lip cues, rewards and score receipts are unchanged.
- [x] Admission fixes the lens on the assigned clerk through the player’s reply and receipt. Each delivered milestone fills another tenth of the lower-left tricolor. Corrections hold the fill and verified silence still gates issuance. The status and accepted verdict share that corner.
- [x] Silent Chromium processed 287 files from the clerk and player folders, including 26 with a last sample above 0.01 in magnitude. All processed endpoints reached zero. Ordinary registration clips retained at least 160 ms below 0.01. No shorter clips. The desktop playback check tracked 2,970 frames without camera movement and three native completions. See local `output/audio.log` and `output/playwright/schalter/report.json`.
- [x] The paired probe used simulated signaling, keyboard and touch, seeded approach and accelerated captions outside the desktop recording sequence. It passed ten questions each at 1280 × 800, 390 × 844, 844 × 390 and 200% zoom, and 52 at 320 × 720. The first 320 px pass caught a transient overlap. Shared flex layout fixed it. Phone emulation only, no listening judgment.
- [x] On integrated revision `451aac0a`, the desktop and portrait probe restored the live simulation immediately after admission. The camera held across 2,940 desktop frames, three actual poses and three natural clip endings. Independent camera and physics reviews passed. The initial suite needed retries for two source snapshot checks during integration and a low-space audio fixture. See the local release receipt for final checks and deployment. The attached cloud folder was unreadable. The healthy offline checkout provided this worktree with shared unchanged asset files because C had less than 130 MB free.
- [x] Package review exposed an intermittent overlap between the award subtitle and the receipt button. The sequence now keeps its measured caption clearance even between lines. The paired test checks the buttons as well as the flag against the reserved caption bounds. All 68 targeted checks passed after that change. The three-day campaign, street detail check, and 51 geometry checks per view passed on the integrated renderer. The latter used the hardware renderer after the slower software run timed out.
- [x] On the final package, checked the ordinary root, query and fragment through the compatibility entry, then admission through the direct office page and four additional sizes. All five passed with caption bounds reserved. See local `output/playwright/schalter-package/report.json`. The uncommitted follow-up in the older-browser worktree is a separate loading benchmark and its test. Its completed runtime and fixture commits are included.

### Office entry priority and sustained loading checks · 19 December 2026

- [x] [Pages run 50423011606](https://github.com/GeorgeFejer91/GermanySimulator/actions/runs/50423011606) published the first compact build `d45069d0`. Verified the ordinary public URL, compact runtime and example WebP bytes. Silent Chromium with four-core and 4 GiB hints received all four compact sheets. Staged door interaction while 17 jobs were pending loaded all 15 actors, but took 14.7 seconds including the transition. This was an early entry on a cold public session.
- [x] On the follow-up `f6b79832`, all three 60 s samples in `output/air-minute` passed the host gate. About 59 renderer syncs/s, p95 18.3–18.5 ms across the entire sample and 23.1–28.6 ms during office loading. Six intervals above 50 ms, worst 65.5 ms. The shorter run below still had a miss. Keep the 2013 Mac target open until the physical-device protocol is complete.
- [x] This candidate promotes only queued office jobs on explicit entry. In the packaged city, approaching the door and pressing E while all 17 jobs were pending used both queue slots. Entry after background loading also passed with idle callbacks unavailable. Both sessions loaded the 12 sheets once and all 15 office actors, with no failed jobs. See `output/air-pack-door-*.jpg`. The stage uses player placement and a real keyboard action. Local times are not comparable to the remote network.
- [x] The full Node run passed 2,994 checks with zero skips. The packaged street detail checks passed across desktop and phone layouts with a missing-sheet fallback. The three-day campaign passed with staged travel, supplied interview and tours, seven form receipts, three inspections, final desk, 200% zoom, deferral and replay. For local storage the normal Pages builder shares 3,050 static files via hard links checked for file identity. The public workflow builds its own copies.
- [x] On `87a3ff57`, the 102 staged speaker PNGs passed, including German street scenes on desktop and phone layouts, the clerk at all four counters, moving and seated actors, portraits, delayed detail, fallback and reduced motion. Inspected local captures in `output/browser-ci/speakers`, `output/playwright/detail-after`, `output/three-days/city` and their `output/air-review-*.jpg` sheets. Independent camera and physics reviews found no new regression for the corrected coach or priority change. No new dynamic train-contact sweep or listening judgment.
- [x] The same runtime files matched both final benchmark reports and the package. All three 10 s checks in `output/air-candidate-check` passed. Total startup was 10.95 MB. Loading p95 was 24.9, 27.7 and 23.8 ms. In `output/air-candidate-minute`, the three 60 s samples gave about 59 renderer syncs/s and 18.4 ms p95 overall. Loading p95 measured 21.5, 29.6 and 33.5 ms. The third missed by 0.2 ms. Seven intervals exceeded 50 ms, worst 80.1 ms. No browser errors or failed loading jobs. These are local cold contexts with capacity hints, staged preparation and repeated arrow input.
- [ ] Verify the ordinary live URL for this release. Retain the extended loading miss and hardware limits. Track the physical laptop and phone separately. The attached cloud folder remains unreadable. The healthy linked checkout is `street-sprite-speaker/GermanySimulator`, with main at `d45069d0` at the time of this check.

### Walking while the office loads · 19 December 2026

- [x] Follow-up on `d45069d0` in the verified `street-sprite-speaker` checkout. The first compact coach matched the overall dimensions but looked flattened. The replacement [compact n-Wagen](../assets/models/open-l-gauge-nwagen/LICENSES.md) retains the cabin roof and window positions in one draw. The paired station captures in `output/air-coach-final-low.jpg` and `air-coach-final-high.jpg` show the same fit, 4.82 × 1.28 × 1.12. One coach URL per profile, 90,128 vs 366,274 scene triangles at this staged camera. No collision or animation changes.
- [x] The [benchmark](./ASSET-POLICY.md#older-laptops-and-real-time-loading) now requires arrow-key responses during actual loading. It records both the first loading interval and the entire walking sample and checks the GPU when hardware is requested. Seed 91–93 on Windows Chromium 159 headless shell and Iris Xe at 1366 × 768 with four-core and 4 GiB hints. The software renderer missed badly and is excluded from hardware evidence. The first hardware trials in `output/air-walking-final` missed 33.3 ms during loading in all three runs. Profiling located stalls in the office shader passes.
- [x] After scheduling the same passes in smaller batches, `output/air-walk-batched` recorded 23.7, 28.2 and 29.1 ms p95 during loading with 14, 10 and 10 input responses. The 18 jobs settled without error in 2.65–3.71 s, up from 1.64–2.52 s. The city started with 10.95 MB. Staged street approach and E at the door passed both during loading and after preparation with idle callbacks unavailable. The 15 office characters loaded in both views. See `output/air-office-fast.jpg` and `air-office-ready.jpg`. Silent lab checks.
- [ ] The full 10 s samples produced 56–59 renderer syncs/s, p95 35.0, 19.0 and 32.6 ms and five stalls over 50 ms across the three runs. Keep the full performance gate open. Real Mac, older browser and physical Android checks remain outstanding. Remote main was `d45069d0`, [Pages](https://github.com/GeorgeFejer91/GermanySimulator/actions/runs/50423011606) in progress. This follow-up still needs package, speaker and live verification. C had under 4 MB free during this review.

### Older laptops and streamed textures · 19 December 2026

- [x] On `codex/older-browser-performance`, runtime commit `11d05684` follows `bb23b9f3`. See [the standing browser performance goal](./ASSET-POLICY.md#older-laptops-and-real-time-loading). The attached cloud folder could not hydrate. Used the verified `street-sprite-speaker/GermanySimulator` linked worktree of `GermanySimulator-offline`.
- [x] The four starting sheets fell from 4,901,186 to 1,478,008 encoded bytes and from 109.34 to 27.34 MiB of base RGBA. The 12 background office sheets fell from 19,102,034 to 7,100,044 bytes and from 365.63 to 106.88 MiB. These estimates exclude driver overhead and extra copies. No change to pose timing or simulation. Pillow validated full-size files and the eight new lossless WebPs against their source pixels at the selected resolution.
- [x] Local Chromium 159, Iris Xe, 1366 × 768 DPR 1, four logical processors and 4 GiB advertised, cold contexts and ordinary local HTTP. The city started with 15.98 MB on the base and 11.07 MB on the compact profile. Ten-second samples used nine keyboard movements, a welcome shortcut and a forced background preparation call. All 18 office jobs settled without error. Base p95 sync intervals were 22.0–24.9 ms. On the final renderer, see `output/air-verified` and the separate repeats. The first two final runs measured 22.8 and 22.1 ms. The third measured 36.9 ms under concurrent load. A further contended attempt reached 198.7 ms and the adaptive buffer dropped to 800 × 449. The first two retries gave 24.1 and 24.7 ms. Short stalls over 50 ms remain. Silent sessions, no listening test.
- [x] Built 31 direct pages with static files hard-linked to conserve space. The packaged compatibility redirect retained query and fragment. With image decode, findLastIndex and AbortSignal.timeout removed through browser instrumentation, the compact start still loaded its four sheets. Three.js measured the same middle car bounds (4.82 × 1.28 × 1.12 in the staged view). Physics and Camera reviewers found no collision, mouth or sprite depth test regression. The compact coach has a different roof and body shape. Its full visual review and the wall-crossing, gait and device checks remain open.
- [x] The initial broad Node run passed 2,957 checks. All seven failures passed in targeted reruns after including eight omitted authoring JSON files in this sparse checkout, supplying the frame observer to the isolated Jobcenter test and releasing audio test fixtures after each case. The latter avoids retaining 24 scratch trees at once. No test threshold was relaxed.
- [ ] Verify on the physical reference Mac and Android, including input and repeated warm visits. Run the remaining package and speaker checks when disk space permits. The concurrent `codex/knick-schalter` branch incorporated `11d05684` in `451aac0a`. At review time remote main was `bb23b9f3`. Coordinate through the integrated release audit before publishing and verify the ordinary live URL.

### Sharper speakers and richer character colors · 18 December 2026

- [x] On `codex/street-sprite-speaker` after `13cd5680`, 40 speakers now have 1024 × 1280 full-body cells. Four neighbors use 1024 × 1536. The Sandale pair and four featured speakers use four times their normal front frame dimensions. The camera, sole pivot, mesh and speech clock stay with the street character. Higher resolution matching source art was used where available. Some older originals still require enlargement. Action poses retain their matching hand and prop frames.
- [x] Character materials compensate for the muted street colors, with gentler correction during dialogue. The wardrobe and buildings use separate materials on the shared sheet. See [speaker verification](./SPEAKER-CHECKS.md) for source registration, color and recovery checks. No change to world scale, collision, routing, dialogue content or camera movement.
- [x] Passed 312 tests in 39 files, 51 geometry checks at each of three viewports, delayed and blocked detail checks, a 102-frame speaker pass and a 17-frame repeat after refining the four featured faces. Verified resident detail on 1918 × 1078 and 1053 × 2279 drawing buffers and both police gestures. Controlled Chromium with phone emulation, no physical device or listening test.
- [x] E beside Herr Klein with English captions kept his mesh across 140 dialogue samples and returned from 7.33× to 1×. German G-B2-04 with Rüdiger used the same mesh at 10.43× on desktop and on 390, 844 and 320 px layouts. Tested touch, keyboard, reduced motion, voice interruption, caption-only re-entry and stale voice events. Simulated quiz speech timing and controlled starting positions. See local `output/rich-*.log` and `output/playwright/street-color-zoom.mp4`.
- [x] The three-day campaign passed with supplied interview and tours, seven actual form receipts, three inspections, 200% zoom, final desk, deferral and replay.
- [x] Camera and physics reviews, 102 package captures and the full desktop and phone object check passed on `55f6da0a`. [Run 50293538720](https://github.com/GeorgeFejer91/GermanySimulator/actions/runs/50293538720) stopped before deployment because the two isolated depth scenes did not load the new color function. After loading it, the saturated green fixture exposed negative linear channels turning black during output conversion. The shared shader now bounds those channels before conversion. Kept all original color and depth assertions. The six cases now pass, 39 world checks plus six Gaussian body checks per viewport, with green samples at (0, 255, 0, 255). See local `output/browser-ci/final-depth/` and `output/safe-tests.log` for the repeat of all 312 focused tests.
- [ ] Confirm the final review, package and deployment checks after the correction. Record the final revision and public results in local `output/character-color-release.md`. This linked worktree shares unchanged static binaries with its build to conserve space. The attached cloud checkout remains unavailable.

### Direct conversations on the street · 18 December 2026

- [x] On `codex/street-sprite-speaker` the city camera follows the actual person in direct dialogue, including quizzes. The same mesh takes a higher resolution standing texture and returns to regular street paint. The player remains in the scene. The quiz answer sheet, desk and office keep their own presentations.
- [x] The 40 registered speakers use 512 × 640 images from the existing character masters. Four neighbors and two Sandale visitors use matching front views. Gestures and prop poses keep their own animation frames. Foreground lamps and signals fade along the speaker's sightlines. No change to movement, collisions, missions or voice selection.
- [x] Checked 102 staged frames, delayed and missing textures, police gestures, the three-day campaign through the final desk and 51 geometry checks per viewport in desktop, portrait and landscape Chromium. Inspected the two lamppost cases and the Bavarian speaker again. The final texture table is separate from movement records to preserve their delivery hashes.
- [x] In the package, E beside Herr Klein kept one mesh through 181 sampled dialogue frames, zoomed to 7.7× and returned to 1×. German G-B2-04 with Rüdiger used the same mesh at 128 × 160 and 512 × 640. Exercised keyboard approach, simulated speech timing, caption-only playback, interruption, re-entry and touch and keyboard answers. Used controlled starting positions and silent Chromium with phone emulation. No physical phone or listening check.
- [x] On rotation, the capture now waits for the projected head to settle. A delayed walking sheet could briefly take over the focused body between renders. A regression test reproduces this and verifies that the sheet becomes visible on dismissal. The revised 33-file suite passed all 258 checks. All 2,965 earlier checks passed including an isolated voice test retry after disk exhaustion.
- [x] Camera and physics reviews cleared the exercised cases. Published `13cd5680` in [Pages run 50287182245](https://github.com/GeorgeFejer91/GermanySimulator/actions/runs/50287182245). Verified 219 resources and both public dialogue paths. See local `output/street-focus-release.md`. The linked worktree uses the healthy offline repository. The test snapshot supplied the omitted authoring sources from the clean sibling at the same base. The local package shares unchanged binary files with the checkout to conserve disk space.

### Examiners speaking on the street · 18 December 2026

- [x] On `codex/street-sprite-speaker`, `427f2afb` keeps the city mesh and its own speech cues for all nine examiners. Rüdiger now has a mouth registered to his standing sprite. `925b0c3e` measures the caption rail for short landscape screens. The answer sheet retains the dossier portrait.
- [x] Controlled silent Chromium on G-B2-04 with simulated browser speech callbacks showed Rüdiger on the sidewalk, an active mouth, no portrait pass, the subsequent sheet and a successful touch answer. Reviewed all nine rendered street speakers at 390 × 844. Also exercised desktop, reduced motion and rotation. No physical phone or listening check. The original 128 × 160 street art is soft at high zoom. Foreground traffic can cross the legs.
- [x] Physics and camera reviewers checked the planted pose, speech release, sightlines and depth. No collision, route, scale, vehicle, recording or text changes. All eight camera checks passed after the landscape adjustment. The voice request CLI subprocess exceeded its 15 s timeout during concurrent testing.
- [x] Integrated quiz feedback and the welcome fax at `f9d1f4e3`. Both reviewers cleared the combined behavior. The voice CLI passed separately. The packaged G-B2-04 interaction and campaign through replay passed. The geometry probe now imports the atlas mouth helper and passes 51 checks each on desktop and two emulated phone orientations.
- [x] All 2,962 combined checks passed including one isolated retry after a voice metadata timeout. Walking into range, German captions in four sizes, a second encounter, switching off voice mid-sentence and answering by keyboard passed on the package. Pages run 50186057196 caught a transition between Dietmar and Hartmut. Start each examiner capture from street zoom to avoid accepting the previous actor’s settled camera. Keep the final framing assertions unchanged.
- [ ] Check the release receipt for the deployed SHA and live interaction. The cloud checkout was unreadable. The linked worktree uses the verified `GermanySimulator-offline` repository.

### Wrong quiz answers · 18 December 2026

- [x] On `codex/quiz-nein` from `5f7d7696`, a wrong answer consumes the card once and queues the original `quiz-wrong-answer.mp3` before the examiner correction. The score notice still shows the answer. Tested both regions, all topics, duplicate input, absent examiner recordings, voice off and correct answers. No changes to world geometry, cameras or movement.
- [x] In silent Chromium on the package, used controlled encounters and clicked or tapped the real choices. The MP3 started and ended once at normal speed for both a desktop mistake and a 390 × 844 mistake at zero points. Saw the German and English captions, then the original examiner. Correct and muted answers started no clip. No physical phone test. Assistant listening confirmed three clear “Nein”s in the unchanged 1.365 s MP3. After an interrupted local Whisper rerun, matched both fresh controls and all 147 existing large-v3 results against the package and reviewed speeds.
- [x] Campaign replay passed on retry after a screenshot timeout. Reviewed all 15 captures, including the final desk at 200% zoom. The test supplies interview and tour state.
- [ ] Verify deployment on the ordinary public URL. The cloud checkout at `Documents/GitHub/GermanySimulator` could not hydrate. Used the linked checkout of `GermanySimulator-offline`.

### Welcome fax · 18 December 2026

- [x] On `codex/welcome-fax` from `5f7d7696`, the [welcome](GAMEPLAY.md) requests the original stereo paper-feed recording and retains the synthesized fallback. The official narrator waits briefly for an initially empty OS voice list. The Blender source renders the FAX 3000 PRO housing to an alpha WebP, with the live paper and controls still in the HUD. No world geometry, camera or movement changed, so the two world reviews do not apply.
- [x] All 34 focused checks passed. In silent desktop Chrome the packaged S shortcut started the 4.087 s recording with nonzero samples, the intro song and both native Katja utterances. Saw the feed and both sheets on desktop and emulated phones. Enlarged landscape text exposed a cramped reading area, so the short-screen welcome now sets aside the score and keeps the subtitle control on one line. No physical phone or listening evidence.
- [x] On `da0a478f` the real Start path and two signed forms triggered three native feed starts including the welcome, then both narrator pages. Campaign replay passed on retry with supplied interview and tour state, seven receipts, three inspections and 200% zoom. The initial suite passed 2,959 of 2,960 checks. The remaining quiz request CLI test exceeded 15 s under load and passed in isolation.
- [x] After integration at `f9d1f4e3`, all 44 focused checks and 12 silent Chromium welcome cases passed, including both page turns, 320 px reflow, touch emulation, 200% zoom and enlarged landscape text. The 844 × 390 enlarged case retained 71 px of reading area and a 67 px action. See `output/playwright/welcome/report.json` in the attached welcome-fax worktree. The original cloud checkout under Documents/GitHub/GermanySimulator is unreadable.
- [ ] Complete the shared release and verify the recording, native narrator and housing from the ordinary live URL.

### Angry German lawn calls · 17 December 2026

- [x] All 20 witnesses have distinct profiles, normalized reference audio and final MP3s for “Rasenmord!”. Each uses that character's existing performer from the ten German Emo-DB speakers. Checked the original WAVs against the database's anger labels and the saved Voice Cloner originals and normalized files. Kept six existing calls. Replaced eleven calls with non-angry references and three whose references were shared. All 636 other catalog recordings and the ordinary profile assignments stayed unchanged.
- [x] Follow the [German pedestrian protocol](VOICE-SYNTH-PROTOCOL.md#german-pedestrian-calls-of-rasenmord) for every new take. Profile, reference and output hashes are checked by the curator. The speech controller uses the selected profile for both playback and mouth cues. Missing audio leaves the caption visible.
- [x] Listened to the encoded calls and checked German Whisper large-v3 without a prompt. All 20 were the single word. The full audit covered 94 files, 51 additional playback speeds and the two independent controls. All 147 rows matched the [review](STREET-SPEECH-REVIEW.json). Rechecked nine other lines with documented recognizer differences by ear. This was assistant listening. Private evidence is in `output/anger/`, including `all-final.jsonl` and the cast reel.
- [x] The packaged game decoded all 20 files, matched the angry profile on a real Web Audio start and covered muted, missing and interrupted speech. Reviewed 102 speaker captures. The street-to-office test now checks the subtitle at entry, before the queue chime uses the same element, and observes recorded clerk speech. Both desktop and mobile emulation passed. Browser checks ran silently. Physical phones remain untested.

- [x] All 2,957 Node tests passed with the integrated quiz and office checks. The campaign rerun completed seven receipts, three inspections, final desk at 200% zoom and restart with the supplied interview and tour state. The first restart timed out during concurrent tests. Street detail passed the 1918 × 1078 desktop case, mobile rotation and missing-texture fallback.
- [ ] Publish the integrated build after the branch audit. Verify that the ordinary live URL decodes the same twenty files with `node tools/playtest-street-voices.mjs --live` and recheck street detail.

### Face-to-face street conversations · 17 December 2026

- [x] On `codex/street-face-to-face`, `cc9e5200` draws a single speaking resident on the main canvas. [Street chat and quiz timing](GAMEPLAY.md) cover repeat E and automatic return to play. Originals determine sharpness. An unavailable take uses the caption path. The earlier walking image can look soft until its portrait arrives.
- [x] All 225 focused Node tests passed. The independent camera and physics reviews passed their scoped checks on `cc9e5200` (51 and 81 tests, with overlap). The voice audit found 67 production profiles and the city recording reader found 76 lines. No change to pedestrian collision or route geometry.
- [x] Muted local Chromium at 1096 × 616 with controlled placement and real E presses played both Brigitte Büroklammer takes, advanced automatically and allowed walking away. Dietmar's rule played. Irmgard's English caption fit at 200% zoom. See `output/e-verify.log` and `output/confirm-recorded.png`. On her own sidewalk, Gisela approached from 104 units, asked about the Wirtschaftswunder and waited for one of four answers. A correct answer added one point. The timer was 14.73 seconds at presentation in `output/approach-confirmed.log`.
- [x] [Speaker checks](SPEAKER-CHECKS.md) passed 102 local source captures at 320–1280 CSS pixels including 62 street shots, delayed art and reduced motion. The initial screenshot timeout and Sandale sampling error were fixed in the test. The passing copy in `output/allcasts2.mjs` differs only in the two relative harness imports. See `output/browser-ci/speakers/report.json`. All eight desktop and emulated touch detail cases passed, including 1918 × 1078 desktop, officer gestures and blocked texture loads. Physical devices, subjective listening and the full campaign were outside this focused pass.
- [ ] The attached cloud checkout was unreadable. The healthy offline repository's release integrator already includes `cc9e5200` in `codex/unified-release`. At review, remote main was `34cedd21`. Reconcile this test adjustment in the shared release, run the packaged and live checks there and verify deployment. The local branch audit flagged concurrent changes outside this candidate.

### Hans-Peter's wardrobe · 17 December 2026

- [x] [Germanness wardrobe](../assets/models/ALLTAGSKUNST.md#hans-peters-germanness-wardrobe) covers the references, front and rear fitting photos and every garment. The same score drives the city mesh and the file. The law unlock is still permanent at 9. The city owns the score, while the fitting slider owns only the preview. The initial garment is ready at startup. Later garments use the shared atlas, are built on demand and are cached by variation. No new texture fetches or rendering loop.
- [x] Independent Physics and Camera reviews caught the moving shoe dipping 0.0609 world units below ground. Both passed the repair on `b79af6eb`. The joint now follows the lowest toe or heel vertex. All 16 scores stayed inside the 0.32 radius at a maximum of 0.31775. The gear fits a centred 1.4-wide entrance. Height tops out at 1.70825. P1 and P5 covered player motion, C1–C5 covered the character, occlusion and relative scale. Crowd and vehicle logic stayed outside the change.
- [x] The full Node run passed 2,944 of 2,945 tests. The police test asserted a source prefix on the public rendering API. Restored that prefix, then passed all 52 focused tests including police, footwear, HUD, motion and camera. Browser evidence in `output/tracht` uses production collection with a bottle positioned at the player, incremental awards, a supplied wrong quiz answer and reset through a deduction. Desktop and emulated phones only. Enlarged text uses the file's normal scrolling fallback.
- [x] George confirmed the automatic live release after every new feature. The [release procedure](AGENT-START.md#automatic-integrated-releases) covers verified worktrees and the Pages comparison discovers all root scripts and styles from the package. Check the actual release SHA and public behavior in the delivery receipt.

### Berlin façades · 17 December 2026

- [x] Restored the lighter city-kit façades, straightened shop awnings and kept boarded windows at three addresses. The [art notes](../assets/models/ALLTAGSKUNST.md#berlin-façades) record the references. The ground drawing commands, texture dimensions and sampling for asphalt, paving, yards, grass and contact marks matched `b927d79a` exactly.
- [x] Built 31 direct pages and captured 29 views in muted desktop Chromium and Android portrait and landscape emulation. The captures use controlled player placement via the compatibility route. See `output/fassaden/final`. No errors in those three reports. The initial landscape navigation timed out during concurrent tests and passed on rerun.
- [x] Independent Physics P1–P2 and Camera C1–C5 reviews found a protruding door on both new models. The revised doors put the handles 0.01 world units inside the parcel, with 0.0175 between the opening and backing. Both reviewers passed the repaired version. At 30 and 60 fps the simulated opacity reached 0.0324 in half a second and restored to 1 within a second. P3–P7 were outside this change. Routes, controls, collision solids and vehicle behavior are unchanged.
- [x] The full Node run passed 2,942 tests. The 73 focused checks passed again after recessing the doors. The six character deliveries matched their source pixels. The two indexed landmark meshes reuse existing materials and the shared atlas, with no new model or texture requests.
- [x] Repeated the full object fixture after the first desktop garden timeout. All 51 geometry cases passed on each of three profiles, including the loaded and missing-model runs. The campaign rerun completed seven receipts, three inspections, final desk, deferral and replay with supplied interview and tour state. The earlier capture had timed out. The package passed 98 speaker frames with the existing cast. See `output/fassaden/object`, `output/three-days/city` and `output/browser-ci/speakers`.
- [x] Observed `b927d79a` deployed in [Pages run 50122001519](https://github.com/GeorgeFejer91/GermanySimulator/actions/runs/50122001519). The portrait work subsequently reached main as `34cedd21`. The façade work belongs to the local `codex/unified-release` checkout. The cloud checkout remains unavailable.
- [x] All 12 German and English keyboard, lifecycle and input cases passed on the three profiles before the portrait update. The input fixture includes simulated focus and visibility events. After integrating `34cedd21`, both reviewers confirmed their approvals. All 88 focused tests passed. Rebuilt 31 pages, checked the delivered scripts against source and repeated the front and rear views at both landmarks on all three profiles. See `output/fassaden/interaction` and `output/fassaden/integrated`.
- [x] Six cold Chromium starts on the integrated build passed the browser budget. Against `b927d79a`, the transfer grew by 10,919 bytes with the same 232 desktop and 211 emulated Android requests. Median p95 frame time went from 31.1 to 28.7 ms on desktop and held at 21.7 ms in emulation. Median p95 input latency went from 41.6 to 20.1 ms and 19.9 to 27.6 ms respectively. Three samples per profile, seeded local HTTP with hardware graphics. The measurements include the portrait update. See `output/fassaden/measures.json` for ranges.
- [x] Repeated the 98 speaker checks on the combined package and reviewed the contact sheets in `output/fassaden/speakers-0.jpg` and `speakers-1.jpg`. The updated patrol portraits remained clear.
- [x] Included in the wardrobe release candidate after George confirmed automatic publication from this checkout. No physical Android device was attached.

### Street conversations · 17 December 2026

- [x] In `codex/street-dialogue-exit`, `E` and the clickable city hint focus the speaker of a nearby line without replaying it. Movement, Escape, another `E` or completion releases focus. Casual direct conversations are dismissible. Merz delivers one quote at a time. Ordinary lines finish on speech or caption completion. Payments, choices and protected story transitions remain explicit or timed as designed.
- [x] Featured actors use their existing forward pose in the world and portrait. Mouth motion follows the speaker’s own energy track, decoded recording or available browser word events. Silent captions leave the mouth closed. No voice files changed.
- [x] 297 focused checks passed, including all five test files flagged in the first full run. Both movement and camera reviewers passed the changed scope. Packaged Chromium passed 102 speaker frames. A separate staged exercise covered the four featured walkers, a resident, keyboard, touch, clicking, uninterrupted audio timing and a voice-off exit. Local evidence lives in `output/street` and `output/browser-ci/speakers`.
- [ ] Physical phone and listening checks remain unverified. The cloud checkout at `Documents/GitHub/GermanySimulator` had an unreadable index and missing branch tip. This worktree uses the healthy `GermanySimulator-offline` repository. The active integrated release branch already includes gameplay commit `5a93f5d3`.
### Citizen quiz speech and automatic dialogue · 17 December 2026

Local branch `codex/citizen-quiz-speech` starts at `34cedd21` in the
linked worktree of GermanySimulator-offline. Windows could not open the
cloud placeholders in Documents/GitHub/GermanySimulator. No publication.
The release audit found other active branches and edits. Reconcile those
with the integrator before a release.

The city now uses the [subtitle and quiz rules](./GAMEPLAY.md) and
[quiz voice fallback](./AUDIO-TEXT-LIBRARY.md). No new recordings or
profile changes. Of 403 targeted checks, 402 passed together. After the
voice-toggle fixture was updated to load the whole handler, its rerun
passed all 66 speech and cache checks. The voice curator passed.

In muted Chromium, a staged Gisela proximity encounter produced three
German utterances, changing street mouth poses through the final question,
live English switching, the answer sheet and a return to 1×. See
`output/speech-final.json`, `output/browser.log` and `output/locked-final/`.
The police test passed with extra screenshot time. Phone-sized windows,
320 px, rotation, text spacing and 200% zoom were checked. The answer sheet
scrolls vertically on short screens. Independent physics and camera checks
covered the affected approach, held pose, sightlines and framing. Full route
and depth matrices, listening, physical Android and live release checks
remain open.

### Street close-ups · 17 December 2026

The €35 ticket and warning now use 500-pixel figures for both patrol
officers during focused conversation, up from 125 desktop and about 94
mobile. Repack from the original action paintings and 13 full-resolution
resident sources with `node tools/pack-street-closeups.mjs`. Other residents
keep their existing full-body movement sheets. The portrait uses its own
texel viewport and the street uses the [conversation budget](./ASSET-POLICY.md).

Local checks passed 2,942 Node tests, the focused resize rerun, 98 reviewed
speaker captures, six depth checks and the three-day campaign with supplied
interview and tour state. The first roster run timed out during concurrent
testing. The repeat passed after skipping redundant buffer resets.
See `output/playwright/detail-after/` for the eight-frame German encounters,
failed-download fallback, 1918 × 1078 desktop and emulated phone including
rotation. The fixture positions the actors and holds a verified key only for
capture. Physical Android remains untested. No change to gait, collision,
camera path, fade rules or world proportions. Review P5, C4 and X1 for
these visual changes. Record the independent reviews, deployed revision
and live [speaker checks](./SPEAKER-CHECKS.md) in the release receipt.

### Pedestrian avoidance · 17 December 2026

- [x] On `codex/pedestrian-avoidance` from `34cedd21`, walkers anticipate overtakes within their own route group. Alice checks the next step and the arc ahead, reverses when clear and waits if boxed in. See [city movement](./GAMEPLAY.md#systems).
- [x] In a 50-second replay of the shipped sidewalk, Alice and Frau Sandale spent 22.125 seconds less than 28 units apart before the fix and zero afterward. Their closest approach changed from 26.00 to 47.68 units. The 129 ordinary walkers in this fixture had at most three route peers. These are simulation results, not frame-time measurements.
- [x] All 103 focused Node checks passed. Independent physics review covered P1–P4, including painted approach and return, blocked lanes and glancing contact. Gait rules, vehicles, camera and scale were unchanged.
- [ ] Integrate with the concurrent release and verify the live script and sidewalk encounter. The original cloud checkout was unreadable. Physical Android remains untested.

### Street voice verification · 17 December 2026

The `codex/street-voice-controls` worktree adds per-character delivery to
42 recorded street profiles and four separate browser settings to the parking
survey. All 20 lawn witnesses now own their German “Rasenmord!” call. The quiz
sting matches the three scripted “Nein”s. The cast shares ten original speakers
and 24 references. Keep the approved bindings and stable delivery rates together.

The [review](./STREET-SPEECH-REVIEW.json) covers all 94 active recorded street
clips. Unprompted German Whisper large-v3 and assistant listening checked the
complete encoded lines. A second run reproduced all 145 file and playback-rate
readings plus the independent whole-word and spelled controls. Nine lines have
specific recognition notes. All 20 calls matched as one word. All packaged
street audio hashes matched the review. Repeat the [audio checks](./VOICE-SYNTH-PROTOCOL.md#audio-synthesis-reality-check-before-publication)
when the script, delivery or recording changes.

Run `node tools/playtest-street-voices.mjs` after packaging and append
`--live` after Pages deploys. This checks the compatibility entry, an actual
decoded call, missing and muted playback, caption languages and interruption
in silent Chromium with controlled actor placement. See
`output/playwright/street-package/` and `output/playwright/street-live/`.
The campaign run used supplied interview and tour state. Human listening,
device-dependent browser speech and physical Android remain separate checks.

### Integrated delivery

- [x] Reconcile the six local development tips since `8ff4b42f`, including
  the nested conversation camera branch. The three-day campaign, registration,
  desk and checklist share one runtime with the parking survey, living lawns,
  corrections, street art, Denkmal busts, painted pedestrians and Sandale
  speech. Keep the compatibility entry and jury guide in the site package.
- [x] Compare the historical parking autostash with `2c5830fb` and the
  current tree. The game changes are incorporated, the cache key and session
  notes have newer replacements, and the stash is retained.
- [x] Recover keyboard focus after the daily order, verify the day-one
  Finanzamt deferral, and test actual building lifecycle paths through Post
  and Faxamt. Keep all six earlier garden overlaps and both gnome conflicts
  fixed.
- [x] Check speaker framing, native portrait detail, color, HUD clearance,
  delayed loads, reduced motion and all four applicants. Runtime `51cb7652`
  passed 39 silent rendered frames, plus the campaign fixture with seven
  forms, three inspections and restart. The campaign supplies an interview
  receipt and prior introductions. Keyboard checks passed in both languages
  on three profiles. Local evidence lives in `output/browser-ci/speakers`,
  `output/three-days/city`, `output/unified`, `output/camera-review` and
  `output/physics-review`.
- [x] Independent scoped reviews. Physics reached all 17 survey targets and
  checked 44 door approaches. Camera checks passed 51 cases per profile.
  Follow-up review verified both player render paths, speaker-only obstruction
  and restoration. A notice or sign can still cover world paint. Preserve
  the unobstructed inset in those cases.
- [x] A second pass recovered the remaining original December paintings and
  expanded the package gate to 98 frames. It checks all 40 registered street
  identities, two Sandale speakers during and after texture loading, every
  desk and each moving and seated office speaker. The first
  integrated build passed 2,930 Node tests, six cold starts and 14 browser
  cases covering cursor behavior, sprite depth and building lifecycles.
- [x] [Pages run 50115092189](https://github.com/GeorgeFejer91/GermanySimulator/actions/runs/50115092189)
  deployed `5b25cdcf` and matched all 17 selected public files to the build.
- [x] The integration at `4e533d94` includes the detailed cast, voice controls,
  parking survey, speaking gestures and the corrected Sandale close-ups.
  Compare all packaged portrait textures and the new witness recordings after
  deployment. Use the actual Pages run for final evidence.
- [ ] At the next handoff verify the live SHA and run with
  `node tools/release.mjs --verify` from the published checkout. Publication
  evidence belongs to the exact Pages run and release receipt. A release
  commit cannot include its own final SHA or deployment result.

**Remaining coverage** Physical Android, perceptual audio and a complete
unassisted campaign remain open. High-resolution close-ups depend on available
matching paintings. Live registered paint remains the fallback for delayed or
failed requests.
The primary cloud checkout at `Documents/GitHub/GermanySimulator` had
unavailable Git metadata. The integration used the healthy
`GermanySimulator-offline` repository and its registered worktrees. Recheck
the cloud checkout and its older links when hydrated, without replacing them.

## Earlier development notes

## November street pass · 16 December 2026

**Local delivery** on `codex/amtliche-alltagskunst`, art revision `94488151`, fitted barrel and regression test `284a8aae`. The [illustrated audit](../assets/models/ALLTAGSKUNST.md) shows the street camera, the 13 parked vehicles, the allotments and the worn finishes. Updated the city renderer, original geometry, brush textures and cache versions. The quiz, voice assets, traffic behaviour, the optional asset kits and the interior scenes retain their existing owners.

- [x] Give the German street objects distinct silhouettes, visible repairs and overzealous rules. Preserve original GLB sources, UI contrast and existing measured footprints.
- [x] Reproduce and correct the shed barrel overhang. Final clearance is 0.0796 simulation units. `tests/alltagskunst.test.mjs` now tests every fitted shed, projection on shop glass, UV reuse, atlas separation and texture disposal.
- [x] Exercise the existing approaches in silent Chromium, priming single questions in grammar, traffic and citizenship. Preserve wrong-answer feedback, response ownership and resumption. The portrait encounter also exercised both pages of the Bürgergeld line.
- [x] Independent reviews passed P1–P2, C1–C5 and scoped X1. The camera reviewer also sampled 1,524 points in 12 sightline sweeps. This pass only changes object detail and rendering, so no change to walking, corner handling, gait, car logic or traffic lifecycle required a new P3–P7 review.

Evidence under local `output/` includes `final-november-node.log` (298 passing), `final-november-depth/report.json` (6 passing), `shed-{desktop,portrait,landscape}.json` (24 passing), `scale.log`, `nov-{exam,civic,traffic,mobile-encounter}.log` and `final-november-bench/report.json`. The full `november-city/report.json` run covered 51 checks per viewport plus city views. The desktop pass was repeated after the glass-name correction in `november-desktop/report.json`. The affected garden views were repeated on all three profiles after the barrel adjustment. Evidence covers the tested scenes, with Android emulated and audio muted. The physical-device and wider release checklist remains open.

## Street art, gardens and quiz feedback · 16 December 2026

**Local delivery** on `codex/amtliche-alltagskunst`, base `2c5830fb`, runtime `84d6f0f3`, verified fixture revision `c7e930fa`. Worktree at `C:/Users/cogpsy-vrlab/.codex/worktrees/amtliche-alltagskunst/GermanySimulator`. No remote change, merge, or deployment. The older primary directory has unavailable cloud placeholders and was left in place.

- [x] Audit the 108 local GLBs, contextual art and procedural props. Implement original street art, vehicle finishes, parked bodies, food and façade details. See [the illustrated audit](../assets/models/ALLTAGSKUNST.md) for all families and colour choices.
- [x] Cover allotments, police garden, JWD homes, survey houses, public grass verges, eastern bench and the closed park. Keep the hero visible behind the new geometry. Use the existing physics owner for 42 beds and ten sheds.
- [x] Keep the nine walk-up examiners, all 77 cards and the conversation guards. Add 15 [regional corrections](QUIZ-CHARACTER-DICTIONARY.md#walk-up-corrections) per region with English subtitles. These are currently captioned.
- [x] Review and repair canopy, lamp, towel and player fit, check garden collisions and test loaded and fallback occlusion. The isolated renderer fixtures now supply the same garden collection as production. Independent physics and camera review found no outstanding defect in the changed cases.

Evidence in local `output/` includes `final-node.log` (277), `depth-node.log` (19), `verified-city/report.json`, `verified-depth/report.json`, `verified-bench/report.json`, `scale.log`, `native.log`, `traffic.log`, `civic.log` and `mobile-check.log`. Prior exploratory logs describe earlier candidates or intentionally blocked GLBs. Desktop and Android emulation are distinct from device evidence. Physical Android, perceived audio quality and the full historical matrix of timed crowd and camera permutations remain unverified. Next release check is a handset pass on the same revision. Keep the wider release checklist below open.

# Full-game continuity and mission boards · 16 December 2026

This local update continues `ce988424` on `codex/three-administrative-days`.
Use the attached worktree listed below. No deployment or festival cut.
The earlier campaign report below remains the baseline for the world and
story. This pass changed task selection, bookkeeping, forms and the HUD.
There were no changes to world placement, movement, camera or animation,
so no fresh world reviewers were used for this pass.

## Playing and resuming a task

- Start at the root for Day 1. `/?geheim=nachbarn` starts the neighborhood
  chapter on Day 2. Read [Mission boards](./GAMEPLAY.md#mission-boards).
- **M** or **Liste** pauses city play on the current sheet. The JWD home
  door offers **Aushang lesen** without ending the day. **Akte** and
  **Verlauf** lead to the full records. Compact screens omit automatic
  reminder paper and audio. The counter remains visible.
- The checklist reads the same receipts that advance the case. Each morning
  retains the keys of unfinished tasks. Completing one crosses it off on
  today's list. Its check survives until tomorrow. Three street checks
  still require the office stamp. Inga's timed promise and the local parking
  survey never grant daily credit. Parking membership restores the main route.
- Losing the ticket before certification restores the admission task.
  **Zurückstellen** or Escape leaves an unfiled form, discards unsubmitted
  fields and preserves prior receipts. Revisiting A38 keeps the certificate
  and housing result. A stale cancellation cannot affect the replacement.
  Expired pavement orders no longer follow the player into later incidents.
  The deadline receipt and dismissal carry the same case reference.
- Case progress lasts for the run. Replay clears it. The pre-existing
  registration medal and parking survey have separate persistent storage.

## Checks for this update

Local evidence is under `output/three-days/`.

- `node --test --test-concurrency=5 --test-reporter=spec tests/*.test.mjs`
  passed 2,894 of 2,894 with zero skips (`full-game-final.log`). Two voice
  export checks in an earlier run rejected a mid-run change to the JWD
  door options. Both passed on the unchanged game in the final run.
- The focused suite passed 122 of 122 (`board-regression.log`). Twelve new
  tests in `tests/campaign-continuity.test.mjs` include 34 combinations
  of overnight breaks on one itinerary. Each reached the final desk with
  seven valid filings and the original housing choice.
- `node tools/playtest-three-days.mjs` passed with supplied interview and
  tour records. It deferred and reopened A38, used the JWD noticeboard,
  filed seven forms, inspected three sites, reached *Der gute Nachbar*
  and restarted with a clean case (`board-play.log`).
- Before adding the JWD door shortcut, the paired Chromium run used two
  contexts, manual WebRTC signaling over loopback, an early hang-up,
  simulated phone backgrounding and ten accepted replies. It played the
  tour stops, filed seven forms and reached *Vorläufig erfolgreich*
  (`board-paired.log`). The long runs used the S shortcut, muted playback,
  scripted placement and time advancement. A separate normal start passed
  both HUM-01 sheets, both briefings, the morning notice, the first list
  and movement after closing it (`humor.log`). The direct neighborhood
  link opened on the Day 2 sheet (`live.log`).
- Emulated touch exercised the file, the parking survey through membership,
  two missed evenings, 13 duties on the final sheet and the deadline ending
  *Der ewige Antragsteller* (`touch.log`). Checked visible labels with
  Pretext 0.0.9 from 320×568 to 1920×1080, including landscape, enlarged
  spacing and 200% CSS zoom at 960×640. No horizontal overflow was observed.
  Long documents scroll vertically. See `board-final/` for captures.

Physical phone pairing via QR, real device backgrounding, listening for
subtitle sync and an unaided first-time playthrough remain release checks.
A PC loopback preview cannot serve a separate handset. No external service
was published. The earlier six-ending browser matrix is recorded below.

# Three administrative days · 16 December 2026

**Local implementation** on `codex/three-administrative-days`, frozen at
`d7756d0d` over `2c5830fb` in the attached worktree
`C:/Users/cogpsy-vrlab/.codex/worktrees/three-administrative-days/GermanySimulator`.
The original checkout and other work in progress are untouched. No push,
deployment, external submission, shorter festival cut or release approval.
Keep the broader release checklist open.

Read [the campaign rules](./GAMEPLAY.md#three-administrative-days),
[the interview contract](./BUERGERAMT.md#anmeldung-interrogation-and-completion) and [the subtitle inventory](./CAMPAIGN-CAPTIONS.md).
The full game and direct chapter share the existing office. The campaign
retains German controls and decisions, the humor certification and the
explorable wait. Its case history lasts one run. The added decisions use
printed documents. The applicant's defense appears in the selected caption
language alongside the final ring.

## Verification on the frozen code

Evidence stays local under `output/three-days/`. The repeatable city check
is `node tools/playtest-three-days.mjs`. Its interview and completed tour
records are fixtures. The additional browser runs below played the live tour
stops, including the three-island round on the cooperative route.

- **PASS** · `node --test --test-concurrency=5 --test-reporter=spec tests/*.test.mjs`
  passed 2,882 of 2,882 with zero skips (`release.log`). Coverage includes
  all 104 authored reply edges, corrections, pending calls, ejection,
  duplicate filings, rollover, interrupted tours, a linked police appeal,
  completed versus aborted pickups and mutually exclusive endings.
  Both voice catalogue check commands passed. The audit covers 2,055
  placements and 1,450 distinct source strings. Private profiles and
  perceptual sync remain unverified.
- **PASS** · Two independent Chromium contexts exchanged real WebRTC data
  over loopback. Manual signaling, simulated phone backgrounding, stepped
  queue and walking inputs, skipped cinematics and muted playback apply.
  Answer then hang up returned to presence without silencing the phone.
  Hiding the phone permitted progress. Ten accepted replies led to A38
  and direct replay (`pair.log`). The separate full run retained the hang-up
  and allocated the home before A38 (`clean.log`).
- **PASS** · Six scripted Chromium runs reached the expected verdicts. Travel
  was positioned, time advanced at closing and dialogue advanced in script.
  The runs used the existing S shortcut for HUM-01. Only `clean` used the
  paired interview. The others supplied registration. Each used the actual
  home, neighbor decisions, filings and inspections. None used §-Macht.

| Log | Observed cause and effect |
|---|---|
| `clean.log` | Paired interview, seven forms and admission led to *Vorläufig erfolgreich*. |
| `help.log` | Disputed housing, plant protection, unsigned sheet, Hartmut's game, Inga's swap fulfilled and admission led to *Der gute Nachbar*. |
| `report.log` | Naming Frau Schwabingen and cancelling her appointment late on Day 3 led to *Der perfekte Deutsche*. |
| `object.log` | Submitting the documented contradiction led to *Der Staatsfeind*. |
| `leave.log` | Leaving the decision unsigned led to *Der Mensch*. |
| `deadline.log` | Closing after six forms and before DE-1A led to *Der ewige Antragsteller*. |

## Visual and performance checks

- **PASS** · The desk fitted 320×568, 390×844, 844×390 and 960×640,
  including 200% CSS zoom at 960×640, with the locked Pretext build and
  no internal vertical overflow (`city/layout.json`). The office captures
  include overlapping speech, a call note and the first stamp.
- **PASS** · The cooperative route also reached *Der gute Nachbar* at
  320×568, 390×844 and 844×390 using emulated touch taps for the decisions,
  supplied registration and scripted travel (`mobile-*.log`).
- **PASS** · A separate detour took Dietmar's parking survey to A0. Returning
  to the city restored the Bürgeramt waypoint. Triggering an arrest at
  three stars before registration led to a locked neighbor lecture. After
  the reading interval the case still needed its ticket and had no home
  or introductions (`detour.log`).
- **PASS** · Reviewed sunrise, daytime, sunset and night at a fixed position.
  A separate QA experiment shifted the desk and distorted the applicant.
  The misaligned glass and changed expression weakened the scene. The
  effect stays out of the game. No blind-player result is claimed.
- **PASS** · `object-hardware/report.json` recorded 51 geometry checks per
  desktop and emulated Android portrait and landscape profile. The earlier
  software renderer timed out on the AKW view. The D3D11 run passed.
  `depth/report.json` passed all six depth scenarios.
- Two six-second samples per revision at the same city start, 960×640,
  Intel Iris Xe, Chromium D3D11, gave 350 and 353 sync calls on the base,
  352 and 353 on the candidate. The 95th percentile between calls was
  21.8–22.0 ms on the base and 21.4–21.7 ms on the candidate
  (`timing-game.json`). These figures describe a stationary desktop view.

## Independent reviews

The independent physics reviewer found **PASS** for the affected P1–P4
island and tour checks and the P6–P7 boarding receipt. Fresh sampling at
intervals of one world unit or less stayed on clear paving. Actor separation
was at least 50 units against 29 required. At 30 Hz, 60 Hz and 100 ms steps,
each completed boarding produced exactly one receipt. All 55 focused tests
passed. P5 was outside scope because gait is unchanged. The rendered X1
evidence covers scripted traversal. Continuous unassisted walking and a
rendered boarding sequence remain unverified.

The independent camera reviewer found **PASS** for C1–C4, C5 at the desk
and X1 for the supplied profiles. Fresh probes at 60, 30 and 10 Hz confirmed
that two night blockers faded, siblings and native glass stayed clear and
the original states returned within a second. All 30 focused tests passed.
At 320 CSS pixels the physical sign is cropped, and 2× text hides some
props. The face, phone cue and choices stay visible. A forced portrait load
failure and a full city scale comparison were outside the rendered checks.

**Next checks** · No physical phones were attached. Repeat QR pairing,
screen lock, backgrounding, reconnection and overlapping audio on Android
and iPhone with a desktop host. Listen for line timing and intelligibility.
Observe first-time players on an unassisted run, especially correction
feedback, the long wait and recognition at the final counter. The scripted
runs establish event order. They do not measure natural travel time or
player understanding.

## Archived combined candidate — 19 October 2026

## Klein-Korinthen and the garden promenade — 16 December 2026

The [optional survey](GAMEPLAY.md#klein-korinthen-parking-survey) in
`82949479` and `43aec292` builds on the living lawns in `1b172094`.
The 10,960 × 7,640 city keeps the garden exit fixed. The clubhouse and
Frau Schwabingen’s notice sit 360 units farther down the new promenade
to keep all three neighbors visible from home. Her animated poses retain
their original painted art. The four club residents use registered city
paint. The survey uses the main camera, speaker and objective systems.

The independent physics review on `43aec292` reached all 17 targets
on pavement and covered 41 solids and 24 crossing trials. The camera
review verified the garden views, sign fades, seven residential doors
and 30 projected ruler positions. On shallow touch screens the camera
eases up above the controls. The mission fax yields to active survey
prompts. The 844 × 390, 390 × 844 and 320 × 640 touch checks found no
prompt overflow. The moving mission pointer can pass over part of the
poster slogan at A0 in portrait. The face and distance remain visible.

All 2,845 Node checks passed. Silent Chromium runs on desktop and in
Android portrait and landscape emulation walked from home, interrupted
a measurement, counted ten cars, filed five reports including BAR VK 1,
collected one Germanness point, walked home and retained membership on
reload. One benchmark concurrent with the Node suite sampled no opening
frames. All six isolated cold starts passed the unchanged seed 42 checks,
accepted nine movements each and transferred at most 16,456,540 bytes.
No physical Android device was attached. No perceptual listening was done.

The local evidence is in `output/parking-survey/` in the
`GermanySimulator-parking-survey` worktree. The tested changes on
`codex/parking-survey-city` are ready to fast-forward `origin/main`
from `1b172094`. Verify the root and `3d.html` after Pages deploys and
keep the receipt with the task.

## Denkmal portrait busts — 16 December 2026

Local revision `77949c11` on `codex/denkmal-sculptures` follows `1b172094`.
The [portrait record](../assets/models/denkmal/PROVENANCE.md) lists the eight
photographic references, modeling decisions and rebuild steps. The GLBs total
2,345,600 bytes. The local archive listening guide and recordings stay outside
the game and the published asset tree. No speech synthesis is involved.

The 13 focused Node tests passed. Physics and camera reviews passed on the same
revision. Silent Chromium checks covered all eight portraits on desktop, both
entry pages, keyboard and touch plaque access, resizing, Android portrait and
landscape emulation, and forced photo fallback with reduced motion. The startup
queue requested no busts before approach. Each of six cold browser runs accepted
nine movement inputs. All 51 object checks passed on each of three profiles.
The package built 31 level pages plus aliases and preserved all eight GLBs.
A desktop player placed 380 units south walked to the monument and opened the
matching plaque in that package. See local `output/denkmal` and
`output/object-consistency/report.json`.

This check used controlled placement and Android emulation. Physical Android,
the full mission chain and perceptual listening remain untested. No deployment
was performed for this revision. Next, check portrait detail on an Android
device when available. Keep archival recordings separate pending reuse rights.

## Living lawns and Rasenmord witnesses — 16 December 2026

Scoped successor to `2c5830fb` on `codex/living-grass`. See [city rules](GAMEPLAY.md#systems)
and [Rasenwache](AUDIO-TEXT-LIBRARY.md#rasenwache). The player’s first step on
green turf starts the blight. Edge-connected tufts carry it to the rest of the
lawn. A nearby walker can approach within their pavement and call out. The
existing public-lawn timers continue to own police escalation. No new art or
recorded speech assets are required.

The initial physics review found that an approaching walker could turn in place
at a bollard. `5b169172` routes that walker through the existing checked detour.
The 602 focused Node checks pass, including six new obstacle cases. The camera
and physics reviews use the same frozen revision. The prior rendering revision
passed 51 object checks per profile and all six cold startup and input benchmarks
on desktop and Android emulation. The new grass increases visible geometry.
All nine measured inputs per run registered and startup stayed below 16.44 MB.

Silent Chromium playtests on the revised movement cover desktop, Android
portrait and landscape emulation and reduced motion. A leftward crossing of
the Finanzamt lawn killed all 4,560 blades there. Other plots stayed green.
Two witnesses approached and delivered separate calls. Pause stopped the crowd
and the spread. Retracing the dead lawn did not raise the tally. The packaged
site produced 31 routes plus aliases and showed the English call on
desktop and both emulated phone orientations. See local `output/grass-playtest.md`, `output/review`
and `output/packaged`. Physical Android, perceptual listening and the full
mission chain were not run.

The HUD-only follow-up `b22b01b4` fits the active notice beside the guide on
short screens. The HUD fixture puts a real rule speaker in range and checks
the rendered guide bounds instead of its empty CSS anchor. All 51 browser
cases pass across five sizes, including the witness and lawn notice together.
The revised package repeated the three crossings and pauses above.

At handoff, the three local changesets are ready for a fast-forward from
`origin/main` at `2c5830fb`. The next check is the Pages deployment and its
root and compatibility URLs. Keep the publication receipt in the task report.

## City sprite perspective — 16 December 2026

The local `codex/sprite-camera-facing` branch builds on the conversation camera
at `a587d00c`. The original primary checkout has unreadable cloud placeholders.
The attached worktree uses GermanySimulator-offline. Runtime `f1c05d92` and
test correction `30314d3c` implement the
[camera perspective rule](./OBJECT-CONSISTENCY.md#painted-sprite-depth-protocol).
Both independent reviewers passed the scoped change. No push, merge or deployment.

The full Node run passed 2,833 of 2,835 checks. Two assertions expected the old
shared camera rotation. The affected rerun passed all 153 after correcting those
assertions. The 31-route build passed six WebGL depth scenarios. Full object
checks passed for desktop and both emulated Android orientations, including
51 geometry checks per profile and loaded and fallback buildings.

See ignored `output/facing/results.md` and `comparison.png`. Across three runs
per build and layout, median browser frame intervals were 16.3 ms desktop,
16.6 ms portrait and 16.7 ms landscape for the new build. The 315 sampled
sideways movement frames held the viewing angle at or below 45°. These seeded
neighbor views used Chromium on Intel Iris Xe. Physical Android and the full
natural mission chain remain open. Next, check lateral movement near a crowd,
wall occlusion and conversation zoom on a physical phone.

## Street conversation camera — 16 December 2026

Follow-up `82d92e5b` on the same local branch slows both directions and keeps
the current velocity when a conversation changes. The focused run passed 59
tests, including interruption, rotation, delayed frames and 30/60/120 fps.
The rebuilt site passed the three geometry profiles and six depth scenarios.
See `output/zoom/smooth*` for updated traces and `heiko-smooth-camera.mp4`
for the silent gameplay preview. All three screen profiles returned to 1×.
Reduced motion stayed at 1×. Physical Android remains open.

The original city camera change was committed locally on `codex/street-conversation-zoom`
at `1de1d9e5`, based on GermanySimulator main `2c5830fb`. The branch uses the
street-conversation-zoom worktree linked to GermanySimulator-offline because
the old primary checkout was unreadable. The runtime tree was clean after the
commit. No push, merge or deployment was performed for this task.

All 2,832 Node tests passed. The site build produced 31 routes. Both independent
reviews found no blocking issue. Ignored `output/zoom/` contains the timed
Heiko and two-line pedestrian captures (`run-*`), the manual versus ambient
adviser and resize check (`manual.log`), and the object and sprite-depth reports
(51 checks per viewport and six browser cases respectively). The silent Chromium
checks used seeded positions, desktop and emulated Android portrait/landscape.
Reduced motion retained the wide view. The complete timed world matrix and
physical device coverage remain open. Next, check a face-to-face conversation
and return to walking on physical Android when a device is available.

## Painted sprite depth release — 29 October 2026

This scoped successor starts from published cursor main `5215712e` in
`C:/Users/cogpsy-vrlab/.codex/worktrees/sprite-depth-release-2026-10-29/GermanySimulator`.
It ports only the requested sprite-depth repair from the older primary candidate;
the primary checkout and its held feature work remain preserved. The current
published renderer, speech material cloning, native adult figures, cursor, static
architecture and query/hash-preserving `3d.html` redirect remain authoritative.

The maintained protocol is [Painted sprite depth](./OBJECT-CONSISTENCY.md#painted-sprite-depth-protocol).
Camera-facing city atlases, procedural fallback paint and neighbor handovers use
an upright depth plane through the simulation sole while retaining their visual
geometry, UVs, mouth shaders and feet. Refit geometry and private speech materials
receive the same policy. Native upright street/police paint and articulated bodies
keep their existing geometry. Solid office paint and props write alpha-rejected
depth inside the existing room/pass ownership; Spark ownership is unchanged.

Fresh evidence belongs in this worktree's ignored `output/sprite-depth-release/`.
Candidate 2 freezes 19 source/contract paths; both independent specialists rebind
to these hashes. The procedural fallback regression fails before repair and passes
after it, using the actual source paint and production transform. Isolated VM tests
now bind the real helper. The city fixture's stale police height changes from
1.56 to the already-published 2.33 m with its original tolerance; it also supplies
the missing empty city-asset fixture. Its original software-rendered fade timeout
is retained. The subsequent headless hardware-rendered city run passes all three
profiles, including 51 geometry/pixel checks per profile, loaded/fallback fades,
negative obstruction cases, and root/compatibility route consistency.

Actual office encounters pass desktop, Android portrait and landscape emulation:
eight fever/release states per profile, room depth, effect/alpha coverage, crossing
person order, action-clock pause and close/cleanup. Both browser fixtures use
controlled diagnostic placement; they do not establish the natural mission route.
Physical Android, perceptual audio and the complete timed movement matrix are
NOT RUN. No simulation, collision, gait, assets or audio sources change.

Acceptance: all 2,786 Node tests in 310 files pass (concurrency 2; no skips),
the rebuilt-site GPU suite passes six cases/111 pixel assertions, and the two
independent scoped Physics/Camera reviews pass on the same 19 hashes. Workflow
static validation and its ten Python unit tests pass. The site builder emits 31
direct routes plus aliases. One cold baseline/candidate performance pair per
desktop/portrait viewport passes existing startup/input gates: the candidate adds
3,598 bytes at startup, stays below 18 MB, accepts nine measured inputs per view
and logs no browser errors. Concurrent CPU work and asynchronous asset scheduling
prevent attributing timing differences to the shader; this is lab evidence.

Pages retains the published cursor gate and adds focused CPU and actual
Gaussian-body/sprite GPU depth gates. The integrator publishes this validated
successor to main under the standing release policy, then verifies deployment and
both root/compatibility entries; exact commit/deployment receipts stay with the
ignored task evidence and the release response.

## Prussian hand cursor release — 29 October 2026

This scoped successor starts from published `99a5f0ce` in the isolated
`C:/Users/cogpsy-vrlab/.codex/worktrees/prussian-cursor-release/GermanySimulator`
checkout. It reuses the original 23 October cursor artwork and native 48/56 px
exports, with prompt and hashes under `assets/cursors/`. Only the canonical
`index.html` needs a stylesheet link; `3d.html` remains its query/hash-preserving
compatibility redirect. No held primary runtime, game simulation, world geometry,
camera, audio, text layout or input owner is copied or changed. Physics/Camera
reviews are omitted for this unrelated screen-space native cursor scope.

The primary authoring checkout's missing config/HEAD and corrupt refs are preserved.
Clean, shallow upstream metadata and a separate release worktree recover source
authority for this candidate without repairing that shared checkout. The native
worktree tool could not use the recovered metadata outside the listed workspace,
so the Git fallback is used explicitly; app attachment is unavailable for it.
Fresh evidence is under this checkout's ignored `output/interaction-cursor-release/`:
19 focused Node checks pass; the site builder emits 31 direct pages plus aliases;
the built-site cursor suite passes all 33 checks across desktop, Android portrait/
landscape emulation, reduced motion and forced system colors. Real Start and
file-button actions, the compatibility redirect, transparent image decoding,
fingertip hotspot, failure fallback and no touch/system-color art downloads pass.
Source/export hashes match. Menu/city captures use a clearly documented QA-only
image because browser screenshots omit the OS cursor. Questionnaire/welcome skips
stage the city check and do not establish natural mission flow.

Three cold hardware benchmark runs per desktop/portrait profile pass the existing
startup, title cadence, drawing-buffer, input and console gates both before and
after the cursor link. All runs accept nine inputs and have no page errors.
Desktop startup is 16,502,472 -> 16,512,934 bytes; portrait is 16,126,694 ->
16,127,509 bytes. Chrome 156.0.8078.49 / Intel Iris Xe, DPR 2, seed 38, local HTTP.
Host timing is noisy: median desktop input p95 is 430.1/296.9 ms and portrait
129.4/170.1 ms; sync-interval p95 is 264.5/135.2 ms and 133.1/56.3 ms respectively.
These measurements establish neither a causal speedup nor physical-device frame
performance. Physical Android and GPU/displayed-frame timing remain NOT RUN.

The reviewed scoped candidate is ready for the normal fast-forward push to
origin/main. Refresh upstream before pushing so other validated successors are
preserved. Pages CI now runs the maintained cursor suite on the built artifact;
after deployment verify the live root, both PNG hashes and `3d.html` redirect.

## Merz audio update — 20 October 2026

Integrator-owned scoped successor from published `4362d88`: six supplied MP3s
integrated in `codex/merz-audio-clips`, five new lines plus the stable Spinner
replacement, 16 Merz lines total. Exact German/English catalogue ownership,
normalized encoded hashes/ASR and eight monologue cue intervals are pinned in
`assets/voices/merz/manifest.json`. German source cues now follow the same audio
clock as English cues. Script query versions invalidate the changed catalogue
and runtime; the existing hash query also invalidates the replaced MP3.

Full Node suite, curator and post-version focused checks PASS. Isolated silent
desktop/Android-emulated Chromium played all six files to native completion;
desktop's 40.2-second monologue ran at normal speed, with mid-line caption and
live language checks. Short cases used accelerated native playback. Both profiles
passed direct dialogue, voice-off, missing-file exact-caption fallback and zero
startup Merz requests; inspected desktop/mobile DE/EN captions remain readable.
Evidence is under the attached `merz-audio-clips` worktree's ignored
`output/merz-audio/` (`browser-report.json`, `fallback-report.json`, normalized
source/ASR receipts and screenshots). Early fixture failures retain their scope:
the route initially missed the game's query string, then expected an actor field
absent from featured barks; production code was unaffected by those fixture fixes.
Physics/Camera reviews are omitted because this change affects speech assets,
catalogue data and caption timing only, without world/geometry/animation changes.
Perceptual listening and physical-device checks remain NOT RUN. The wider game's
deferred scope remains unchanged. Publication: validated scoped successor ready
for normal push to `origin/main`, followed by Pages and root/compatibility checks.

## Prior combined release context

George requested integration and publication of all completed pending development,
with actual browser verification. The integration checkout is
`C:/Users/cogpsy-vrlab/.codex/worktrees/neighbor-dialogue-release/GermanySimulator`.
The integrator owns acceptance and publication through origin/main; workers do not publish.

The combined candidate includes the pending pedestrian/paving/mouth work,
station access and optional painted ground projection, office/quiz authoring support,
neighbor focus and dialogue tickets, and the completed selected-profile neighbor
voice pack. All **110 active-neighbor lines** resolve to owned recordings:
Heiko 36, Inga 34, Frau Schwabingen 33 and Hartmut 7. Ede remains archived.
Heiko retains the approved professor profile; the final two German sources and
subtitles use “Ich sage es” and “ich habe”. Prior rejected takes remain private.

Current evidence under the primary checkout's ignored `output/`:

- `publication-all-2026-10-19/all-node-tests.json`: **2161/2161** Node checks
  pass across 206 files, with no failures or skipped checks.
- `publication-all-2026-10-19/browser-110-decode.json`: an actual isolated,
  silent browser fetched and decoded all 110 neighbor MP3s with matching hashes,
  selected profiles and durations; zero recorded errors, police and wanted level.
- The same browser run started all four speakers. Heiko redraw/language changes
  retained one ticket and media clock; natural audio completion cleared his
  caption. Inga and Schwabingen ended once; Hartmut was intentionally cancelled.
- `voice-completion-2026-10-18/integrity/fuller-form-final36-byte-review.json`:
  independent final voice byte review passes. The curator and 110-source default
  coverage check also pass; no model processes remain.

The rendered Irmgard sample covers 17 seconds, 67 observations and all 16 painted
frames. Camera acceptance is limited to the inspected frames. Responsive caption frames pass at 390x844, 844x390 and 320x640 CSS viewports.
The forced final-counter diagnostic resumes on a simulated hidden-phone receipt,
awards 10/10, enables A38 collection and reaches the completed result after form submission. This does not establish the
full natural mission/restart matrix, physical Android behavior, perceptual audio
quality or whole-game animation/performance acceptance. 3D pose accuracy remains
user-deferred. Keep these limits in the release report.

Publication procedure: review the coherent combined diff, commit and push through
the single integrator, then verify the deployed root,
`3d.html` and affected direct routes. Keep private references, model files,
rejected takes and generated evidence outside the published tree. The current
catalog and owning manifests define asset identity; older counts below describe
their original checkpoints.

## Historical handoff — 18 October 2026

Read the opening of the standalone [detailed TXT](./PROJECT-HANDOFF-DETAILED.txt).
It supplies current source pins, remaining tasks, exact script/tool paths,
verification criteria, nested skills, ownership and the complete mission/cast
manual. Historical cards remain clearly subordinate to that opening.

The handoff is complete; the game remains unfinished. Canonical integration is
`C:/Users/cogpsy-vrlab/.codex/worktrees/canonical-game-entry/GermanySimulator`.
Preserve local game `f653775e` and newer neighbor/paving/mouth work. Never copy
runtime from the dirty primary or older street worktree over canonical files.

The neighbor owner finished its local checkpoint. Street/voice source **V6** is
also handed off separately. Both need remaining integrated acceptance. The latest
P3 attempt stopped on a welcome-button browser-control error before staging or
movement; minus was not run. V2/V3 admissions are consumed and cannot be replayed.
Owned tab/server are retired and viewport reset. Chrome remains untouched.

The native accessibility control proposal passes **17 unit checks**, but is
uninstalled and untested in a native browser. The next bounded implementation is
its independent UI-fixture check and new successor integration/source review,
before any fresh, properly admitted game capture. No replacement game renderer
or browser framework is needed.

Remaining: actual walking/crowd/painted-art acceptance; natural mission and all
33 restart routes; missing character assets and recordings; desktop/mobile,
physical-device, audio and performance coverage; reconciliation and validated
publication. **3D pose accuracy remains deferred. Runtime publication HOLD.**

This documentation-only closeout does not accept or release held runtime.
Private ignored evidence under `output/` needs separate authorized recovery on
another PC; Git does not contain it. See the TXT for every exact resume route.
