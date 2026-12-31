# Stage 2: vision pillars

> Since 11 December 2026 this stage is not run front to back. Its cards are drawn from by the sittings of
> `stages/play-first.md`, each asked when the thing it is about exists. The wording and the records below stand.

The owner leaves with one page that every later design is judged against: one rule, the pillars, how the pillars
hold each other up, and the game's voice.

Everything in this stage is drafted from the stage 1 answers. The owner writes nothing unless they want to: each
card is a sentence to accept, reword or drop. Each answer is written into `design/stage-2.json` the moment it is
given, and `npm run status` says what the stage still needs. The page the stage produces is `design/vision.md`.

## Rules of the stage

- **A pillar is a sentence about what the game feels like, not a feature.** "The line is yours to read at a glance"
  is a pillar. "There are sorters" is a feature. A feature can change and the pillar stays.
- **Every pillar says where it comes from**: the owner's answer, a reference or a genre default, and which one. The
  check refuses a pillar that does not.
- **Every pillar says which other pillar weakens without it.** A pillar nothing leans on is a candidate to drop.
- **The one rule is the owner's sentence.** Claude drafts it from the accepted difference; the owner accepts it or
  rewrites it in their own words, and the rewrite is recorded unedited.
- **Every line of voice shown to the owner passes the writing rules**, the samples that are not picked included.
  The check refuses one that does not.
- **How many pillars is not fixed.** A small game may have four or five. Fewer than three is a slogan.
- From this stage on, every design Claude proposes names the pillars it serves. A design that trades a pillar away
  says which one and why before it is built.

## Before the first card

Draft, from the stage 1 record and pages:

- The one rule, from the accepted difference.
- The pillars. Read the owner's own answers first: what is theirs, what they want from each reference, what they
  left behind, the look, each note. Then the lessons on the research page. Tag each pillar with its source.
- For each pillar, the pillar that weakens without it.
- The list for card 2.3: things the owner said that ended up on no pillar.
- The decisions table for card 2.5, from every answer so far.

## The cards

**Card 2.1, the one rule (Approve).** "The one sentence every feature is tested against: '[sentence]'. Accept it,
or rewrite it in your own words." Answers: Accept, Rewrite.

Record: `rule.text` is the sentence as it stands after the answer, `rule.answer` is `accepted` or `rewritten`, and
`rule.draft` keeps Claude's draft when the owner rewrote it.

**Card 2.2, pillars (Review).** One item per pillar: "[Pillar, one sentence]. It comes from [your answer, a
reference or a genre default]. Without it, [which other pillar weakens]." Answers: Approve, Reword, Drop, with a
notes box on each.

Record: `pillars[]`, each with `pillar`, `from`, `source`, `without`, `answer`. A reworded pillar is stored in the
owner's wording.

After the review: rewrite the paragraph on how the pillars hold each other up for the pillars that survived, and
list the features that would trade a pillar away.

**Card 2.3, what is missing.** "These came up in your answers and are on no pillar: [list]. Should any become a
pillar?" Answers: Add or Leave out on each item, with notes. An added item is drafted as a pillar and goes back
through card 2.2 on its own.

Record: `missing[]`. An empty list is a real answer: nothing was missing.

**Card 2.4, the voice (Choose).** "The same three lines of player text, written three ways: [A], [B], [C]. Which
sounds like your game? You can also write your own." Answers: A, B, C, or the owner's own lines.

- The three lines are ones the game will really need: a thing's description, something said to the player when a
  level goes well, something said when it goes badly.
- The three ways differ in voice, not in quality. Do not write two weak ones to steer the pick.
- Run every sample through the writing rules before showing it.

Record: `voice.samples`, `voice.answer`, `voice.lines` (the picked or written lines), and after the card
`voice.tone`, one sentence.

After the card, write the game's own writing rules on top of the general ones:

- `voice/glossary.json`: the game's words, one for each thing, with the synonyms it refuses.
- `voice/avoid.json`: words this game avoids, each proposed to the owner with the lines it would catch.

**Card 2.5, decisions so far (Approve).** "These are the decisions you have made, in one table: [platform, sitting,
size, pace, look, money, and the rest]. Anything wrong?" Answers: Accept, Change.

Record: `decisions.rows`, `decisions.answer`. A change goes back to the card it came from, and the table is shown
again.

## The vision page

`design/vision.md`, in this order:

| Section | What it holds |
| --- | --- |
| The one rule | The sentence, as the owner accepted or wrote it |
| Pillars | Each kept pillar, with where it comes from |
| How the pillars hold each other up | One paragraph: take one away, and which others weaken |
| What would trade a pillar away | Features that look attractive and would cost a pillar, each naming the pillar |
| The voice | The tone in a sentence, the picked lines, and where the game's own word lists are |
| Decisions so far | The table from card 2.5 |

## Follow-up choices

As in stage 1: a smaller choice an answer leaves open becomes a Choose card and is kept under `choices`.

## Closing the stage

The stage can close when `npm run status` shows nothing left for it:

- Stage 1 is closed.
- The owner has accepted or rewritten the one rule.
- Every pillar has an answer, and at least three were kept.
- Every item on card 2.3 has an answer.
- The voice is picked, its tone is written, and the glossary has the game's first words.
- The owner has accepted the decisions table.
- The vision page has its six sections and carries the rule and every kept pillar, and no dropped one.

Then set `closed` to `true` in the record and write the session's journal entry. A closed record with anything left
fails `npm run check`.
