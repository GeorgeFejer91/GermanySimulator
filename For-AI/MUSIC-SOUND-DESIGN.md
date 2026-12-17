# Music and sound design for the canonical game

This protocol defines the shared beat interface and evidence for music and nonverbal sound in the static game. Use `$music-sound-effects` for reusable FOSS production methods. [`GAMEPLAY.md`](./GAMEPLAY.md) and [`BUERGERAMT.md`](./BUERGERAMT.md) own the current cue, state, mix, and numeric policies; their controllers commit game events. Sound never creates a second mission state, backend service, or scheduler.

The reusable skill is pinned to [`GeorgeFejer91/music-sound-effects-skill`, commit `e6afde61c713aa0524f4a344ef289e1fc0c2159e`](https://github.com/GeorgeFejer91/music-sound-effects-skill/tree/e6afde61c713aa0524f4a344ef289e1fc0c2159e/skills/music-sound-effects) (private). Install that package directory as `$CODEX_HOME/skills/music-sound-effects` and read its `SKILL.md` plus only the relevant reference before use. The current personal installation is `C:\Users\cogpsy-vrlab\.codex\skills\music-sound-effects`. To update it, validate a new source revision first, then update the installation and this pin together. External ChatDev cannot read the personal installation; use the compact project contract and stage prompt described below.

## Bürgeramt encounter sound

Eleven fever spaces begin from an E-owned character/counter exchange. The
Aktenkurier's existing omen approaches automatically once per visit and retains
its separate score and official recording. There is no additional E dialogue
for him. Scene completion uses speech receipts and the gradual visual release;
no return button is required.
Their nonverbal three-oscillator beds share the existing office effects bus;
a separate register per identity sets their colour. The same office clock and
speech receipts control entry, foreground ducking, pause, gradual release and
cleanup. Sources have a 45 s maximum lifetime even if scene updates stop. Hidden
pages and paused speech mute the bed; EFFEKTE and STIMMEN retain their existing
roles. There is no new playlist, RAF, timer loop or audio service. Horst's accepted
omen score and official recording remain intact.

New user-approved default cloned speech uses each saved fever reference and a quiet, fixed
pitch-shifted undertone mixed beneath the clean words. This processing is offline,
with a separately rechecked encoded loudness and independent transcript; it is
not a live voice filter on browser speech. The explicit use approval and unverified perceptual listening are recorded
separately in `VOICE-SYNTH-PROTOCOL.md`.

## Start with the beat

For the final answered Bürgeramt phone turn, accepted current-call cue 3 owns
the existing prepared name PCM followed by the complete fixed demand. Its single
start/end receipt and attempt guards retain subtitle ownership and the original
cut-in choreography. The [voice protocol](./VOICE-SYNTH-PROTOCOL.md#browser-local-kripo-greeting-names-2026-10-13)
owns prefix admission and fallback. Call ending stops static and speech, keeps
the ending smartphone chrome visible through the existing clunk/tone, then hides
it on native completion or its bounded fallback before reporting `call-ended`.
No new recording, sound bus, scheduler or production voice is required.

State the player action, story purpose, emotional turn, and desired silence before choosing a timbre or tool. Keep four decisions distinct: **brief** (intent and constraints), **source** (licensed recording, synthesis patch, or score sketch), **render** (reviewed asset or browser synthesis), and **playback** (the runtime event that starts and stops it). Prefer the game's existing Web Audio paths. Strudel can sketch a pattern and SuperCollider can render an offline source when useful; neither is a runtime dependency. No paid API, model, or DAW is required. Only accepted, licensed and attributed renders enter `assets/`; existing source/provenance rules remain in [`ASSET-POLICY.md`](./ASSET-POLICY.md).

For each changed beat, the integrator records one compact beat card shared by content, storyboard/animation, gameplay, soundscape/mix, phone/voice and QA. It identifies:

- Stable beat and cue IDs, candidate revision, purpose, trigger and guard; the controller event or state transition that commits it, with attempt/episode ID or revision owner so stale and duplicate events are rejected.
- Exact spoken and visible text owner where applicable, and whether the cue is nonverbal; actor action, emotional arc, player control and mission outcome.
- Simulation clock for movement/queue state, monotonic peer clock for phone targets and receipts, Web Audio clock for scheduled sound, and observed Web Speech events for voice. State which clock can pause and how timestamps cross domains; never infer sample-accurate speech from a browser event.
- Priority, bus, ducking and overlap relative to dialogue, music and phone; bounded level, pitch/rate, distance, duration and cooldown/retrigger parameters. A pause or dramatic silence is an explicit outcome.
- Start/done receipts where another actor waits, maximum wait and fallback, interruption/cancellation on exit, replay, lost connection or changed attempt, and the single existing scheduler or broker that owns playback.

The card is an interface for the current change, not a second catalog or required new runtime schema. The integrator supplies its **actual beat ID, candidate revision, and compact contract** to every affected external ChatDev stage in that stage's invocation prompt or a tool-readable handoff. A reference to this protocol alone does not supply those values. Keep exact dialogue and recorded-speech bindings in [`AUDIO-TEXT-LIBRARY.md`](./AUDIO-TEXT-LIBRARY.md) and its JS authority; preserve visible-text lockstep. Integrate cue parameters into the owning code and document lasting behavior in its current subject document. Do not ship draft recordings, sketches, source models, or session reports.

When speech drives the score, hand off its authored rate/pitch, semantic word or phrase anchors, and stress/cadence contour with the exact line. Use observed speech start, boundaries, pauses and end for timing; distinguish those receipts from an estimated readable fallback. Browser voice pitch/rate requests do not expose a live pitch trace or a guaranteed acoustic contour. For accepted recorded speech, use its playback clock and measured phrase/prosody metadata instead. Keep dialogue intelligible, define what the music holds during a pause or missing receipt, and let the existing speech completion and cancellation guards own the payoff. Document the actual rig in the episode's beat card.

When a visual transformation and a score are one dramatic process, define their shared control signal before rendering audio. The existing controller owns proximity/progress, pressure, pulse phase, semantic accents and release. Both sound and animation project those values; avoid a baked riser or an unrelated animation beat that can reach its climax early. Author stationary compatible layers, then let committed motion and speech shape their density, spectral aggression and envelopes. Reduced motion removes visual cycling without disabling the score. A withheld payoff is explicit: build expectation, hold for the owning event, and cut to the ordinary scene without an impact or resolving chord.

## Welcome fax feed (`welcome-fax-feed`, 2026-10-15)

`openHumorWelcome` commits one existing `playFaxTransition` cue alongside the initial paper reveal. The HUD owns its single cancellable handle; repeated measurement does not retrigger it, and page two does not start another feed. The welcome uses the same 4.09-second `assets/fax-machine-paper-feed.mp3` recording as HUM-01. It replaces a still-running form feed, may outlast the 1.1-second paper travel and stops on page advance. Failed fetch or decode uses the 1.08-second synthesized feed. Ordinary mission reminders retain their synchronized synthetic cue. Effects share the established ducking/master graph beneath the unchanged narrator. Reduced motion removes visual travel while retaining the cue; voice-off also retains this nonverbal effect. Continue/E, replacement, hidden-page and pagehide cleanup stop the cue without advancing a mission or waiting for audio. The housing uses one 51,346-byte WebP and no extra render loop. Native muted source/cancellation evidence and deterministic ownership checks are distinct from listening and physical-device evidence.

## Bürgeramt example and boundary

The `amt-queue-call` beat belongs to the episode's committed board update, not
the render loop or phone receipt. Its quiet double beep follows only a committed new code at a free Schalter. Occupied rows retain their protected 30-scene-second calls, so skipped replacements, ticket registration and rendering stay silent. Knick's exact
recorded “Nächste bitte!” has a random 35–75 second quiet cooldown and consumes
the same ambient turn and background voice level as other remarks. Paper,
stamping, copier and phone textures share the shuffled turn bag. The latest
pending call yields to current speech;
existing attempt/media receipts own cancellation and captions. Timing, mute
controls, bounded resources and the exact source live in `BUERGERAMT.md`.

The ordinary office has no continuous background music. The Aktenkurier's approach is a bounded, encounter-only exception: distorted low brass, beating bass and abrasive inharmonic metal build a Kafka-like threat that never pays off. `BuergeramtLevel.omen.life` supplies the shared distance/depth, pressure and accelerating pulse for audio, the frontal Gaussian relief and the contracting dark tunnel. Speech receipts contour their peak; completion owns the final 3.4-second glare, then the shared reverse sequence drains sound, settles deformation, flattens Gaussian depth and then restores paint before a planted turn and silent slow retreat. The room returns afterward, without a resolving chord or attack. Keep the queue pause and exit/replay cancellation. The office and phone retain separate audio contexts; the desk owns the committed pre-ring cue while the phone owns its ring and speech receipts. [`BUERGERAMT.md`](./BUERGERAMT.md) owns the cue sequence, buses, mix and numeric settings, and [`PHONE-CALL-TIMING-RESEARCH.md`](./PHONE-CALL-TIMING-RESEARCH.md) owns the measured phone timing limits. The official recording also drives Gaussian lip/jaw articulation from native media time and an offline phonetic/energy track; word receipts continue to own the score contour. Pause freezes both clocks, and completion closes the mouth before the threatening stare. Keep phonetic estimates separate from exact text/audio ownership; the articulation contract and fallback are in `BUERGERAMT.md`.

The existing city soundtrack remains governed by its music toggle, foreground audio broker, and `GAMEPLAY.md`; an office cue must not silently change city music policy or voice priority. The static controller owns state and committed events; renderer and audio projection follow that state. A new audio requirement does not justify a service, asset pipeline, or parallel scheduler.

## Review evidence

### Neighborhood walk-and-talk (`jwd-neighbor-exact-dialogue`)

E/touch contact after registration and the home visit commits one current
resident conversation; the existing visitor route can also produce contact
within range. `game.js` owns its revision and final acknowledgement. The named
resident owns its exact German `jwdCopy` lines and paired English subtitles;
the cast owns the three stable voice IDs. Critical dialogue priority uses the
existing foreground speech bus, queue, ducking and cancellation guards.
There is no new music or scheduler. Physical travel uses simulation displacement;
planted entry has a nominal 0.69-second duration plus terminal-frame display and can be preempted by observed speech
start. Recorded Web Audio time owns speech/subtitles and measured mouth energy;
observed synthesis start owns the estimated browser mouth clock. Caption-only
fallback never supplies an audible receipt. Pause freezes the owned pose.
Completion closes the mouth and leaves a listener until E/touch advances; only
the current final acknowledgement credits an introduction. Replaced/duplicate
completion, cancellation or late decoding cannot recover ownership. Return
travel preempts the brief planted release. Every dialogue line and media source
uses the existing bounded speech lifecycle; leaving/restarting clears it.
Use authorization, automated word/level checks, muted browser timing, physical
device results and perceptual listening remain distinct evidence.

### Jobcenter overlord (`jobcenter-overlord`, 2026-10-13)

Door interaction owns one visit; distance at or below 13 metres commits its single speech start. The user-supplied GS Evil recording is processed offline by `tools/build-jobcenter-audio.py`: minus four semitones, a quiet low octave, short reflections and restrained compression. The final mono MP3 is 26.783 seconds, −18.01 LUFS and −2.88 dBTP. Independent ASR retained the exact authored words after compound normalization; this is transcript evidence, not perceptual approval. Its 40 Hz final-encoded energy and attack tracks use bytes divided by 255 at runtime. Native media time drives the flame, while the scene clock owns free movement and proximity growth. Media `ended` owns the shared reverse transition, without a guessed playback timer. Speech and rumble stop before the pull captures the current colour/depth frame. The room and its flame/tunnel remain frozen until the portal boundary disposes the indoor scene and restores the city; the shared rebuild then releases movement. This visual continuation does not hold or restart the recording. The final command drives the smoothed heat rise described in `GAMEPLAY.md`. Missing/disabled/stalled audio retains a bounded caption-only fallback, and every callback is visit-owned. City music and other speech stop on entry and resume their ordinary policies after exit; no new audio context or continuous sound bed is added. Listening and physical-device results remain separately recorded.

The overlord's committed recorded-speech playback owns a low cave rumble through
its existing AudioContext and effects output. `jobcenter-rumble.js` renders one
seeded, 192,000-byte mono loop with 44/67 Hz body and upper bass harmonics; one
low-pass filter and gain follow the same media playhead. The final encoded MP3's
260–3000 Hz, 10 ms RMS analysis found pause intervals at 7.22–8.38,
10.99–12.12, 14.79–15.49 and 24.08–24.32 seconds. Its independent German ASR
retains the whole dismissal from a 24.30-second crop but loses the first word
from a 24.50-second crop, so the last rise precedes the phrase near 24.32.
`overlord.json` owns those pause/dismissal cues; rumble reaches its strongest
level in the last gap, stays below 0.08 of its normalized control under the
final words, and briefly swells after speech falls quiet. The existing scene
creates the source only while the recorded speech plays, stops it on pause,
hidden/blur, failure, exit or completion, and recreates it on valid resume.
The source also stops after 60 seconds even if cleanup is missed. There is no
new context, bus, player, timer, asset fetch or mission event. Seeded PCM and
level/lifetime checks pass; silent browser behavior, physical-device output and
perceptual listening require separate evidence.

### Mission fax beat (`mission-fax-feed`, 2026-10-08)

`game-hud.js` commits one arrival or departure for the current visible mission
sheet. Quiet city state guards arrivals; objective changes invalidate the old
sheet, and warnings, dialogue, office entry, file opening or page hiding cancel
its active effect. This nonverbal cue reuses `game.js`'s synthesized fax-feed
motor, roller clicks and paper noise on the existing ducked sound-effect bus.
No new recording, download, speech or mission state is introduced. Each motion
has one 1.08-second cue; the Gaussian alpha-mask renderer samples its Web Audio
elapsed clock with a bounded monotonic fallback when audio cannot advance.
Completion starts 12 readable seconds or the following 150-second reminder gap.
Cancellation stops every scheduled source and detaches its output. Reduced
motion shows/hides immediately while retaining the bounded sound cue. Silent
state/timing checks and rendered screenshots establish synchronization behavior;
listening and physical Android evidence remain separate.

At one candidate revision, report separate results for (1) source/license and render inspection, (2) deterministic cue/state and clock/receipt checks, (3) muted isolated Chromium desktop and Android mobile browser timing checks, (4) physical device and paired-phone behavior when actually tested, and (5) perceptual listening on the intended output. Mark unrun checks `NOT RUN`; silent browser checks establish scheduling, not perceived loudness, balance, or timbre. Review cancellation, duplicate/stale events, mute/ducking, missing asset or speech fallback, and the whole story-to-gameplay beat. Use the shared [`chatdev/README.md`](./chatdev/README.md#shared-contracts-and-convergence) verdict and candidate-revision format.


### Kriminalpolizei counter showdown (`grass`, updated 2026-10-13)

The current answered-call event and attempt/cue guards own one automatic exchange. `buergeramt-story.js` owns all exact German phone/clerk text, four clerk delivery settings and a final dismissal, three clerk cut-in budgets and four phone cut-in budgets. The user-selected Kriminalpolizei profile remains separate from city police and Brunhilde. The phone first reveals the investigator after Answer; the incoming label remains `Unbekannte Nummer`. The arc moves from polite contempt to raised accusations, then shouting and the cancelled appointment.

Observed phone `police-start` receipts include an optional TimeAPI UTC onset stamp. Fresh peer offset owns precise host mapping; a qualified UTC anchor maps onset when peer timing is unavailable. The host sends an index-bounded cutoff deadline in both phone-monotonic and UTC domains ahead of time. Phone playback stops locally at that deadline, independently of later transport jitter. Authored phone budgets are 7.2/4.5/4.7/5.0 s; the host schedules its desk start from the mapped onset plus budget minus 1000 wall-clock milliseconds. The phone cutoff stays at the original budget, allowing at most one second of reciprocal overlap; native desk startup can shorten it. Failed cutoff sends retry twice at 100 ms, then wait for natural phone completion or a 60 s bound without claiming successful interruption.

Her first three lines request a reply after 3.9/5.2/6.1 s minus learned fast phone lag, with a 300 ms minimum. The incoming phone start keeps her voice running until the mapped onset plus 1000 wall-clock milliseconds, then marks the desk turn interrupted. Delivery delay and natural completion shorten the overlap. Her current speech/mouth track stays owned until that stop, while the existing subtitle rail follows the incoming police line. Natural completion, a new desk turn, hangup, exit and replay clear the pending stop. The one-second overlap is not stretched by office tempo. Each phone finish stops recording/utterance, retaining call-owned static and emits one duration receipt; generation guards reject late callbacks. Her last retort finishes, then police line index 3 plays the full demand to report all grass trespasses to the officers waiting outside, under threat of more paperwork at the station. This fifth phone recording has no cutoff. A current observed start followed by natural completion owns Knick’s final dismissal and return to the street without A38; completion without a start cannot skip the demand. The final line has a 45-office-tempo-second startup bound and an 18-second-or-text-length playback allowance plus five seconds. A naturally shorter line advances immediately; missing start releases after 18 s, disconnect advances immediately, and replay/exit clear attempt-owned timers, queued speech, static and recordings. Voice-off/failure keeps the readable line and bounded flow.

The sound changes add no new sound bus, music or scheduler; the companion gameplay handoff restores the existing city after dismissal. The phone’s existing ring and static bus and receipt envelope remain authoritative; only a host-owned, index-bounded cutoff message is added. Generated final MP3s require exact encoded-word and loudness checks. Silent desktop/mobile playback checks and deterministic replay, stale-event and interruption checks do not establish perceived aggressiveness or a physical two-device connection; listening and physical-device evidence remain separate.

### Pre-ring speaker interference (grass, call-spoof revision)

Intent: make the browser speakers plausibly pick up an incoming handset before its ring. The existing host call commit owns a single 900 ms cue and the same six 217 Hz pulses, now with a 0.16 envelope peak and synchronized bandpass crackle. The signal bus retains the office effects level; room ducking and start/end monotonic-to-audio-clock mapping are unchanged. Ring arrival, resolution, exit and replay stop both sources and release the shared envelope. The phone owns native-looking call chrome and its elapsed timer, never a transcript. Hang Up stops conversation audio and starts the bounded handset/empty-line ending through role-validated current-call messages. No new asset, bus, scheduler, voice or mission reward is introduced. PCM/runtime checks and listening/device evidence must remain separately labelled.

### Law-power car pickup (`law-pickup`, 2026-10-12)

`game.js` commits one exact forward crowd target and one car-owned pickup on §/Q. The player owns the shortened existing law clip; the user explicitly requires no law paper or caption, including its German browser fallback. Citation/heading text remains in the existing audio catalog and asset provenance. The city simulation clock owns approach → fetch → escort → boarding → departure; only actual car/actor arrivals advance each phase. Boarding removes the person at the flank, then the officer returns after a 650 ms boarding hold; the complete car leaves both map and camera before disposal. A second quote waits while a pickup is active. Modal/hidden simulation pauses preserve state.

The existing effects bus and sourced distance-scaled Martinshorn serve pickup cars even with zero wanted stars and continue through departure. Blue lights use the same car lifetime. The existing bounded synthesized siren bridges loading/failure at most once per 1.3 s; no new recording, bus, timer loop or scheduler is introduced. The speech broker retains its usual ducking and cancellation. Silent desktop/mobile emulation checks establish state and timing; perceptual listening and physical Android remain separate.

The 2026-10-13 Schalter audit decoded all 283 original interaction MP3s: no samples at absolute amplitude 0.999 or above and no repeated near-peak flat tops; the highest measured true peak was -1.78 dBTP. Two obsolete telephone-button replies are excluded from the runtime catalog, preserving their historical files. The new `kriminalpolizei-phone-05.mp3` is 14.36 s, -18 LUFS and -2.29 dBTP; its final encoded transcript independently matched all 40 words. The catalogued interaction set is now 282 recordings; the obsolete opening that complained before an arrival is no longer invoked. These measurements establish numerical headroom, not a listening verdict or a guarantee about the device output or summed audio bus.


The 2026-10-13 repeated-call beat starts on an accepted current-round reveal, then advances every twelve office-tempo seconds while that same visible call keeps ringing. No automatic missed-call timer resolves it. Reactions 1–3 resume registration; reaction 4 commits cancellation and stops the phone, then the short “Jetzt Reichsadler! Raus!” ejects on completion. Kripo cue -1 combines only a short synthesized name greeting with the fixed recorded body. Static belongs to the entire answered call, including gaps and fallback. Ending plays a 120 ms low-pass noise clunk (gain 0.3) and a 425 Hz sine (gain 0.055) from 0.22 to 1.86 seconds on the existing phone effects bus. Its native end sends one current-call receipt; phone four-second and host six-second watchdogs permit caption fallback. Knick's final “Was stehen Sie so tadellos da?! Raus!!” then owns five-star street ejection and fresh-visit re-entry. No new bus, scheduler or poll is introduced. Silent state/render checks do not establish perceived mix or physical phone behavior.
