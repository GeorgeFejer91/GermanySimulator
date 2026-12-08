# Denkmal portrait busts

`denkmal-busts.blend` contains five editable collections. Open **Denkmal · five editable portrait busts** to inspect the models, or switch to **Denkmal · hologram playback** and use Rendered viewport shading to play the 40-second preview. The timeline has a marker for each person.

The game's five texture-free GLBs use Y-up, +Z-forward, a base-level origin, and a height of six units. They fit the existing projector and Reichstag-matched pedestal. The game applies its own WebGL scan shader and rotation, and loads the matching archival photo relief if one bust fails.

Kiesinger’s bust adapts the upper part of the [existing project sculpture](../kiesinger/PROVENANCE.md), under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The four new faces use MediaPipe landmarks fitted to archival photographs. Their rear skulls, hair, necks and suits are modeled in Blender. These are sculptural reconstructions from photographs, with rear geometry and depth estimated from the available views.

| Bust | Reference used for the face fit |
| --- | --- |
| Alfons Goppel | Renate Patzek, Bundesarchiv B 145 Bild-F014898-0001. [Archive photo and license](../../memorial-portraits/PROVENANCE.md) |
| Franz-Josef Röder | CDU, KAS/ACDP 10-001: 1527, cropped by CzarJobKhaya. [Archive photo and license](../../memorial-portraits/PROVENANCE.md) |
| Helmut Lemke | CDU, KAS/ACDP 10-012: 250, 1967. Only the portrait area was used. [Original and CC BY-SA 3.0 DE license](https://commons.wikimedia.org/wiki/File:KAS-Lemke,_Helmut-Bild-7529-1.jpg) |
| Walter Bartram | Gerhard Garms, Landesarchiv Schleswig-Holstein, Abt. 2003.2, Nr. 1451. [Archive photo and license](../../memorial-portraits/PROVENANCE.md) |

The combined portrait bust adaptations are available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Underlying source photographs retain their listed licenses. Facial connectivity and auricle topology reuse the project's [Apache-2.0 MediaPipe copy](../kiesinger/LICENSE-MEDIAPIPE.txt) and [CC0 MakeHuman ear patch](../kiesinger/LICENSE-MAKEHUMAN-CC0.txt). The builder does not deploy the face-landmark model.

To rebuild the scene and GLBs, run `blender -b --python tools/sculpt-denkmal-busts.py` from the repository root. Add `-- --preview` for the inspection renders. `portrait-fits.json` contains the four normalized face fits, source hashes and luminance samples. To regenerate it, run `python tools/fit-denkmal-portraits.py <model-folder>` with the original canonical OBJ and Face Landmarker task used by the [Kiesinger fit](../kiesinger/PROVENANCE.md). The fit script checks both model hashes.
