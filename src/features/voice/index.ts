/**
 * Voice layer — STT (record + upload) and TTS (HTTP audio stream).
 *
 * **Status:** scaffolded but inert. The actual recorder + player relies on
 * `expo-av`, which is **not yet in the dev client**. Adding it requires a
 * new dev-client build (`expo prebuild` + `npx expo run:android|ios`). Until
 * that ships, every function here returns null/false and callers should
 * fall back to text input.
 *
 * To activate:
 *   1. `npx expo install expo-av`
 *   2. Replace the dynamic `require('expo-av')` calls below with a static
 *      import once the package is in the bundle.
 *   3. Rebuild the dev client.
 *
 * The web app's voice service has the same surface (`record/stop/transcribe`
 * and `speak`) so call sites port 1:1 once this is wired.
 */
import { api } from '@/lib/api';
import { env } from '@/lib/env';

export interface TranscribeResult {
  text: string;
  language?: string;
}

let expoAv: any = null;
function loadExpoAv(): any {
  if (expoAv) return expoAv;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    expoAv = require('expo-av');
    return expoAv;
  } catch {
    return null;
  }
}

export function isVoiceAvailable(): boolean {
  return loadExpoAv() != null;
}

let activeRecording: any = null;

export async function startRecording(): Promise<boolean> {
  const av = loadExpoAv();
  if (!av) return false;
  try {
    const perm = await av.Audio.requestPermissionsAsync();
    if (!perm.granted) return false;
    await av.Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    });
    const { recording } = await av.Audio.Recording.createAsync(
      av.Audio.RecordingOptionsPresets.HIGH_QUALITY,
    );
    activeRecording = recording;
    return true;
  } catch {
    return false;
  }
}

export async function stopRecordingAndTranscribe(): Promise<TranscribeResult | null> {
  const av = loadExpoAv();
  if (!av || !activeRecording) return null;
  try {
    await activeRecording.stopAndUnloadAsync();
    const uri: string | null = activeRecording.getURI();
    activeRecording = null;
    if (!uri) return null;

    const form = new FormData();
    form.append('file', {
      uri,
      name: `voice-${Date.now()}.m4a`,
      type: 'audio/m4a',
    } as unknown as Blob);
    return await api.upload<TranscribeResult>('/api/voice/transcribe', form);
  } catch {
    activeRecording = null;
    return null;
  }
}

let activeSound: any = null;

export async function speak(textValue: string, language: 'en' | 'hi' = 'en'): Promise<boolean> {
  const av = loadExpoAv();
  if (!av || !textValue.trim()) return false;
  try {
    if (activeSound) {
      try {
        await activeSound.unloadAsync();
      } catch {
        /* ignore */
      }
      activeSound = null;
    }
    const url = `${env.sellerApiUrl}/api/voice/tts?text=${encodeURIComponent(textValue)}&language=${language}`;
    const { sound } = await av.Audio.Sound.createAsync({ uri: url }, { shouldPlay: true });
    activeSound = sound;
    return true;
  } catch {
    return false;
  }
}

export async function stopSpeaking(): Promise<void> {
  if (!activeSound) return;
  try {
    await activeSound.stopAsync();
    await activeSound.unloadAsync();
  } catch {
    /* ignore */
  }
  activeSound = null;
}
