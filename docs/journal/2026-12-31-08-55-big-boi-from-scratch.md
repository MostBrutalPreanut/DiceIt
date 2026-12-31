# Big Boi from scratch

The owner asked for the game to be rebuilt from zero under the game kit's rules: bolder, more polished, drawn in the
style of five pictures they sent, with sharp text and a screen that looks like a game and not like an app.

## What was built

A new game in one web page. The player builds a pinball machine out of tiny shops and beats twelve rising goals.
There are 27 parts, 16 stickers, 7 bosses and 3 tables. The ball, the drawings, the sound and the screens are all new
code. Every drawing is made by code with an inked line; none is generated.

The first layout put the shop in a panel beside the table, or under it on a phone. The owner saw that it squeezed the
table. Now the machine fills the screen at any size: a tall screen shows more depth of the table and a taller front,
and a wide screen shows the body of the machine out to both edges. The shop, the boss card and the results slide in
over the table and close with one button. The cards for choosing a table show a close-up of Big Boi.

## What was checked

- 26 tests on the words, the scoring, a run and the ball.
- A real browser plays the built page at three screen sizes: it drags, buys, sells, plays, wins, saves and loses.
- A bot played 160 runs at each of two skills. It won 7 of 160 at the higher skill and 3 of 160 at the lower one.

No person has played it yet.

## Decisions

- The owner: the player is always clearly building a pinball machine.
- The owner: the table owns the screen, and a menu may cover it for a moment.
- The owner: nothing is squished. Show a part of the table instead.
- Decided for the owner, each open to change: the list is in `design/sittings.json`.

## Rule changes

- `CLAUDE.md` has a new section, "On screen", with the owner's three rules above.
