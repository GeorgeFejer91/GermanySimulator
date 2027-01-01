# Shorter tabletop announcements

Play the [companion](https://germanysimulator.de/secret-hitler/) or open [Settings](https://germanysimulator.de/secret-hitler/settings.html). Short gives just the call. Cabaret adds period satire in the same take, with no second reading. The last word of the countdown is always the signal to show ballots.

The previous set had 432 of 816 recordings over 20 seconds, with a maximum of 96 seconds. Public calls now run from 1.5 to 7.5 seconds at 1×. The two role reveals take 16.8 seconds each, including time to act in silence. Even at 0.85× the longest track takes 19.76 seconds. Audio loading and manual pauses are outside those times.

## Time at the table

Values are seconds at 1×. Each mean covers eight voices in English and German. The last time column gives the longest new recording for the row across both editions. The preview has one shared version per voice and language.

| Call | Previous short | Previous cabaret | Short | Cabaret | Longest | Reason for the timing |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Nominate | 6.5 | 29.0 | 2.9 | 4.6 | 4.8 | Call on the president and specify eligibility. Leave the debate to the table. |
| Vote | 6.0 | 28.0 | 3.4 | 4.4 | 4.8 | Give players a beat to get ready. End on the reveal signal so everyone shows a ballot together. |
| Elected | 7.7 | 29.2 | 3.9 | 5.4 | 5.5 | Announce the outcome, then flag the three-policy threshold before anyone draws. |
| Rejected | 7.0 | 29.0 | 4.0 | 4.5 | 4.8 | Advance the counter once and mention the consequence at three. |
| Chancellor check | 5.4 | 24.9 | 3.7 | 4.9 | 5.3 | Ask the one decisive question, then leave room for the answer. |
| Chaos | 8.3 | 29.3 | 5.9 | 6.9 | 7.5 | Spend a few extra seconds on the top policy, skipped power, counter reset and eligibility. |
| Legislative session | 8.4 | 32.4 | 5.3 | 6.2 | 6.4 | Separate drawing three cards, discarding one secretly and passing two. Saying “drei Karten ziehen” avoids confusion with “dreizehn.” |
| Choose policy | 5.0 | 25.5 | 3.8 | 5.0 | 5.5 | Contrast the secret discard with the face-up enactment. |
| Liberal policy | 2.8 | 26.8 | 1.9 | 5.7 | 6.0 | Announce the result immediately. Cabaret adds one fictional law and one consequence. |
| Fascist policy | 3.1 | 27.1 | 2.0 | 5.7 | 6.0 | Announce the result immediately. Leave the board-specific power to a separate button. |
| Shuffle | 5.7 | 25.7 | 3.6 | 5.4 | 5.7 | Give the threshold and identify both piles while players handle the deck. |
| Veto request | 7.4 | 28.4 | 5.5 | 5.8 | 6.2 | Identify the five-policy threshold, who asked and who must decide. |
| Veto granted | 6.2 | 25.7 | 3.7 | 5.6 | 6.0 | Confirm both discards and the single counter advance before resuming play. |
| Veto denied | 5.1 | 27.1 | 3.0 | 4.7 | 4.7 | Send the decision straight back to the chancellor. |
| Investigate | 8.6 | 29.1 | 5.4 | 6.6 | 6.8 | Protect the private inspection. Name the party card and say to return it. |
| Special election | 8.5 | 29.0 | 5.2 | 5.7 | 5.9 | Distinguish the temporary choice from the normal order that follows it. |
| Policy peek | 7.1 | 30.1 | 4.5 | 6.0 | 6.5 | State the number, secrecy and unchanged order before anyone touches the cards. |
| Execution | 7.1 | 31.1 | 4.9 | 6.2 | 6.4 | Leave the choice to the president. Stress the sole exception to role secrecy. |
| Five liberal policies | 4.6 | 25.6 | 2.8 | 5.3 | 5.6 | Give the threshold and winner before the closing joke. |
| Hitler executed | 3.9 | 24.4 | 2.6 | 5.1 | 5.3 | Give the decisive event and winner together. No further turn instructions. |
| Six fascist policies | 4.9 | 29.4 | 3.1 | 5.9 | 6.4 | Distinguish the six-policy finish from the election victory. |
| Chancellor victory | 6.9 | 27.9 | 5.3 | 6.9 | 7.1 | State the election condition and policy threshold to explain why the game ends. |
| Sound check | 4.4 | 26.9 | 1.9 | 4.0 | 4.2 | Use a brief question to check audibility before starting. |
| Reveal for 5–6 | 45.0 | 67.5 | 16.8 | 16.8 | 16.8 | Allow 4.4 seconds of silence for the pair to identify each other, then 1.8 seconds to close eyes. |
| Reveal for 7–10 | 66.5 | 92.5 | 16.8 | 16.8 | 16.8 | Separate the thumb and eye cues. Allow 2.85 seconds of silence to identify everyone and 1.25 to reset hands and eyes. |
| Portrait preview | 4.6 | — | 2.2 | — | 2.9 | One saying per speaker and language. This audition is independent of edition and policy rotation. |

## Delivery and verification

The public calls and sound checks use about 124 German words per minute, up from 119. English goes from 129 to 144. These are script word counts divided by total encoded time across both editions. The calculation excludes auditions and role reveals, whose silences serve the table.

The direction was an impatient radio announcer. The new takes use short commands, emphatic stresses and firmer consonants. Selected voices have wider pitch movement. Pacing edits retain the speaker's pitch and the reveals have separate timing. Anger is a listening judgment. No emotion rating or player study was conducted.

In the release check, Whisper matched 792 of 816 whole scripts at 1×, 755 at 0.85× and 720 at 1.15× after normalizing punctuation, case and number words. The two optional rates used pitch-preserving offline playback simulations. This is a strict transcript comparison, so a single joined German compound or differently spelled name counts as a difference. Accents also affect recognition. The assistant reviewed the audio and requested retakes for unclear instructions. No independent human listening test was conducted.

After building, run `node tools/check-secret-hitler.mjs` to decode every recording, enforce the length limits, verify offline files and exercise the controls. Repeat with `--live` after publication. The displayed reveal time includes the playback speed. Changes to `timings.js` require corresponding audio, cache and script checks.
