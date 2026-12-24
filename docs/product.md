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
- Each puzzle is made from a seed, which the address keeps (`?size=8&seed=…`), so a reload
  or a shared link gives the same puzzle; the browser's Back and Forward buttons bring back
  the puzzle, or the menu, that the address names.
- From 6×6 to 8×8, one seed in three looks for a puzzle that reasoning solves with an
  X-wing (where no other step does the work), so hints never have to reveal a star. Only
  about one puzzle in two hundred does, so the search has its own budget, about a second at
  most, and keeps its first puzzle when it finds none: about two in three such seeds get
  one at 6×6, three in eight at 8×8. Bigger grids leave it to chance.

## Intent

A calm, quick puzzle to pick up for a few minutes: endless fresh puzzles, a clear board in
light and dark themes, and hints that teach the reasoning instead of only giving the answer.
