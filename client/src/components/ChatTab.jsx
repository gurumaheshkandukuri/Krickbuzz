import React, { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { sendChatMessage } from '../lib/api';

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
        setPostError('Blocked by moderation (HTTP 422): please keep chat respectful.');
      } else if (err.status === 429) {
        setPostError('Rate limit reached (HTTP 429): max 5 messages per 10 seconds.');
      } else {
        setPostError(err.message || 'Failed to send message');
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col h-[62vh] min-h-[380px] rounded-lg bg-[#14171C] border border-[#262A33] overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-[#262A33] flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#F3F4F6]">Live Fan Chat</h2>
        <span className="text-[10px] font-mono-tabular text-[#9CA3AF]">
          AI MODERATED · 5 MSG / 10S
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2" aria-label="Chat messages">
        {loading ? (
          <div className="py-8 text-center text-xs text-[#9CA3AF]" aria-busy="true">
            Loading chat...
          </div>
        ) : error ? (
          <div role="alert" className="py-6 text-center text-xs text-[#FF3B30]">
            {error}
          </div>
        ) : messages.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#9CA3AF]">
            No messages yet. Start the stadium banter!
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className="px-2.5 py-2 rounded-md bg-[#0B0D10] border border-[#262A33]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#00E676] truncate">
                  {m.userName}
                </span>
                <span className="text-[10px] font-mono-tabular text-[#6B7280] shrink-0">
                  {new Date(m.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#F3F4F6] break-words">{m.text}</p>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Error banner for 422 / 429 */}
      {postError && (
        <div
          role="alert"
          className="mx-3 mb-2 px-3 py-2 rounded-md bg-[#FF3B30]/15 border border-[#FF3B30] text-xs text-[#FF3B30]"
        >
          {postError}
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSend} className="p-2.5 border-t border-[#262A33] flex items-center gap-2">
        <label htmlFor="chat-input" className="sr-only">
          Chat message
        </label>
        <input
          id="chat-input"
          type="text"
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={user ? 'Cheer for your team...' : 'Sign in to chat...'}
          className="flex-1 px-3 py-2 rounded-md bg-[#0B0D10] border border-[#262A33] text-xs text-[#F3F4F6] placeholder-[#6B7280]"
        />
        <button
          type="submit"
          disabled={sending}
          aria-label="Send message"
          className="px-3 py-2 rounded-md bg-[#00E676] text-[#0B0D10] text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          Send
        </button>
      </form>
    </div>
  );
}
