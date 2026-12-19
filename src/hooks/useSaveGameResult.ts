import { ref, update } from 'firebase/database';
import { useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { database } from '../lib/firebase';

export interface SaveGameResultOutcome {
  saved: boolean;
  skippedGuest?: boolean;
  message: string;
}

/**
 * React hook wrapping Firebase gameResults persistence via useAuth().
 * Skips RTDB writes when the user is in Guest mode.
 */
export function useSaveGameResult() {
  const { isGuest, role, teacherUid, studentId } = useAuth();

  return useCallback(
    async (levelKey: 'level1' | 'level2' | 'level3', score: number): Promise<SaveGameResultOutcome> => {
      if (isGuest || role === 'guest') {
        return { saved: false, skippedGuest: true, message: '' };
      }

      if (!teacherUid || !studentId) {
        return {
          saved: false,
          message: 'Result could not be saved. Please try again.'
        };
      }

      try {
        await update(
          ref(database, `teachers/${teacherUid}/students/${studentId}/gameResults`),
          { [levelKey]: score }
        );
        return { saved: true, message: 'Result saved' };
      } catch (err) {
        console.error(`Unable to save ${levelKey} game result:`, err);
        return {
          saved: false,
          message: 'Result could not be saved. Please try again.'
        };
      }
    },
    [isGuest, role, teacherUid, studentId]
  );
}
