import { LEVEL3_LETTERS } from '../data/level3-data';

const AUDIO_DIRECTORY = '/audios/level-3-words/';

// Exact Unicode normalization filename overrides from legacy level3-audio.js
const FILENAME_OVERRIDES = new Map<string, string>([
  ['مُعَلِّمٌ', 'مُعَلِّمٌ.mp3'],
  ['كُرْسِيٌّ', 'كُرْسِيٌّ.mp3']
]);

const filesByWord = new Map<string, string>();
LEVEL3_LETTERS.forEach((letter) => {
  [...letter.forms, letter.gameWord].forEach((word) => {
    if (!filesByWord.has(word)) {
      filesByWord.set(word, FILENAME_OVERRIDES.get(word) || `${word}.mp3`);
    }
  });
});

let activeAudio: HTMLAudioElement | null = null;

export function stopLevel3Audio(): void {
  if (!activeAudio) return;
  activeAudio.pause();
  activeAudio.currentTime = 0;
  activeAudio = null;
}

export function playLevel3Audio(word: string): Promise<void> {
  stopLevel3Audio();
  const filename = filesByWord.get(word);
  if (!filename) {
    const err = new Error(`No Level 3 audio mapping exists for "${word}"`);
    console.error(err.message);
    return Promise.reject(err);
  }

  const audio = new Audio(`${AUDIO_DIRECTORY}${encodeURIComponent(filename)}`);
  audio.preload = 'auto';
  activeAudio = audio;

  audio.addEventListener('ended', () => {
    if (activeAudio === audio) activeAudio = null;
  });
  audio.addEventListener('error', () => {
    console.error(`Unable to load Level 3 word audio for "${word}":`, audio.src);
    if (activeAudio === audio) activeAudio = null;
  });

  return audio.play().catch((err) => {
    console.error(`Unable to play Level 3 word audio for "${word}":`, err);
    if (activeAudio === audio) stopLevel3Audio();
    throw err;
  });
}
