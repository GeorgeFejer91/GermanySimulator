# Three administrative days · speech and caption audit

The [audio-text catalogue](AUDIO-TEXT-LIBRARY.md) and its selected voice profiles remain authoritative. [campaign-captions.js](../campaign-captions.js) supplies the two Kugellager interior lines, the three invented daily quotations and exact personalized queue and Kripo templates when earlier lookups have no translation. It has no controller, storage, network request or speech synthesis. The existing switch selects German or English captions. Choosing an answer leaves the visible German label intact. Only the spoken reply uses the selected caption language.

## Reproduce the inventory

Run these checks at the repository root with Node. The optional JSON build uses a local `ffprobe` for historical files that have no duration field. It writes one ignored QA artifact. The game has no dependency on that artifact or on ffprobe.

```powershell
node tools/curate-voice-library.mjs --check
node --test tests/campaign-captions.test.mjs tests/english-subtitles.test.mjs tests/law-pickup.test.mjs tests/neighbor-subtitle-sync.test.mjs tests/subtitle-protocol.test.mjs
$env:GS_CAPTION_INVENTORY = '1'
try {
  node --test tests/campaign-captions.test.mjs
} finally {
  Remove-Item Env:GS_CAPTION_INVENTORY
}
```

[The inventory test](../tests/campaign-captions.test.mjs) reads the project scripts in isolated JavaScript contexts and exercises the office controller through a simulated host link. A missing pair or a German line returned as its own translation fails. Identical spellings are limited to the two sheet numerals and three sentences already spoken in English. A structural change to a declaration or producer can require updating the fixture.

The December 16 run produced **2,055 rows** in `output/three-days/caption-inventory.json`, with 1,450 distinct source strings. Rows count catalogue entries and tested placements, so one line can appear several times. Personal calls use example names. Of 640 catalogue clips, 636 have recordings. The remaining four have text. File timing comes from 566 catalogue durations and 70 measured legacy files. Runtime playback follows the actual media clock. A nominal silent reading time is marked `fallbackMs`. Quiz segments share a composite clock when spoken together. User-paced writing, interrupted speech and generated names have no fixed end time.

| Producer | Coverage |
|---|---|
| HUM-01 and welcome | Both recitals in order with speech enabled and disabled, 22 paired segments, the fine-print scolding and both regional welcome scripts |
| Bürgeramt | 52 prompts, 104 selected replies and 104 clerk responses, mirror and portrait, ambient remarks, patrons, fever cast, wrong desk, warnings, registration and collection |
| Queue and Kripo | Four counter names including accents and punctuation, a named greeting and final demand, queue chime, ringing, interrupted-call notes, end-of-call cleanup and stale onset rejection |
| City | Regional dispatch, border, advisers, named residents, crowds, prop dialogue, forms and codes, monuments, park, parking survey, questions and category prompts, all law quotations and train transcripts |
| JWD and Jobcenter | Tour and travel lines, repeat visits and post-arrest monologues. The Jobcenter recording and its English transcript are checked through the shared catalogue |
| New days | Quotation pairs and final applicant defense, including the ring. Checklists, case notes, decisions and ending notices are printed material |

The old office entrance sentence and legacy clerk question array have no live dialogue producer. The current controller uses the registration nodes. The music bus, environmental effects, archival recordings outside the admitted catalogue and unspoken controls are outside the spoken-dialogue inventory.

## Evidence boundaries

The paired test supplies onset and completion receipts to the host. It checks concurrent Knick and Kripo labels in both languages, the overlap cutoff, hang-up cleanup and stale receipts. A second host test selects the spoken presence defense and changes language without changing case state. These tests use simulated clocks and DOM nodes. They do not establish native-device timing, visual fit, word-level alignment, real transport delivery or listening quality. Real-device checks and the rendered office pass remain separate from this source audit. The voice curator verifies public metadata and reports private production profiles as unverified.
