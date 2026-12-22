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
  'bg-[#2979FF] text-[#F3F4F6]',
  'bg-[#00E676] text-[#0A0D12]',
  'bg-[#FFB300] text-[#0A0D12]',
  'bg-[#FF3B30] text-[#F3F4F6]',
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
    <div className="flex flex-col h-[540px] rounded-lg bg-[#12161E] border border-[#262C38] overflow-hidden">
      <div className="px-4 py-2.5 border-b border-[#262C38] bg-[#1A1F29] flex items-center justify-between">
        <h2 className="text-sm font-bold text-[#F3F4F6] inline-flex items-center gap-1.5">
          <MessageSquare className="w-4 h-4 text-[#00E676]" />
          Live Match Room
        </h2>
        <span className="text-[10px] font-mono-tabular text-[#9CA3AF]">
          AI MODERATED · 5 / 10S
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5" aria-label="Chat messages">
        {loading ? (
          <div className="py-10 text-center text-xs text-[#9CA3AF]" aria-busy="true">
            Connecting to stadium chat...
          </div>
        ) : error ? (
          <div role="alert" className="py-6 text-center text-xs text-[#FF3B30]">
            {error}
          </div>
        ) : messages.length === 0 ? (
          <div className="py-12 text-center space-y-1">
            <p className="text-xs font-semibold text-[#D1D5DB]">No messages yet</p>
            <p className="text-[11px] text-[#9CA3AF]">
              Be the first fan to drop a reaction!
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="flex items-start gap-2.5">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 ${getAvatarColor(
                  m.userName
                )}`}
                aria-hidden="true"
              >
                {getInitials(m.userName)}
              </div>
              <div className="min-w-0 flex-1 px-3 py-2 rounded-lg bg-[#1A1F29] border border-[#262C38]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#F3F4F6] truncate">
                    {m.userName}
                  </span>
                  <span className="text-[10px] font-mono-tabular text-[#6B7280] shrink-0">
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#E5E7EB] break-words leading-relaxed">
                  {m.text}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Error banner for 422 / 429 */}
      {postError && (
        <div
          role="alert"
          className="mx-3 mb-2 px-3 py-2 rounded-md bg-[#FF3B30]/15 border border-[#FF3B30]/60 text-xs text-[#FF3B30]"
        >
          {postError}
        </div>
      )}

      {/* Sticky Bottom Input */}
      <form
        onSubmit={handleSend}
        className="p-3 border-t border-[#262C38] bg-[#1A1F29] flex items-center gap-2"
      >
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
          className="flex-1 px-3 py-2 rounded-md bg-[#0A0D12] border border-[#262C38] text-xs text-[#F3F4F6] placeholder-[#6B7280]"
        />
        <button
          type="submit"
          disabled={sending}
          aria-label="Send message"
          className="px-3.5 py-2 rounded-md bg-[#00E676] text-[#0A0D12] text-xs font-bold inline-flex items-center gap-1 hover:bg-[#00C864] transition-colors disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          Send
        </button>
      </form>
    </div>
  );
}
