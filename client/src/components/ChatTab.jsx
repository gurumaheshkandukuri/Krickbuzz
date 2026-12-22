import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { sendChatMessage } from '../lib/api';

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'F'
  );
}

const AVATAR_COLORS = [
  'bg-[#1D4ED8] text-white',
  'bg-[#059669] text-white',
  'bg-[#D97706] text-white',
  'bg-[#E11D48] text-white',
];

function getAvatarColor(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash + name.charCodeAt(i)) % AVATAR_COLORS.length;
  }
  return AVATAR_COLORS[hash];
}

export function ChatTab({
  matchId,
  messages,
  loading,
  error,
  user,
  token,
  onOpenAuth,
  onLocalMessage,
}) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [postError, setPostError] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function handleSend(e) {
    e.preventDefault();
    if (!user || !token) {
      onOpenAuth();
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;

    setSending(true);
    setPostError(null);
    try {
      const data = await sendChatMessage(matchId, token, trimmed);
      setText('');
      if (data?.message) {
        onLocalMessage?.(data.message);
      }
    } catch (err) {
      if (err.status === 422) {
        setPostError('Blocked by AI moderation (HTTP 422): please keep stadium chat respectful.');
      } else if (err.status === 429) {
        setPostError('Rate limit reached (HTTP 429): maximum 5 messages per 10 seconds.');
      } else {
        setPostError(err.message || 'Failed to send message');
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col h-[500px] rounded-[18px] neu-raised overflow-hidden">
      <div className="px-4 py-2.5 border-b border-[#0F172A]/[0.07] flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A] inline-flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5 text-[#1D4ED8]" />
          Live Match Room
        </h2>
        <span className="text-[10px] font-mono-tabular font-semibold uppercase tracking-[0.08em] text-[#64748B]">
          Moderated · 5/10s
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#0F172A]/[0.07]" aria-label="Chat messages">
        {loading ? (
          <div className="py-10 text-center text-xs text-[#475569]" aria-busy="true">
            Connecting to stadium chat...
          </div>
        ) : error ? (
          <div role="alert" className="py-6 text-center text-xs text-[#E11D48]">
            {error}
          </div>
        ) : messages.length === 0 ? (
          <div className="py-12 text-center space-y-1">
            <p className="text-xs font-bold text-[#0F172A]">No messages yet</p>
            <p className="text-[11px] text-[#475569]">
              Be the first fan to drop a reaction!
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="px-4 py-2.5 flex items-start gap-2.5 hover:bg-[#DCE6F5]/45 transition-colors">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 ${getAvatarColor(
                  m.userName
                )}`}
                aria-hidden="true"
              >
                {getInitials(m.userName)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#0F172A] truncate">
                    {m.userName}
                  </span>
                  <span className="text-[10px] font-mono-tabular text-[#64748B] shrink-0">
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] leading-[1.45] text-[#1E293B] break-words">
                  {m.text}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Alert Pill for 422 / 429 */}
      {postError && (
        <div
          role="alert"
          className="mx-3.5 my-2 px-3 py-1.5 rounded-[12px] neu-inset text-xs text-[#E11D48] font-semibold"
        >
          {postError}
        </div>
      )}

      {/* Inset Input + Raised Send */}
      <form onSubmit={handleSend} className="p-3 border-t border-[#0F172A]/[0.07] flex items-center gap-2">
        <label htmlFor="chat-input" className="sr-only">
          Chat message
        </label>
        <input
          id="chat-input"
          type="text"
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={user ? 'Cheer for your team...' : 'Sign in to join chat...'}
          className="flex-1 px-3 py-2 rounded-[12px] neu-inset text-xs text-[#0F172A] placeholder-[#64748B]"
        />
        <button
          type="submit"
          disabled={sending}
          aria-label="Send message"
          className="px-3.5 py-2 rounded-[12px] neu-soft bg-[#059669] text-white text-xs font-bold inline-flex items-center gap-1 hover:opacity-95 transition-opacity disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          Send
        </button>
      </form>
    </div>
  );
}
