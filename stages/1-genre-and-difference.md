# Stage 1: genre and difference

> Since 11 December 2026 this stage is not run front to back. Its cards are drawn from by the sittings of
> `stages/play-first.md`, each asked when the thing it is about exists. The wording and the records below stand.

From an idea in the owner's own words to an accepted statement of how the game differs from the games it resembles,
and a reviewed list of what it takes from them.

The owner writes freely once, on card 1.0. Every card after it is a choice with a notes box. Each answer is written
into `design/stage-1.json` the moment it is given, and `npm run status` says what the stage still needs.

## Rules of the stage

- **"What is yours" is the owner's.** Claude does not draft an answer to Q4 from its own invention. If the idea gives
  nothing, the card says so and offers the idea's own phrases to choose from.
- **A pitch is Claude's until the owner changes it.** Picking a pitch always opens card 1.0f.
- **Pictures are shown from their own pages.** No picture of another game or artist is saved in the repository.
- **A reference's names, characters, places and items are never used in the game.** Its feel is the bar. Each kept
  reference's proper names go into `names/borrowed.json` so the naming gate refuses them.
- **Every fact is one of three kinds**: sourced (it links to its source), `(memory)` for Claude's own knowledge, and
  `(inference)` for Claude's conclusions. A source read through a summary and not in full says so.
- **Every idea is logged** in `decisions/ideas.json` with its origin and who first proposed it, from card 1.0 on.
- **Before a name is offered**, even a pitch's working label, it goes through the naming gate. A working label is
  added to `names/labels.json` so it cannot leak into the game.
- An answer of "decide later" puts the card in `decisions/queue.md`.

## Step 1: the idea

**Card 1.0, the idea.** "Tell me about the game you want to make. Write as much or as little as you like: what the
player does, what it should feel like, games it reminds you of, a picture in your head. If you do not have an idea
yet, I can offer some to choose from." Answers: the owner's own text, or "Show me ideas".

Record: `idea.text` holds the owner's text unedited, `idea.from` is `owner`.

When the owner asks for ideas:

| Card | Wording | Answers |
| --- | --- | --- |
| 1.0a Games you love (Choose, several) | "Pick the games you would most like yours to stand beside." A board of well-known games across genres, a picture each. "Add any that are missing." | Any number, plus names the owner adds |
| 1.0b The feeling (Choose) | "What should playing it feel like?" Options drawn from the chosen games. | One or two |
| 1.0c The size (Choose) | "How long is one sitting? A few minutes; about half an hour; an evening." | One |
| 1.0d Pitches (Choose) | Four pitches, each: "[Working label.] The player [core action]. The twist: [what no chosen game does]. It takes [what] from [game] and [what] from [game]." | One pitch, a mix of two with a note, or "More like this one" |
| 1.0e Combine (Choose) | "Pick one or two genres and a theme from these lists, or let me draw them at random." Then: "[Genre] and [genre], themed [theme]. Games that already do this: [games with pictures, or 'none that I found']." | Turn it into pitches, Draw again, Change one part |
| 1.0f Make it yours (Choose, at least one) | Opens whenever a pitch is picked: "What would you change?" Four options drafted from the pitch: the core action, the twist, the theme, the tone. | At least one option, or a note |

A combination that already exists is flagged, not blocked: the flag shows the existing games. Search before saying
"none that I found", and say what was searched.

Record for a pitch: `idea.from` is `pitch`, `idea.text` is the pitch as changed, `idea.changed` lists what the owner
changed. The check refuses a pitch with nothing changed.

Then read the idea for six things: the core action, the games named or implied, what the owner dislikes, what is the
owner's own, who plays and for how long, and how big the game is meant to be. Say plainly what the idea did not
cover, so the owner knows which drafted answers are guesses.

## Step 2: the questionnaire

Four questions, each a card; the second has two follow-ups for every game chosen. The numbers are the order they are asked in. Draft three or four answers to each from the owner's idea and put first the one the owner
most likely meant. An answer drafted from something the owner did not say is marked as a guess, on the card and in
the record (`guess: true`). The owner picks one, or picks the nearest and corrects it in the note.

| Card | Question | How the options are drafted | Record |
| --- | --- | --- | --- |
| Q1 The core action | "What does the player do, over and over?" | From the verbs in the idea. Each option is one sentence: "[verb] [thing] to [goal]". | `questionnaire.coreAction` |
| Q2 The games it stands beside | "Which games should it feel like?" | The games the idea names, then games Claude infers, marked as guesses. A board, a picture each. | `questionnaire.games.chosen` |
| Q2.1 What you love in each | One card per chosen game: "What do you want from [game]?" | Three or four things the game is known for, marked as memory until the research confirms them. | `questionnaire.love` |
| Q2.2 What you would not copy | One card per chosen game: "What should we leave behind from [game]?" | Common complaints about the game, marked as memory, plus "Nothing I know of". | `questionnaire.leaveBehind` |
| Q3 Player, sitting and size | Three small choices on one card. | Fixed: a browser on a computer, a phone, or both; minutes, half an hour, an evening; a small game of weeks, or a large one of months. Small is recommended. | `questionnaire.played`, `.sitting`, `.size` |
| Q4 What is yours | "What is in your game that none of these has?" | From the idea only. | `questionnaire.yours`, with `by: "owner"` |

For an idea chosen from pitches, Q1, Q2, Q2.1 and Q2.2 arrive answered from the pitch and the owner confirms or corrects them.
Q3 and Q4 are asked as usual. The size does not raise the weight level: every game starts light.

## Step 3: the references

**Card 1.2, references (Review).** A board, one tile per game, each with a picture and one line: "[Game]: [why it is
here]." The owner's games come first. Then: "I added these because they are the closest games on sale today."
Answers: Keep or Drop on each tile, plus names the owner adds.

The board keeps three groups apart (`references[].group`):

- `learn`: games the design learns from.
- `field`: games in the same niche that this game will be compared with.
- `look`: art the owner likes, from anywhere: comics, shows, books, illustrators. Kept for stage 4.

Each tile records the page its picture is shown from (`page`) and who added it (`addedBy`).

Every tile on the card links to the page its picture is on, so the owner can look before answering. Where a
picture can be shown in the chat itself, show it. A tile with neither is not ready to be asked about.

**Card 1.2b, the look (Review).** Asked right after the games, and the owner's own pictures come first: "Drop in
any pictures you like the look of: screenshots, illustrations, a comic panel, a photo. They do not need to be about
this game. For each one, tell me what you like in it." Below that, a handful of art directions from outside games,
each with names to look up, as a fallback for an owner with nothing to hand. Answers: the owner's pictures with a
line each, Keep or Drop on each direction.

- A picture the owner shares in the chat is not saved in the repository. Record a plain description of it, the
  owner's words about it, and its source page if the owner gives one.
- Say back what each picture seems to be for: characters, props, the scene, colour, line. Where two pictures pull
  apart, offer the ways they could combine as a Choose card, with the cost of each.
- When the owner's pictures make a clear brief, recommend dropping Claude's directions.
- Claude's directions name real artists and works. Where their pictures cannot be shown, say so, give the words to
  search for, and offer quick sketches of the styles a simple drawing can carry. A sketch shows an approach; it is
  not a preview of the game's art.

## Step 4: the research page

Claude researches and writes `design/genre.md`. The owner reads it; it has no card, because nothing on it is a
decision yet. It opens with `Snapshot: ` and the date, and says that counts, prices and sales figures will have
moved. Its sections are fixed, in this order:

| Section | What it holds |
| --- | --- |
| The idea | The owner's text from step 1, unedited |
| The reference games | One row per game: what it is, and what to take from it |
| The field today | One row per competing game: date and price, its hook, its status and weak points |
| White space | One paragraph on what nobody has built, marked as inference |
| Lessons the genre teaches | Numbered rules for this game, each resting on a source |
| Anatomy | A table mapping the main reference's structure onto this game, part by part |
| Vocabulary | The words players of the genre already expect, so the game does not invent jargon |
| Technical findings | What the research turned up about the hardest technical part. It names the risk the feasibility spike will measure |
| Sources | Every link, grouped |

The page grows: a later question the research can answer adds a section.

## Step 5: the difference

**Card 1.3, the difference (Approve).** "Here is where your game differs from everything I found. You said: '[the
owner's answer to Q4]'. The research says: [what the field does and does not do, two sentences]. So the pitch is:
[one paragraph]. The last part is my inference, not a fact." Below it, the two or three closest games, each with a
picture and one line on how it differs. Answers: That is the game; Close, with a note; No, with a note.

If a game on sale already does what the owner said was theirs, the card says so first and shows that game. The owner
then chooses: keep going and differ elsewhere, change the idea, or look at the closest game before deciding.

Record: `difference`, with `answer` one of `accepted`, `close`, `no`. On "close" or "no", redraft from the note and
ask again.

## Step 6: what to take

**Card 1.4, takes (Review).** One item per idea: "[Idea, as a short label.] From [game], with a picture of it there.
What it does in your game: [one or two sentences]. Effort: small, medium or large." Answers: Approve, Change, Skip,
with a notes box on each.

- An idea is taken as a mechanism, then renamed and redrawn for this game. The card says what it was in its source.
- Effort is for this game: small is a new rule on existing parts, medium is new behaviour, large is a new system.
- The list opens with the problems it is meant to solve, and each item says which it serves (`serves`).
- A "not worth taking" list goes with it, each with the reason it would work against this game (`notWorthTaking`).
- The list is short here: one or a few takes a reference. The long review comes in stage 6, on the same card,
  against problems measured in a playable game.

After the review: rewrite the changed items from the owner's notes, answer any question a note asked, log every
approved or changed take in `decisions/ideas.json` (origin `reference`, naming the reference), and write
`design/takes.md`.

## Step 7: what not to take

**Card 1.5, flaws not to copy (Review).** One item per flaw: "[Flaw], in [game]. Source: [player reviews, a critic,
or memory]. What we do instead: [one sentence]." Answers: Agree; Not a flaw for me; with notes. A flaw answered "not
a flaw for me" stays on the page with that answer: it is a decision about the game's taste.

**Card 1.6, genre defaults (Review).** "Of the [n] elements so far, [a] are yours, [b] come from your references and
[c] are genre defaults." Then one item per default: "[Default]: games of this kind do it because [reason]. Instead:
[alternative]." Answers: Keep, Replace, My own version, Decide later. The counts are read from the idea log.

An owner often answers a default with a third thing, neither the default nor Claude's alternative. That is `own`:
record it in the owner's words in the note, log it as the owner's idea, and say what extra work it brings.

## Follow-up choices

An answer sometimes leaves a smaller choice open: two picks that pull apart, an "or" in a note, a word with two
readings. Each becomes a Choose card, recommended option first, and is kept in the record under `choices` with what
was asked, the options and the answer. The stage does not close with one unanswered.

## Closing the stage

The stage can close when `npm run status` shows nothing left for it:

- The owner has accepted card 1.3.
- Every take, flaw and genre default has an answer or sits in the queue.
- Every fact on the research page is sourced or marked `(memory)` or `(inference)`.
- Every approved take is in the idea log with its origin.

Then set `closed` to `true` in the record, and write the session's journal entry with the owner's answers in their
own words. A closed record with anything left fails `npm run check`.

## Starting over

When the owner scraps an idea, move the record and both pages into `design/scrapped/`, under the date. Then show
what the old idea decided and ask, item by item, what carries over: references, takes, flaws, the answers to Q3.
What carries over is copied into the new record with its answer; the rest stays in the scrapped folder.
