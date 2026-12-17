# Herr and Frau Sandale

## Painted street characters, December 2026

The built-in OpenAI ImageGen tool repainted the game's own Sandale turnaround,
gesture and gaze references. The other street residents supplied the adult
proportions and expressionist brushwork. Herr Sandale keeps his straw hat,
moustache, sunglasses, blue polo and rolled blue towel with an ochre band.
Frau Sandale keeps her silver curls, visor, coral jacket and striped towel.
Each carries the towel on the anatomical right and wears socks and sandals.

Both PNG masters have 8 × 19 cells of 192 × 208 pixels. Each has 32 walk
samples, 16 planted turns, 20 stop/start poses, 41 reactions and 16 gaze
directions. The refreshed walking layers use the original eight phases,
viewer-right foreground foot, distance clock and fixed pivot at (96, 203).
The original manifest still determines all 12 directed paths, action durations
and return routes. The two jump arcs lift the shoes by 34 and 23 pixels.
The [contact measurements](../characters/gait-calibration.json) use screen
extrema with negative x for leftward travel.

The runtime loads movement-atlas.webp and admits character-atlas.webp on
demand. The movement image contains the first ten rows of the complete
painting, with transparent reaction rows. Both WebPs decode losslessly.
The manifest records the current hashes. Use tools/build-character-delivery.py
with --check for the delivery comparison and tools/build-sandale-mouths.py
for the [new cell registrations](../sprite-sources/sandale-mouths/README.md).
The historical base64 parts and earlier approvals below describe the previous
artwork. They do not reconstruct the repainted PNGs.

## Original vacation animations and historical review

These are the two user-approved Germany Simulator Germans on vacation, Herr and Frau Sandale, carrying towels. The user requested their new four-direction walks and corner turns as the standard game manifestation. The original front figures came from the game's retained pre-rig towel sprites; missing whole-body views were produced with built-in ImageGen, corrected against accepted neighbouring views, then animated from intact painted source pixels. The towel remains on the anatomical right arm. Fixed viewer-right foreground footwear is the user's accepted choice for this pair.

Each original atlas is1536×3952 RGBA with192×208 cells. Its first ten rows preserve all68 accepted walking/turn/bridge cells pixel for pixel:32 walk phases,16 planted turning poses and20 stop/start bridge frames. Nine appended rows contain57 reaction/look cells, for125 active cells per character. Timing, shared pivot[96,203], all12 directed paths and context-free transition cores are in each manifest. Walking advances from actual ground distance; complete the stride, freeze the ground position through the timed core, then resume target phase0. This uses the existing Three.js sprite texture path, with the original archived images as missing-file fallback. No new engine, backend, skeleton runtime, morphing or ghosting crossfade is involved.

The originally reviewed PNG bytes were reassembled from their static base64 transfer parts for publication. The six shipped atlases are now direct static PNG files with exactly the manifest SHA-256 hashes; the loader checks the fetched bytes when Web Crypto is available. Authoring Python libraries do not ship to the game.

Accepted walking-core PNG SHA-256 (original version):

- towelMan:57b2538b0ca08a82f0af25d310d8da3130c03d6980a0958eed8169de5115f6eb
- towelWoman:72a2560752fb2275d3ff2d2fa223bcb14cd8a12318cbfd43a76c9f7a1e62687a

Each character's68 exact exported cells passed independent source/native/light/dark/ordered-motion analysis. All12 directed clips per character were inspected through every timestamped composited frame. The original hash-bound reviews, source images, measured landmarks and portable PNG exports remain in the chat's locally approved game-animation package. `visual-gate.json` is the summarized completed gate, not a substitute for those image observations. The reusable project skill is `.agents/skills/animate-2d-characters`; the authority/routing links are in For-AI.

Runtime verification: the focused Node check covers24 actual character-specific paths, stride queues, coalescing, planted turn timing, blocked walks, same-direction continuity and exact PNG reconstruction. Desktop/mobile browser evidence and its environment limits are recorded in the task's verification report. Direct native execution on Tower is unavailable through this connector; do not describe the local isolated browser check as a Tower browser pass.

## Added event reactions

The exact stored, approved Pets sprite sheets supplied idle6, waving4, jumping5, failed8, waiting6, working6, review6 and16 look cells for each character. Imports use one scale per family, premultiplied-alpha filtering and the same[96,203] pivot; one shared0.8 airborne-displacement gain avoids clipping the highest jump while preserving complete anatomy, stable size and landing baseline. All114 new encoded cells were inspected at native/enlarged light/dark sizes, against source art and in ordered state loops; representative planted entry/exit sequences and actual game-rendered waves/jumps were inspected too. Existing68 walking pixels per character are unchanged. The single hash-bound gate reports57 affected cells per character; it does not pretend that a numerical test establishes visual quality.

Current full PNG SHA-256:

- towelMan:e63653a5ecca3b683114e440b2632586a6396af1d41dbcaffbbc58570d94e4a3
- towelWoman:7d8613902f1dc4c15479a2acd83247247918f30dc60946b6d1b898746e769c50

The previously transferred reaction artwork was verified against its exact source hashes before conversion to direct PNG delivery. The reaction player passed512 state/facing/phase paths plus turn deferral, planted position, uninterrupted playback, latest-event queueing and exact walk resumption. A muted headless local mirror exercised both characters' actual greeting, conversation, quiz-success, quiz-failure, pause and blocked-path hooks (12 checks), loaded all six character atlases, and reported no browser or asset errors. Test-only state access was injected in memory to exercise the existing host functions deterministically; no QA access was installed on Tower. Native Tower browser/build/Git execution remains unavailable. The desktop companion was switched off separately and is not a game dependency.
