# Big Boi

Build a pinball machine out of tiny shops, and beat twelve rising goals with it. One web page, no server, no account.

- **Play**: put parts on the table, launch the ball, work the flippers. A round ends when the score reaches the goal.
- **Shop**: buy parts after each round. A copy of a part raises it a level.
- **Bosses**: every third round changes a rule of the table. A beaten boss gives a sticker for the rest of the run.

```sh
npm install
npm run dev        # play while working on it
npm run build      # one file, dist/index.html
npm test           # the words, the rules and the ball
npm run smoke      # plays the built game in a browser at desktop, phone and tablet size
npm run check      # the working rules
npm run balance    # what the bot scores in each round
```

## Where things are

| Folder | What it holds |
| --- | --- |
| `content/` | Every part, sticker, boss, table and line of text. The numbers in a card's sentence are the numbers the game scores with. |
| `src/art/` | The drawings. Each one is drawn by code with an inked line; no picture is generated or downloaded. |
| `src/sim/` | The table's shape and the ball. |
| `src/game/` | A run: rounds, shop, scoring, saving, and the bot. |
| `src/ui/` and `src/main.ts` | The screens. |
| `design/`, `decisions/`, `docs/journal/` | What was decided, and why. |
| `docs/before/` | The documents of the first version of the game. |

The fonts are Rammetto One and Grandstander, both under the Open Font License. Their licences are in `src/fonts/`.
