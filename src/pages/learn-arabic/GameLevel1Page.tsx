import { useCallback } from 'react';
import { FallingGame } from '../../components/learn-arabic/FallingGame';
import { LEVEL1_ROUNDS } from '../../data/game-content';

export function GameLevel1Page() {
  const computeColumns = useCallback(() => 7, []);

  return (
    <FallingGame
      levelKey="level1"
      badgeLabel="LEVEL 1"
      rounds={LEVEL1_ROUNDS}
      displayProp="ch"
      speakTimes={1}
      computeColumns={computeColumns}
    />
  );
}
