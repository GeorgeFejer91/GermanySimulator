# Denkmal portrait busts

`denkmal-busts.blend` contains eight editable portrait collections. Open **Denkmal · editable portrait busts** to inspect the models, or switch to **Denkmal · hologram playback** and use Rendered viewport shading to play the 64-second preview. The timeline has a marker for each person.

The game's eight texture-free GLBs use Y-up, +Z-forward, a base-level origin, and a height of six units. They fit the existing projector and Reichstag-matched pedestal. The game applies its own WebGL scan shader and rotation, and loads the matching photo relief or a transparent render of the bust if a model fails.

Kiesinger’s bust adapts the upper part of the [existing project sculpture](../kiesinger/PROVENANCE.md), under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The other seven faces use MediaPipe landmarks fitted to archival photographs. Their rear skulls, hair, necks and suits are modeled in Blender. These are sculptural reconstructions from photographs, with rear geometry and depth estimated from the available views.

| Bust | Reference used for the face fit |
| --- | --- |
| Alfons Goppel | Renate Patzek, Bundesarchiv B 145 Bild-F014898-0001. [Archive photo and license](../../memorial-portraits/PROVENANCE.md) |
| Franz-Josef Röder | CDU, KAS/ACDP 10-001: 1527, cropped by CzarJobKhaya. [Archive photo and license](../../memorial-portraits/PROVENANCE.md) |
| Helmut Lemke | CDU, KAS/ACDP 10-012: 250, 1967. Only the portrait area was used. [Original and CC BY-SA 3.0 DE license](https://commons.wikimedia.org/wiki/File:KAS-Lemke,_Helmut-Bild-7529-1.jpg) |
| Walter Bartram | Gerhard Garms, Landesarchiv Schleswig-Holstein, Abt. 2003.2, Nr. 1451. [Archive photo and license](../../memorial-portraits/PROVENANCE.md) |
| Hans Egon Reinert | Saarland Landtag archives, [portrait on PDF page 8](https://www.rosalux.de/fileadmin/ls_saar/media/Braune_Flecken_CDU_Saar.pdf#page=8). The fit uses facial landmarks and modeled stone tones. The reference photograph remains external. |
| Hans Filbinger | CDU, Archiv für Christlich-Demokratische Politik, 1976. [Original and CC BY-SA 3.0 DE license](https://commons.wikimedia.org/wiki/File:KAS-Filbinger,_Hans-Bild-1087-1.jpg). Only the portrait area was used. |
| Karl Carstens | Engelbert Reineke, Bundesarchiv B 145 Bild-F054633-0020, cropped by Baprow. [Portrait and CC BY-SA 3.0 DE license](https://commons.wikimedia.org/wiki/File:Karl_Carstens_(cropped).jpg) |

The combined portrait bust adaptations are available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Underlying source photographs retain their listed licenses. Facial connectivity and auricle topology reuse the project's [Apache-2.0 MediaPipe copy](../kiesinger/LICENSE-MEDIAPIPE.txt) and [CC0 MakeHuman ear patch](../kiesinger/LICENSE-MAKEHUMAN-CC0.txt). The builder does not deploy the face-landmark model.

To rebuild the scene and GLBs, run `blender -b --python tools/sculpt-denkmal-busts.py` from the repository root. Add `-- --preview` for the inspection renders. `portrait-fits.json` contains seven normalized face fits, source hashes and vertex tones. To regenerate it, run `python tools/fit-denkmal-portraits.py <model-folder> --reinert-reference <reinert.png>` with the original canonical OBJ and Face Landmarker task used by the [Kiesinger fit](../kiesinger/PROVENANCE.md). The fit script checks both model hashes. For the Reinert reference, extract image object 28 from PDF page 8 with Poppler, then pass the grayscale image with corrected polarity.
