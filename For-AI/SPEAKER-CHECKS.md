# Speaker verification for every integrated release

The release integrator runs this routine for every major development or asset
delivery, including releases with no dialogue edits. Extend the case list in
[check-speakers.mjs](../tools/check-speakers.mjs) when adding another speaking
surface, portrait family, camera or HUD overlay. Record the actor, language,
viewport, actual source, capture and any unresolved limitation in the handoff.
A screenshot of one applicant cannot clear another speaker.

## Run on the release build

1. Run `node --test tests/conversation-camera.test.mjs tests/street-character-portrait.test.mjs tests/street-painted-occlusion.test.mjs tests/neighbor-sprites.test.mjs`.
2. Run `node tools/build-level-pages.mjs` and `node tools/check-speakers.mjs output/site`.
   Use the same Playwright and silent Chromium setup as the Pages job.
   `PLAYWRIGHT_MODULE` can point at the locked install in
   `tools/browser-ci/node_modules/playwright`. Use `CHROMIUM_PATH` when needed.
   Run `node tools/playtest-three-days.mjs` for the campaign path, including
   its 200% zoom check. Keep test output local.
   For street rendering changes also run `node tools/check-street-detail.mjs output/site`
   and repeat with `--live` after deployment. Check the full-size officer on the main canvas.
   Confirm that the officer's original body performs the gesture in the city, with
   one visible officer and no inset. Compare the ticket, warning, resident and
   blocked texture captures under `output/playwright/detail-{after,live}/`.
   Check the shoe position, elbow and hand across the lift and at least eight
   distinct positions during speech. The 1096 × 616 desktop at 1.75× must resolve to 1918 × 1078
   during the shot. Confirm that the drawing buffer and texture count return
   to normal afterwards.
3. Inspect the new PNGs and report in `output/browser-ci/speakers/` and
   the campaign captures in `output/three-days/city/`. The browser routine
   supplies positions and speakers. It holds office captions open during PNG
   capture on slow hardware. Use the lifecycle suite for real-time transitions.
   Both suites exercise the real renderer and HUD.
   The 102 frames cover all 40 registered street identities in a
   new game, both Sandale walking atlases, all four counters, eight moving
   and three seated office characters, all four applicants and the other
   interaction cases.
   Expand the sample list when the cast grows. Keep the eye on the room side
   of the rear wall for both entrance routes. Inspect both Sandale characters
   from hat to chin. Extra padding on their walking sheets must not push the
   face below the frame, even when the high-resolution request is delayed.
   Inspect the foreground signals by the Bavarian speaker and the lampposts
   near Herr Mietnachweis and Herr Fundsache. Check the same street mesh
   before and after the sharper image arrives and again on dismissal.
   Also walk into each changed encounter in the running game. Cover German and
   English, voice on in a muted browser, captions without voice, speaker
   changes, interruption, dismissal, pause, re-entry and rotation. Use real
   Android when available. Identify emulation, controlled placement and
   untested device or audio coverage explicitly.
4. Repeat the affected interaction on the public build after deployment and
   check the deployed script, stylesheet and texture bytes against the package.
   The release command compares all shipped street detail cells, conversation portraits, quiz
   portraits, applicant details and new witness recordings. Also run
   `node tools/playtest-street-voices.mjs --live` for spoken delivery.
   Repair failures and rerun before signing off.

## What must remain visible

- Inspect the smallest supported view (320 × 568), phone portrait (390 × 844),
  landscape (844 × 390), desktop and browser zoom. Check eyes, hairline,
  expression and mouth in actual pixels. Require a clear, correctly identified
  face, natural skin and shadow detail, and a readable subtitle with usable
  actions. Look for intersections with notifications, signs, scenery, papers,
  controls and the caption rail. For direct conversations and quiz prompts,
  check the original city mesh, its own moving lips and an unobstructed face.
  The player remains in the city even when outside the crop. Keep the separate
  quiz portrait on the answer sheet only.
- Cover ordinary residents, advisers, named dialogue, adult and child
  neighbors, tours and walking lines, police contact, quiz questions and
  feedback. The main shot follows the speaking actor. It must
  remain readable under reduced motion, turn-taking and occlusion. Preserve
  the wider view for unsolicited speech, walking, reading and off-screen cues.
  Respect any existing authored camera sequence.
- Check every changed Bürgeramt counter, seated visitor and moving character.
  Check the first and last line, the active clerk, gestures, extreme approach
  angles, lens recovery and the return to walking. Confirm alignment with the
  registered mouth and the projected touch target. Check all four final
  applicants, including an entry without a previous office visit.
- Verify slow and unavailable textures, warm reuse, portrait cleanup and
  current-speaker ownership. Prefer the matching native painting. A larger
  canvas alone cannot restore source detail. Keep the current actor's
  registered live paint when a close-up asset is unavailable. Do not assign
  an unrelated portrait. Confirm silent playback does not invent mouth motion.
- Check the [object and camera rules](./OBJECT-CONSISTENCY.md) with both
  articulated and painted players, fallback meshes and loaded models.
  Speaker-only obstruction must fade and recover without changing collision,
  navigation, player input or mission state.

## Automated failure conditions

The street probe waits for the camera to settle on the active actor and checks
the projected face, the city scene hierarchy, the player and the texture size.
The 40 standard speakers use 1024 × 1280 full-body WebPs. The optional
`details` table in the street manifest binds each to the matching ID and hash.
The source is the corresponding front view from the resident or street speaker
masters, Berlin street art or original standing sheets. Fit the opaque bounds
to the 128 × 160 standing cell scaled by eight, aligning the horizontal center
and bottom edge. Keep full-cell UVs and scale the mouth axes with the texture.
Use the larger matching cardinal view where available. Several older masters
still need enlargement, so review the actual face as well as file dimensions.

Neighbor front views are 1024 × 1536. The two Sandale visitors and four
featured characters use their front frame at four times its native dimensions,
768 × 832 or 896 × 896. The latter four use the matching head from their
own rig parts, registered to the first frame when baking the full-body WebP.
Check the mouth center at both resolutions and the sole pivot. During
pullback, stationary speakers can retain their loaded front until 2×.
Movement, planted turns, reactions, a different speaker or reduced-motion
dismissal must release it immediately. With reduced motion, a late texture
must leave framing unchanged. Verify the walking sheet and drawing buffer
after the return.
For close framing, compare the height of a single pose in the texture with
its projected height in drawing-buffer pixels. Count the padding in both.
Allow up to 50% more vertical field in the city and 24% more in the office
to limit enlargement while keeping faces legible on dense screens.
Keep the original action sheets for poses with different hand or body positions.
Delay or block a request and check that the original actor stays visible.

Inspect the character colors during the approach as well as during speech.
The canvas stays unfiltered through approach, close-up and dismissal.
The same paint grade covers detail and fallback textures, lips and Gaussian
poses. Check skin, cloth and highlights against the environment, including
a delayed image handover. The shared wardrobe atlas must leave scenery unchanged.
In Anmeldung, inspect a full color cycle and release with cinematics enabled.
Only the interacting character should pulse. Check that the glow stays behind
leaning poses and that reduced motion restores steady paint. Check edges around
hair, transparent props and moving mouths at both display densities.
For changes to character shading or its imports, run the packaged depth
scenes on the final build before publishing. Both isolated scenes evaluate
the office material and need its production imports in scope. Confirm that
the saturated foreground sample stays green and the occluded sample stays
behind its prop or Gaussian body.

```sh
node tools/test-browser.mjs stress --root output/site --suite ./tools/sprite-depth-suite.mjs --output output/browser-ci/sprite-depth
```

The browser probe verifies a 700-texel minimum for full-length desk textures,
at least 60 CSS pixels and one backing pixel per CSS pixel for portrait widths,
visible paint in the middle of the face and HUD clearance. It samples the delivered image around the face
for brightness, local contrast, color range and edge differences, checks the
active canvas filter, and verifies focus and recovery with and without motion.
These fixture thresholds detect regressions in the current art. Review frames
manually for the actual expression, speaker match and clipping. Treat missing
evidence and failing checks as open. When a deliberate composition changes,
update the corresponding samples and retain before/after evidence.
