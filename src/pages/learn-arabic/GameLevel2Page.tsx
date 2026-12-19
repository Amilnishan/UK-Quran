import { useCallback } from 'react';
import { FallingGame } from '../../components/learn-arabic/FallingGame';
import { LEVEL2_ROUNDS } from '../../data/game-content';

export function GameLevel2Page() {
  const computeColumns = useCallback((count: number) => {
    if (window.innerWidth <= 600) return 3;
    if (count >= 28) return 9;
    if (count >= 21) return 8;
    return 7;
  }, []);

  return (
    <FallingGame
      levelKey="level2"
      badgeLabel="LEVEL 2"
      rounds={LEVEL2_ROUNDS}
      displayProp="name"
      speakTimes={3}
      computeColumns={computeColumns}
    />
  );
}
