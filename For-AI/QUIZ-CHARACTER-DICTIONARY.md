# Quiz character dictionary

[`QUIZ-CHARACTER-DICTIONARY.js`](./QUIZ-CHARACTER-DICTIONARY.js) is the runtime and durable authority for the fictional people who open roaming quiz cards. It binds each identity to one portrait, dossier copy, and eligible question categories. Do not randomize a personal name independently from its portrait.

## Runtime cast

| Character | Fictional role | Eligible categories |
| --- | --- | --- |
| Gisela Becker | Besorgte Bürgerin | civic, B1 grammar |
| Rüdiger Schmidt | Grammatikpolizei | B1, B2, C1 grammar |
| Sabine Krüger | Selbsternannte Sprachlehrerin | B1, B2 grammar |
| Uwe Möller | Vertreter der Bürgerempörung | civic, fictional traffic, technology trivia |
| Brigitte Neumann | Sprecherin der Stadtbildwacht | civic, fictional traffic, technology trivia |
| Klaus-Dieter Wagner | Freiwilliges Ordnungsamt | civic, fictional traffic, technology trivia |
| Heike Hoffmann | Nachbarschaftliche Hinweisperson | civic, fictional traffic |
| Dr. Dietmar Schulz | Inoffizieller Zertifikatsprüfer | B1, B2, C1 grammar |
| Hartmut Keller | Para-polizeilicher Nachbar | civic, fictional traffic, technology trivia |

Every organization, office, title, authority claim, and portrait is fictional. The joke targets self-appointed procedural authority, not a real person, agency, nationality, age, gender, or profession.

## Vocabulary and names

The JavaScript authority includes a broad `archetypeLexicon` for affectionate Gutbürger variants and a `nameBank` for future authored identities. These are writing resources, not permission to detach a name from an existing portrait. Prefer alleged jurisdiction, laminated evidence, and procedural certainty over direct insults.

## Question categories

- `civic`: lightly adapted BAMF catalog tasks. Keep `BAMF · AUFGABE` and the task number in the small source label.
- `traffic`: original driving-school jokes. Show `FAHRSCHULE` and the source ID.
- `technik`: original Kugellager history questions. Show `KUGELLAGER` and the `KL` source ID; distinguish Fischer's 1883 precision-ball production in Schweinfurt from Wingquist's 1907 Swedish self-aligning bearing, without claiming either invented every ball bearing.
- `grammar-b1`, `grammar-b2`, `grammar-c1`: original certificate-style drills, not copied exam items. Show the grammar level and source ID.

The passerby speaks the remark, factual context, and question as one conversational line, and the card's main paragraph shows that exact line. Keep the context concise and current: § 10(4) StAG generally names B1 for naturalization; B2 requirements depend on the specific course, training provider, or employer; university admission depends on the accepted certificate and program, with TestDaF TDN 4 in every section generally establishing unrestricted admission; the CEFR has A1, A2, B1, B2, C1, and C2, not B3.

## Walk-up corrections

`corrections[region][topic]` supplies the German and Berlin Denglisch texts and English subtitles for an incorrect answer. Choose the shuffled pool from the question the examiner actually asked. The grammar levels share a pool, `fahrschule` uses `traffic`, and untyped cards use `civic`. The Kugellager cards use `technik`. Never infer a topic from the player's identity.

With voices on, queue the original `quiz-wrong-answer` recording once before any correction or player comment. The recording has its own “Nein! Nein! Nein!” caption and no street actor. The examiner keeps the actor, name, title and fixed voice for the correction. Missing takes retain captions. The score notice shows the right answer. With voices off, reserve the shared caption slot for the correction or, on unbound cards, the three-beat response.

See [coverage of all lines and both regions](../tests/quiz-corrections.test.mjs).

## Visual contract

The nine 512 × 512 WebP dossier portraits live under `assets/quiz-characters/` and are shared by desktop and mobile. They use one raw psychological-expressionist RPG language: broken oil-and-gouache planes, mature asymmetrical faces, restrained eyes, straighter noses, and emotionally contained bureaucratic expressions. Each character sits against the same quiet gray-beige dossier field with no scenery, and every portrait retains a wide top margin that keeps the complete head and hairstyle inside the frame. Desktop keeps a narrow portrait, name, and role column beside the spoken line. Mobile stacks that compact identity above the prompt and choices. The dictionary's office, authority, and specialty remain authoring context rather than card overhead. A missing image falls back to the visible § placeholder without blocking the quiz.
