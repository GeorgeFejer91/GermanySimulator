# Gameplay authority

## Core loop

The root game, `3d.html` and Bürgeramt QR companion share `fullscreen.js`.
Each requests fullscreen on load and retries on the first trusted click or
ordinary key press when browser activation rules block that request. Fullscreen
is the whole document so HUD and call controls remain included. Escape or an
explicit exit is respected for the rest of the page visit, including office
entry and name submission; Alt+Enter explicitly toggles fullscreen. Unsupported
or denied fullscreen keeps the ordinary responsive page usable. This controller
adds no frame loop or assets and does not change world/camera geometry.

Fullscreen validation (2026-10-11): the isolated candidate passed 250 deployment
tests, followed by five fullscreen lifecycle checks after adding touch-release
entry. Twenty-two silently muted Chromium cases cover the three entry pages on
desktop/Android emulation and four call families, portrait/landscape, 320 CSS px
and 200% enlargement with actual Pretext. Before/after cold desktop/mobile
budget smoke checks passed with nine accepted inputs and no page errors per run.
They used SwiftShader and do not establish hardware performance. Physical
Android, Safari and listening are untested; WebKit fallback is source-tested.
World reviewers are omitted because this change alters only document fullscreen
and phone controls, with no world, collision, movement, camera or scale change.

The player has three deliberately fictional administration days to complete eight linked procedures. Progress alternates between travelling through the city, locating the correct office, speaking to officials, completing absurd forms, collecting resources, and surviving petty rule enforcement.

Mission order:

1. Bürgeramt — permission to submit an application (`A38`).
2. Hausverwaltung — Wohnungsgeberbestätigung.
3. Bürgeramt — supplementary sheet.
4. Finanzamt — tax registration.
5. Krankenkasse — insurance evidence.
6. Amt für Stadtbild — resolve three nonconforming objects and obtain approval.
7. Ausländerbehörde — residence evidence.
8. Ausländerbehörde — fictional citizenship application and service at the final counter.

### Three administrative days

The campaign starts at 06:00. Free city time advances 1.5 minutes per active
second. The clock stops during mandatory dialogue, the file, transitions,
office, forms and final decision. The independent waiting room, phone, speech,
recovery and fever clocks keep their original owners. Daylight interpolates
between 06:00 and 07:00, then between 17:30 and 19:00. A final-hour notice
appears at 21:00. At 22:00 unfinished duties transfer in order. The morning
paper and Akte show the daily checklist. All three historical quotations are
fabrications. Parking guidance remains local to its district.

- Day 1 ends at the allocated home after the interview and A38. Withheld
  evidence generates M-38/N. Ordinary evidence generates M-38/A.
- Day 2 brings three introductions, a disputed housing account, a replacement
  reference and a tax reconciliation. Resolve a plant, a clipboard, a turn
  on Hartmut’s paving stones and a festival commitment. E exits the game of
  lava. Accepting or swapping duties adds a commitment due at the home before
  17:30. On either of the first two days, E at home offers early closure once
  the required tasks are complete and there is no active pursuit or assignment.
- Day 3 brings the circular insurance demand, street inspection, an objection
  to a real discrepancy in the file and the citizenship application. A hedge
  exception counts as resolved while keeping its untrimmed appearance. The
  final submission reserves the reverse view at Schalter 3. No fourth day
  opens. A missed deadline returns the player to the queue.

`campaign.js` derives the schedule and verdicts from the existing eight
mission positions, tour receipts and a per-run record. `campaign-paper.js`
owns written decisions, the file and annex drafts. A form commits its annex
only on a valid submission for the current mission. The case history stays
in memory. The registration medal persists across runs. The parking survey keeps its separate saved progress.

A signed pavement order covers a specific adjacent public lawn for twelve
active seconds. A successful objection reverses one linked star and records
a note. Other offenses remain. Random audits have a separate Stichprobe entry.
§-Macht clears wanted status on dispatch. Only actual boarding counts as a
removal, and the missing witness is named later. No mandatory task requires §.

The last applicant repeats the player's defense. Cancelling after a named
report or completed pickup gives *Der perfekte Deutsche*. Admitting after at
least two different acts of help and honoring any promise gives *Der gute
Nachbar*. The four acts are protecting the plant, declining to sign, playing
Hartmut’s round and honoring Inga's plan. Filing evidence gives *Der
Staatsfeind*. Leaving gives *Der Mensch*. Other filings receive provisional
approval. Missing the deadline gives *Der ewige Antragsteller*. The optional
distortion comparison was isolated to QA. The shipping camera does not bend
the applicant or shift the desk.

See [the caption audit](CAMPAIGN-CAPTIONS.md) and [the office contract](BUERGERAMT.md).
Run `node --test tests/campaign*.test.mjs tests/city-daylight.test.mjs tests/buergeramt-campaign.test.mjs`
and `node tools/playtest-three-days.mjs` for focused checks. The browser
fixture supplies the interview receipt and introductions and positions the
player near the doors. The paired and neighborhood tests exercise those
events separately.

### JWD home and neighbors

Completing the first registration interview allocates a home through the existing
`onRegistration` reward. The first receipt in each playthrough grants +3 Germanness and reveals a persistent gold form-shaped A38 medal beside the left HUD. Duplicate receipts grant no extra points. After the A38 form is submitted, a hopeful inner monologue introduces the three-neighbor mission; the mission fax and
sausage lead to the house at Berlin's southwest edge: JWD, “janz weit draußen”.
Visit its covered sleeping porch with E. From Day 2 follow and finish the introductory
walking tours with all three adult neighbors. This detour resumes Anmeldung II without renumbering the eight
procedures. A previously saved registration badge alone does not allocate a
house in a new run.

The unlisted `?geheim=nachbarn` URL opens directly at the body-clear paved home
entrance on Day 2 with the three introductions pending. It supplies this chapter's
registration prerequisites (+3 Germanness, one form, allocated and visited home,
and the A38 medal) in memory, without saving an earned registration receipt.
It skips the title, registration interview and monologue. City readiness and
all three selected sprite loads must settle before play starts; failed images
use the existing procedural fallback. Hidden-page startup waits for foreground.
The shortcut is consumed once, and normal URLs retain their original entry.
Completing all three introductory tours and their final acknowledgements resumes
Anmeldung II as usual.

The patched, sparsely furnished home sits between tidy family houses in a six-house
garden suburb inspired by Schlachtensee and Zehlendorf. A second villa/landhouse
row, garden strips, a tree-lined northern edge, two paved residential lanes and a
western connecting path fill the existing southwest block; the eastern exits join
the existing sidewalk. The map boundary and railways stay in place. The AM FISCHTAL
street plate sits below a yellow, black-bordered **JWD** Ortsschild reading
“Janz weit draußen · Berlin”. Both sides read correctly, and its post is solid.
The nearby southwest AMT-BAHN stop is named **JWD**, on the main board and both
platform-end signs; its stable simulation ID remains `suedwest`. The diagnostic
page includes the same JWD platform and entrance steps. The named procedural
station is also retained in the optional satire-kit mode. This is a compressed fictional neighborhood,
not a reproduction of actual addresses. Its villa/landhouse and leafy-garden
references come from the [district's Schlachtensee account](https://www.berlin.de/ba-steglitz-zehlendorf/bezirk-erleben/ortsteile/schlachtensee/schlachtensee-1344335.php)
and [Berlin's neighborhood portrait](https://www.berlin.de/special/stadtteile/zehlendorf/8265200-5170854-schlachtensee.html).
Every house has a body-clear paved approach; reaching home needs no grass offence.
The player's home has one storey, Schwabingen's house two and the Maaslos house three.
Their aligned upper windows, roller shutters, stucco cornices, steep roofs and
rainwater pipes make the wealth contrast visible without moving the entrances
or narrowing the garden paths. The architecture remains a fictional Berlin
villa suburb; the [district's history of Schlachtensee's landhouses](https://www.berlin.de/ba-steglitz-zehlendorf/aktuelles/pressemitteilungen/2020/pressemitteilung.1024262.php)
and [Reddit residents' suburban descriptions](https://www.reddit.com/r/berlin/comments/yzbc0y/)
are references, not a claim that every Berlin suburb looks alike.
Frau Schwabingen is a house-proud Swabian Kehrwoche enthusiast. Heiko Maaslos is a professor of systems engineering (Systemtechnik). His awkwardly assembled clauses and supposedly helpful explanations presume he is right: selective measurements, engineering vocabulary and assumed agreement justify his intrusions. His wife Inga Maaslos works in fictional People & Culture and recasts imposed chores as positive opportunities chosen by the newcomer. Their arrogant, half-lidded expressions and status anxiety underline their demands. Eight-year-old Hartmut speaks six languages; his parents worry about his Latin milestones. Hartmut has a visibly smaller child sprite and his own preference for playing on the paving stones. These are fictional identities and authored personalities. Dialogue retains Berlin Denglisch and the existing English subtitle path.
Frau Schwabingen's written and spoken German is deliberately exaggerated
Swabian: “Ha noi”, “des”, “ond”, “net”, “dr”, “gell” and house/garden diminutives.
Her early greeting, tour invitations, walking remarks, stop explanations and
complaints all keep this dialect, with faithful English subtitles. Her selected
saved voice and advisory dialect-transcription policy are owned by
[`VOICE-SYNTH-PROTOCOL.md`](./VOICE-SYNTH-PROTOCOL.md#implemented-neighborhood-speech-2026-10-14).

Heiko's procedural costume follows the user's visual reference: shaggy sandy
blond hair, light stubble and a brown ribbed zip-neck sweater. His previous
spectacles, bow tie and waistcoat are removed. The private reference photo is
not shipped; the character remains fictional.

The southern houses face three semi-connected gardens. Schwabingen and Maaslos have
clipped hedges, upright gnomes, striped lawns and polished VW-style SUV,
BMW-style saloon and Tesla-style EV silhouettes. The player's parcel has weeds,
ragged hedges, bare patches and a fallen gnome. `jwd-gardens.js` owns the shared
parcels, paved approaches, solid prop rectangles and work stations for both pages.
Private garden grass carries no public-lawn offence. Residents polish their
cars with a cloth; Schwabingen also walks to her hedge and tends it. Their animation clock advances
only in the nearby running simulation. Work pauses for conversations, and gait
comes from accepted physical movement.

Schwabingen keeps Waschmittel and Putzmittel beside her sweeping spot, shows
the cleaner during her introduction, and uses a cloth for ordinary car care.
Her broom belongs to sweeping, rather than walking or washing. The hedge
conversation owns one continuous blackbird visit per tour attempt: descent,
visible droppings on the paved spur, departure, then her collision-aware walk
and mopping. The next tour stop waits for actual arrival and cleanup; pause,
cancellation and replay retain the existing tour ownership.

The satire targets the fictional residents' status anxiety, unsolicited lectures,
selective rule enforcement and backhanded compliments. Heiko frames intrusions
as assistance: formal concern, a selective account of earlier conversations,
claimed agreement through silence, then responsibility shifted to the listener.
His original fictional dialogue never reproduces private correspondence or its
identifying details. Heiko values Hartmut's
six languages but orders his zipper away from the paintwork. Inga gives
unsolicited People & Culture advice about the player's availability, appearance
and participation. Her praise of her own family organization and community work
sets an example she cheerfully expects the player to follow.
The parked cars offer a readable laminated notice; decorative hedges and gnomes
do not advertise an interaction with no response.
Garden complaints draw on anecdotal Reddit accounts of
[long flowering lawns](https://www.reddit.com/r/germany/comments/1cx27c8/do_you_think_a_lawn_like_this_is_acceptable/),
[letters about unfinished gardens](https://www.reddit.com/r/wohnen/comments/1t0tmdd/nachbarin_nervt_wegen_garten_was_tun/),
[hedge demands](https://www.reddit.com/r/wohnen/comments/1od7h3y/nachbar_will_das_ich_die_hecke_schneide/)
and [arguments about wiping a parked car](https://www.reddit.com/r/germany/comments/16f0gad/is_it_illegal_to_wipe_my_car_with_moist_cloth/).
These inspire original fictional exchanges, not representative national claims
or legal advice. No diagnosis supplies the punchline.

After allocation, police capture clears the immediate wanted response and wakes
the player on the home porch, checking body clearance. Before allocation the
station-garden consequence remains. Every return to the home rearms one finite
neighbor visit when the player tries to leave. One resident physically follows
the shared paths to the front lawn and speaks only within conversational range.
Acknowledge the finite exchange and they return to their drive. An active tour
excludes a competing home interception. Lingering in the
garden can invite another complaint after 38 simulation seconds; leaving the
neighborhood cancels the approach. Returning home or another arrest rearms it.
Neighbor invitations and stop dialogue leave movement active and advance automatically after the current speech completion receipt, or readable caption time with voice off. A small black/red/gold halo marks the body-clear paved standing spot. Standing inside it briefly starts the stop; no E, Weiter or Verstanden is required. The halo also leads to home and the next unmet adult. Its translucent flag bands and soft glow breathe in size, opacity and brightness on a 3.2-second sinusoid; reduced motion keeps them steady. During tours its center continuously tracks the current guide at a fixed 65-unit radius through the actual movement arc. At dialogue stops it eases along that radius to a body-clear checkpoint; only after settling and the existing player dwell can the next line start.

`neighbor-story.js` owns the coordinated stop, subject, gesture and exact DE/EN
speech data. Each adult has a full introductory route and three shorter repeat
routes: twelve tours, thirty-one stops and sixty-four utterances in total.
Schwabingen demonstrates sweeping, street responsibilities, manual weed
removal and hedge/bird protection. Heiko moves from his car to winter service,
the overhanging hedge, his doorway and Hartmut's play route. Inga leads from
her EV to the player's shutters and garden, then her own front door, converting
environmental concern and voluntary chores into personal status tests. The
verified federal and Berlin rules, their limitations and the characters' private
inventions are documented in [the source notes](../docs/neighborhood-rules.md).
They stay distinguishable within the joke; no blanket nationwide Kehrwoche,
lawn-manicuring, open-blind or private-car-washing rule is invented.

The guide walks the shared paved paths, waits when the player falls behind and
speaks the stop's lines only after arrival within conversational range. A short
owned travel line may accompany a leg. At the stop, arrival, facing the subject,
gesture anticipation, action and release form one arc; gait follows accepted
ground displacement rather than a timer on a stationary body. The player follows
the route instead of receiving a remote sequence of completed stops.
If another body blocks a leg, the guide plants their feet and the hint asks the
player to make room. Cross-lane recovery includes the full body-clear paved
width and a short backtrack, so Hartmut can pass a waiting body without
walking through Heiko. Every candidate segment still uses the ordinary collision
checks; an occupied escape route waits until it is clear.
Within the guide's 185-unit follow range, the sausage pointer yields to the
character and the follow hint; it returns if the player falls behind. Shallow
phone landscape tours lift the scene and place the hint and dialogue actions
at the side edges so gestures remain visible above the touch controls.

Heiko calls Hartmut through the Maaslos doorway before the child's first reply.
The smaller child walks out, contradicts his father's productivity schedule and
leads both adults to the paving-stone islands beside the player's fallen gnome.
Hartmut owns his replies and travel cue; Heiko retains his own lines even when
the child leads. The child-led leg and its final exchange are required before
Heiko's introduction can finish. Hartmut briefly remains by the play area and
returns to the doorway; he does not become a fourth adult mission requirement.
Heiko's third repeat route recalls him for another short game.

Queued, disabled or caption-only speech keeps the lips closed; a current audible
cue alone selects talking. Recorded playback time and its measured energy drive
the mouth. Browser speech uses its observed start clock and estimated articulation.
Pause freezes both; advancing a line, replacing a conversation or leaving cancels
its cue. Travel captions and stop dialogue share one speaker-owned stream.
The renderer and story data grant no mission credit. Only the current tour's final
completed speech/caption adds its adult to the distinct introductions; duplicate or stale
completion cannot skip a route, credit another resident or replay a child summon.
Every resident-owned German line has one actor/voice/source ticket per playthrough.
The dialogue controller claims it before queueing audio and moves it through
queued, started, finished or cancelled states. Redraw, E/touch repeat and late
start/done receipts cannot enqueue or restart a consumed ticket. A completed
line is skipped on a later interaction; an interrupted line remains available
as a readable caption, with no second recording. Each next line owns its own
receipt and only the current dialogue/index may complete it. Other city dialogue
keeps its existing repeat control. An introductory tour now starts with one
follow invitation; the first stop owns the resident’s single self-introduction.

The four painted walking directions retain accepted displacement and family scale;
authored gestures map to the current stop and release before walking resumes.

The neighbor scene focuses on Frau Schwabingen, Heiko, Inga and Hartmut. Ede’s
former repeat-visit encounter is [archived](../levels/neighbors/archive/ede.md);
his retained voice/art/profile records are not active spawn sources.

Direct neighbor entry and approaching the allocated home within 1,200 world
units activate the neighbor scene policy. Protection latches for the whole unfinished chapter. Leaving the home radius,
interrupting a tour or moving elsewhere cannot restore police. Only all three
completed adult introductions, no active tour and departure beyond that radius
restore city policy. Returning to the neighborhood activates it again. Entry clears wanted
status, warnings and pending police contacts, cancels law pickups and lets
existing police cars drive off through their ordinary physical exit. An escorted
citizen retraces the recorded collision-checked escort path before regaining
their original route and velocity; a blocked return waits without teleporting. No new
police controls, arrests, stars, violation alerts or offense audits run in this
scene. Keyboard/touch law dispatch is disabled, including after all adult
introductions and on repeat visits. Police UI and the law control/status are
hidden. Resident movement, garden collision and Hartmut’s authored entrance
continue normally.

Only the existing synthesized 8-bit German national anthem loops here, at music
bus gain 0.14 (ordinary city music is 0.4), with existing foreground ducking and
the music toggle. Direct entry skips intro/sung music; scene entry cancels an
already playing city track and its scheduled sources. Hide/mute/office cleanup
keeps its existing ownership. Leaving restores the ordinary playlist policy.

A plump, pale Weißwurst fixed at the top of the screen points its glowing red end toward
the current mission's actual office entrance. It follows all eight procedures;
during Stadtbild work it selects the nearest unfinished object, then the office.
The original 3D model has a slightly longer, tapered body, juicy gloss, pinched
casing necks and visible twisted wrapper fans at both ends, with only a gentle bend. It is drawn by the same
renderer with larger, dark-outlined Schwarz-Rot-Gold Fraktur “Wegweiser” printed directly on its surface. It sits at the top
centre between the status controls on wide screens and below the shared top rail on narrow phones. The model and
procedural fallback share the shape and glowing end. The surface print flips
its orientation when needed to keep the word readable while the pointer turns. Measured print and notice/file-rail clearance follow font loading, resizing and enlarged text.
Its 3D rotation pivots about one quarter of the way in from the non-glowing end,
so the body centre and red tip swing around a fixed HUD anchor. Its bearing follows the full camera-relative ground direction, including depth: it tilts toward/away from the viewer as well as turning across the screen, without an unrelated axial spin. It is a
compass bearing, with existing streets, crossings and interaction rules
still governing travel. It hides during title, dialogue, file/modal, office and
end states, and within 36 units of its target. It has no collision footprint.
When enlarged controls leave less than 160 CSS px between the top rail and lower
controls, the sausage yields to the mission in Akte instead of covering controls
or shrinking its surface lettering beyond readability. It returns when space is available.

The Bürgeramt's exterior door glows and emits outward rays while the city is
active. A slow nine-second black/red/gold cycle and 2.8-second brightness pulse
mark the actual fitted entrance; black keeps a charcoal door and pale luminous
edge. Pause/dialogue freezes the effect; reduced motion keeps steady gold.

### Klein-Korinthen parking survey

The yellow sign south of home points along the paved garden promenade to
Klein-Korinthen on the same third-person city map. Keep the tall clubhouse and
Frau Schwabingen's painted 30 cm notice beyond the promenade so they leave
the three introductions in view. Dietmar opens the optional survey and recalls
an introduction to Heiko or Frau Schwabingen when one has happened. Neither
tour is required. A0 grants permission and E31 calibrates the folding ruler.
The club's fictional limit is 30 cm. Residents use Berlin Denglisch with
independent English captions. The station readouts use the narrator.

From the sidewalk a player measures and counts each car at most once.
Moving, pausing, leaving reach, or losing focus interrupts a measurement.
A second interaction files the measured vehicle only if its gap exceeds
30 cm. Reporting the chairman's BAR VK 1 changes Ute's reply and the C5
review. Five distinct reports unlock C5 and Gisela's membership card.
Acknowledging the handover awards one Germanness point once. The
local quest saves independently of city paperwork and validates any compatible
legacy survey progress. Four crossings connect the two streets through the
central square. The main city HUD shows the local objective in the district
and resumes the previous objective outside it. The station approach and rail
perimeter follow the last row of bays via `ParkingSurvey.southExtension`.

### Gameplay paperwork

Building interiors follow the shared [intro/outro protocol](./LEVEL-TRANSITIONS.md):
open the destination door, consume the surroundings as a Gaussian vortex, then
dissolve the destination last. Forced ejections pull the actual first-person view
back through its original entrance, with flames on punitive office/flame exits,
then reverse that vortex to rebuild the city. Voluntary leaving returns immediately
to a body-clear point outside. Ordinary office dialogue and forms use a shared
indoor room; outdoor JWD, street conversations and Stadtbild work keep their city
flow. Every structure has a visible door, including procedural fallbacks.

Keep the **Germanness** gauge, numeric 0–15 score and law-power threshold salient and continuously visible during city play. Hide the city rail throughout the Bürgeramt episode, including direct entry, and restore it on returning to the city without changing progression. It is the player's ongoing progression goal. Use a compact horizontal Schwarz-Rot-Gold rail at the top-left and the subtitle language control at the top-right, with matching safe-area margins and top alignment. The compact **Liste / M** button shows the checked count, current day and clock below it during the campaign. The earlier **Akte** button remains on standalone chapters without a campaign. At extreme text enlargement, reflow the toggle beside the file tab below the full-width meter; preserve readable type. Move that same gauge into the opened file header. On the compact checklist, keep the full gauge and A38 medal in the detailed file or collection so the tasks have space. Police status appears only while wanted; energy becomes an edge warning at 35 or below. Full energy, forms, Pfand, the sausage collection, the current rule, controls and audio/subtitle settings belong in the opened file. Its Laufzettel, Verlauf, Stand, Sammlung and Bedienung pages keep the ordinary small-screen view readable; long documents and enlarged text have a vertical reading fallback rather than ellipses. Opening the file pauses city simulation and releases held movement input; M, Escape or Back returns to play. A committed speech notice remains visible inside the file.

#### Mission boards

Press M or tap **Liste** to open the current **Laufzettel**. At the JWD home
door, **Aushang lesen** opens that same sheet. Reading it never ends the day
or takes on a commitment. The blue row identifies the current step. Accepted
tasks receive a check and a strike through the text. The stamp and city count
show completed duties on today's sheet. Inga's promise has its own note and
deadline. The first page always opens at the top. **Verlauf** retains the
longer file history and the other days.

When the available window is at most 740 CSS pixels wide or 540 high, the
campaign skips the reminder paper and its motor sound. The small sheet keeps
Akte, subtitles and Zurück at the top. Akte goes to the full file, including
the other tabs. The long version remains readable by scrolling, including
a two-day backlog and enlarged text.

The morning transfer stores the keys of unfinished tasks, never a copy of
their status. Their rows stay on the new sheet after completion. The next
morning takes only unfinished ones forward. `GermanyCampaign.board` reads
the same receipts as `due`. Individual adult introductions and Stadtbild
checks are partial progress. The third inspection redirects the player to
the city office for Stempel B. The last row waits for the actual desk decision.

Inside Klein-Korinthen an optional six-step list precedes the daily sheet.
Survey permits, measured cars and reports come from `ParkingSurvey`. Its
membership never increases the daily tally. On leaving the area or obtaining
the card, the daily route takes over again. The saved membership survives a
campaign replay just like the existing medal.

Leaving the Bürgeramt before certification invalidates its counter admission.
After certification the player may defer A38 with **Zurückstellen** or Escape
and return to the same office. The housing record and reward survive.
A deferred form loses its unsubmitted entries, consumes no receipt and cannot
cancel a later attempt. The standalone Bürgeramt retains its self-contained
result and replay. A campaign deadline reprints the same case reference in
the ticket and the dismissal.

#### Fax reminders

On larger screens the mission arrives as a small fax when its title/instruction changes. Give it 12 readable seconds after its 1.08-second arrival, then retract it for 150 seconds before the next quiet reminder. Incidental pointer hover never pins it; keyboard focus may extend reading, and M/tap always opens the complete instruction. Defer new instructions during dialogue, warnings, other modals, the office or a hidden page. Interrupting a displayed reminder starts the 150-second gap instead of replaying it after each bark. The complete DOM paper and text assemble/dissolve through screen-space 2D Gaussian alpha splats on both arrival and departure. The existing synthesized fax motor, roller clicks and paper noise begin with each transition and supply its Web Audio clock; priority interruptions cancel both immediately. Reduced motion or unsupported masks use immediate appearance/removal with the same bounded cue. This is a HUD effect, not a 3D reconstruction, and must not load Spark or the omen renderer.

Short city notices use one edge slot below the measured top controls and above the touch dock/caption strip. Show at most one notice, prioritizing enforcement, law unlock, a collection reward, region change, then ordinary status. Event owners retain their text and lifetime; lower-priority notices can reappear only while their original event remains active. The slot uses at most 34% of viewport height, with vertical reading for long notices. If no readable slot remains, move reading to the paused file instead of covering controls. Mission paper is deferred during speech and notices. Keep the full-width controls footer, persistent logo, mission card, rule card and sausage collection meter out of the ordinary playfield. The title screen retains the Grand Theft Amt identity. The Bürgeramt episode retains its own HUD without the Germanness gauge.

### HUD placement and attention

The two-page welcome/mission briefing arrives as a perforated fax sheet feeding upward from a stationary screen-bottom output slot. Its 1.1-second CSS feed runs on initial appearance and clips the moving paper at the output slot; Continue or E keeps the existing two-page progression and exact narrator/subtitle pairing. Reduced motion shows the complete sheet immediately. The initial feed plays the [recorded fax cue](MUSIC-SOUND-DESIGN.md#welcome-fax-feed-welcome-fax-feed-2026-10-15) beneath narration, including in reduced-motion mode. The FAX 3000 PRO housing is a fixed-angle Blender render from `tools/build-welcome-fax.py`. The sheet meets the rollers 8% down the image. Continue/E, replacement, tab hiding and page navigation cancel its one HUD-owned cue. The decorative machine owns no input, speech, timer or mission state and clears when the briefing closes; enlarged text keeps the full reading body accessible while the Continue action stays visible. Existing Pretext0.0.9 measurements cover the paper heading, text and action.

Use symmetrical outer margins, stable anchors and consistent gaps; allocate each region by its role before measuring its text. Equal visual weight does not require identical widths. Keep the moving scene central. Pretext 0.0.9 measures bounded labels and captions after fonts load; CSS Grid/Flex owns placement. Resize/content changes are batched, with bounded text caches and no idle polling. A no-fit result reflows or opens a reading surface, never silently shrinks or clips critical text.

Ambient character lines, rule readings, driver reactions and inner monologues use the shared bottom caption strip, with speaker identity at the beginning. They do not also display a paper bark. The subtitle language control selects German/Denglisch or English; it never disables captions. Voice-off events keep a bounded timed reading. Law-power quotations are audio-only, including with English subtitles enabled. Spoken speaker names and source lines appear only in subtitles. City dialogue keeps its repeat and continue actions. Automatic neighbor dialogue, including the post-arrest lecture, uses only the subtitle strip. When a lecture has no audio, the captions follow the same active reading time that gates movement. A quiz shows the full question and answer choices after the citizen finishes speaking or the silent reading ends. Caption parts follow the existing audio or speech-boundary clock and clear on cancellation.

Research checked 2026-10-11: [Xbox subtitles/captions](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/104) and [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/if-any-subtitles-captions-are-used-present-them-in-a-clear-easy-to-read-way/) support short, readable captions, speaker identity and non-overlapping placement. [NN/g visual design](https://www.nngroup.com/articles/principles-visual-design/) supports balance and hierarchy; [cognitive load guidance](https://www.nngroup.com/articles/minimize-cognitive-load/) supports removing redundant visual demands. The one-notice policy and 34% height ceiling are this game's design choices, not universal research thresholds. [Xbox time limits](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/116) motivates keeping mission/rule details accessible in the paused file. These changes do not establish full accessibility-guideline compliance.

Validation on 2026-10-11: all 460 Node tests passed. Five city viewport checks and four assigned-counter office checks passed, including caption/source switching, coincident notices, native file ownership, typography changes and 200% enlargement/reflow. Six Intel Iris Xe browser benchmark runs passed the repository budgets, accepted every measured movement input and reported no page errors; measured input p95 ranged from 31.2 to 61.5 ms. These are isolated, silently muted browser checks with simulated events and Android emulation, not physical-phone, listening or complete natural mission-chain evidence. The final change preserves the published `d3943c2` world and office simulation files; physics/camera reviews of the earlier candidate are background evidence rather than a review of a newly changed world runtime.

### First Bürgeramt visit

The first mission enters the existing first-person Bürgeramt episode. The physical QR sign opens the phone name form; only valid name submission reserves a private letter-code ticket after normally two or three earlier calls. The phone displays that code without a Schalter, then confirms receipt before the host activates its counter gate and appointment events. The physical four-row Anzeige is the sole visual code-to-desk map: Schalter 1–4 each show a code from room entry, with a new-call attempt every 3.2 scene seconds and a protected 30-scene-second window at the assigned counter. There is no host assignment banner or duplicate called-code HUD. E at any counter triggers its existing refusal unless the received ticket matches that counter's active board call. Wrong-counter/refusal speech does not pause that deadline. Optional character conversations and the automatic Aktenkurier encounter retain their queue pause.

The first Anmeldung uses the existing two-answer interrogation. Frau Knick stays centered, with reply boxes to her left and right and black-red-gold borders. Registration choices remain visible while her prompt is read and become available afterward. A selection reads the player's exact answer, plays Knick's response, and advances automatically. Speech has plain in-scene captions and no decision panel. Silencing the connected companion permits completion, awards the registration badge once, and preserves the A38 handoff; answering the police call retains the existing cancellation outcome. Hidden/disconnected phones and late arrivals forfeit the ticket without a popup. The expired companion is stamped “Termin Verfallen” and can request a new number through the same URL. Every browser joining that invitation owns a separate name, ticket and receipt; one person’s expiry does not retire the shared invitation or another ticket. Any received, currently called ticket can own the main interview at its matching Schalter. E uses generous nearby targeting, and a single mouse click selects visible interactive objects. Optional encounters return automatically after speech and gradual release and cannot change ticket gates.

The episode uses German dialogue as a local exception to Berlin Denglisch. It shares the root runtime, renderer and assets. The unlisted `?geheim=buergeramt` route reuses the same episode for testing. Admission, phone controls, timing, pause rules, mix and visual beats have one current authority in [`BUERGERAMT.md`](./BUERGERAMT.md).

## Design, flow and access checks

Use the selective design/evaluation routes in `SKILLS.md` when a task introduces uncertainty. State the intended player effect, distinguish observations from assumptions, and choose the smallest decision-changing prototype or check. A tuning model must cover the disputed mechanic; report seeds/trials, player policy and omissions. Targets remain provisional until accepted by the owning gameplay rule.

For mission/layout changes, check the natural prerequisite path, failure/retry, cancellation and resource reachability before using debug shortcuts. Newcomer wayfinding and satire comprehension need player evidence; simulation success alone cannot prove them.

Questionnaire signatures retain pointer drawing and also expose native Sign and
Clear buttons. Both routes update the same signed validity; clearing invalidates
the signature. `modal-focus.js` owns labelled modal entry, focus containment,
inert city controls and focus restoration. Text editing must not issue world
movement or interaction commands. The modal Jobcenter still accepts immersive
movement, and restored focus on a HUD button must not strand city input.

Review relevant access barriers using the [Xbox Accessibility Guidelines](https://learn.microsoft.com/en-us/xbox/accessibility/guidelines): critical cue alternatives, captions/speaker identity, keyboard focus, touch alternatives, transient text and reduced motion. Distinguish UI time limits from deliberate game pressure; retain the authored three-day deadline unless the user changes it. Automated DOM checks provide partial evidence.

## Controls

During nearby street speech, press `E` or tap the zoom hint to frame the current speaker. The line continues from the same point. In a street close-up the player turns toward the speaker and the view settles over one shoulder, keeping both people planted. This also applies to automatically initiated conversations and quiz introductions. Travel captions and background chatter keep their ordinary view. Press `E` again, use Escape or start moving to leave the close-up. The view resets when the line ends. Higher-priority mission actions still take precedence.

With an idle resident, the talk action starts a short conversation. Merz gives one quote per visit. You can leave a casual conversation by moving, pressing Escape or using `E` again. Spoken information advances with playback or the timed caption when voices are off. Welcome pages, plaques, choices, payments and locked story scenes keep their own controls. Recorded speech drives mouth movement from its timing data or the individual recording’s audio level. Browser voices use word boundaries where available.

- Desktop: WASD or arrow keys move; hold R to run at twice the current walking speed in the city and Bürgeramt; Shift retains its existing sprint speed. E interacts; `§` or `Q` activates the law power after unlock. R uses the city's existing sprint energy and enforcement rules; combining R with Shift does not stack speed boosts.
- On the untouched title screen, pressing `S` or clicking/tapping the unchanged `S` in `SIMULATOR` is an intentionally undisclosed shortcut that starts the game after the HUM-01/DE questionnaire.
- Phone: in the Bürgeramt, the left joystick moves, swiping the scene looks around, and a double tap selects the nearest visible interactable near the tap. The city keeps its directional dock and action controls.
- Leaving or backgrounding the browser releases held movement input; returning to the game never resumes an abandoned key press.
- The game does not request motion permission and has no device-tilt or recalibration controls.

## Systems

**Germanness wardrobe**

The city score stays at 0–15. The visible outfit advances through levels 0–10 at scores 0, 1, 3, 4, 6, 7, 9, 10, 12, 13 and 15. Each intermediate point adds a smaller detail. [The rank table](../germanness.js) owns the cutoffs. The [clothing notes](../assets/models/ALLTAGSKUNST.md#hans-peters-germanness-wardrobe) cover the kit and references. The 3D player and the underlined Germanness label both read the current score from the bridge. A loss removes the last garment or detail, while the law power stays unlocked once earned. Re-entry and direct starts use the supplied score.

Open the label or the file’s Stand tab to try on a level. The slider changes only a front and rear photo of the same model. It uses the shared renderer when the photo changes. Returning to the tab restores the actual outfit. Keep player identity, movement, collision, speech and rewards independent of the preview.

City paperwork opens only for the current mission’s form. Each visible presentation owns one mission/type receipt; valid submission consumes that receipt before rewards or return callbacks. Invalid fields retain the same presentation for retry. Hidden, stale, duplicated, cancelled and replaced forms cannot advance a mission. Leaving an indoor visit or restarting the direct Bürgeramt episode retires the old receipt; a departed ordinary-office dialogue cannot reopen it. Required declarations retain their complete German labels. Narrow and enlarged layouts wrap the form’s fields and actions, and the existing Pretext measurements cover its visible labels.

Direct Bürgeramt entry remembers the page/query entry route through its return to the city. Accepted A38 submission shows its completion and replay panel once. Normal city entry instead starts the neighborhood monologue; the two completion presentations cannot overlap. Direct replay clears the old form and result before starting a fresh episode.

The spoken welcome after the humor declaration (including the `S` skip) has
exactly two popups: goal/forms, then street/crossing/Brandmauer rules. The full
regional text is readable immediately and each page starts its matching browser
narration automatically when voices are enabled. The title screen requests the
browser voice list early. If the first official reading lacks its language,
it waits up to 1.5 seconds for that language, even when other voices arrive first.
The [local speech fallback](./AUDIO-TEXT-LIBRARY.md#local-computer-speech) covers
unavailable or failed starts. Advancing cancels pending and playing speech.
Only `WEITER` / `NEXT` appears
in the popup. Advancing cancels unfinished narration. The second advance opens
the first daily order in campaign play or announces the Bürgeramt objective otherwise. Preserve authored English
subtitles for the combined sentences. This opening is an explicit exception to
the ordinary speech-start text reveal; muted or stalled narration never hides
its instructions. On narrow/enlarged layouts, keep Next anchored and allow
vertical reading of the complete copy. Other dialogues retain their presentation.

- The Jobcenter occupies the eastern Berlin parcel beyond the Fundbüro, with a south-facing entrance and a pedestrian path to the middle road. Its original procedural facade adapts the official photograph of Jobcenter Berlin Mitte, Müllerstraße 16: light square tiles, a glass-block stairwell bay, flat canopy, red-framed customer doors and the Jobcenter sign. E at the door starts an optional first-person encounter without changing mission, wanted level, energy or inventory. The unlisted `?geheim=jobcenter` URL opens directly inside that same encounter after renderer readiness, skipping the title, humor forms and welcome. It records a body-clear exterior doorstep for normal ejection, waits while the page is hidden, and consumes the direct entry once; leaving does not reopen the encounter. The city and its music pause for the visit.
- Inside the Jobcenter, a distant flame appears within a faint amber-red tunnel of emissive haze against black, with the original black entrance door available as an exit; there is no visible floor, horizon, wall or movement boundary. WASD and arrow keys move relative to the view; Page Up/Down adjust pitch, mouse/trackpad movement or dragging looks, and R/Shift runs. The cursor is hidden over the scene. On touch, dragging the left part of the screen moves and dragging the right part looks. Two fingers take priority over single-finger controls: spreading and holding them moves forward, pinching and holding moves backward, and returning to their initial separation stops. A 10 CSS-pixel neutral band filters jitter; another 65 pixels reaches 7 m/s running pace forward or 3.6 m/s walking pace backward. The gesture moves the player on the plane rather than changing camera FOV. Lifting/canceling either finger, adding a third, pausing, blurring, hiding or rotating stops touch movement; remaining fingers must be lifted before a new gesture. E beside the entrance, touching that door, or Escape provides an immediate voluntary exit. Approaching within 13 world metres starts the supplied overlord recording once per visit. Proximity enlarges the flame, while the final MP3's hash-bound acoustic cues, sampled at native media time, drive closed, open, rounded and contact mouth shapes; its measured energy and attack envelopes drive brightness and flame tongues. Its face has the paired slanted gold eyes above a burning almond-shaped mouth. Radial fire fissures and an incandescent rim surround a black cavity that opens and closes with the existing native-media speech energy; there are no teeth or rigid horns. The tunnel haze stays anchored to the flame, recedes with distance, softens on approach and has no collision. A synthesized bass rumble swells in measured speech pauses and stays low under the final dismissal; its native-media cues also drive a slight camera shudder and brighter fire. The last spoken command drives a smoothed red-to-white heat rise, faster fire and a larger final growth surge, without delaying native-ended ejection. Retreat remains possible throughout speech. Reduced motion retains growth and speech brightness but removes turbulent cycling, attack pulses and camera shudder. Pause, blur, hidden-page, failure and exit synchronously dispose the rumble source; resume recreates it against the current voice time.
- The recording's natural `ended` event starts the shared fiery forced ejection and reverse vortex, returning to a body-clear point outside the door; an occupied point retains the valid entrance position. The exact existing subtitle rail accompanies the speech. Voice-off, failed playback or eight seconds without media progress uses a bounded silent caption path for the clip's duration. Hidden, blurred or paused visits suspend media and input. Every exit invalidates old callbacks, stops/releases media and synchronously disposes the rumble. The shared owner retains the actual interior view for the pull, then performs scene teardown and restores city controls/music through its single return receipt. Voluntary leaving has no pull or vortex. The [building transition protocol](./LEVEL-TRANSITIONS.md) owns timing, reduced motion, failure and cleanup; there is no separate Jobcenter outro renderer or scheduler.

- Krügers Kugellager is a Germany-side takeaway storefront on the street near the Späti. Its bearing-marked 3D facade and counter dialogue advertise Kugellager to go; interacting opens a German-only two-line menu exchange without adding a purchase currency or altering the mission chain.
- A civilian car honks as soon as it brakes because the player steps into its lane. Its driver shouts one short angry line through the shared speech/text broker; only that directly obstructed car reacts, while a prolonged stop brings longer, repeated horn blasts. Berlin drivers use Denglisch and Deutschland drivers use German only. The horn remains audible beside the shout, and the driver interrupts lower-priority ambient speech while leaving train and critical dialogue intact.

- Running for too long, jaywalking, lingering on roads, evading an active police approach, random petty audits, and entering protected lawn can raise the wanted level. A continuous 2.6-second stay on ordinary forbidden grass or a road outside a marked zebra crossing adds a wanted star; the protected police garden responds after two seconds and remains deliberately harsher. Repeat violations escalate the wanted stars up to five and call progressively larger police responses.
- From two wanted stars onward, the first police car brings in a locally bundled recording of an authentic Polizei Essen Martinshorn. Its volume follows the nearest response car and rises modestly with the wanted tier; a separate CC0 German police-car pass-by recording punctuates close approaches without stacking on every frame. Pausing in a modal, clearing the response, or dropping below the car tier fades the loop. Missing recordings retain the existing synthesized violation siren.
- Schrebergarten and police-garden grass trigger deliberately disproportionate enforcement. The marked police-garden path is safe.
- Each fresh footfall crushes four-blade tufts. The injury spreads every 75 ms of active city time along connected turf, turning the whole lawn into dusty Berlin stubble. Shared edges carry the blight. Paving, the diagonal police path and separate lawns stop it. Damage lasts for the run. The tally counts each tuft once, including secondary losses. Standing still and retracing dead turf cause no new impacts. The 270 ms grass squeak uses the effects mix. Reduced motion suppresses wind, spray and departing flower ghosts.
- Up to three nearby pavement walkers respond to fresh trampling. For 6.5 seconds they approach the player inside their own legal corridors and call “RASENMORD!” in turn in their own recorded voices. They yield to quizzes, arrests and the neighborhood chapter. A distant player loses the crowd. Witnesses and the blight cannot issue stars, fines or mission credit. Private lawns can die without a public-lawn offence.
- The first officer called by a grass violation shouts the region's grass-specific line: "NICHT ÜBER DEN RASEN!" outside Berlin, or "Nicht auf ze grass, bitte!" inside it. Other offenses retain rotating police barks. Heinrich Wachtmeister owns the voice; exact selected recordings are defaults, and missing or failed recordings retain his caption fallback. Automated word and ownership checks do not establish perceptual listening.
- Police contacts use one-star warnings, two-star €35 warning payments and arrest from three stars upward. Warnings and payments keep the player in place and preserve energy; the final payment action debits the fictional €100 account exactly once and reports its balance (overdraft prevents a mission softlock). Lower-tier car contact does not cause damage. Arrest clears the response and returns to body-clear paving outside the existing home without granting registration, keys, introductions or mission credit. The next movement/E attempt summons one of three neighbors along a validated paved route to the actual waking point. One of 24 character-owned monologues then locks movement until its real recording completes; failed/disabled speech uses the complete active reading duration. Hidden/paused time cannot consume that duration. Shuffled speaker/story bags avoid immediate repetition. The existing `neighbor-punishment.js` inventory and [researched production record](../docs/engineering/POLICE-ESCALATION.md) own the source mapping and acceptance. The stars and equipment mapping are fictional escalation for satire.
- Every new response actor is staged beyond the active camera before approaching. One star calls a foot officer; two add a silver-and-blue `POLIZEI` car; each subsequent star adds another car; four and five add one and two helicopters respectively. Police officers use male/female patrol, protective, riot and heavy painted sprite variants by wanted level, with shared demand-loaded textures and displacement-driven gait. Existing 3D officers remain the missing/loading-art fallback. Response cars retain physical off-map retirement and full-body collision. Helicopter pressure remains tied to forbidden grass; the 5.8-second contact gate remains.
- Pursuit cars predict the player's smoothed movement vector, fan into separate slots ahead of that trajectory, brake at the intended roadblock, and select interception slots roughly 175–250 simulation units from the player when still. Targets are projected to a road position that clears the complete car body; foot officers pursue off-road players. This makes several cars cut off escape paths without leaving the roads or forming one homing stack.
- Randomized civilian traffic continuously follows the horizontal road lanes and their bounded off-map approaches. After the initial preplaced population, cars appear only with their complete body beyond WORLD and outside the current camera view, then drive in. Lane recycling and police retirement require driving to the same hidden off-map endpoints before removal; collision remains active. The vortex alone may swallow a visible car, and its replacement enters off-map. The Berlin side uses only classic Volkswagen Type 1 / Beetle silhouettes; the Deutschland side outside Berlin uses only boxy retro DDR Trabant caricatures. Cars brake before the player and one another, so standing in a lane holds up the vehicles behind the first stopped car. The directly obstructed driver answers with repeated angry synthesized horn blasts until the lane clears. WebGL uses complete original Blender models for Beetles, Trabant 601s and German police estates. Fitted windows, curved trim and integrated lamps belong to each model; wheels roll from actual travel and stop in queues or paused dialogue, with front-wheel steering through turns. Police estates carry one low-profile blue lightbar. A missing model keeps a complete code-native 3D stand-in. No manufacturer logos are used.
- Every civilian car on the middle street eventually and voluntarily turns into the fenced construction site beside the western Schrebergarten. It follows the gravel access route into the aggressively rotating `WIRTSCHAFTSWUNDER!` vortex, spirals and tumbles down while shrinking, visibly crushes, and disappears at the black center before respawning at the far outer edge of its original lane. The layered surface ripples continuously; each ingestion drives one stronger shockwave, a short burst of blue-white lightning from the mouth, and a synchronized synthesized thunder-crunch through the shared sound-effect bus. The cars remain the existing traffic actors; the renderer does not create decorative duplicates. The set piece satirizes misplaced faith in the car industry and the value swallowed by institutional complacency.
- Ground movement uses bounded circle/body-versus-world checks: player, ordinary citizens, featured NPCs, foot police and cars keep separation from buildings, street furniture, mission solids, trains, ground responders and one another. Ordinary citizens remain within their authored body-clear sidewalk/platform corridor, reversing or yielding at its ends; cross-street citizen routes are not currently authored. Faster walkers on the same sidewalk or platform ease toward the passing lane as they approach a slower walker. They leave the lane free for oncoming traffic and return after both bodies clear. Each lateral change still needs a clear path. Axis-separated slides, both side-step directions and bounded reversal/rerouting resolve corners without a heavyweight physics engine or pass-through crowds. Route-walking sprites abandon a persistently blocked direction; walking gait follows actual ground displacement so blocked feet hold still. The player's intentional jaywalking and authored police pursuit retain their existing gameplay rules. Perimeter trains preserve their hard same-track gap and stop before complete grounded obstacle bodies; helicopters intentionally remain airborne. Verify these rules through [`OBJECT-CONSISTENCY.md`](./OBJECT-CONSISTENCY.md).
- Pressing E within talking range addresses the nearest eligible resident once mission and door interactions have been resolved. Each casual request selects one German remark. E can request another, movement or Escape ends a street chat, and a completed line returns control without an acknowledgement. Actual decisions such as a €35 payment and quiz answers still wait for input. A distant passing remark can be focused without restarting it.
- During a direct street conversation or quiz prompt the city camera pans and zooms toward the speaker's upper body. Both characters keep their own positions and depth. The speaker's existing sprite can use a sharper version of its standing frame while its mouth follows the voice. Movement, gestures and equipment still use the character's own animation frames. Reduced motion cuts directly to the speaker and back. The examiner's portrait appears on the answer sheet only. Walking tours, ambient speech, plaques and quiz feedback stay wide. See [speaker verification](./SPEAKER-CHECKS.md).
- A building fades smoothly only when its currently visible opaque loaded or fallback meshes obstruct the actual camera-to-player-body sightline, and smoothly restores its authored materials when that sightline clears. Contact, proximity and footprint overlap alone do not trigger fading; roofs below all player-body sightlines, clear gaps and native transparent glass are nonblocking. Only obstructing instances fade, glass keeps its authored transparency, sprites obey building depth and faded buildings remain solid. Both independent reviewers verify this through [`OBJECT-CONSISTENCY.md`](./OBJECT-CONSISTENCY.md).
- Police cars use road-based interception with acceleration, braking and curved forward/reverse steering. Their complete oriented bodies remain clear of people, other cars and street solids through both travel and turns. A blocked car brakes and maneuvers safely or waits; foot officers handle pursuit away from roads. Preserve the existing wanted progression, interception purpose and sirens. Verify these behaviors through P6 in [`OBJECT-CONSISTENCY.md`](./OBJECT-CONSISTENCY.md).
- Code-native player and police gaits follow actual distance travelled and settle while stationary. Accepted painted sprite actors share one uploaded atlas texture per character kind; only their lightweight UV selection differs, so crowd density does not duplicate the six full atlases in GPU memory. Four-direction walks advance from actual ground distance, and direction changes use planted whole-body transitions.
- Zebra crossings span the full carriageway on the approaches to actual street intersections instead of overlapping in their centers. Each junction uses a paired north-and-west crossing with inward-facing pedestrian signals at both ends; one signal pole per crossing also carries its pedestrian-crossing sign. A rewarded crossing starts at its pavement approach, stays within the marked strip, and ends on the opposite pavement. Returning to the starting pavement, stepping off the strip, or starting inside the road earns nothing. Entering on red earns nothing. A completed green crossing earns one Germanness point, while visibly waiting at red and then completing that crossing on the following green earns the crossing point plus one Ampel bonus. Crossing elsewhere provokes angry pedestrian dialogue before and during police escalation.
- The 11 satirical `REGEL DES AUGENBLICKS` cards remain quietly readable in the file and rotate every 14 seconds during city play. Spoken rules belong to nearby street encounters: Waltraud Wartemarke (plum coat, silver bun, tabbed folder), Horst Hausordnung (rust waistcoat, clipboard and keys), and Dietmar DIN-Norm (sage jacket, flat cap, ruler and briefcase). Each keeps a distinct fixed voice and four/four/three exact authored rules. Within 180 units an idle adviser offers unsolicited wisdom through the existing caption strip; E requests that person's next rule. Automatic encounters wait at least 24 seconds per person and defer during other speech, a modal or the office. The rule/cursor/cooldown commits on actual speech start; leaving range, arrest or removal before start cancels it. A paused speaker faces the player, then resumes ordinary solid pavement movement. The existing German rule quotations and English translations remain exact, regardless of interface language. Missing or rejected recordings and voice-off retain bounded captions with the speaker's name. These three identities are reserved for the new appearances and excluded from the generic crowd. Jaywalking complaints likewise require a nearby named pedestrian and use that person's voice. Train, police and form-system announcements retain their owning institution or vehicle.
- A 0–15 Germanness social-currency meter rewards concrete rule-following: collecting Pfand, finding a previously uncollected regional sausage, completing a marked zebra crossing after entering on green, waiting visibly at a red pedestrian Ampel and then completing that crossing on the following green, and correctly answering a roaming citizenship-test question. Waiting alone never awards a point, and entering on red invalidates both crossing rewards. A wrong test answer removes one point, never dropping the meter below zero. Its fill begins gray and progressively reveals saturated Schwarz-Rot-Gold; at 15/15 it is the undimmed German flag. Every actual point increase also triggers a brief black-red-gold edge flash, with a static short-lived edge treatment for reduced-motion users.
- Nine one-off regional sausage collectibles are scattered through the city: Nürnberger Rostbratwurst, Frankfurter Würstchen, Thüringer Rostbratwurst, Münchner Weißwurst, Bockwurst, Knackwurst, Mettwurst, Teewurst, and Berliner Currywurst. A first find adds a photographic badge to the 3×3 Wurstsammlerpass, announces `Extra Wurst! Unlocked …`, restores some energy, and awards one Germanness point. Collecting the fifth sausage—the first whole-number point at or above half of nine—interrupts the current background cue to play the user-supplied `wurst.mp3` once, then resumes the normal playlist; it still obeys the music toggle and audio-text ducking. The announcement stays on screen briefly as a compact collection card with an attributed Creative Commons photograph and a two-sentence researched history; uncertain origin traditions are identified as legend rather than fact. WebGL renders the world pickups as lightweight 3D geometry from the same shared data.
- At 9 Germanness, the player permanently unlocks the `§` / `Q` law power and is prompted with a stylized animated 3D `§` keycap for 6.5 seconds, or until the first attempt. Each activation draws from the existing shuffled, non-repeating deck of 13 verified federal provisions. The local Thorsten recordings now state only the citation and heading (3.42–9.95 seconds), omitting the paragraph body; the German browser fallback uses the same shortened text. The user explicitly requested audio-only law quotation: neither the law paper nor subtitle rail displays it, even with English subtitles enabled or voices disabled. Other character captions retain their existing ownership. The power selects a body-clear crowd person in the player's forward cone within 200 units, prioritizing the person directly blocking the way; it never substitutes a person beside/behind the player or behind solid scenery. No target/free dispatch point spends no cooldown. A successful quote clears wanted status and reserves that exact person, including a quiz pedestrian, for one pickup. They wait while a siren-equipped police car enters from outside the full map/camera, parks on a nearby road with door clearance, and releases an officer at its visible flank. The officer walks to the person, arrests them, and accompanies them to separated door positions with ordinary full-body collision and distance-driven gait. A bounded local detour around solids replaces blocked walking; an enclosed actor waits with a planted gait. The officer leaves the boarding corridor clear, then returns to the door after the person boards. Mobile landscape briefly tilts the existing camera downward while the pickup is nearby, keeping the encounter above the touch dock and easing back afterward. The person boards only at the car; the officer returns, and the loaded car drives continuously off-map and off-camera before removal. Sirens and blue lights remain active through departure. One pickup at a time prevents duplicate detainees/officers; the 14-second cooldown remains, and a pending pickup defers another use until departure begins. Paused/hidden city time freezes the sequence. New wanted offenses retain their ordinary separate response. Reaching the threshold also makes the existing national-anthem arrangement the next soundtrack cue without overriding music mute.
- Designated ordinary pedestrians first look for a compatible encounter after six active seconds. After a successful quiz the next search starts in 11–19 active seconds. Empty searches retry in 2–4 seconds and abandoned pursuits wait 5–9 seconds. Selected pedestrians approach the player, lead with one of 32 region-appropriate intrusive remarks, and present a shuffled four-choice question. A selected pedestrian follows for at most eight seconds and loses interest immediately beyond 650 world units; either condition returns them to ordinary walking and delays the next approach. If another spoken event is active or queued when the pedestrian reaches the player, the pedestrian waits only within that same bounded interest window and opens the quiz after the audio-text broker is clear. The remarks heavily favor mock compliments that praise the player's effort while implying that their German, accent, grammar, or integration is still inadequate. The 77-item deck contains 35 questions adapted from the official BAMF `Gesamtfragenkatalog`, dated 7 May 2025; 10 original Fahrschule questions about laminated signs, parking, tractors, cows, hedgehogs, and similarly over-specific traffic situations; 28 original certificate-style grammar drills split across B1, B2, and C1; and four original Kugellager history questions distinguishing Friedrich Fischer’s 1883 Schweinfurt ball-grinding breakthrough from Sven Wingquist’s 1907 Swedish self-aligning bearing. The grammar tasks are inspired by real communicative exam categories but copy no real exam item; the card shows their level and source ID in a small label. Each encounter selects one of nine fixed fictional questioners whose name, satirical role, portrait, authoring dossier fields, and eligible categories are bound in `QUIZ-CHARACTER-DICTIONARY.js`; the cast now includes Hartmut Keller, the para-polizeiliche Nachbar with a privately inferred jurisdiction. The portraits use rough psychological-expressionist RPG painting, mature asymmetrical facial planes, and restrained bureaucratic expressions against one clear scenery-free dossier background; every complete head keeps visible top clearance. Desktop shows a compact portrait, name, and role at the left; mobile stacks them above the prompt and choices. Each category adds a short conversational factual context: § 10(4) StAG generally names B1 for naturalization, B2 requirements depend on the specific provider or role, TestDaF TDN 4 in every section generally establishes unrestricted university admission, and the CEFR has no B3. In Berlin, the remark, context, question, and all four answers use Denglisch; on the Germany side, the entire encounter remains German-only. The card keeps the source ID visible in a small label; its main paragraph is the exact combined remark, context, and question played by the character voice. The civic pool excludes questions about rights, antisemitism, National Socialism, and historical responsibility from this joke mechanic, and every real-world note remains informational rather than legal or admissions advice.
- Every wrong quiz answer with voices enabled plays the original “Nein! Nein! Nein!” recording once. The same examiner then delivers one of 15 [topic-specific rebukes](QUIZ-CHARACTER-DICTIONARY.md#walk-up-corrections) in German or Berlin Denglisch. The English subtitle option follows each line. The score notice shows the right answer. With voices off, the examiner keeps the caption slot.
- Forbidden ground should visibly outweigh legal pedestrian space. Grass and landscaped ground are forbidden to walk on by default, roads and other vehicle surfaces are forbidden by default, and every traversable area must still provide a continuous but deliberately narrow sidewalk, marked crossing, or pedestrian path where walking is legal.
- The narrow legal route creates an intentional social-pressure joke without physically trapping the player. Dense sidewalk crowds automatically complain when the player enters their personal space, but ordinary towel pedestrians remain solid and pass using legal lateral clearance or yield/reverse inside their sidewalk corridor. If the player yields by stepping onto grass or a road, nearby pedestrians immediately complain about that new rule violation instead. Ambient NPCs therefore default to finding something to complain about even while the player is obeying the movement rules, without removing the player's legal route through the world.
- Ordinary crowds alternate only the two accepted towel-reservation figures from `SATIRE-DICTIONARY.md`: LIEGENRESERVIERER and HANDTUCHHOHEIT. Personal names rotate independently from the visual type. Each has its own Berlin-Denglisch/German-only proximity bark pool and currently uses the accepted pre-rig complete-character side/down/up atlas with 32 runtime poses per direction (96 total). The experimental biomechanical versions remain in `sprite-preview.html`, not the root game. Pedestrians use horizontal and vertical sidewalk routes, select a directional row from the motion vector, mirror the complete right-facing cells only for left travel, and advance the shared gait clock from actual distance only while moving.
- Twelve fictional `AMT-BAHN` trains roam two continuous rounded-rectangle tracks around the expanded 10,960 × 5,360 world. The original 9,840 × 4,240 city is shifted into the center of a 560-unit playable perimeter gutter, keeping both tracks and every seven-car consist clear of buildings on all four sides. Six trains share each loop, initially alternating direction. Every train remains one connected consist: one Kenney end car, five full-length CC BY-NC-SA Open L-Gauge n-Wagen passenger coaches, and one Kenney end car. The matching 260-unit center spacing and short flexible gangways keep the seven bodies connected while each car samples the curve independently. Long oriented body collision makes the full coach sides solid. Every consist has a distinct cruise speed and acceleration constant, frequently chooses a new bounded cruise rate, and often stops for several seconds without operational necessity. When two trains close on the same track, their motion is clamped at the hard no-overlap gap: both visibly bump, stop for 0.82 seconds, reverse direction, and accelerate away. Their physical car order remains stable, so no coach teleports, splits, passes, or flips to the other end. A player cannot walk through a coach, and a train brakes before the player, pedestrians, police, response vehicles, props, or normable objects on its path. All 18 road ends have their own compact AMT-BAHN station: six each on the north and south edges and three each on the west and east edges. Each station has a connected platform raised 0.3 metres, three short entrance steps, blue delay signs, shelter, clock, benches, and a small moving crowd. North/south entrances raise the player one shallow step at a time. West/east through-road platforms use shared smooth approach ramps for feet and cars, clear road-band markings and canonical solid benches outside the carriageway. Pedestrian access remains body-clear; side entry follows the authored approach. Station recordings follow the station-idle admission, track-contact exception, source-distance fade and conversation cancellation rules in [Systems](#systems). Playback leaves movement available and never delays a new conversation. Provenance and checksums live in `assets/audio/trains/PROVENANCE.md`; no claim is made that the files are Deutsche Bahn recordings or cleared for external redistribution.
- Ordinary Bratwurst, Currywurst, and Brezel restore energy. Extra-Wurst variants are unique badge collectibles. Pfand bottles increase the Pfand count.
- The monument southeast of the Bundestag projects eight photo-referenced Blender busts, one every eight seconds. The roster includes Kurt Georg Kiesinger, Alfons Goppel, Franz-Josef Röder, Helmut Lemke, Walter Bartram, Hans Egon Reinert, Hans Filbinger and Karl Carstens. Each hologram turns gently while scanlines sweep over the sculpture. Its south-facing plaque shows the projected person’s name, party, office, and term. E or the touch action opens the historical text at the active biography, then continues through the other biographies. The text remains stable while the hologram cycles. Existing German narration and English subtitles cover all pages. The monument asks how postwar Germany handled personnel continuity from the Nazi period.
- Forms pause world simulation and require every field before submission.
- Pressing Start first opens the two-page satirical `HUM-01/DE` humor-competence declaration, presented in the legible Fraktur-influenced `Grenze` family as an aged printout from an invented humor office. Do not use an Old English or Gothic fallback for these forms; fall back to a plain serif if the webfont is unavailable. Both sheets start reading automatically, but neither reading is a progression gate: once the required fields, deliberately awkward stamp buttons, and handwritten signature are complete, the player may submit immediately. Premature submission stops the readout and starts the fax transition plus an exact visible/spoken fine-print reprimand at once. The fax animation advances to the next sheet or game even while that reprimand continues, and the banner never intercepts input; a following sheet's reading begins after the reprimand but is itself still non-blocking. There is no audio-repeat control. A normally completed reading proceeds directly to the locally bundled user-linked fax-machine recording; a synthesized fax/printer feed remains the load-failure fallback. The paper judders downward through a visible output slot before the next sheet or game appears. The player draws each of the two signatures directly with a mouse, trackpad, stylus, or touch input; a tap alone does not count, and signature strokes are neither serialized nor persisted. German copy describes concepts in native wording instead of importing labels such as “Deadpan.” Clicking the title screen's original English button is the only gate that selects the form's English text and speech; Deutsch buttons neither select nor clear it. The title-screen joke still turns the clicked English choice into another visible `Deutsch` button and gives no confirmation that the preference was registered. Finishing the declaration must always call the normal spoken Berlin welcome/mission briefing before ordinary gameplay audio begins; the secret `S` skip uses that same welcome path. The form is satire, not a real contract or legal test.
- The title-screen language selector is a deliberate joke: choosing English turns it into Deutsch, and clicking any Deutsch choice again keeps spawning more equal-width Deutsch boxes while the existing choices shrink to fit.
- Berlin uses satirical Denglisch dialogue. This is a hard world rule: Berlin lies behind the Brandmauer; after crossing out into Deutschland, every character speaks German only. UI localization may remain English, but it must never translate Deutschland character dialogue or synthesized speech into English.
- The Brandmauer firefighter is the clearly labeled satirical Friedrich Merz character. His Merz-attributed quote pool remains pure German on both sides, and synthesized delivery should prefer an available German masculine voice. Merkel and Merz quote ownership is strict: only Merz may trigger Merz lines, only Merkel may trigger Merkel lines, and their speaker labels, textboxes, voice assignments, and quote pools must never be crossed or merged.
- The HUD exposes mission, progress, energy, forms, Pfand, Germanness, the Wurstsammlerpass count, law-power state, day, current rule, wanted status, and control mode through the persistent gauge, compact file tab, transient fax and opened file described above. Region changes remain gameplay events but have no persistent region card or minimap. Desktop and phones keep Germanness at the upper edge with its numeric score and law-power state; the sausage collection stays in the file. Touch controls also remain available on coarse-pointer devices wider than the phone breakpoint. Their labels use the existing pinned Pretext measurement and may wrap/grow for enlarged text; dialogue and interaction hints reserve the rendered dock clearance.
- Optional music and speech are local browser features and must remain user-toggleable. While enabled, the soundtrack preloads and attempts to play the user-supplied intro recording immediately on page entry after its first 24 seconds have been removed. Browsers that block audible autoplay retry the preloaded intro from its beginning on the first click or key press. Outside the neighbor scene, the intro always plays exactly once before the post-intro playlist. One scheduler then plays three shuffled no-repeat 8-bit arrangements followed by one shuffled no-repeat sung recording from the user-supplied Badnerlied, Erika, and Saargebiet pool; every track completes before the next starts. A forced national anthem occupies the next 8-bit slot without interrupting the current song. The synthesized lead and bass play one octave lower through softer triangle and sine oscillators, restrained percussion, a low-pass filter, and a lower master level for long-session comfort. Every Bundesland still has a public-domain or traditional regional melody, Baden and Württemberg are represented separately, Swabia has two additional songs, and Thüringen also has an original Kloß-themed game jingle. Do not add another third-party music recording or copy a protected modern melody without explicit user direction and recorded provenance. The local browser-generated dialogue voice is a valued part of the game; preserve it, distribute speakers across available installed German voices, and make it speak the exact authored regional line. A bounded, provenance-recorded CC0 subset of Thorsten-Voice angry and sleepy recordings is mixed through no-repeat bags into exact-matching German-side pedestrian remarks and complaints. The amused `Endlich wieder Nachschub!` and disgusted `Mist, wieder nichts geschafft.` clips are first-person player reactions to gaining or losing Germanness, respectively. Treat the categorical angry and disgusted styles as negative-valence material and sleepy as low-arousal material without claiming that the source provides numeric valence/arousal annotations.
- Subtitles are always enabled, default to the exact German/Denglisch source, and use a locally persisted German/English language selection. Each switch from German to English queues one deliberately robotic German bureaucratic approval that congratulates the player for wanting to learn German; it follows the voice toggle and its English rendering appears through the subtitle system it has just approved. Every recorded or browser-synthesized audio-text event uses the shared `For-AI/AUDIO-TEXT-LIBRARY.js` authority; recorded cues start with the audio source, browser-speech cues start on the utterance `onstart` event, and cancellation/end clears them through the same broker lifecycle. The fixed two-line strip touches the bottom edge, uses legible `Grenze` Fraktur with gold text and a red shadow, and moves touch controls and dialogue above it. Pretext splits long translations into fitting parts; recorded parts follow the audio clock, and browser-speech parts follow spoken word boundaries when available. Background music and non-verbal effects never produce subtitles.
- All recorded and synthesized audio-text events are serialized through the session-local stimulus broker: each active line completes or is cancelled before the next begins, followed by a 250 ms required-event gap. Critical modal/direct interactions rank first. Close-range Merkel, Merz, Bayern-Beauftragter, and Alice take priority over nearby trains, then reactive and ambient speech. A newly higher-priority request becomes next rather than interrupting. Each character may offer one owner-locked no-repeat line inside its 176-unit audible radius, with at least 3.5 seconds after completion before another even after briefly leaving and re-entering; train recordings have at least 6.5 seconds between clips. The 224-unit character release ring resets entry state without clearing the repeat gap. Noncritical requests expire after four seconds, coalesce to one pending request per family, and occupy at most four pending slots; ambient requests also observe a 2.5-second gap. Border speech is a replaceable reactive cue valid only near the Brandmauer on the matching side. Within a tier, the least-recently-served eligible family wins, then the oldest request. Repeat-prone pools use shuffled no-repeat bags and Merkel/Merz remain owner-locked. Modal or building takeover cancels active and pending city speech, including train recordings. Recording preparation has an eight-second deadline; a stalled exact-text line falls back to readable captions, while a stalled train request releases the broker. Late preparation or completion cannot replace a newer cue. The player may advance modal dialogue before its voice finishes; advancing cancels that active line before showing and speaking the next one.
- All 18 Deutsche Bahn stations admit ordinary recordings after one active simulation second in the same station area, while standing or walking. The area covers the full platform, full-width city entrance and both west/east approach ramps, plus a 48-unit vicinity. Station changes, leaving this area, pause, hidden pages, dialogue and modal takeover reset that brief wait. Pending admission and decode recheck the source area, without requiring stillness. The sole track-triggered recording is the Buxtehude announcement about children on the tracks, requiring actual track contact even for a player-caused train stop. Admitted recordings retain their originating station (or track trigger point), fade smoothly with distance outside it, and stop completely 320 world units away. Playback never freezes movement. The 6.5-second repeat gap survives random train incidents.
- During a neighbor tour or neighbor-owned dialogue, and while the first three-neighbor objective is active within 120 units of the JWD lane, unrelated city speech and voice-off captions are rejected and existing world cues are cancelled. Existing quiz approaches are cleared before they can open a modal. Walking, neighbor/home interactions and speech controls remain available; unrelated E interactions and the § action wait until this activity ends or the player leaves the protected area.
- Contextual interactions can trigger a player-owned inner monologue after their direct dialogue completes. Missed or delayed trains, wrong offices, bicycles, fax devices, empty coffee or Pfand machines, premature Stadtbild work, low energy, lost time, and interactions with no responsible authority draw from region-specific shuffled pools. These lines are mostly negative and self-deprecating, use Berlin Denglisch or Germany-side German as appropriate, coalesce behind a global cooldown, and never outrank a nearby featured character.
- Spoken character audio and text are locked together. A spoken line appears in subtitles when its delivery begins and stays with that speaker until the line ends. Browser speech reveals text on the utterance start event; a failed or stalled voice reveals readable text once and releases navigation. Opening a modal dialogue cancels active and queued bark speech before showing and voicing the modal's exact line. This invariant covers synthesized speech and recorded quotations; it does not apply to music or non-verbal effects.
- Runtime audio is classified as `audio-text`, `background-music`, or `sound-effect`. Recorded foreground, synthesized music, and Web Audio effects pass through one native compressor and a conservative master gain. Intro and sung recordings keep browser-native playback for the existing autoplay handoff, at reduced gain. When an audio-text event starts, all background music and the shared sound-effect bus ramp together to multiplier `0.22` over 120 ms; they recover over 400 ms only after the foreground queue empties. Browser speech is requested immediately, including from the title-screen input gesture, and uses its fixed utterance volume because it cannot be routed through Web Audio. Shipped foreground files target `−18 LUFS`/`−1.5 dBTP`; intro and sung music target `−20 LUFS`/`−1.5 dBTP`; fax and police effects target `−20 LUFS`/`−2 dBTP`. Source normalization and bus headroom reduce clipping risk but do not replace listening and combined-output checks.
- Cue completion callbacks may open the next form or dialogue; an old cue must never clear the new broker owner. Delayed police pass-bys and fax sounds play only while their originating event remains active. Police and jaywalking complaints are rechecked when admitted so they do not speak after the triggering situation ends. The fifth-sausage song fades the previous cue for 160 ms and counts as played only once playback begins.
- Active simulation time is split into at most 25 ms updates, with a 120 ms cap after a long rendering stall; returning from a hidden tab resets the frame clock. Player knockback checks the whole path in small steps. Trains use a 970-unit center stopping margin and full obstacle radii to clear their long coach bodies and sampled rail locations. Pursuit cars retain predictive roadblocks while bounding their steering and acceleration instead of snapping to a new heading.

## World identity

[Regional architecture](../docs/engineering/REGIONAL-STREETS.md) fills the outer streets and six southern avenues with market houses, town halls, industrial buildings, terraces and apartment blocks from all sixteen states. These exteriors have solid footprints and no usable doors or mission prompts. Keep the approaches to the stations, gardens and playable offices open. The row behind the northern railway is scenery.

The world is a gray-beige bureaucratic city with civic offices, a Faxviertel, Sparkasse/Post district, Rathaus/DIN zone, eastern Ordnungsamt/Formulararchiv/Termin districts, allotment gardens, a police garden, fax infrastructure, minor props, NPC complaints, and double railway lines sealing every outer edge. A fenced construction plot beside the western Schrebergarten contains the black `WIRTSCHAFTSWUNDER!` traffic vortex: layered procedural spiral surfaces shift at different rates and offsets to suggest depth, while physical warning signs repeat the bold German label around the site. The southern energy district places a visibly closed nuclear plant—silent cooling towers, sealed red barriers, and decommissioning signage—directly beside a visibly operating coal plant with an open gate, warm windows, moving conveyor, and active smokestack. A user-supplied satirical Angela Merkel sprite meanders around both plants and automatically cycles through short sourced quotations when approached; “Wir schaffen das” and “Das Internet ist für uns alle Neuland” use their mapped local recordings, the Fukushima/Atomausstieg lines use the browser's German voice, and she says “Sie stehen hinter mir.” when the player approaches from behind. Merz, the Bayern-Beauftragter, and Alice follow the same automatic proximity-trigger protocol for their strictly owner-locked pools; no interaction button is required. The playable world is 10,960 × 7,280 units. The established 9,840 × 4,240 city extends 1,920 units south through Klein-Korinthen, surrounded by a 560-unit playable rail-clearance gutter. The **Brandmauer**, a highly visible but fully crossable wall of particle flames, spans the map with Berlin behind it. It shares the dumpster's two rising flame-mask layers and keeps the former procedural flame planes only when those masks fail to load. It changes regional speech without acting as collision geometry. The satirical Friedrich Merz character patrols the full line, alternating directional walk and pour animations while trying to extinguish it. The canonical root game loads accepted painted atlases from `assets/characters/` for Merkel, Merz, Bayern and Alice, and `assets/tourists/` for the two Germans on vacation. Manifest metadata owns their four walks, planted turn cores, grid and ground pivot; original archived sheets remain the missing-file fallback. Merz additionally lifts, tips and empties his bucket in front and side views, including a mirrored left side action. Action time selects the pouring key while actual ground distance selects its gait phase; blocked feet remain still as pouring continues. Action endpoints use exact matching walking cells, and facing changes hold his action timer until the planted turn completes. Runtime gait still advances from actual ground distance, so blocked or paused characters stop advancing their frames. Merkel reverses her route after sustained obstruction; Merz reverses and swaps patrol lane; Bayern changes connected branch; and Alice turns back on her circle when another walker blocks the arc ahead. The current biomechanical 32-frame outputs, part sheets, audits, and verification ledger remain intact for authoring and `sprite-preview.html` but are not loaded by the game until explicitly accepted. The canonical root game requires the Three.js world, uses original Blender city models alongside the established locally licensed transport and plant models, and uses code-native 3D stand-ins only when an individual model is missing; registered character sprites remain the bitmap exception. `3d.html` remains a direct renderer diagnostic. Both views preserve the same concrete-gray, repetitive-window, municipal-office visual direction rather than a colorful or cozy European look.

Tree placement is shared semantic world data, uses the same 560-unit city offset as roads and buildings, stays at least 48 units clear of every road, and is solid to ground actors.

A miniature Görlitzer Park fills the empty Berlin parcel south of the Finanzamt, between the middle and southern roads. Its tiny lawn, pond, sandy paths and Görli bowl sit inside an intentionally excessive military-style compound: double high fences, coiled barbed wire, guard towers, floodlights and a permanently sealed gate. The whole footprint is solid to players and ground responders; pedestrians cannot enter, and the outer pedestrian route stays open. The south-side cost placard shows only the reported fence/gate cost, actual net guard costs for 2025 plus January 2026, and annual 2026/27 operating budgets, followed by the satirical question `KOSTEN & KLÜNGEL?`; E or touch opens the detailed dialogue through the existing audio-text broker. It distinguishes public spending under the CDU-led CDU/SPD Berlin Senate, reported construction costs, actual net guard costs for a specified period, and annual operating budgets; these overlapping figures must not be added. Two small CDU banners flank a compact bargain-style price tag low on the south fence, displaying only `≈ 1.800.000 €` beside the current CDU logo with bright yellow/red sale stripes. The park-name sign stands above the rear fence. The price tag tilts diagonally, and the camera eases into a modest overhead view as the player approaches the south-side placard, keeping the sign readable on desktop and phones. Its signs say `GÖRLITZER PARK` and `SICHERHEITSZONE · ZUTRITT VERBOTEN`; its dialogue stays in character without explaining the joke or labeling the park as a miniature. Sources and accounting caveats live in `CREDITS.md`; `goerlitzer-park.js` is the shared placement/copy authority for the game and renderer diagnostic, including its four canonical trees.

A fictional Bayern-Beauftragter roams the Germany-side street grid, randomly chooses connected sidewalk stops and northbound street branches, and pauses at them before moving on. When the player is nearby on the Germany side, he selects non-repeating short excerpts from the user-supplied Bayern recording continuously until the player leaves the small audible radius. Each excerpt's exact transcript remains visible in the bark box for the full recording, shares the global serialized speech queue, respects voice-off, and falls back to exact-text German browser speech if its local MP3 cannot load. His accepted painted game atlas has four distinct walks and planted corner transitions; the biomechanical version remains preview-only.

The Germany-side Alice Weidel satire character circles a huge flaming dumpster in the open paved gap east of the Terminvergabestelle while carrying a German flag in each hand. She checks the arc ahead before contact and keeps circling in the opposite direction if that route is open. If both directions are blocked she waits in place with her gait paused until an exit opens. Her ground speed is exactly 1.5× the standard 52-unit character walk rate. Her accepted painted atlas provides four walks with planted direction changes driven by actual distance; the biomechanical version remains preview-only. The 160 × 100-unit dumpster is code-native Three.js scenery with a 98-unit collision radius and a 120-unit Alice orbit. Open-top cardboard, sacks, paper, cans, a `RESTMÜLL · BRENNBAR` stencil, rising embers, and smoke make burning garbage explicit; black-red-gold flags and the in-world slogans `EINIGKEIT UND RECHT / UND FREIHEIT` and `FÜR DAS VATERLAND / ORDNUNG BIS ZUR ASCHE` belong to the prop, not to a quoted speaker. Two GPU point-particle flame layers and one smoke layer rise, drift, change size and color, and fade over their lifetimes using three local CC0 Kenney masks; the procedural flame remains the missing-file fallback. Entering her small circular vicinity starts a shuffled no-repeat loop over the five user-supplied recordings, always with the exact local transcript in the bark box; playback continues line by line while she remains inside that radius.

The previously vacant southeast Berlin parcel now contains the Deutscher Bundestag landmark. Its WebGL representation is a compact local Reichstagsgebäude GLB with the west portal, four corner towers, and modern glass dome; a missing model retains the same solid, labeled procedural 3D building footprint so collision and navigation do not depend on successful asset loading.

Merkel, Merz, the Bayern-Beauftragter, and Alice each own a 176-unit circular audio vicinity and follow the broker priority and repeat rules in [Systems](#systems). Leaving the audible radius prevents another character line from being queued; the wider 224-unit release ring resets entry state and prevents edge jitter. Exact source captions or opted-in English translations remain visible for recorded and synthesized character lines. Manual interaction remains available at the tighter interaction radius; neighbor activities own their speech exclusively as described above.

## Satirical voice and dialogue

In the Bürgeramt answered-call branch, the Kriminalpolizei and Frau Knick
escalate from passive aggression to shouting and repeatedly interrupt each
other. Phone start receipts arm the clerk’s cut-in and a local phone cutoff
deadline; the next phone start stops her active speech. TimeAPI UTC and
peer clock mapping anchor the observed starts and timers, with natural completion
and missing-receipt/disconnect fallbacks. Only the final retort and dismissal
finish normally; the appointment still ends without A38.

The game is an affectionate satire of life in Germany, made with love for German culture and its capacity for self-irony. It exaggerates recognizable everyday interactions with people and institutions; the joke targets bureaucratic habits, social friction, and inflexible systems rather than expressing contempt for Germans.

The creative shorthand “cultural autism” means an intentionally extreme caricature of rigid, indirect communication. It is not a diagnosis or a claim about autistic people. Apply it to all character dialogue through these rules:

- A character usually avoids stating their actual concern directly. They instead announce the rule, paragraph, norm, process, quiet-hours clause, queue convention, or technicality the player has allegedly violated.
- Characters treat their own interpretation as the only possible interpretation, even when it is incomplete, contradictory, or plainly wrong. Common sense and alternative readings do not persuade them.
- The delivery stays serious, precise, and stubborn while the situation becomes increasingly specific, circular, and absurd. Characters should believe they are being helpful and correct.
- Resolution normally requires the player to produce a stamped form, printed document, fax, written confirmation, lawyer, supervisor, or other recognized authority. A sensible explanation by itself is rarely enough.
- Institutions default to fax machines, paper copies, signatures, stamps, appointments, and in-person handoffs even when a simple digital exchange would solve the problem.
- Ambient characters default to complaining at the player. On a legal sidewalk they allege obstruction, queue, spacing, or right-of-way violations; after the player moves aside onto forbidden grass or roadway, they switch to the corresponding lawn or traffic complaint. The contradiction is the joke and should not be resolved into a socially approved position.
- Berlin’s Denglisch and the German-only regional boundary remain delivery variants of this same voice; they do not replace the voice.

Strange German idioms are a recurring part of the voice. Prefer recognizable sayings such as “Hast du Tomaten auf den Augen?”, “Jetzt haben wir den Salat”, “Das ist nicht mein Bier”, “Da wird der Hund in der Pfanne verrückt”, “Ich glaub, mein Schwein pfeift”, “Das Leben ist kein Ponyhof”, “Da liegt der Hase im Pfeffer”, and “Alles hat ein Ende, nur die Wurst hat zwei.” Characters may bureaucratically over-explain, misapply, or combine them, but the saying should connect to the current complaint, mission, or alleged rule rather than appear at random.

Regional delivery follows the player’s in-game side of the marked boundary:

- Behind the Brandmauer on the Berlin side, dialogue uses deliberately awkward Denglisch. German sayings may be partially translated or spliced into English bureaucracy, for example: “Hast du tomatoes on den Augen? The Gehwegordnung is very clearly marked.”
- On the Germany side outside the Brandmauer, dialogue is fully German, for example: “Hast du Tomaten auf den Augen? Die Gehwegordnung ist eindeutig ausgeschildert.”
- The interface can be English, but character text and browser-generated speech still follow the region rule. Deutschland dialogue must not be translated into English; Berlin dialogue must retain its authored Denglisch mixture.
- Use the game’s current region state, not assumptions about real Berlin geography, to choose the language variant. The underlying joke, rule fixation, and character intent should remain equivalent on both sides.

Dialogue should vary the alleged rule and bureaucratic mechanism so the joke does not collapse into one repeated catchphrase. The escalation may be surreal and must stay internally consistent with the current mission. Its delivery stays in-world under the copy rule below.

## In-world copy: no explanatory disclaimers

- **No explanatory disclaimers in the game.** Signs, placards, posters, billboards, HUD labels, dialogue and other player-facing copy must speak from inside the world. Never append or insert “not real,” “fictional,” “just satire,” “miniature,” “replica,” “not legal advice,” or equivalent German wording to explain away the joke or scale. Do not add a reality-check paragraph or alternate disclaimer elsewhere after removing one. Use the actual place/institution name and straight-faced bureaucratic language. Only an explicit user request for that specific wording can override this rule. Keep factual amounts, dates, attribution and budget-versus-expenditure distinctions accurate; store production framing and provenance in `For-AI/` and `CREDITS.md`.

## Satire boundary

All deadlines, rules, procedures, penalties, immigration mechanics, and enforcement are fictional game satire. The exaggerated communication style is a comic lens, not a factual claim that every German person or institution behaves this way. Political figures and posters are stylized satirical props and must not be used to imply unsupported factual claims or political endorsements.

`BUERGERAMT.md` owns the first Anmeldung’s dialogue, queue timing, companion expiry and registration badge details. Other character encounters retain automatic in-scene completion.


The four named neighbors use their approved painted sprites throughout walking, speech and chores. Hedge work uses the painted inspection row instead of substituting an articulated 3D person. Small standing PNGs cropped from the accepted idle cells preserve identity while animation loads or fails; the existing admission queue and actor disposal own both textures. No new character art is generated.

The [neighbor storyboard](../levels/neighbors/For-AI/STORYBOARD.md) owns scene ordering and interruption recovery. Completed tour scripts cannot restart; interrupted tours resume at their first unfinished stop.
