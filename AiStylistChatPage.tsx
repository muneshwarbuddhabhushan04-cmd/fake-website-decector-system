import { AlertCircle, MessageSquarePlus, Send, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../layouts/AppShell';
import { apiRequest } from '../services/api';
import {
  addChatMessage,
  createChatConversation,
  deleteChatConversation,
  listChatConversations,
  listChatMessages,
} from '../services/firestoreService';
import type { ChatConversation, ChatMessageRecord } from '../types/fitystyle';

const STARTER_PROMPTS = [
  'Suggest a complete Indian festive look using my color palette.',
  'Why do my recommended shades suit my estimated undertone?',
  'Build two smart-casual outfits for college or office.',
  'Which eyewear frame shapes balance my face geometry?',
];

export default function AiStylistChatPage() {
  const { user, profile, faceAnalysis, bodyAnalysis, skinAnalysis } = useAuth();
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    listChatConversations(user.uid)
      .then((list) => {
        setConversations(list);
        if (list.length > 0 && !activeConvId) {
          setActiveConvId(list[0].id);
        }
      })
      .catch(() => undefined);
  }, [user]);

  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      return;
    }
    listChatMessages(activeConvId)
      .then(setMessages)
      .catch(() => undefined);
  }, [activeConvId]);

  const startNewConversation = async () => {
    if (!user) return;
    const id = `conv_${Date.now()}`;
    await createChatConversation(user.uid, id, 'Styling Session');
    const updated = await listChatConversations(user.uid);
    setConversations(updated);
    setActiveConvId(id);
    setMessages([]);
  };

  const handleDeleteConversation = async (convId: string) => {
    await deleteChatConversation(convId);
    const remaining = conversations.filter((c) => c.id !== convId);
    setConversations(remaining);
    if (activeConvId === convId) {
      setActiveConvId(remaining[0]?.id ?? null);
    }
  };

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || !user || sending) return;
    setError('');
    setInput('');
    setSending(true);

    try {
      let convId = activeConvId;
      if (!convId) {
        convId = `conv_${Date.now()}`;
        await createChatConversation(user.uid, convId, content.slice(0, 48));
        setActiveConvId(convId);
        const list = await listChatConversations(user.uid);
        setConversations(list);
      }

      const userMsg: ChatMessageRecord = {
        id: `msg_${Date.now()}_u`,
        uid: user.uid,
        role: 'user',
        content,
      };
      setMessages((prev) => [...prev, userMsg]);
      await addChatMessage(convId, userMsg);

      const res = await apiRequest<{ reply: string }>('/api/v1/chat/messages', {
        method: 'POST',
        body: JSON.stringify({
          message: content,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
          userContext: {
            fashionCategory: profile?.fashionCategory,
            height: profile?.heightValue
              ? `${profile.heightValue} ${profile.heightUnit ?? 'cm'}`
              : undefined,
            bodyType: bodyAnalysis?.estimatedBodyType ?? profile?.bodyType,
            skinToneDepth: skinAnalysis?.skinToneDepth ?? profile?.skinToneDepth,
            undertone: skinAnalysis?.undertone ?? profile?.undertone,
            faceShape: faceAnalysis?.faceShape,
            styles: profile?.stylePreferences,
            fits: profile?.fitPreferences,
            occasions: profile?.occasions,
          },
        }),
      });

      const assistantMsg: ChatMessageRecord = {
        id: `msg_${Date.now()}_a`,
        uid: user.uid,
        role: 'assistant',
        content: res.reply,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      await addChatMessage(convId, assistantMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Stylist.');
    } finally {
      setSending(false);
    }
  };

  return (
    <AppShell
      title="AI Fashion Stylist"
      subtitle="Grounded in your profile, proportions, and personal color palette"
      actions={
        <button
          type="button"
          onClick={() => void startNewConversation()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] whitespace-nowrap"
        >
          <MessageSquarePlus className="w-3.5 h-3.5" />
          <span>New Thread</span>
        </button>
      }
    >
      <div className="grid lg:grid-cols-12 gap-6 min-h-[540px]">
        {/* Conversation History */}
        <aside className="lg:col-span-3 bg-white border border-[#E4DACB] rounded-xl p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8B5E4B] px-2">
            Conversations
          </p>
          {conversations.length === 0 ? (
            <p className="text-xs text-[#78716C] px-2 py-4">No conversations yet.</p>
          ) : (
            <div className="space-y-1">
              {conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs cursor-pointer ${
                    activeConvId === conv.id
                      ? 'bg-[#F2ECE1] text-[#1C1917] font-medium'
                      : 'text-[#57534E] hover:bg-[#FAF7F2]'
                  }`}
                  onClick={() => setActiveConvId(conv.id)}
                >
                  <span className="truncate">{conv.title}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleDeleteConversation(conv.id);
                    }}
                    className="text-[#8C2D2D] opacity-70 hover:opacity-100"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Chat Area */}
        <section className="lg:col-span-9 bg-white border border-[#E4DACB] rounded-xl flex flex-col overflow-hidden">
          <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[520px]">
            {messages.length === 0 && (
              <div className="space-y-4 py-6">
                <h2 className="font-serif text-2xl text-[#1C1917]">
                  Ask your personal AI Stylist anything
                </h2>
                <p className="text-xs text-[#57534E] max-w-xl">
                  Your stylist references your saved preferences, face geometry, body proportions,
                  and undertone palette without fabricating unmeasured numbers.
                </p>
                <div className="grid sm:grid-cols-2 gap-2.5 pt-2">
                  {STARTER_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => void sendMessage(p)}
                      className="text-left p-3.5 bg-[#FAF7F2] border border-[#E4DACB] rounded-lg text-xs text-[#1C1917] hover:border-[#8B5E4B] transition-colors"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#1C1917] text-[#FAF7F2]'
                      : 'bg-[#F5EFE6] border border-[#E4DACB] text-[#1C1917]'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {sending && (
              <div className="text-xs text-[#78716C]">Composing styling recommendation...</div>
            )}
          </div>

          {error && (
            <div className="mx-6 mb-3 p-3 bg-[#FDF2F2] border border-[#E5B8B8] rounded-lg flex items-center gap-2 text-xs text-[#8C2D2D]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-4 border-t border-[#E4DACB] flex items-center gap-3 bg-[#FAF7F2]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about outfit pairings, colors, Western or Indian styling..."
              className="flex-1 px-4 py-2.5 bg-white border border-[#D8CBB8] rounded-lg text-sm focus:outline-none focus:border-[#1C1917]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
