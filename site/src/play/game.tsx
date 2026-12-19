"use client";

import { Suspense } from "react";
import { Board } from "@/play/board";
import { GameScreen } from "@/play/game.style";
import { Menu } from "@/play/menu";
import { PuzzleAddress } from "@/play/puzzle-address";
import { useGame } from "@/play/use-game";

/** The whole game: the menu until a puzzle is made, then the board. */
export function Game() {
  const game = useGame();
  return (
    <GameScreen>
      {game.puzzle ? (
        <Board
          key={game.boardKey}
          puzzle={game.puzzle}
          generating={game.generating}
          onBack={game.back}
          onNewPuzzle={game.newPuzzle}
        />
      ) : (
        <Menu
          size={game.size}
          canShrink={game.canShrink}
          canGrow={game.canGrow}
          generating={game.generating}
          failed={game.failed}
          returned={game.returnedToMenu}
          onShrink={game.shrink}
          onGrow={game.grow}
          onStart={game.start}
        />
      )}
      {/* Its own boundary: reading the address keeps only this part out of the prerendered page. */}
      {game.puzzle && (
        <Suspense fallback={null}>
          <PuzzleAddress onLeave={game.back} />
        </Suspense>
      )}
    </GameScreen>
  );
}
