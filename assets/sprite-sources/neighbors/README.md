# Fictional neighbors

`heiko-adult-poses.png`, `inga-adult-poses.png` and `schwabingen-adult-poses.png`
contain the current front, right, rear and work paintings in 128 × 192 cells.
They retain Heiko's brown zip sweater and sponge, Inga's curls and petrol
blazer, and Frau Schwabingen's burgundy headscarf, checked apron and broom.
ImageGen supplied the painted keys. The profile sources place both shoes
separately so the walking bake can move each complete shoe.
`heiko-adult-notebook-keys.png` supplies the take, read, mark and stow gestures
with the notebook in his left hand.

`directions.png` and `chore-poses.png` archive the original adult paintings.
`theodore-directions.png` contains eight-year-old Hartmut in the same three
directions. The left profile mirrors the right.

The adult neighbors stand 1.80 world units high. Their camera-facing planes
remain upright on the shared sole pivot. Hartmut retains his 1.088 world-unit
scale and original projection.

Build with `python tools/build-neighbor-sprites.py` (Pillow and NumPy) and
append character names to rebuild only those families. The bake refreshes
the adult standing PNGs from their exact idle pose. Each family uses one figure
scale and the shared (64,180) sole pivot. `tests/test_schwabingen_crown.py` guards
the complete scarf contour in the registered direction art.

Each atlas packs 256 cells into a 16 x 16 grid: four 32-sample walks, eight idle, sixteen speech, eight listen, sixteen greeting, eight inspection, twenty-four emphasis/point, twenty-four calling, and twenty-four work frames. Semantic clips span physical atlas rows; use the manifest offsets, not the old one-row-per-action convention. Desktop is 2048 x 3072 (24 MiB decoded RGBA), mobile is 1024 x 1536 (6 MiB). The existing approach queue admits one selected variant per actor; the child is admitted when summoned. High-DPR mobile currently selects desktop paint.

Complete shoe layers retain their original paint, linear planted stance and lifted recovery. Distance-driven playback preserves the 16-sample rig's travel calibration while supplying 32 distinct samples. Walks take priority over dialogue body poses, with no advancing walk clock while waiting. Arm gestures have anticipation, a held beat, and recovery; small source-derived garment patches cover the area previously hidden by the hanging arm. No whole-body crossfade creates the in-betweens.

The adult work panels supply Heiko's lateral sponge-polishing pose, Inga's inspection pose and Schwabingen's two-handed broom. The bake moves both gripping hands with the broom shaft and keeps the bristles by the ground. Ordinary hedge trimming retains the existing articulated character and shears instead of showing the wrong painted chore. Theodore's work row is a small fidget. Gesture names describe story intent: the compact front emphasis pose is not an extended index-finger point for every resident.

Schwabingen's broom row is selected only for authored sweeping. Ordinary
washing shows the registered presenting hand with a cloth. Her bird cleanup
uses that same hand and a procedural mop fitted to the actual grounded patch;
the simulation owns her approach, arrival and cleaning time.

Speech has sixteen baked front mouth shapes and registered mouth anchors for front, profile and adult work paint. The material uses the active pose registration when speech continues through movement or gestures. Rear views retain their painted head.

Both encodes are lossless WebP with transparent RGB cleared, at least one transparent pixel around every cell, no mipmaps, and linear filtering. `python tools/verify-neighbor-sprites.py` checks the exact decoded exports, distinct walk phases, gutters and calibrated sole tracks. `tools/playtest-neighbor-animation.mjs` renders the production material and UV selection in an isolated Chromium fixture; it does not replace natural neighborhood-route acceptance. Ordered exact cells, light/dark boards, motion strips, hashes and diagnostic reports are generated under ignored `output/neighbors/`.

Built-in image generation produced the original direction paint and the current adult source sheets. `source-provenance.json` records source hashes, generation output names and summarized authoring briefs. Source PNGs are authoring material; only the atlases and manifest are loaded by the game. The preserved compact gait remains a restrained shuffle, and direction changes select a different view without a separate painted turn clip.

## Close-up delivery

The full-length front paintings in `assets/characters/neighbors/*-detail.webp` are 440-pixel-wide native cells of the original adult sheets, encoded with libwebp quality 97. Left offsets are 55 for Schwabingen, 110 for Inga and 135 for Heiko. The desk and dialogue portraits request these on demand. The small standing and walk atlases remain the city body sources.
