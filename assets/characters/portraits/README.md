# Speaker portraits

These are square WebP texture regions from the existing front-facing paint.
Load them only during a conversation. The world still owns the original body,
movement and sound. Lip centers are registered in street-character-portrait.js.
Quiz speakers use their existing waist-up portraits.

The source table gives the top-left origin and side length. For the 13
registered down views these are working coordinates. Run
`node tools/pack-street-closeups.mjs` to project them through each
`registration.json` into the native front painting before encoding. The
transparent top margin preserves the original framing and lip registration.
The remaining rows already use native texels.
Compile each square at native size with libwebp quality 97 and compression
level 5, keeping alpha. Inspect each decoded face against the current actor.

| ID | Source | x | y | side |
|---|---|---:|---:|---:|
| stadt-klaus-dieter-klein | assets/sprite-sources/resident-motion/stadt-klaus-dieter-klein/adult-v1/registered/down.png | 167 | 64 | 155 |
| stadt-brigitte-mueller | assets/sprite-sources/resident-motion/stadt-brigitte-mueller/adult-v1/registered/down.png | 171 | 64 | 155 |
| stadt-wolfgang-schulz | assets/sprite-sources/resident-motion/stadt-wolfgang-schulz/adult-v1/registered/down.png | 166 | 64 | 155 |
| stadt-ursula-neumann | assets/sprite-sources/resident-motion/stadt-ursula-neumann/adult-v1/registered/down.png | 183 | 66 | 154 |
| stadt-manfred-din | assets/sprite-sources/resident-motion/stadt-manfred-din/adult-v1/registered/down.png | 178 | 65 | 155 |
| stadt-irmgard-aktenstapel | assets/sprite-sources/resident-motion/stadt-irmgard-aktenstapel/adult-v1/registered/down.png | 175 | 65 | 155 |
| stadt-guenther-tuev | assets/sprite-sources/resident-motion/stadt-guenther-tuev/adult-v1/registered/down.png | 183 | 64 | 155 |
| stadt-hannelore-sparkasse | assets/sprite-sources/resident-motion/stadt-hannelore-sparkasse/adult-v1/registered/down.png | 175 | 65 | 155 |
| crowd-brigitte-bueroklammer | assets/sprite-sources/resident-motion/crowd-brigitte-bueroklammer/adult-v1/registered/down.png | 179 | 64 | 155 |
| crowd-dietmar-din-norm | assets/sprite-sources/resident-motion/crowd-dietmar-din-norm/adult-v1/raw-cardinals-v1.png | 104 | 5 | 330 |
| crowd-guenther-gartenzaun | assets/sprite-sources/resident-motion/crowd-guenther-gartenzaun/adult-v1/raw-cardinals-v1.png | 30 | 9 | 377 |
| crowd-hildegard-brotzeit | assets/sprite-sources/resident-motion/crowd-hildegard-brotzeit/adult-v1/registered/down.png | 184 | 65 | 155 |
| crowd-horst-hausordnung | assets/sprite-sources/resident-motion/crowd-horst-hausordnung/adult-v1/raw/raw-eight-views-v1.png | 169 | 0 | 184 |
| crowd-waltraud-wartemarke | assets/sprite-sources/resident-motion/crowd-waltraud-wartemarke/adult-v1/raw-cardinals-v1.png | 130 | 1 | 296 |
| stadt-ute-ruhe | assets/sprite-sources/resident-motion/stadt-ute-ruhe/adult-v1/raw-cardinals-v1.png | 0 | 4 | 383 |
| crowd-baerbel-brezel | assets/sprite-sources/resident-motion/crowd-baerbel-brezel/adult-v1/registered/down.png | 170 | 64 | 155 |
| stadt-karl-heinz-post | assets/sprite-sources/resident-motion/stadt-karl-heinz-post/adult-v1/registered/down.png | 169 | 64 | 155 |
| stadt-renate-termin | assets/sprite-sources/resident-motion/stadt-renate-termin/adult-v1/registered/down.png | 180 | 65 | 155 |
| patrol-male | assets/sprite-sources/berlin-street-20261022/police-patrol-male-expressionist-v7.png | 25 | 0 | 388 |
| patrol-female | assets/sprite-sources/berlin-street-20261022/police-patrol-female-expressionist-v4.png | 145 | 0 | 321 |
| child | assets/sprite-sources/neighbors/theodore-directions.png | 48 | 94 | 449 |
| crowd-klaus-dieter-knoedel | Sandale standing paint, standing0.png | 55 | 3 | 221 |
| jwd-ede-einbruch | Sandale standing paint, standing0.png | 50 | 603 | 232 |
| stadt-herbert-rasenaufsicht | Sandale standing paint, standing1.png | 66 | 10 | 174 |
| stadt-waltraud-ordnung | Sandale standing paint, standing1.png | 322 | 11 | 174 |
| stadt-erwin-archiv | Sandale standing paint, standing1.png | 584 | 4 | 176 |
| stadt-heinz-mietnachweis | Sandale standing paint, standing1.png | 844 | 5 | 176 |
| stadt-monika-zebra | Sandale standing paint, standing1.png | 53 | 482 | 179 |
| stadt-joachim-fundsache | Sandale standing paint, standing1.png | 319 | 484 | 178 |
| stadt-norbert-faxrolle | Sandale standing paint, standing1.png | 578 | 480 | 180 |
| stadt-edeltraud-trennung | Sandale standing paint, standing1.png | 845 | 483 | 178 |
| crowd-elfriede-eingabe | Sandale standing paint, standing1.png | 51 | 966 | 177 |
| crowd-manfred-mittagsruhe | Sandale standing paint, standing1.png | 317 | 965 | 177 |
| crowd-ruediger-rasenkante | Sandale standing paint, standing1.png | 580 | 959 | 180 |
| crowd-irmgard-aktenordner | assets/sprite-sources/berlin-street-20261022/crowd-irmgard-aktenordner-expressionist-v5.png | 276 | 6 | 266 |
| towelMan | Sandale towelMan-spin.png | 79 | 0 | 144 |
| towelWoman | Sandale towelWoman-spin.png | 79 | 0 | 144 |

The two December Sandale standing sheets are the original locally retained ImageGen masters for the sprite delivery in `1b9b3dba`. Preserve the encoded portraits with the game. The original source SHA-256 values are `b6b276e7322fcef18e425f4c2b4ccda4f751d2ddb453170a2796c6904670e9fe` for standing0.png and `5e4bf99e17e2dd5341ce0f2c4ac234808cc78669d1bf72f7151d95e2c1f30bc9` for standing1.png.

The Sandale turn sheets supply the two frontal busts. The source SHA-256 values are `c49589040e96b3b5209894ada045b465ca5c514fb9ea12e9d55c66d65050b5ff` for towelMan-spin.png and `d44c6e045d06d2a3f7d4edecf1a63d5cb4a989bfe2ad94d90a1825870940fc14` for towelWoman-spin.png.
