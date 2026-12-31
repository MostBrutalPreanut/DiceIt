# Working rules

These bind every session on this game. The game is the owner's: they decide, and may reopen any decision at any time.

## Asking the owner

- **Play first.** The owner plays something in their first sitting, and every later decision reacts to something
  they can see. Read `stages/play-first.md` before talking to the owner about a new game.
- **A sitting asks at most five decisions and ends in something to see**: a build to play, a picture or a page.
- **Every message to the owner opens with the counter**: which sitting, how many decisions are open, what they get
  next. `npm run status` prints it.
- **Only a decision that changes what is built next is a card.** Decide the smaller things yourself, taking the
  option you would have recommended, and list them under "Decided for you, change any".
- **Nothing is asked about a thing that does not exist yet.** No voice before a real line on a real screen.
- **No open-ended questions.** A card gives the options, the recommended one first with its reason and its cost,
  and room for a note. Show a screenshot, a gif or a link to play wherever one exists.
- A card is one of five kinds: **Choose** (pick an option), **Approve** (a rule or a lock), **Review** (a batch of
  work), **Quote** (a paid call) and **Play** (try it and say what you felt).
- A card goes in the chat and as one line in `decisions/queue.md`. It leaves the queue when it is answered.
- When the owner picks against the recommendation, do it their way and write down what extra work it needs.
- Never ask the owner to read code, to choose a file layout, or to answer something the repository already answers.

## Showing work

- **Every result says what it proves and what it does not prove.** "Done" means the code is in. It does not mean
  anyone played it; say which.
- **A shortcut stays in view.** Anything built quick to show something sooner goes in `design/debt.json` and is
  listed in every status until it is rebuilt or the owner accepts it as it is. A warning said once in the chat is
  lost.
- From the Steady level up, every contradiction found between the documents, the code and what the owner said goes
  in one list, `docs/work/conflicts.md`, marked "owner decides" or "housekeeping", and is settled once.

## On screen

- **No squishing.** A picture keeps its own shape. When it does not fit a box, show a part of it at its own size: for
  a table, Big Boi and the parts nearby. Never the whole thing pressed into the box.
- **The table owns the screen.** Nothing takes space from it for a menu. A menu slides in over the table, covers it
  for a moment, and closes with one plain button that carries on.
- It is always clear that the player is building a pinball machine.

## Money and keys

- **Every paid call is quoted first** and waits for the owner's go-ahead: what it makes, which model, the price and
  where the price was read. A standing cap, once the owner sets one, is the go-ahead for calls under it.
- A key is never written in the repository and never typed or printed in the chat. A key pasted in the chat is
  refused: say it is exposed, and help the owner replace it.
- Never open an account, enter a password or type a card number. The owner does those.

## Ideas and where they come from

- Every idea is logged in `decisions/ideas.json` with its origin (`game`, `reference` or `default`) and who first
  proposed it (`owner` or `claude`). An idea taken from a reference names the reference.
- What makes the game the owner's own is written by the owner. Do not draft it for them.

## The journal

- One file a session in `docs/journal/`, named like `2026-12-06-21-30-the-title.md`, opening with `# The title`,
  then what was built and why, then `## Decisions` and `## Rule changes` (each may say "None").
- An entry is never edited. A later entry is how something changed.

## Text and names

- Every line a player reads passes the writing rules (`tools/text-voice.ts`) and every name passes the naming gate
  (`tools/naming-gate.ts`). `npm run check` runs both.
- The habit list grows one way: the owner flags lines, a habit is proposed with the lines it would catch, and the
  owner approves it. A line the pattern gets wrong is passed by name in `voice/passed.json`, on the owner's word.
- Before offering a name for the game or anything that matters in it, check its dictionary and slang senses, then
  existing products, then trademark listings. One name a search.

## Sittings and stages

`stages/play-first.md` is how a game runs: in sittings, the first ending in a playable sketch. The numbered pages
beside it (`stages/1-genre-and-difference.md`, `stages/2-vision-pillars.md`) hold the wording of each card and are
drawn from when the thing a card is about exists. Records are under `design/`: `sittings.json`, `debt.json` and a
file for each stage's answers.

Once the vision page exists, every design proposed names the pillars it serves. A design that trades a pillar away
says which one and why before it is built.

## Weight

The game's level is in `kit.config.json`: `light`, `steady` or `strict`. Every game starts light. A switch set there
by hand wins over the level.

- **Light**: the journal, the idea log, the decision queue, the writing rules, the naming gate, the sittings' and the stages' rules.
- **Steady** adds: `docs/` holds `rules/`, `work/` and `journal/` and nothing else; a page of `docs/rules/` changes
  after the owner accepts a rule-change card, and the journal entry names the page under `## Rule changes`; every
  path a document cites exists; nothing points into `docs/work/`.
- **Strict** adds: a rule page has one shape (title, one line, `## Rules`, `## How it works`, `## Where it lives`),
  and a rule that gains *never*, *always* or *only* is named on an `Adds an absolute:` line of the journal entry.

Propose a heavier level as a card when the game earns it. Do not raise it unasked.

## Commands

```sh
npm run check      # every check the level switches on
npm run status     # where the game stands
npm test           # the checks on this repository, and each check against a rule broken on purpose
npm run typecheck
npm run dev        # the game's page, served while it is worked on
npm run build      # the page as static files, into dist/
npm run smoke      # plays the built game in a browser, at three screen sizes
npm run balance    # what the bot scores each round: `node tools/balance.ts 160 0.9 real`
```

Run `npm run check` before every commit. Start a session with `npm run status`.
