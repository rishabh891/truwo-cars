/**
 * Seller concierge thread — shares the `/api/app/conversation` backend with
 * the buyer, but carries role=seller. Simpler than buyer (no cars/quoted
 * context in this initial port).
 */
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { storage } from '@/lib/storage';

const STORAGE_KEY = 'truwo_seller_concierge_messages_v1';

export interface SellerMessage {
  id: string;
  role: 'user' | 'truwo';
  text: string;
  actions?: Array<{ label: string; path?: string }>;
}

interface TurnResponse {
  ai_message?: string;
  conversation_history?: Array<{ role: 'assistant' | 'user'; content: string }>;
  actions?: Array<{ label: string; path?: string }>;
}

interface InitResponse {
  messages?: SellerMessage[];
}

function nextId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function useSellerThread(phone: string | undefined) {
  const [messages, setMessages] = useState<SellerMessage[]>([]);
  const [thinking, setThinking] = useState(false);

  useEffect(() => {
    (async () => {
      const stored = await storage.getJSON<SellerMessage[]>(STORAGE_KEY);
      if (stored && stored.length > 0) {
        setMessages(stored);
        return;
      }
      if (phone) {
        try {
          const res = await api.post<InitResponse>('/api/app/conversation/init', {
            phone,
            role: 'seller',
          });
          if (res.messages?.length) setMessages(res.messages);
        } catch {
          /* tolerate */
        }
      }
    })();
  }, [phone]);

  useEffect(() => {
    storage.setJSON(STORAGE_KEY, messages);
  }, [messages]);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || thinking) return;
      const userMsg: SellerMessage = { id: nextId(), role: 'user', text };
      setMessages((prev) => [...prev, userMsg]);
      setThinking(true);
      try {
        const history = messages
          .concat(userMsg)
          .map((m) => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: m.text,
          }));
        const res = await api.post<TurnResponse>('/api/app/conversation', {
          phone,
          role: 'seller',
          message: text,
          conversation_history: history,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: nextId(),
            role: 'truwo',
            text: res.ai_message ?? '…',
            actions: res.actions,
          },
        ]);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'network hiccup';
        setMessages((prev) => [
          ...prev,
          { id: nextId(), role: 'truwo', text: `couldn\u2019t reach the server — ${msg}` },
        ]);
      } finally {
        setThinking(false);
      }
    },
    [messages, phone, thinking],
  );

  return { messages, send, thinking };
}
