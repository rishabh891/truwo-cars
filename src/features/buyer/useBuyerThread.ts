/**
 * Buyer thread hook — persistent AI conversation stored in AsyncStorage.
 *
 * On mount:
 *   1. Hydrate from storage.
 *   2. If empty and we have a phone, call /api/app/conversation/init to seed.
 * On send:
 *   1. Append user message locally.
 *   2. POST /api/app/conversation.
 *   3. Append truwo response and persist.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { storage, StorageKeys } from '@/lib/storage';
import {
  BuyerConversationTurn,
  BuyerListing,
  BuyerMessage,
  InventoryContext,
  QuotedContext,
} from './types';

interface BuyerThreadState {
  stateVersion: 3;
  messages: BuyerMessage[];
  conversationHistory: BuyerConversationTurn[];
  inventoryContext?: InventoryContext;
  quotedContext?: QuotedContext;
}

const EMPTY: BuyerThreadState = {
  stateVersion: 3,
  messages: [],
  conversationHistory: [],
};

interface InitResponse {
  messages?: BuyerMessage[];
}

interface TurnResponse {
  ai_message?: string;
  conversation_history?: BuyerConversationTurn[];
  actions?: Array<{ label: string; path?: string }>;
  cars?: BuyerListing[];
  inventory_context?: InventoryContext;
  match_explanation?: string;
  quoted_context?: QuotedContext;
}

function nextId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function useBuyerThread(phone: string | undefined) {
  const [state, setState] = useState<BuyerThreadState>(EMPTY);
  const [thinking, setThinking] = useState(false);
  const [inputText, setInputText] = useState('');
  const hydratedRef = useRef(false);

  // Hydrate on mount.
  useEffect(() => {
    (async () => {
      const stored = await storage.getJSON<BuyerThreadState>(StorageKeys.buyerThread);
      if (stored && stored.stateVersion === 3) {
        setState(stored);
      } else if (phone) {
        try {
          const res = await api.post<InitResponse>('/api/app/conversation/init', {
            phone,
            role: 'buyer',
          });
          if (res?.messages?.length) {
            setState((prev) => ({
              ...prev,
              messages: res.messages!,
              conversationHistory: res.messages!.map((m) => ({
                role: m.role === 'user' ? 'user' : 'assistant',
                content: m.text,
              })),
            }));
          }
        } catch {
          /* tolerate init failure — user can still send */
        }
      }
      hydratedRef.current = true;
    })();
  }, [phone]);

  // Persist whenever state changes (after hydration).
  useEffect(() => {
    if (!hydratedRef.current) return;
    storage.setJSON(StorageKeys.buyerThread, state);
  }, [state]);

  const setQuotedContext = useCallback((ctx: QuotedContext | undefined) => {
    setState((prev) => ({ ...prev, quotedContext: ctx }));
  }, []);

  const sendText = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || thinking) return;

      const userMsg: BuyerMessage = { id: nextId(), role: 'user', text };
      const nextHistory: BuyerConversationTurn[] = [
        ...state.conversationHistory,
        { role: 'user', content: text },
      ];

      setState((prev) => ({
        ...prev,
        messages: [...prev.messages, userMsg],
        conversationHistory: nextHistory,
      }));
      setInputText('');
      setThinking(true);

      try {
        const res = await api.post<TurnResponse>('/api/app/conversation', {
          phone,
          role: 'buyer',
          message: text,
          conversation_history: nextHistory,
          inventory_context: state.inventoryContext,
          quoted_context: state.quotedContext,
        });

        const truwoMsg: BuyerMessage = {
          id: nextId(),
          role: 'truwo',
          text: res?.ai_message ?? '…',
          cars: res?.cars,
          actions: res?.actions,
          matchExplanation: res?.match_explanation,
          quotedContext: state.quotedContext,
        };

        setState((prev) => ({
          ...prev,
          messages: [...prev.messages, truwoMsg],
          conversationHistory:
            res?.conversation_history ?? [
              ...nextHistory,
              { role: 'assistant', content: truwoMsg.text },
            ],
          inventoryContext: res?.inventory_context ?? prev.inventoryContext,
        }));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'something went wrong';
        setState((prev) => ({
          ...prev,
          messages: [
            ...prev.messages,
            {
              id: nextId(),
              role: 'truwo',
              text: `network hiccup — ${msg}. try again in a moment.`,
            },
          ],
        }));
      } finally {
        setThinking(false);
      }
    },
    [phone, state.conversationHistory, state.inventoryContext, state.quotedContext, thinking],
  );

  return {
    state,
    messages: state.messages,
    quotedContext: state.quotedContext,
    inputText,
    setInputText,
    sendText,
    setQuotedContext,
    thinking,
  };
}
