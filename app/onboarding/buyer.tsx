/**
 * Buyer onboarding — voice-first conversational intake.
 *
 * Mirrors the web app at `used-car-buyer/src/app/onboarding/buyer/page.tsx`:
 * a big tap-to-speak orb, prompt text, floating recent messages above a
 * compact dock with a text fallback. Voice turns are handled by LiveKit
 * (see src/lib/livekit.ts) using the shared buyer voice agent; text turns
 * still hit /api/buyer-onboarding/turn.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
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

import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { DitheredSphere } from '@/components/DitheredSphere';
import { colors, spacing, text } from '@/theme';
import { api } from '@/lib/api';
import { storage, StorageKeys } from '@/lib/storage';
import { livekit, LiveKitVoiceState } from '@/lib/livekit';
import { useAuth } from '@/hooks/useAuth';
import {
  BuyerBrief,
  BuyerConversationTurn,
  BuyerListing,
  BuyerMessage,
} from '@/features/buyer/types';

interface TurnResponse {
  user_text?: string;
  assistant_text?: string;
  extracted_fields?: Record<string, unknown>;
  buyer_name?: string;
  is_complete?: boolean;
  cars?: BuyerListing[];
  match_explanation?: string;
}

interface BuyerOnboardingTurnResultMessage {
  type: 'buyer_onboarding_turn_result';
  requestId?: string;
  userText?: string;
  assistantText?: string;
  extractedFields?: Record<string, unknown>;
  buyerName?: string | null;
  isComplete?: boolean;
  cars?: BuyerListing[];
  matchExplanation?: string | null;
}

interface StoredState {
  stateVersion: 4;
  messages: BuyerMessage[];
  history: BuyerConversationTurn[];
  fields: Record<string, unknown>;
  buyerName?: string;
}

function nextId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const INITIAL_PROMPT: BuyerMessage = {
  id: 'seed-prompt',
  role: 'truwo',
  text: 'what are you looking for?',
};

/**
 * Transient errors (voice-connect failures, network blips) get pushed into
 * the thread for visibility, but we don't want them re-surfacing forever.
 * Strip them on hydrate so a stale 404 from yesterday doesn't haunt the
 * screen once the underlying issue is fixed.
 */
const TRANSIENT_ERROR_PATTERNS = [
  /^couldn't start voice/i,
  /^couldn't reach the server/i,
];

function pruneTransientErrors(messages: BuyerMessage[]): BuyerMessage[] {
  return messages.filter(
    (m) => !TRANSIENT_ERROR_PATTERNS.some((p) => p.test(m.text ?? '')),
  );
}

const STATE_LABELS: Record<LiveKitVoiceState, string> = {
  idle: 'tap to speak',
  processing: 'thinking…',
  listening: 'listening…',
  speaking: 'truwo is speaking',
};

export default function BuyerOnboardingScreen() {
  const { user, markOnboarded } = useAuth();
  const [messages, setMessages] = useState<BuyerMessage[]>([INITIAL_PROMPT]);
  const [history, setHistory] = useState<BuyerConversationTurn[]>([]);
  const [fields, setFields] = useState<Record<string, unknown>>({});
  const [buyerName, setBuyerName] = useState<string | undefined>(undefined);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [voiceState, setVoiceState] = useState<LiveKitVoiceState>('idle');
  const hydrated = useRef(false);

  // Hydrate prior state
  useEffect(() => {
    (async () => {
      const stored = await storage.getJSON<StoredState>(
        StorageKeys.buyerOnboardingState,
      );
      if (stored?.stateVersion === 4) {
        const pruned = pruneTransientErrors(stored.messages ?? []);
        setMessages(pruned.length ? pruned : [INITIAL_PROMPT]);
        setHistory(stored.history ?? []);
        setFields(stored.fields ?? {});
        setBuyerName(stored.buyerName);
      }
      hydrated.current = true;
    })();
  }, []);

  // Persist
  useEffect(() => {
    if (!hydrated.current) return;
    const snapshot: StoredState = {
      stateVersion: 4,
      messages,
      history,
      fields,
      buyerName,
    };
    storage.setJSON(StorageKeys.buyerOnboardingState, snapshot);
  }, [messages, history, fields, buyerName]);

  // Subscribe to LiveKit state + data messages.
  useEffect(() => {
    const offState = livekit.onStateChange(setVoiceState);
    const offData = livekit.onDataMessage((raw) => {
      if (raw?.type !== 'buyer_onboarding_turn_result') return;
      const msg = raw as unknown as BuyerOnboardingTurnResultMessage;
      const userText = msg.userText?.trim();
      const assistantText = msg.assistantText?.trim() ?? 'got it.';
      const next: BuyerMessage[] = [];
      if (userText) next.push({ id: nextId(), role: 'user', text: userText });
      next.push({
        id: nextId(),
        role: 'truwo',
        text: assistantText,
        cars: msg.cars,
        matchExplanation: msg.matchExplanation ?? undefined,
      });
      setMessages((prev) => [...prev, ...next]);
      setHistory((prev) => [
        ...prev,
        ...(userText ? [{ role: 'user' as const, content: userText }] : []),
        { role: 'assistant' as const, content: assistantText },
      ]);
      if (msg.extractedFields) {
        setFields((prev) => ({ ...prev, ...msg.extractedFields }));
      }
      if (msg.buyerName) setBuyerName(msg.buyerName);
      if (msg.isComplete) finalizeOnboarding(msg.extractedFields, msg.buyerName ?? undefined);
    });
    return () => {
      offState();
      offData();
      livekit.disconnect();
    };
  }, []);

  const finalizeOnboarding = useCallback(
    async (extracted?: Record<string, unknown>, name?: string) => {
      const source = extracted ?? fields;
      const brief: BuyerBrief = {
        name: name ?? buyerName,
        budgetMin: (source?.budget_min as number) ?? undefined,
        budgetMax: (source?.budget_max as number) ?? undefined,
        makes: (source?.makes as string[]) ?? undefined,
        models: (source?.models as string[]) ?? undefined,
        cities: (source?.cities as string[]) ?? undefined,
        fuelTypes: (source?.fuel_types as string[]) ?? undefined,
        transmissions: (source?.transmissions as string[]) ?? undefined,
        useCase: (source?.use_case as string) ?? undefined,
        maxKms: (source?.max_kms as number) ?? undefined,
        maxOwners: (source?.max_owners as number) ?? undefined,
      };
      await storage.setJSON(StorageKeys.buyerBrief, brief);
      await markOnboarded();
      await livekit.disconnect();
      setTimeout(() => router.replace('/buyer'), 800);
    },
    [fields, buyerName, markOnboarded],
  );

  const toggleVoice = useCallback(async () => {
    if (voiceState === 'idle') {
      if (!user?.phone) return;
      try {
        await livekit.connect('buyer_onboarding', user.phone, user.name ?? undefined);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'voice unavailable';
        setMessages((prev) => [
          ...prev,
          { id: nextId(), role: 'truwo', text: `couldn't start voice — ${message}.` },
        ]);
      }
    } else {
      await livekit.disconnect();
    }
  }, [voiceState, user?.phone, user?.name]);

  const handleSend = useCallback(async () => {
    const msg = input.trim();
    if (!msg || thinking) return;

    const userMsg: BuyerMessage = { id: nextId(), role: 'user', text: msg };
    const nextHistory: BuyerConversationTurn[] = [
      ...history,
      { role: 'user', content: msg },
    ];
    setMessages((prev) => [...prev, userMsg]);
    setHistory(nextHistory);
    setInput('');
    setThinking(true);

    try {
      const res = await api.post<TurnResponse>('/api/buyer-onboarding/turn', {
        phone: user?.phone ?? null,
        message: msg,
        conversation_history: nextHistory,
        extracted_so_far: fields,
        source: 'text',
      });

      const assistantText = res.assistant_text ?? 'got it.';
      const truwoMsg: BuyerMessage = {
        id: nextId(),
        role: 'truwo',
        text: assistantText,
        cars: res.cars,
        matchExplanation: res.match_explanation,
      };
      setMessages((prev) => [...prev, truwoMsg]);
      setHistory([...nextHistory, { role: 'assistant', content: assistantText }]);
      if (res.extracted_fields) {
        setFields((prev) => ({ ...prev, ...res.extracted_fields }));
      }
      if (res.buyer_name) setBuyerName(res.buyer_name);

      if (res.is_complete || (res.cars && res.cars.length > 0)) {
        finalizeOnboarding(res.extracted_fields, res.buyer_name);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'network hiccup';
      setMessages((prev) => [
        ...prev,
        {
          id: nextId(),
          role: 'truwo',
          text: `couldn't reach the server — ${message}. try again in a moment.`,
        },
      ]);
    } finally {
      setThinking(false);
    }
  }, [input, thinking, history, fields, user?.phone, finalizeOnboarding]);

  const latestAssistant =
    [...messages].reverse().find((m) => m.role === 'truwo')?.text ??
    'what are you looking for?';

  // Breathing scale loop that speeds up / amplifies with voice state, mirroring
  // the web shader's STATE_SPEED / STATE_SCALE ramps.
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

  const orbCoverage =
    voiceState === 'idle'
      ? 0.56
      : voiceState === 'processing'
        ? 0.6
        : voiceState === 'listening'
          ? 0.65
          : 0.68;

  const orbFrameMs =
    voiceState === 'idle'
      ? 220
      : voiceState === 'processing'
        ? 150
        : voiceState === 'listening'
          ? 100
          : 80;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <View style={styles.topbar}>
          <Pressable
            onPress={() => router.replace('/role')}
            hitSlop={16}
            style={styles.topbarBack}
          >
            <Text style={styles.backArrow}>←</Text>
          </Pressable>
          <Text style={styles.brand}>TRUWO</Text>
          <View style={styles.profileBtn}>
            <Text style={styles.profileBtnText}>PROFILE</Text>
          </View>
        </View>

        <View style={styles.voiceCenter}>
          <Text style={styles.tapLabel}>{STATE_LABELS[voiceState]}</Text>

          <Pressable onPress={toggleVoice} style={styles.orbTouch}>
            <Animated.View style={orbAnimStyle}>
              <DitheredSphere size={180} coverage={orbCoverage} frameMs={orbFrameMs} />
            </Animated.View>
          </Pressable>

          <Text style={styles.prompt}>{latestAssistant}</Text>
        </View>

        <View style={styles.dock}>
          <View style={styles.dockRow}>
            <View style={styles.dockInputWrap}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="type instead…"
                placeholderTextColor="rgba(245,242,237,0.2)"
                style={styles.dockInput}
                multiline
                editable={!thinking}
                returnKeyType="send"
                onSubmitEditing={handleSend}
              />
            </View>
            <Pressable
              onPress={handleSend}
              disabled={!input.trim() || thinking}
              style={[styles.dockSend, (!input.trim() || thinking) && { opacity: 0.4 }]}
            >
              <Text style={styles.dockSendArrow}>↑</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  flex: { flex: 1 },
  topbar: {
    height: 56,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  topbarBack: {
    position: 'absolute',
    left: 18,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  backArrow: {
    fontFamily: text.meta.family,
    fontSize: 20,
    color: 'rgba(245,242,237,0.6)',
  },
  brand: {
    alignSelf: 'center',
    fontFamily: text.label.family,
    fontSize: 13,
    letterSpacing: 1.2,
    color: colors.ink,
  },
  profileBtn: {
    position: 'absolute',
    right: 18,
    top: 13,
    minHeight: 30,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.08)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  profileBtnText: {
    fontFamily: text.label.family,
    fontSize: 9,
    letterSpacing: 1.6,
    color: colors.ink,
    textTransform: 'uppercase',
  },
  voiceCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 36,
  },
  orbTouch: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  prompt: {
    fontFamily: text.body.family,
    fontSize: 17,
    lineHeight: 26,
    fontWeight: '500',
    color: 'rgba(245,242,237,0.62)',
    textAlign: 'center',
    maxWidth: 300,
  },
  tapLabel: {
    fontFamily: text.label.family,
    fontSize: 11,
    letterSpacing: 2.2,
    color: 'rgba(245,242,237,0.55)',
    textTransform: 'uppercase',
  },
  dock: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: spacing[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(245,242,237,0.08)',
    backgroundColor: colors.paper,
  },
  dockRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dockInputWrap: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.1)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  dockInput: {
    minHeight: 48,
    color: colors.ink,
    fontFamily: text.body.family,
    fontSize: 16,
    fontWeight: '500',
    paddingVertical: 0,
  },
  dockSend: {
    width: 44,
    height: 48,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockSendArrow: {
    fontSize: 18,
    color: '#111',
    fontFamily: text.body.family,
  },
});
