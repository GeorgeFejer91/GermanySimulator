# Regional streets and character close-ups

The main city now has 70 additional solid plots and a row of 30 façades behind the northern railway. All 20 models are in the [editable Blender collection](../../assets/models/regional/regional.blend). Repetitions use the same mesh at a uniform scale. The models are exterior studies for a compressed, fictional city. Photographs establish silhouettes, materials and façade divisions. Unseen elevations, exact measurements, ornament and parts of larger complexes are estimated. The buildings have no playable interiors.

## Where to look

- Walk south along any of the six main avenues. The blocks between the power plants and the southern platforms show the largest change. Follow the western roads for the Hildesheim guildhall, Goethe's house and the Saarbrücken town hall. The mining headframe stands south of the police garden.
- Near the eastern stations, look for the Schönhof and the Hamburg Wasserschloss. The northern row mixes brick gables with modern buildings from Dessau and Hamburg. The platforms overlook a canal. The opposite bank sits 25 rendered units beyond the map so the camera can orbit behind a speaker on the platform.
- Stations, crossings, public lawns, the Görlitzer Park compound, the parking survey, mission approaches and the playable garden corridors keep their original functions.

## Reference images and interpretation

[North and east](REGIONAL-NORTH-EAST.md) and [south and west](REGIONAL-SOUTH-WEST.md) record the sixteen state references and their photographs. Four more housing models use these views. No photographs are packaged as textures.

| Model | Evidence and reconstructed elements | Simplifications |
| --- | --- | --- |
| Britz, Berlin | [Berlin heritage register](https://www.berlin.de/landesdenkmalamt/welterbe/siedlungen-der-berliner-moderne/grosssiedlung-britz-654617.php) and [red terrace photo](https://www.berlin.de/tourismus-neukoelln/entdecken/nk_hufeisensiedlung_04_1500x1125.jpg). Red plaster, brick porch walls, flat projecting hoods, white divisions and downpipes. | Three bays of the interwar estate, with rear windows inferred. |
| Weißenburger Straße 39, Munich | [Haidhausen history](https://www.muenchen.de/stadtteile/haidhausen-wissenswertes-tipps-und-infos) and [street façade photo](https://www.abendzeitung-muenchen.de/storage/image/9/5/3/5/1435359_artikelbild-flex_1C3Jms_WjVpL1.jpg). Paired windows, shallow oriel, plaster string courses, shopfronts and carriage door. | Rosettes become small relief blocks. Dormers and rear elevation are interpretations. |
| Mehrower Allee, Berlin | [Marzahn housing context](https://www.berlin.de/ba-marzahn-hellersdorf/ueber-den-bezirk/sehenswertes/) and [renovated housing on Mehrower Allee](https://commons.wikimedia.org/wiki/File:Wohnbebauung-Mehrower-Allee-Berlin-Marzahn.jpg). Stacked blue loggias, panel joints and a contrasting stair bay. | Five-storey excerpt of the taller panel blocks. |
| BIQ, Hamburg | [IBA 2013 building](https://www.baunetzwissen.de/gesund-bauen/tipps/news-produkte/iba-pilotprojekt-wohngebaeude-mit-bioreaktorfassade-3313855) and [photographs in Wilhelmsburg](https://www.energie-experten.org/projekte/hamburger-biq-algenhaus-setzt-auf-bioreaktor-mit-erdwaermespeicher). Four levels of green panels, white frames and recessed windows beneath a smaller lime penthouse. | Fixed opaque blades approximate the glass bioreactor panels. The reverse side repeats the rhythm. |

## Building and delivery

From the repository root with Blender 4.5, Node and pnpm, prepare the offline tools once, then export. The three packages stay under ignored output. The browser only consumes the local GLBs.

```powershell
New-Item -ItemType Directory -Force output/regional/author | Out-Null
Set-Content output/regional/author/package.json '{"private":true}'
pnpm --dir output/regional/author add @gltf-transform/core@4.2.1 @gltf-transform/functions@4.2.1 @gltf-transform/extensions@4.2.1
& 'C:/Program Files/Blender Foundation/Blender 4.5/blender.exe' -b --factory-startup --python-exit-code 1 -P tools/build-regional.py
node --test tests/regional-streets.test.mjs tests/asset-streaming.test.mjs
node tools/build-level-pages.mjs
node tools/check-regional.mjs output/site
```

The Blender generator uses the existing city kit's mesh primitives. It keeps materials in the editable collection and bakes per-corner colors into each export. glTF Transform welds, quantizes and prunes the mesh. The [manifest](../../assets/models/regional/manifest.json) records dimensions in glTF axis order, triangle count, SHA-256 and bytes. If a silhouette changes, update the matching dimensions in [the building catalogue](../../building-catalogue.js) and recheck fit. The building planner deliberately computes footprints synchronously, so a failed texture or mesh never changes street collision.

The complete set is 1,811,292 bytes across 20 independent files. There is one indexed primitive and no external image per building. All repeated instances of one building share the same admission and geometry. The two-slot city loader waits until play, then prioritizes nearby or visible families. Compact and slow-frame profiles share the existing one-slot background limit. Individual materials let only the obstructing building fade. Unloaded parcels use solid instanced shells. A failed transfer retains the shells. The stationary footprints join the existing 256-unit broad phase for walkers and vehicles.

The same admission policy defers the 1.56 MB detailed train coach until a normal-profile player approaches the railway. At distance the 430-triangle version has the same body fit. The two thresholds for swapping are 15 and 18 rendered units to avoid toggling at the boundary. The city far plane ends two units beyond the opaque fog. The canal uses one 512 × 256 procedural texture, instanced masonry and moorings. The camera culls these as a group. The painted reflections require no new requests or extra render pass.

## Browser measurements

Three seeded cold runs per viewport on the original and the final city, with Chromium 159, Windows, Intel Iris Xe via ANGLE, DPR 2, local uncompressed HTTP, seed 321, 1.5 s warmup and a 3 s gameplay sample. Medians of the existing benchmark. Transfer is in decimal MB. Triangle counts are snapshots of the rendered frame at the end of each run.

| Metric | 1280 × 800 before | After | 390 × 844 phone emulation before | After |
| --- | ---: | ---: | ---: | ---: |
| Startup transfer | 16.07 | 14.55 | 15.68 | 14.16 |
| Ready time, s | 1.80 | 2.11 | 1.24 | 0.85 |
| Gameplay p95 frame interval, ms | 19.6 | 19.2 | 18.1 | 18.3 |
| Triangles | 747,688 | 313,996 | 504,720 | 152,082 |
| Draw calls | 637 | 628 | 278 | 256 |

All six candidate runs accepted all nine inputs. Median desktop readiness was slower in this sample despite the lower transfer. The three desktop times varied from 1.56 to 2.90 seconds before the work and 1.50 to 2.33 seconds after it. An intermediate run before the final quay measured 1.49 seconds. These results cannot establish a desktop startup speedup. Desktop intervals over 50 ms increased from one to two per sample. Phone emulation had none. The small variation in frame times is within the limits of these short samples. This test measures one machine. Physical Android, battery operation and the older laptop target remain open.

### Other browser checks

On the same Windows computer, Microsoft Edge 159 and Playwright WebKit 27.2 both reached the first day, showed the southern street at (2920, 6820) and the northern station at (4915, 735), and loaded regional models after play began. Both downloaded eleven distinct models by the first stop and fifteen by the second. Neither repeated a request. These are short WebGL2 rendering checks. WebKit on Windows does not measure Safari on an iPhone.

The final Chromium route visited ten stops. The ordinary route loaded all seventy street exteriors. The compact route retained all five correctly oriented fallback buildings when the Marzahn transfer failed. The maximum measured difference from the intended bounds was 0.61 mm. Independent camera checks used 51,840 static rays and 52,272 moving face rays at the northern platforms. The original nearer skyline blocked seven of 24 approaches to a station conversation. Moving the row to the opposite bank cleared all sampled rays.

### Conversations

The speaker camera keeps the listener's last heading through the start of the pullback. Damping uses the presentation clock, with a bounded step after a long interruption. In the fixed 20 Hz test the approach took 1.30 s instead of 1.90 s, close to the 1.27 s 60 Hz trajectory. Registered detail fronts use trilinear filtering through the zoom. Only single-pose detail textures receive mipmaps, adding up to about 1.7 MiB for one 1024 × 1280 RGBA front. Existing low-resolution and late-load fallback art remains visible until the matching detail arrives. Source paintings of different original resolutions still differ in sharpness.

Local reports and captures live under `output/regional/`, `output/browser-ci/speakers/`, `output/object-consistency/` and `output/playwright/detail-after/`. The regional probe uses staged placements and a deliberate failure for the Marzahn asset on the compact profile. Browser audio checks ran silently.
