/**
 * LiveKit voice client — React Native port of the web app's
 * `used-car-buyer/src/lib/livekit.ts`. Exposes the same surface:
 *
 *   connect(context, phone, name?) → { roomName }
 *   disconnect()
 *   setMuted(boolean)
 *   onStateChange(fn) → unsubscribe
 *   onTranscript(fn)  → unsubscribe
 *   onDataMessage(fn) → unsubscribe
 *   sendDataMessage(obj)
 *
 * The token endpoint `/api/voice/token` is served by the seller backend
 * (via api.ts routing) — same as the Next.js web app.
 */
import {
  Room,
  RoomEvent,
  Track,
  RemoteTrack,
  LocalParticipant,
  Participant,
  TranscriptionSegment,
  ConnectionState,
} from 'livekit-client';
import { env } from './env';

export type LiveKitVoiceState =
  | 'idle'
  | 'processing'
  | 'listening'
  | 'speaking';

export type LiveKitVoiceContext =
  | 'buyer_onboarding'
  | 'seller_onboarding'
  | 'general_chat'
  | 'inspection';

export interface TranscriptPayload {
  role: 'user' | 'assistant';
  text: string;
  isFinal: boolean;
}

interface TokenResponse {
  token: string;
  room_name: string;
  livekit_url: string;
}

type StateListener = (state: LiveKitVoiceState) => void;
type TranscriptListener = (t: TranscriptPayload) => void;
type DataListener = (msg: Record<string, unknown>) => void;

class LiveKitVoiceClient {
  private room: Room | null = null;
  private state: LiveKitVoiceState = 'idle';
  private stateListeners = new Set<StateListener>();
  private transcriptListeners = new Set<TranscriptListener>();
  private dataListeners = new Set<DataListener>();

  private setState(next: LiveKitVoiceState) {
    if (this.state === next) return;
    this.state = next;
    this.stateListeners.forEach((fn) => fn(next));
  }

  onStateChange(fn: StateListener): () => void {
    this.stateListeners.add(fn);
    fn(this.state);
    return () => this.stateListeners.delete(fn);
  }

  onTranscript(fn: TranscriptListener): () => void {
    this.transcriptListeners.add(fn);
    return () => this.transcriptListeners.delete(fn);
  }

  onDataMessage(fn: DataListener): () => void {
    this.dataListeners.add(fn);
    return () => this.dataListeners.delete(fn);
  }

  getState(): LiveKitVoiceState {
    return this.state;
  }

  async connect(
    context: LiveKitVoiceContext,
    userPhone: string,
    userName?: string | null,
  ): Promise<{ roomName: string }> {
    await this.disconnect();
    this.setState('processing');

    // Hit the voice-token server directly (port 8002 in dev). Bypasses the
    // generic api.ts router so the URL is always explicit and easy to debug.
    const tokenUrl = `${env.voiceApiUrl}/api/voice/token`;
    console.log('[livekit] POST', tokenUrl, 'context=', context);
    let res: Response;
    try {
      res = await fetch(tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          context,
          user_phone: userPhone,
          user_name: userName ?? null,
        }),
      });
    } catch (err) {
      this.setState('idle');
      const msg = err instanceof Error ? err.message : 'network error';
      throw new Error(`network: ${tokenUrl} — ${msg}`);
    }
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      this.setState('idle');
      throw new Error(
        `${tokenUrl} → ${res.status}: ${body || 'no body'}`,
      );
    }
    const token = (await res.json()) as TokenResponse;

    const room = new Room({
      adaptiveStream: true,
      dynacast: true,
    });

    this.wireRoom(room);

    await room.connect(token.livekit_url, token.token, {
      autoSubscribe: true,
    });

    // Publish microphone so the agent hears the user.
    await room.localParticipant.setMicrophoneEnabled(true);

    this.room = room;
    this.setState('listening');
    return { roomName: token.room_name };
  }

  async disconnect(): Promise<void> {
    if (!this.room) {
      this.setState('idle');
      return;
    }
    try {
      await this.room.disconnect();
    } catch {
      /* ignore */
    }
    this.room = null;
    this.setState('idle');
  }

  async setMuted(muted: boolean): Promise<void> {
    if (!this.room) return;
    await this.room.localParticipant.setMicrophoneEnabled(!muted);
  }

  async sendDataMessage(msg: Record<string, unknown>): Promise<void> {
    if (!this.room) return;
    const payload = new TextEncoder().encode(JSON.stringify(msg));
    await this.room.localParticipant.publishData(payload, { reliable: true });
  }

  private wireRoom(room: Room) {
    room.on(RoomEvent.Disconnected, () => {
      this.room = null;
      this.setState('idle');
    });

    room.on(
      RoomEvent.TrackSubscribed,
      (track: RemoteTrack) => {
        if (track.kind === Track.Kind.Audio) {
          // @livekit/react-native auto-plays remote audio tracks via the
          // native audio session. No DOM element needed (unlike web).
        }
      },
    );

    room.on(
      RoomEvent.ActiveSpeakersChanged,
      (speakers: Participant[]) => {
        const agentSpeaking = speakers.some(
          (s) => !(s instanceof LocalParticipant),
        );
        if (agentSpeaking) this.setState('speaking');
        else if (this.state === 'speaking') this.setState('listening');
      },
    );

    room.on(
      RoomEvent.TranscriptionReceived,
      (segments: TranscriptionSegment[], participant?: Participant) => {
        const isLocal = participant instanceof LocalParticipant;
        const role: TranscriptPayload['role'] = isLocal ? 'user' : 'assistant';
        for (const seg of segments) {
          this.transcriptListeners.forEach((fn) =>
            fn({ role, text: seg.text, isFinal: seg.final }),
          );
        }
      },
    );

    room.on(RoomEvent.DataReceived, (payload: Uint8Array) => {
      try {
        const text = new TextDecoder().decode(payload);
        const msg = JSON.parse(text) as Record<string, unknown>;
        this.dataListeners.forEach((fn) => fn(msg));
      } catch {
        /* ignore malformed */
      }
    });

    room.on(RoomEvent.ConnectionStateChanged, (cs: ConnectionState) => {
      if (cs === ConnectionState.Disconnected) this.setState('idle');
    });
  }
}

export const livekit = new LiveKitVoiceClient();
