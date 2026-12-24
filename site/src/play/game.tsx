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
          level={game.level}
          shrinkDisabled={game.shrinkDisabled}
          growDisabled={game.growDisabled}
          generating={game.generating}
          failed={game.failed}
          returned={game.returnedToMenu}
          onChooseLevel={game.chooseLevel}
          onShrink={game.shrink}
          onGrow={game.grow}
          onStart={game.start}
          onCancel={game.cancel}
        />
      )}
      {/* Its own boundary: reading the address keeps only this part out of the prerendered page. */}
      <Suspense fallback={null}>
        <PuzzleAddress
          shown={game.puzzle}
          busy={game.generating}
          onOpen={game.open}
          onLeave={game.back}
          onKeep={game.keep}
        />
      </Suspense>
    </GameScreen>
  );
}
