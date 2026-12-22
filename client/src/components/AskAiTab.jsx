import React, { useState } from 'react';
import { Mic, MicOff, Send, Sparkles } from 'lucide-react';
import { askMatch } from '../lib/api';

const SUGGESTED_QUESTIONS = [
  'Who is the top scorer?',
  'What is the current score?',
  'Who is the top bowler?',
  'How many boundaries so far?',
];

export function AskAiTab({ matchId }) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState(null);
  const [askedQuestion, setAskedQuestion] = useState('');
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');

  async function submitQuestion(qText) {
    const trimmed = qText.trim();
    if (!trimmed) return;

    setLoading(true);
    setError('');
    setAskedQuestion(trimmed);
    try {
      const data = await askMatch(matchId, trimmed);
      setAnswer(data.answer);
    } catch (err) {
      setError(err.message || 'Failed to get answer');
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    submitQuestion(question);
  }

  function handleVoiceAsk() {
    setVoiceNote('');
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceNote('Voice input is not supported in this browser. Type your question above.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      setVoiceNote('Could not capture voice input. Please try typing your question.');
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setQuestion(transcript);
        submitQuestion(transcript);
      }
    };

    recognition.start();
  }

  return (
    <div className="space-y-3.5">
      <section
        aria-labelledby="ask-ai-heading"
        className="p-4 rounded-lg bg-[#12161E] border border-[#262C38]"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="ask-ai-heading"
            className="text-sm font-bold text-[#F3F4F6] inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-[#00E676]" />
            Ask the Match AI
          </h2>
          <span className="px-2 py-0.5 rounded bg-[#00E676]/10 border border-[#00E676]/30 text-[10px] font-mono-tabular font-semibold text-[#00E676]">
            DATA-GROUNDED
          </span>
        </div>

        <p className="mt-1.5 text-xs text-[#9CA3AF]">
          Answers strictly from stored match stats. Never hallucinates numbers; refuses unanswerable questions.
        </p>

        <form onSubmit={handleFormSubmit} className="mt-3 flex items-center gap-2">
          <label htmlFor="ask-input" className="sr-only">
            Ask a question about the match
          </label>
          <input
            id="ask-input"
            type="text"
            maxLength={300}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. Who is the top scorer?"
            className="flex-1 px-3 py-2 rounded-md bg-[#0A0D12] border border-[#262C38] text-xs text-[#F3F4F6] placeholder-[#6B7280]"
          />
          <button
            type="button"
            onClick={handleVoiceAsk}
            aria-label={listening ? 'Listening for voice question' : 'Ask using voice'}
            title="Voice Ask the Match"
            className={`p-2 rounded-md border transition-colors ${
              listening
                ? 'bg-[#FF3B30] border-[#FF3B30] text-[#0A0D12] animate-pulse'
                : 'bg-[#1A1F29] border-[#00E676]/50 text-[#00E676] hover:bg-[#00E676]/15'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <button
            type="submit"
            disabled={loading}
            aria-label="Ask match AI"
            className="px-3.5 py-2 rounded-md bg-[#00E676] text-[#0A0D12] text-xs font-bold inline-flex items-center gap-1 hover:bg-[#00C864] transition-colors disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            Ask
          </button>
        </form>

        {voiceNote && (
          <p className="mt-2 text-[11px] text-[#FFB300]" role="status">
            {voiceNote}
          </p>
        )}

        {/* Quick-Prompt Chips */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setQuestion(q);
                submitQuestion(q);
              }}
              className="px-2.5 py-1 rounded-full bg-[#1A1F29] border border-[#262C38] text-[11px] text-[#D1D5DB] hover:border-[#00E676] hover:text-[#F3F4F6] transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {/* Thinking Indicator */}
      {loading && (
        <div
          className="p-4 rounded-lg bg-[#12161E] border border-[#262C38] flex items-center gap-2.5 text-xs text-[#00E676]"
          aria-busy="true"
        >
          <span className="w-2 h-2 rounded-full bg-[#00E676] animate-live-dot" />
          Querying live match stats...
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-[#12161E] border border-[#FF3B30]/70 text-xs text-[#FF3B30]"
        >
          {error}
        </div>
      )}

      {!loading && !error && answer && (
        <section
          aria-live="polite"
          className="p-4 rounded-lg bg-[#12161E] border border-[#262C38] space-y-2"
        >
          <div className="text-[11px] font-mono-tabular text-[#9CA3AF] pb-1.5 border-b border-[#262C38]">
            Q: {askedQuestion}
          </div>
          <p className="text-sm leading-relaxed text-[#F3F4F6]">{answer}</p>
        </section>
      )}
    </div>
  );
}
