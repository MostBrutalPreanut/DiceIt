# Play first

How a game is made with the kit: the owner plays something in their first sitting, and every decision after that is
a reaction to something they can see.

This replaced the six stages run front to back on 11 December 2026. The first owner answered about 35 decisions over
two stages and had seen nothing move, with the first playable four stages away and no count of what was left. The
stage pages remain as the place each card's wording lives. They are drawn from; they are not a queue.

## Rules

- **A sitting asks at most five decisions and ends in something the owner can see**: a build to play, a picture or a
  page. A sitting that ends in nothing visible was not ready to start.
- **Every message to the owner opens with the counter**: which sitting, how many decisions are open, and what they
  get next. `npm run status` prints it. The number of sittings a game will take is a guess, said as one.
- **Only a decision that changes what is built next is a card.** Everything smaller Claude decides, taking the option
  it would have recommended, and lists under "Decided for you, change any" at the end of the message. The owner
  changes one by naming it.
- **Nothing is asked about a thing that does not exist yet.** Voice waits for a real line in a real screen. Balance
  waits for a level. A name waits for the thing it names.
- **Research runs without the owner.** It arrives as a page. It becomes a card only where it contradicts something
  the owner wants.
- **A shortcut stays in view.** Whatever is built quick to show something sooner goes in `design/debt.json` and is
  shown in the status until it is rebuilt or the owner accepts it as it is. Saying it once in the chat is not enough.
- **Every result says what it proves and what it does not.** A sketch drawn with plain shapes proves the core action
  can be played. It does not prove the game is fun for an hour, or that it will look good.
- What the kit keeps for the owner without asking them: the journal, the idea log, the writing rules, the naming
  gate, the lock from the Steady level up.

## The sittings

A guide, not a script. A game may merge two or need one twice.

| Sitting | The owner decides | The owner gets |
| --- | --- | --- |
| 1. The sketch | The idea, in their words. Then at most four choices on what the player does over and over. | A link to a playable sketch of the core action, in plain shapes |
| 2. What is yours | What to keep, change or drop in the sketch. What in it is theirs and no other game's. | The sketch changed, and a research page on the games nearest to it |
| 3. The second layer | The one or two things that make it a game and not a toy: how it is won and lost, what there is to spend. | A sketch that can be won and lost |
| 4. The look | Their own pictures first, and what they like in each. | A style sample on a real screen of the game |
| 5. The rules, locked | The rules as played, shown as a summary with a link and a clip. | The rules locked. A bot's report on whether they hold up |
| 6. The first real level | What a finished level needs that the sketch lacks. | One level with real art and real text |
| 7 and on. More of it | Batches of content to review. | The game growing, a version at a time |

Where each stage's cards come in:

- **Genre and difference** (`stages/1-genre-and-difference.md`): the idea card in sitting 1; the references,
  research and difference in sitting 2; the takes, flaws and genre defaults spread from sitting 3 on, each asked when
  the thing it is about exists.
- **Vision pillars** (`stages/2-vision-pillars.md`): the one rule and the pillars are drafted by Claude after
  sitting 3 and listed under "Decided for you". The voice card waits for sitting 6.

## The first sitting, exactly

1. The owner writes the idea. One message.
2. Claude reads it for the core action. If the idea leaves a real fork in what the player does over and over, that
   is a card, with the fork drawn or described in a sentence each. At most four such cards. Often there are none.
3. Claude builds the smallest thing that can be played: the core action, plain shapes, one screen, no menu. It
   decides everything else and lists it.
4. Claude sends the link, the "Decided for you" list, what the sketch proves and does not prove, and the shortcuts
   taken. Then one Play card: "Play it for two minutes. What felt right? What felt wrong?" with three or four likely
   answers drafted and a notes box.

No research, no references, no questionnaire comes before the link.

## What a message to the owner looks like

```
Sitting 2 of about 8 · 2 decisions open · next you get: the sketch with a sorter you can aim

[the card or cards]

Decided for you, change any:
- The road runs left to right.
- A wave is twelve ingredients.

Shortcuts still open:
- Ingredients are circles. Real art comes in sitting 4.
```

## Records

- `design/sittings.json`: each sitting, what the owner was promised, the cards and their answers, what was decided
  for them, the result with what it proves and does not.
- `design/debt.json`: the shortcuts.
- The stage records (`design/stage-1.json`, `design/stage-2.json`) keep the answers to the cards drawn from them.
