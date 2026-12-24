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
  A cell a star rules out already shows a cross, so one tap places a star there.
- Drag from an empty or crossed-out cell to cross out every empty cell the pointer passes,
  as one move Undo takes back; stars stay. A drag that starts on a star does nothing.
- Placing a star crosses out every cell it rules out: its row, column, region and neighbours.
- Stars that break a rule are marked in red.
- Hint shows the next step and why it follows, naming rows, columns and regions; the
  board has no numbers, so a region the hint names is highlighted (its number, which
  screen readers hear in every cell's name, follows in brackets). When it finds no step of reasoning, it reveals
  a star of the solution. A hint stays until the next move, hint, Undo or Start over. Undo
  takes back a move; Start over clears the board, as a move Undo can take back too.
- The steps hints know: the last open cell of a row, column or region; a cell whose star
  would leave a row, column or region nowhere for its own; a region confined to one row or
  column; and, once those run out, a squeeze: two rows whose stars can only go in the same
  two columns (an X-wing), two columns confined to two rows, or two regions confined to two
  rows or columns; then rows or columns confined to two regions, and the same squeezes with
  three or four lines ("rows 2, 4, and 5 can only have their stars in columns 1, 3, and 6").
  Every region a hint names is highlighted.
- A timer starts with the first mark on a board and counts only while the page is in front
  (not while its tab is hidden or the window is in the background). Start over sets it back
  to zero, and Undo of a Start over gives the time back; solving stops it, and the solved board shows the time and moves it took. A
  reload starts the board, and the timer, afresh.
- On a keyboard, the arrow keys (and Home and End) move between cells; Enter or Space taps one.
- Grids from 4×4 to 16×16. Bigger grids are harder and take longer to make; Cancel stops
  the making and returns to the menu.
- Three levels, chosen in the menu, Medium at first: a level is the hardest step a puzzle
  needs, among the steps hints explain, so a hint never has to reveal a star on it. Easy
  needs no squeeze; Medium needs a two-unit squeeze (two regions in two lines, or an
  X-wing); Hard needs a squeeze of three or four lines, or of rows or columns into regions.
  Easy is made from 4×4 to 8×8, Medium from 5×5 to 9×9, Hard from 5×5 to 11×11: where a
  phone finds such a puzzle for 95% of seeds in about two seconds. A size that doesn't offer
  the chosen level makes the nearest one it does (Easy at 4×4, Hard at 10×10 and 11×11), and
  from 12×12 up there are no levels; a line under the levels says which and why. The choice is remembered for the next visit; the board's
  title shows the level.
- Each puzzle is made from a seed, which the address keeps with the size and level
  (`?size=8&level=hard&seed=…`), so a reload or a shared link gives the same puzzle; the
  browser's Back and Forward buttons bring back the puzzle, or the menu, that the address
  names. A link opened doesn't change the player's own level, which New puzzle then uses.
- A link from before levels (`?size=8&seed=…`, no level) still opens the very puzzle it
  always did, made the old way: from 6×6 to 8×8, one seed in three looked for a puzzle that
  needs an X-wing, settling for its first puzzle after about a second.

## Learning

- Learn to play (`/learn`, linked from the site header and the menu) is a lesson on one
  small Easy puzzle, 6×6, in 14 steps: the rules (rows, columns, regions, touching), the
  controls (a tap to cross out, a drag, two taps for a star), the steps hints explain (a
  star that would leave a column nowhere for its own, a region confined to a row, the last
  open cell of a row), and then the last four stars left to the player, counted down as
  they go in.
- Each step says, above the board, what it shows and why, and highlights its cells. A step
  that is read goes on with Next; a step that asks for marks goes on by itself once its
  highlighted cells have them. When a step repeats a reason already taught, Next crosses
  those cells out for the player.
- Only the highlighted cells react: a tap anywhere else, or a mark the step doesn't ask for,
  is refused with a shake and a line saying why, and leaves no mark.
- Back puts back the board the previous step began with. Hint, Undo and Start over appear in
  the last step only; Undo there never reaches back into the lesson's steps.
- Each step's text is read out to screen readers just after the focus moves: to Next on a
  step that is read, and to the first highlighted cell on one that asks for marks. A hint on
  the last step is read out on its own.

## Intent

A calm, quick puzzle to pick up for a few minutes: endless fresh puzzles, a clear board in
light and dark themes, and hints that teach the reasoning instead of only giving the answer.
