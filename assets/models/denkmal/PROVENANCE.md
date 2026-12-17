# Denkmal portrait busts

`denkmal-busts.blend` contains eight editable portrait collections. Open **Denkmal · editable portrait busts** to inspect the models, or switch to **Denkmal · hologram playback** and use Rendered viewport shading to play the 64-second preview. The timeline has a marker for each person.

The game's eight texture-free GLBs use Y-up, +Z-forward, a base-level origin, and a height of six units. They fit the existing projector and Reichstag-matched pedestal. The game applies its own WebGL scan shader and rotation, and loads the matching photo relief or a transparent render of the bust if a model fails.

All eight heads use fitted landmarks. Kiesinger reuses the [four-view fit](../kiesinger/PROVENANCE.md) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). His eyes, hair and torso are built with the other busts, independently of the full-length statue. The other seven use MediaPipe fits to individual archival photographs. Depth, the backs of the heads, necks and suit construction are artistic estimates. None is a 3D scan.

The builder samples local contrast in seven licensed portraits on the subdivided facial surface. Small changes in depth and vertex tone follow the print, with the unobserved skull masked out. Reinert uses modeled tones only. Each head has its own jaw, nasal profile, brow and cheek volumes, hairline and part. The eyes follow the open eyelid rims. Short-range occlusion is baked onto the reduced meshes, including the folds of the clothes. The game loads no portrait texture for a successful GLB.

| Portrait comparison | Visible landmarks used in the sculpt |
| --- | --- |
| Kiesinger | High swept silver hair, angled brows, projecting nose and narrow lower face. Checked against the 1969 profile as well as the frontal print. |
| Goppel | Short dark hair, wide jaw, heavy lower cheeks, broad nose and a high collar. |
| Röder | Low central sweep of silver hair, prominent lower eyelids and folds beside the mouth. |
| Lemke | Narrower temples and jaw, high receding corners and long bridge. Checked against the side portrait as well as the 1967 print. |
| Bartram | Pale raised forelock, long chin and tapered jaw in the three-quarter photograph. |
| Reinert | Full dark wave divided on the viewer’s left, squared cheeks and a less deeply lined face. |
| Filbinger | Receding hair, raised cheeks and a curved, open smile. |
| Carstens | Swept-back light hair, exposed temples, hooded eyes and a tapered chin. |

| Bust | Reference used for the face fit |
| --- | --- |
| Kurt Georg Kiesinger | CDU, KAS/ACDP 10-004, 302. [1967 print and CC BY-SA 3.0 DE license](https://commons.wikimedia.org/wiki/File:KAS-Kiesinger,_Kurt_Georg-Bild-4166-1.jpg). Only the face is sampled from `references/kiesinger-1967.jpg`. See [additional views](../kiesinger/PROVENANCE.md) and [1969 profile](../../memorial-portraits/PROVENANCE.md). |
| Alfons Goppel | Renate Patzek, Bundesarchiv B 145 Bild-F014898-0001. [Archive photo and license](../../memorial-portraits/PROVENANCE.md) |
| Franz-Josef Röder | CDU, KAS/ACDP 10-001: 1527, cropped by CzarJobKhaya. [Archive photo and license](../../memorial-portraits/PROVENANCE.md) |
| Helmut Lemke | CDU, KAS/ACDP 10-012: 250, 1967. Only the portrait area was used. [Original and CC BY-SA 3.0 DE license](https://commons.wikimedia.org/wiki/File:KAS-Lemke,_Helmut-Bild-7529-1.jpg) |
| Walter Bartram | Gerhard Garms, Landesarchiv Schleswig-Holstein, Abt. 2003.2, Nr. 1451. [Archive photo and license](../../memorial-portraits/PROVENANCE.md) |
| Hans Egon Reinert | Saarland Landtag archives, [portrait on PDF page 8](https://www.rosalux.de/fileadmin/ls_saar/media/Braune_Flecken_CDU_Saar.pdf#page=8). The fit uses facial landmarks and modeled stone tones. The reference photograph remains external. |
| Hans Filbinger | CDU, Archiv für Christlich-Demokratische Politik, 1976. [Original and CC BY-SA 3.0 DE license](https://commons.wikimedia.org/wiki/File:KAS-Filbinger,_Hans-Bild-1087-1.jpg). Only the portrait area was used. |
| Karl Carstens | Engelbert Reineke, Bundesarchiv B 145 Bild-F054633-0020, cropped by Baprow. [Portrait and CC BY-SA 3.0 DE license](https://commons.wikimedia.org/wiki/File:Karl_Carstens_(cropped).jpg) |

The combined portrait bust adaptations are available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Underlying source photographs retain their listed licenses. Facial connectivity and auricle topology reuse the project's [Apache-2.0 MediaPipe copy](../kiesinger/LICENSE-MEDIAPIPE.txt) and [CC0 MakeHuman ear patch](../kiesinger/LICENSE-MAKEHUMAN-CC0.txt). The builder does not deploy the face-landmark model.

To rebuild the scene and GLBs, run `blender -b --python tools/sculpt-denkmal-busts.py` from the repository root. Add `-- --preview` for the inspection renders. `portrait-fits.json` contains seven normalized face fits, source hashes and vertex tones. To regenerate it, run `python tools/fit-denkmal-portraits.py <model-folder> --reinert-reference <reinert.png>` with the original canonical OBJ and Face Landmarker task used by the [Kiesinger fit](../kiesinger/PROVENANCE.md). The fit script checks both model hashes. For the Reinert reference, extract image object 28 from PDF page 8 with Poppler, then pass the grayscale image with corrected polarity.
