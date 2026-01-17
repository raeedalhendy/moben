import { Audio } from "expo-av";
import { buildAyahAudioUrl } from "./audioSources";

let sound = null;
let current = { reciterKey: "AFASY", surahId: 1, ayahId: 1 };
let isPlaying = false;

async function ensureSound() {
  if (!sound) sound = new Audio.Sound();
  return sound;
}

export async function unloadAyahAudio() {
  try {
    if (sound) {
      await sound.unloadAsync();
      sound = null;
    }
  } catch {}
  isPlaying = false;
}

export async function pauseAyah() {
  try {
    if (!sound) return;
    const st = await sound.getStatusAsync();
    if (st.isLoaded && st.isPlaying) await sound.pauseAsync();
    isPlaying = false;
  } catch {}
}

export async function resumeAyah() {
  try {
    if (!sound) return;
    const st = await sound.getStatusAsync();
    if (st.isLoaded && !st.isPlaying) await sound.playAsync();
    isPlaying = true;
  } catch {}
}

export function getAyahPlayerState() {
  return { ...current, isPlaying };
}

/**
 * تشغيل آية محددة، مع onFinish للانتقال للآية التالية
 */
export async function playAyah({ reciterKey, surahId, ayahId, onStatus, onFinish }) {
  current = { reciterKey, surahId, ayahId };
  const url = buildAyahAudioUrl({ reciterKey, surahId, ayahId });
  if (!url) throw new Error("Ayah audio URL is missing.");

  const s = await ensureSound();
  try {
    await s.unloadAsync();
  } catch {}

  await s.loadAsync({ uri: url }, { shouldPlay: true }, true);
  isPlaying = true;

  s.setOnPlaybackStatusUpdate((st) => {
    onStatus?.(st);

    // انتهت الآية
    if (st?.isLoaded && st.didJustFinish) {
      isPlaying = false;
      onFinish?.();
    }
  });
}

/**
 * تشغيل قائمة آيات بالتسلسل (مثلاً آيات الصفحة)
 * verses: [{id, text}, ...]
 */
export async function playVersesSequence({
  reciterKey = "AFASY",
  surahId,
  verses,
  startIndex = 0,
  onAyahChange,
  onStatus,
  onSequenceEnd,
}) {
  const list = Array.isArray(verses) ? verses : [];
  if (!list.length) return;

  let idx = Math.max(0, Math.min(startIndex, list.length - 1));

  const playIndex = async () => {
    const ayahId = Number(list[idx]?.id);
    onAyahChange?.(idx, ayahId);

    await playAyah({
      reciterKey,
      surahId,
      ayahId,
      onStatus,
      onFinish: async () => {
        idx += 1;
        if (idx >= list.length) {
          onSequenceEnd?.();
          return;
        }
        await playIndex();
      },
    });
  };

  await playIndex();
}
