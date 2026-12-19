# Starspace

Starspace is a small, original take on the star battle puzzle, a pen-and-paper logic puzzle
that has been around for decades. It is played in the browser, on a phone or a computer,
with no account and nothing to install.

## The rules

- The board is a square grid split into as many coloured regions as it has rows.
- Put exactly one star in every row, every column and every region.
- Two stars may never touch, not even at a corner.
- Every puzzle has exactly one solution, and it can be found by reasoning alone.

## Playing

- Tap a cell once to cross it out, a second time to place a star, a third time to clear it.
- Placing a star greys out every cell it rules out: its row, column, region and neighbours.
- Stars that break a rule are marked in red.
- Hint shows the next step and why it follows, naming rows, columns and regions; each
  region's number is drawn in its first cell. Undo takes back a move; Start over clears the
  board, as a move Undo can take back too.
- On a keyboard, the arrow keys (and Home and End) move between cells; Enter or Space taps one.
- Grids from 4×4 to 16×16. Bigger grids are harder and take longer to make.
- Each puzzle is made from a seed, which the address keeps (`?size=8&seed=…`), so a reload
  or a shared link gives the same puzzle.

## Intent

A calm, quick puzzle to pick up for a few minutes: endless fresh puzzles, a clear board in
light and dark themes, and hints that teach the reasoning instead of only giving the answer.
