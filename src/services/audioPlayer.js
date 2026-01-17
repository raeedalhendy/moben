import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system";
import { buildSurahAudioUrl, pad3 } from "./audioSources";

let sound = null;

async function ensureDir(dir) {
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
}

export async function unloadAudio() {
  try {
    if (sound) {
      await sound.unloadAsync();
      sound = null;
    }
  } catch {}
}

export async function getCachedSurahUri({ reciterKey, surahId }) {
  const url = buildSurahAudioUrl({ reciterKey, surahId });
  if (!url) throw new Error("Audio baseUrl is not set.");

  const dir = FileSystem.documentDirectory + `audio/${reciterKey}/`;
  await ensureDir(dir);

  const fileName = `${pad3(surahId)}.mp3`;
  const path = dir + fileName;

  const exists = await FileSystem.getInfoAsync(path);
  if (exists.exists) return path;

  // تنزيل للتخزين Offline (إذا المصدر يسمح بذلك)
  const res = await FileSystem.downloadAsync(url, path);
  return res.uri;
}

export async function playOrPauseSurah({
  reciterKey,
  surahId,
  onStatus,
  preferOfflineCache = true,
}) {
  // إذا في صوت محمّل مسبقاً
  if (sound) {
    const st = await sound.getStatusAsync();
    if (st.isLoaded) {
      if (st.isPlaying) {
        await sound.pauseAsync();
      } else {
        await sound.playAsync();
      }
      onStatus?.(await sound.getStatusAsync());
      return;
    }
  }

  // حمّل جديد
  await unloadAudio();

  const uri = preferOfflineCache
    ? await getCachedSurahUri({ reciterKey, surahId })
    : buildSurahAudioUrl({ reciterKey, surahId });

  sound = new Audio.Sound();
  await sound.loadAsync({ uri }, { shouldPlay: true }, true);
  sound.setOnPlaybackStatusUpdate((s) => onStatus?.(s));
}
