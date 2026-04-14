/**
 * Seller onboarding — the full five-stage flow.
 *
 *   reg_input → voice_chat (text-only in MVP) → camera_intro →
 *   photo_capture (21 shots across 5 phases) → publishing → done
 *
 * Each stage is a self-contained sub-view below; a single state blob
 * (`state`) holds progress + API ids and persists on change so a user can
 * close the app mid-inspection and resume exactly where they left off.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';

import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { TruwoOrb } from '@/components/TruwoOrb';
import { DitheredSphere } from '@/components/DitheredSphere';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ThreadBubble } from '@/components/workspace/ThreadBubble';
import { ActionComposer } from '@/components/workspace/ActionComposer';
import { GuidedCameraCapture } from '@/components/seller/GuidedCameraCapture';
import { api } from '@/lib/api';
import { livekit, LiveKitVoiceState } from '@/lib/livekit';
import { colors, radius, spacing, text } from '@/theme';
import { useAuth } from '@/hooks/useAuth';
import {
  emptySellerState,
  loadSellerState,
  saveSellerState,
} from '@/features/seller/conversation';
import {
  FlowStage,
  InspectionStartResponse,
  InspectionTriageFinding,
  InspectionTriageResponse,
  InspectionUploadResponse,
  SellerConversationMessage,
  SellerConversationState,
  SellerOnboardingTurnResponse,
  VehicleLookupResponse,
} from '@/features/seller/types';
import {
  InspectionPhase,
  PHASE_LABELS,
  SHOTS,
  TOTAL_SHOTS,
} from '@/features/seller/shots';

function nextId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function SellerOnboardingScreen() {
  const { user, markOnboarded } = useAuth();
  const [state, setState] = useState<SellerConversationState>(() => emptySellerState());
  const [hydrated, setHydrated] = useState(false);
  const hydrationRef = useRef(false);

  // Hydrate once
  useEffect(() => {
    (async () => {
      const stored = await loadSellerState();
      setState(stored);
      hydrationRef.current = true;
      setHydrated(true);
    })();
  }, []);

  // Persist on every change (after hydration)
  useEffect(() => {
    if (!hydrationRef.current) return;
    saveSellerState(state);
  }, [state]);

  const patch = useCallback(
    (updater: (prev: SellerConversationState) => SellerConversationState) => {
      setState((prev) => updater(prev));
    },
    [],
  );

  const setStage = useCallback(
    (stage: FlowStage) => {
      Haptics.selectionAsync().catch(() => {});
      patch((prev) => ({ ...prev, stage }));
    },
    [patch],
  );

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <ActivityIndicator color={colors.mint} />
        </View>
      </SafeAreaView>
    );
  }

  // Stage dispatcher
  switch (state.stage) {
    case 'reg_input':
      return <RegInputStage state={state} patch={patch} setStage={setStage} />;
    case 'voice_chat':
      return (
        <VoiceChatStage
          state={state}
          patch={patch}
          setStage={setStage}
          phone={user?.phone}
        />
      );
    case 'camera_intro':
      return <CameraIntroStage state={state} setStage={setStage} />;
    case 'photo_capture':
      return (
        <PhotoCaptureStage
          state={state}
          patch={patch}
          setStage={setStage}
        />
      );
    case 'publishing':
      return (
        <PublishingStage
          state={state}
          patch={patch}
          setStage={setStage}
          phone={user?.phone}
          onDone={async () => {
            await markOnboarded();
            setStage('done');
          }}
        />
      );
    case 'done':
    default:
      return <DoneStage />;
  }
}

// ───────────────────────────── stage 1 ─────────────────────────────

interface StageProps {
  state: SellerConversationState;
  patch: (u: (prev: SellerConversationState) => SellerConversationState) => void;
  setStage: (stage: FlowStage) => void;
}

function RegInputStage({ state, patch, setStage }: StageProps) {
  const [reg, setReg] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLookup = async () => {
    const cleaned = reg.trim().toUpperCase().replace(/\s+/g, '');
    if (cleaned.length < 6) {
      setError('enter a valid registration number');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.post<VehicleLookupResponse>('/api/sell/vehicle-lookup', {
        registration_number: cleaned,
      });
      patch((prev) => ({
        ...prev,
        fields: {
          ...prev.fields,
          car_make: res.car_make ?? prev.fields.car_make,
          car_model: res.car_model ?? prev.fields.car_model,
          car_year: res.car_year ?? prev.fields.car_year,
          fuel_type: res.fuel_type ?? prev.fields.fuel_type,
          color: res.color ?? prev.fields.color,
          registration_state: res.registration_state ?? prev.fields.registration_state,
          city: res.city ?? prev.fields.city,
        },
      }));
      setStage('voice_chat');
    } catch {
      // Let them push through with manual entry.
      setStage('voice_chat');
    } finally {
      setLoading(false);
    }
  };

  const skipManual = () => setStage('voice_chat');

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.topbar}>
          <Pressable onPress={() => router.replace('/role')} hitSlop={16}>
            <Text style={styles.topbarLabel}>back</Text>
          </Pressable>
          <Text style={styles.brand}>
            truwo<Text style={styles.brandDot}>.</Text>
          </Text>
          <Text style={styles.topbarLabel}>seller</Text>
        </View>

        <ScrollView contentContainerStyle={styles.regBody}>
          <Text style={styles.stepLabel}>seller onboarding</Text>
          <Text style={styles.titleLg}>sell with proof.</Text>
          <Text style={styles.description}>
            enter your car's registration number — we'll look up the details
            automatically.
          </Text>

          <View style={styles.regField}>
            <Text style={styles.regFieldLabel}>registration number</Text>
            <TextInput
              value={reg}
              onChangeText={(v) => {
                setReg(v.toUpperCase());
                if (error) setError('');
              }}
              placeholder="e.g. DL01AB1234"
              placeholderTextColor={colors.inkFaint}
              autoCapitalize="characters"
              autoCorrect={false}
              style={styles.regInput}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            label={loading ? 'looking up…' : 'look up'}
            onPress={handleLookup}
            loading={loading}
            disabled={reg.length < 6}
          />
          <Pressable onPress={skipManual} style={styles.skipLink}>
            <Text style={styles.skipLabel}>or enter details manually</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ───────────────────────────── stage 2 ─────────────────────────────

const VOICE_LABELS: Record<LiveKitVoiceState, string> = {
  idle: 'tap to speak',
  processing: 'thinking…',
  listening: 'listening…',
  speaking: 'truwo is speaking',
};

interface SellerOnboardingTurnResultMessage {
  type: 'seller_onboarding_turn_result';
  userText?: string;
  assistantText?: string;
  extractedFields?: Record<string, unknown>;
  inspectionReady?: boolean;
}

function VoiceChatStage({
  state,
  patch,
  setStage,
  phone,
}: StageProps & { phone?: string }) {
  const [thinking, setThinking] = useState(false);
  const [voiceState, setVoiceState] = useState<LiveKitVoiceState>('idle');
  const scrollRef = useRef<ScrollView | null>(null);
  const userName = state.fields.car_make ? `${state.fields.car_make} owner` : undefined;

  // Kick off with an assistant greeting if we have no messages yet.
  useEffect(() => {
    if (state.messages.length === 0) {
      const greeting: SellerConversationMessage = {
        id: nextId(),
        role: 'assistant',
        text: state.fields.car_make
          ? `nice — a ${state.fields.car_year ?? ''} ${state.fields.car_make} ${state.fields.car_model ?? ''}. what's the current odometer reading, and what city are you selling from?`
          : "tell me about your car — make, model, year, kms on the clock, and the city you're selling in.",
      };
      patch((prev) => ({ ...prev, messages: [greeting] }));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Subscribe to LiveKit voice state + data messages.
  useEffect(() => {
    const offState = livekit.onStateChange(setVoiceState);
    const offData = livekit.onDataMessage((raw) => {
      if (raw?.type !== 'seller_onboarding_turn_result') return;
      const msg = raw as unknown as SellerOnboardingTurnResultMessage;
      const userText = msg.userText?.trim();
      const assistantText = msg.assistantText?.trim() ?? 'got it.';
      const next: SellerConversationMessage[] = [];
      if (userText) next.push({ id: nextId(), role: 'user', text: userText });
      next.push({ id: nextId(), role: 'assistant', text: assistantText });
      patch((prev) => ({
        ...prev,
        messages: [...prev.messages, ...next],
        fields: { ...prev.fields, ...(msg.extractedFields ?? {}) },
        inspectionReady: msg.inspectionReady ?? prev.inspectionReady,
      }));
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    });
    return () => {
      offState();
      offData();
      livekit.disconnect();
    };
  }, [patch]);

  const toggleVoice = useCallback(async () => {
    if (voiceState === 'idle') {
      if (!phone) return;
      try {
        await livekit.connect('seller_onboarding', phone, userName);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'voice unavailable';
        patch((prev) => ({
          ...prev,
          messages: [
            ...prev.messages,
            {
              id: nextId(),
              role: 'assistant',
              text: `couldn't start voice — ${message}.`,
            },
          ],
        }));
      }
    } else {
      await livekit.disconnect();
    }
  }, [voiceState, phone, userName, patch]);

  const send = useCallback(async (raw: string) => {
    const msg = raw.trim();
    if (!msg || thinking) return;

    const userMsg: SellerConversationMessage = { id: nextId(), role: 'user', text: msg };
    patch((prev) => ({ ...prev, messages: [...prev.messages, userMsg] }));
    setThinking(true);

    try {
      const res = await api.post<SellerOnboardingTurnResponse>('/api/sell/onboarding/turn', {
        phone: phone ?? null,
        message: msg,
        conversation_history: state.messages
          .concat(userMsg)
          .map((m) => ({ role: m.role, content: m.text })),
        extracted_so_far: state.fields,
        source: 'text',
        session_id: state.sessionId ?? null,
        inspection_id: state.inspectionId ?? null,
        stage: state.stage,
      });

      const assistantMsg: SellerConversationMessage = {
        id: nextId(),
        role: 'assistant',
        text: res.assistant_text ?? 'got it.',
      };

      patch((prev) => ({
        ...prev,
        messages: [...prev.messages, assistantMsg],
        fields: { ...prev.fields, ...(res.extracted_fields ?? {}) },
        inspectionReady: Boolean(res.inspection_ready),
      }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'network hiccup';
      patch((prev) => ({
        ...prev,
        messages: [
          ...prev.messages,
          { id: nextId(), role: 'assistant', text: `couldn't reach the server — ${msg}` },
        ],
      }));
    } finally {
      setThinking(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    }
  }, [thinking, state, phone, patch]);

  const startInspection = async () => {
    try {
      const res = await api.post<InspectionStartResponse>('/api/sell/inspection/start', {
        phone,
        car_make: state.fields.car_make,
        car_model: state.fields.car_model,
        car_year: state.fields.car_year,
        kms_driven: state.fields.kms_driven,
      });
      patch((prev) => ({
        ...prev,
        sessionId: res.session_id ?? prev.sessionId,
        inspectionId: res.inspection_id ?? prev.inspectionId,
        inspectionStarted: true,
      }));
    } catch {
      /* still continue — backend may backfill on upload */
    }
    setStage('camera_intro');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.topbar}>
          <Pressable onPress={() => setStage('reg_input')} hitSlop={16}>
            <Text style={styles.topbarLabel}>back</Text>
          </Pressable>
          <Text style={styles.brand}>
            truwo<Text style={styles.brandDot}>.</Text>
          </Text>
          <Text style={styles.topbarLabel}>seller</Text>
        </View>

        <SellerVoiceCenter
          voiceState={voiceState}
          thinking={thinking}
          onToggle={toggleVoice}
        />

        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.thread}
          keyboardShouldPersistTaps="handled"
        >
          {state.messages.map((m) => (
            <ThreadBubble
              key={m.id}
              role={m.role === 'user' ? 'user' : 'truwo'}
              body={m.text}
            />
          ))}
          {thinking ? <ThreadBubble role="truwo" body="thinking…" /> : null}
        </ScrollView>

        {state.inspectionReady ? (
          <View style={styles.readyBar}>
            <PrimaryButton
              label="begin camera guide"
              variant="mint"
              onPress={startInspection}
            />
          </View>
        ) : null}

        <ActionComposer
          onSend={(text) => send(text)}
          placeholder="answer truwo"
          disabled={thinking}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ───────────────────────────── stage 3 ─────────────────────────────

const PHASE_CARDS: {
  phase: InspectionPhase;
  count: number;
  icon: keyof typeof Ionicons.glyphMap;
  hint: string;
}[] = [
  { phase: 'exterior', count: 8, icon: 'car-sport-outline', hint: 'every angle of the body' },
  { phase: 'engine', count: 3, icon: 'build-outline', hint: 'bay + oil cap + coolant' },
  { phase: 'interior', count: 6, icon: 'color-palette-outline', hint: 'dash, seats, odometer, boot' },
  { phase: 'tyres', count: 4, icon: 'disc-outline', hint: 'tread on all four' },
  { phase: 'documents', count: 3, icon: 'document-text-outline', hint: 'RC + insurance' },
];

function CameraIntroStage({
  setStage,
}: {
  state: SellerConversationState;
  setStage: (stage: FlowStage) => void;
}) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topbar}>
        <Pressable onPress={() => setStage('voice_chat')} hitSlop={16}>
          <Text style={styles.topbarLabel}>back</Text>
        </Pressable>
        <Text style={styles.brand}>
          truwo<Text style={styles.brandDot}>.</Text>
        </Text>
        <Text style={styles.topbarLabel}>inspection</Text>
      </View>

      <ScrollView contentContainerStyle={styles.introBody} showsVerticalScrollIndicator={false}>
        <View style={styles.introHero}>
          <TruwoOrb size={120} state="listening" chrome="boxed" />
          <Text style={styles.introEyebrow}>guided inspection</Text>
          <Text style={styles.introTitle}>
            4 minutes.{'\n'}
            {TOTAL_SHOTS} shots.
          </Text>
          <Text style={styles.introCopy}>
            truwo frames every angle for you. snap, review, next — we check each
            photo as you go.
          </Text>
        </View>

        <View style={styles.phaseList}>
          {PHASE_CARDS.map((p, i) => (
            <View key={p.phase} style={styles.phaseCard}>
              <View style={styles.phaseCardIconWrap}>
                <Ionicons name={p.icon} size={22} color={colors.mint} />
              </View>
              <View style={styles.phaseCardBody}>
                <View style={styles.phaseCardHead}>
                  <Text style={styles.phaseCardTitle}>
                    {String(i + 1).padStart(2, '0')} · {PHASE_LABELS[p.phase]}
                  </Text>
                  <Text style={styles.phaseCardCount}>{p.count} shots</Text>
                </View>
                <Text style={styles.phaseCardHint}>{p.hint}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.introTipRow}>
          <Ionicons name="sunny-outline" size={14} color={colors.mint} />
          <Text style={styles.introTipText}>
            daylight and a clean car make the biggest difference.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          label="start photographing"
          onPress={() => setStage('photo_capture')}
        />
      </View>
    </SafeAreaView>
  );
}

// ───────────────────────────── stage 4 ─────────────────────────────

function PhotoCaptureStage({ state, patch, setStage }: StageProps) {
  const [currentIndex, setCurrentIndex] = useState(() => {
    // Resume at first uncaptured shot.
    const idx = SHOTS.findIndex((s) => !state.capturedPhotos[s.key]);
    return idx === -1 ? SHOTS.length - 1 : idx;
  });
  const [uploading, setUploading] = useState(false);
  const shot = SHOTS[currentIndex];
  const capturedCount = Object.keys(state.capturedPhotos).length;
  const allDone = capturedCount >= TOTAL_SHOTS;

  const handleCapture = async (uri: string) => {
    setUploading(true);
    try {
      const formData = new FormData();
      // React Native FormData file shape — { uri, name, type }.
      // Cast to any because RN FormData deviates from DOM FormData types.
      formData.append('file', {
        uri,
        name: `${shot.key}.jpg`,
        type: 'image/jpeg',
      } as unknown as Blob);
      if (state.inspectionId) {
        formData.append('inspection_id', state.inspectionId);
      }
      formData.append('shot', shot.key);

      const res = await api.upload<InspectionUploadResponse>(
        '/api/sell/inspection/upload',
        formData,
      );
      const photoUrl = res.url ?? res.photo_url ?? uri;

      if (state.inspectionId) {
        // Register the photo against the inspection. Non-fatal on failure.
        api
          .post('/api/sell/inspection/photo', {
            inspection_id: state.inspectionId,
            phase: shot.phase,
            shot: shot.key,
            photo_url: photoUrl,
          })
          .catch(() => {});
      }

      patch((prev) => ({
        ...prev,
        capturedPhotos: { ...prev.capturedPhotos, [shot.key]: photoUrl },
      }));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

      // Advance
      if (currentIndex < SHOTS.length - 1) {
        setCurrentIndex((i) => i + 1);
      }
    } catch {
      // Keep the URI locally so progress persists even if the upload failed.
      patch((prev) => ({
        ...prev,
        capturedPhotos: { ...prev.capturedPhotos, [shot.key]: uri },
      }));
      if (currentIndex < SHOTS.length - 1) {
        setCurrentIndex((i) => i + 1);
      }
    } finally {
      setUploading(false);
    }
  };

  if (allDone) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.topbar}>
          <Pressable onPress={() => setStage('camera_intro')} hitSlop={16}>
            <Text style={styles.topbarLabel}>back</Text>
          </Pressable>
          <Text style={styles.brand}>
            truwo<Text style={styles.brandDot}>.</Text>
          </Text>
          <Text style={styles.topbarLabel}>
            {capturedCount} / {TOTAL_SHOTS}
          </Text>
        </View>
        <View style={styles.doneBody}>
          <TruwoOrb size={140} state="processing" chrome="boxed" />
          <Text style={styles.titleLg}>all {TOTAL_SHOTS} shots captured.</Text>
          <Text style={styles.description}>
            truwo will now run the ai inspection and draft your listing.
          </Text>
        </View>
        <View style={styles.footer}>
          <PrimaryButton
            label="run ai inspection"
            variant="mint"
            onPress={() => setStage('publishing')}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.fullBleed}>
      <GuidedCameraCapture
        shotKey={shot.key}
        shotLabel={shot.label}
        shotPrompt={shot.prompt}
        shotTip={shot.tip}
        phaseLabel={PHASE_LABELS[shot.phase]}
        shotIndex={currentIndex}
        totalShots={TOTAL_SHOTS}
        capturedUri={state.capturedPhotos[shot.key]}
        uploading={uploading}
        onCapture={handleCapture}
        onBack={() => setStage('camera_intro')}
      />
    </View>
  );
}

// ───────────────────────────── stage 5 ─────────────────────────────

function PublishingStage({
  state,
  patch,
  setStage,
  phone,
  onDone,
}: StageProps & { phone?: string; onDone: () => void }) {
  const [findings, setFindings] = useState<InspectionTriageFinding[] | null>(null);
  const [triageLoading, setTriageLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!state.inspectionId) {
        setTriageLoading(false);
        return;
      }
      try {
        const res = await api.post<InspectionTriageResponse>(
          '/api/sell/inspection/triage',
          { inspection_id: state.inspectionId },
        );
        setFindings(res.findings ?? []);
      } catch {
        setFindings([]);
      } finally {
        setTriageLoading(false);
      }
    })();
  }, [state.inspectionId]);

  const handlePublish = async () => {
    setPublishing(true);
    setError(null);
    try {
      if (!state.sessionId) {
        const bootstrap = await api.post<InspectionStartResponse>(
          '/api/sell/inspection/start',
          { phone, car_make: state.fields.car_make, car_model: state.fields.car_model },
        );
        patch((prev) => ({
          ...prev,
          sessionId: bootstrap.session_id ?? prev.sessionId,
          inspectionId: bootstrap.inspection_id ?? prev.inspectionId,
        }));
      }

      await api.post('/api/sell/inspection/update-listing', {
        session_id: state.sessionId,
        seller_name: state.fields.name,
        make: state.fields.car_make,
        model: state.fields.car_model,
        year: state.fields.car_year,
        kms_driven: state.fields.kms_driven,
        fuel_type: state.fields.fuel_type,
        city: state.fields.city,
        variant: state.fields.variant,
        transmission: state.fields.transmission,
        num_owners: state.fields.num_owners,
        registration_state: state.fields.registration_state,
        color: state.fields.color,
        insurance_status: state.fields.insurance_status,
        asking_price: state.fields.asking_price,
        reason_for_selling: state.fields.reason_for_selling,
        seller_note: state.fields.seller_note,
        inspection_type: 'truwo_ai',
      });

      if (state.sessionId) {
        await api.post(`/api/sell/listing/${state.sessionId}/approve`, {});
      }

      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'publish failed');
    } finally {
      setPublishing(false);
    }
  };

  const photoCount = Object.keys(state.capturedPhotos).length;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topbar}>
        <Pressable onPress={() => setStage('photo_capture')} hitSlop={16}>
          <Text style={styles.topbarLabel}>back</Text>
        </Pressable>
        <Text style={styles.brand}>
          truwo<Text style={styles.brandDot}>.</Text>
        </Text>
        <Text style={styles.topbarLabel}>review</Text>
      </View>

      <ScrollView contentContainerStyle={styles.publishBody}>
        <Text style={styles.stepLabel}>listing preview</Text>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>
            {[state.fields.car_year, state.fields.car_make, state.fields.car_model]
              .filter(Boolean)
              .join(' ') || 'your car'}
          </Text>
          <Text style={styles.summaryMeta}>
            {[state.fields.fuel_type, state.fields.kms_driven ? `${state.fields.kms_driven} km` : null, state.fields.city]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {state.fields.asking_price ? (
            <Text style={styles.summaryPrice}>
              ₹ {(Number(state.fields.asking_price) / 1_00_000).toFixed(2)} L
            </Text>
          ) : null}
          <Text style={styles.summaryMeta}>{photoCount} photos uploaded</Text>
          <Text style={styles.summaryFoot}>you keep 100% — zero commissions</Text>
        </View>

        <Text style={styles.sectionHeading}>ai inspection</Text>
        {triageLoading ? (
          <ActivityIndicator color={colors.mint} />
        ) : findings && findings.length > 0 ? (
          <View style={{ gap: spacing[3] }}>
            {findings.map((f, i) => (
              <FindingRow key={i} finding={f} />
            ))}
          </View>
        ) : (
          <Text style={styles.empty}>no findings yet.</Text>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          label={publishing ? 'publishing…' : 'publish listing'}
          variant="mint"
          onPress={handlePublish}
          loading={publishing}
        />
      </View>
    </SafeAreaView>
  );
}

function FindingRow({ finding }: { finding: InspectionTriageFinding }) {
  const color = {
    red_flag: colors.danger,
    flag: colors.amber,
    concern: colors.amber,
    good: colors.mint,
  }[finding.severity];
  return (
    <View style={styles.findingRow}>
      <View style={[styles.findingDot, { backgroundColor: color }]} />
      <Text style={styles.findingText}>{finding.finding}</Text>
    </View>
  );
}

// ───────────────────────────── stage 6 ─────────────────────────────

function DoneStage() {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.doneBody}>
        <TruwoOrb size={140} state="speaking" chrome="boxed" />
        <Text style={styles.titleLg}>you're live!</Text>
        <Text style={styles.description}>
          buyers can now see your listing.{'\n'}we'll notify you when someone's interested.
        </Text>
      </View>
      <View style={styles.footer}>
        <PrimaryButton
          label="go to concierge"
          onPress={() => router.replace('/seller')}
        />
      </View>
    </SafeAreaView>
  );
}

// ───────────────────────────── voice orb ─────────────────────────────

function SellerVoiceCenter({
  voiceState,
  thinking,
  onToggle,
}: {
  voiceState: LiveKitVoiceState;
  thinking: boolean;
  onToggle: () => void;
}) {
  const scale = useSharedValue(1);
  useEffect(() => {
    const amp =
      voiceState === 'idle'
        ? 0.02
        : voiceState === 'processing'
          ? 0.035
          : voiceState === 'listening'
            ? 0.055
            : 0.07;
    const duration =
      voiceState === 'idle'
        ? 2600
        : voiceState === 'processing'
          ? 1600
          : voiceState === 'listening'
            ? 1100
            : 820;
    scale.value = withRepeat(
      withTiming(1 + amp, {
        duration,
        easing: Easing.inOut(Easing.quad),
      }),
      -1,
      true,
    );
  }, [voiceState, scale]);

  const orbAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const coverage =
    voiceState === 'idle'
      ? 0.56
      : voiceState === 'processing'
        ? 0.6
        : voiceState === 'listening'
          ? 0.65
          : 0.68;

  const frameMs =
    voiceState === 'idle'
      ? 220
      : voiceState === 'processing'
        ? 150
        : voiceState === 'listening'
          ? 100
          : 80;

  const label = VOICE_LABELS[voiceState];

  return (
    <View style={styles.centerBlock}>
      <Text style={styles.voiceLabel}>{label}</Text>
      <Pressable onPress={onToggle} style={styles.orbTouch}>
        <Animated.View style={orbAnimStyle}>
          <DitheredSphere size={180} coverage={coverage} frameMs={frameMs} />
        </Animated.View>
      </Pressable>
      {thinking ? (
        <Text style={styles.voiceLabel}>thinking…</Text>
      ) : null}
    </View>
  );
}

// ───────────────────────────── styles ─────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(245,242,237,0.06)',
  },
  brand: {
    fontFamily: text.label.family,
    fontSize: 13,
    color: colors.ink,
  },
  brandDot: { color: colors.mint },
  topbarLabel: {
    fontFamily: text.label.family,
    fontSize: 9,
    letterSpacing: 1.6,
    color: 'rgba(245,242,237,0.32)',
    textTransform: 'uppercase',
  },
  regBody: {
    paddingHorizontal: 28,
    paddingTop: 48,
    paddingBottom: spacing[6],
  },
  stepLabel: {
    fontFamily: text.label.family,
    fontSize: 10,
    letterSpacing: 1.6,
    color: 'rgba(245,242,237,0.3)',
    textTransform: 'uppercase',
  },
  titleLg: {
    marginTop: 14,
    fontFamily: text.title.family,
    fontSize: 44,
    lineHeight: 42,
    color: colors.ink,
    letterSpacing: -1.3,
  },
  description: {
    marginTop: 20,
    fontFamily: text.body.family,
    fontSize: 14,
    lineHeight: 23,
    color: 'rgba(245,242,237,0.38)',
    maxWidth: 320,
  },
  regField: { gap: 12, marginTop: 32 },
  regFieldLabel: {
    fontFamily: text.label.family,
    fontSize: 10,
    letterSpacing: 1.6,
    color: 'rgba(245,242,237,0.4)',
    textTransform: 'uppercase',
  },
  regInput: {
    height: 60,
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.12)',
    borderRadius: 0,
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 18,
    color: colors.ink,
    fontFamily: text.body.family,
    fontSize: 18,
    fontWeight: '500',
    letterSpacing: 1.2,
  },
  error: {
    marginTop: spacing[1],
    fontFamily: text.body.family,
    fontSize: 12,
    lineHeight: 18,
    color: '#c4453c',
  },
  footer: {
    paddingHorizontal: 28,
    paddingTop: spacing[3],
    paddingBottom: spacing[4],
    gap: 10,
  },
  skipLink: { alignItems: 'center', paddingVertical: spacing[2] },
  skipLabel: {
    fontFamily: text.label.family,
    fontSize: 10,
    letterSpacing: 1.4,
    color: 'rgba(245,242,237,0.38)',
    textTransform: 'uppercase',
  },
  centerBlock: {
    alignItems: 'center',
    paddingVertical: spacing[5],
    gap: 14,
  },
  orbTouch: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  orbGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(126,206,176,0.08)',
  },
  voiceLabel: {
    fontFamily: text.label.family,
    fontSize: 10,
    letterSpacing: 1.4,
    color: 'rgba(245,242,237,0.34)',
    textTransform: 'uppercase',
  },
  thread: { padding: spacing[5] },
  readyBar: {
    paddingHorizontal: spacing[5],
    paddingBottom: spacing[3],
  },
  fullBleed: { flex: 1, backgroundColor: '#000' },
  introBody: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[5],
    paddingBottom: spacing[6],
    gap: spacing[5],
  },
  introHero: {
    alignItems: 'center',
    gap: spacing[3],
  },
  introEyebrow: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.mint,
    textTransform: 'uppercase',
    marginTop: spacing[2],
  },
  introTitle: {
    fontFamily: text.title.family,
    fontSize: text.title.size,
    lineHeight: text.title.lineHeight,
    color: colors.ink,
    letterSpacing: text.title.letterSpacing,
    textAlign: 'center',
  },
  introCopy: {
    fontFamily: text.body.family,
    fontSize: text.body.size,
    lineHeight: text.body.lineHeight,
    color: colors.inkSoft,
    textAlign: 'center',
    maxWidth: 320,
  },
  phaseList: { gap: spacing[3] },
  phaseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  phaseCardIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.mintDim,
    borderWidth: 1,
    borderColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phaseCardBody: { flex: 1, gap: spacing[1] },
  phaseCardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  phaseCardTitle: {
    fontFamily: text.heading.family,
    fontSize: 16,
    color: colors.ink,
    textTransform: 'lowercase',
  },
  phaseCardCount: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    color: colors.mint,
    textTransform: 'uppercase',
  },
  phaseCardHint: {
    fontFamily: text.meta.family,
    fontSize: text.meta.size,
    color: colors.inkMuted,
  },
  introTipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing[2],
  },
  introTipText: {
    flex: 1,
    fontFamily: text.meta.family,
    fontSize: text.meta.size,
    color: colors.inkMuted,
  },
  publishBody: {
    padding: spacing[5],
    paddingBottom: spacing[7],
  },
  summaryCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    padding: spacing[4],
    gap: spacing[2],
    marginTop: spacing[3],
  },
  summaryTitle: {
    fontFamily: text.heading.family,
    fontSize: 22,
    color: colors.ink,
  },
  summaryMeta: {
    fontFamily: text.meta.family,
    fontSize: text.meta.size,
    color: colors.inkSoft,
  },
  summaryPrice: {
    fontFamily: text.title.family,
    fontSize: 28,
    color: colors.ink,
    marginTop: spacing[2],
  },
  summaryFoot: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    color: colors.mint,
    textTransform: 'uppercase',
    marginTop: spacing[3],
  },
  sectionHeading: {
    fontFamily: text.heading.family,
    fontSize: 18,
    color: colors.ink,
    marginTop: spacing[6],
    marginBottom: spacing[3],
  },
  empty: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    color: colors.inkSoft,
  },
  findingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  findingDot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
  findingText: {
    flex: 1,
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    lineHeight: text.bodySm.lineHeight,
    color: colors.ink,
  },
  doneBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[5],
    gap: spacing[4],
  },
});
