import React, { useState } from 'react';
import { MessageCircleQuestion, Mic, MicOff, Send } from 'lucide-react';
import { askMatch } from '../lib/api';
import { MagneticButton, ProgressSubmitButton } from './MotionPrimitives';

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
    <div className="space-y-3">
      <section
        aria-labelledby="ask-ai-heading"
        className="p-3.5 rounded-[18px] neu-raised"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="ask-ai-heading"
            className="text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A] inline-flex items-center gap-1.5"
          >
            <MessageCircleQuestion className="w-3.5 h-3.5 text-[#1D4ED8]" />
            Ask the Match
          </h2>
          <span className="text-[10px] font-mono-tabular font-semibold uppercase tracking-[0.08em] text-[#059669]">
            Data-Grounded
          </span>
        </div>

        <p className="mt-1 text-xs text-[#475569]">
          Answers strictly from stored match stats; refuses unanswerable questions.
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
            className="flex-1 px-3 py-2 rounded-[12px] neu-inset text-xs text-[#0F172A] placeholder-[#64748B]"
          />
          <MagneticButton
            type="button"
            onClick={handleVoiceAsk}
            aria-label={listening ? 'Listening for voice question' : 'Ask using voice'}
            title="Voice Ask the Match"
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all ${
              listening
                ? 'bg-[#1D4ED8] text-white neu-soft animate-pulse'
                : 'neu-soft text-[#1D4ED8] hover:text-[#0F172A]'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </MagneticButton>
          <ProgressSubmitButton
            loading={loading}
            loadingLabel="..."
            aria-label="Ask match AI"
            className="px-3.5 py-2 rounded-[12px] neu-soft bg-[#1D4ED8] text-white text-xs font-bold hover:opacity-95"
          >
            <Send className="w-3.5 h-3.5" />
            Ask
          </ProgressSubmitButton>
        </form>

        {voiceNote && (
          <p className="mt-2 text-[11px] font-medium text-[#D97706]" role="status">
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
              className="px-2.5 py-1 rounded-full neu-soft text-[11px] font-medium text-[#475569] hover:text-[#1D4ED8] transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {loading && (
        <div
          className="p-3.5 rounded-[18px] neu-raised flex items-center gap-2.5 text-xs font-semibold text-[#1D4ED8]"
          aria-busy="true"
        >
          <span className="w-2 h-2 rounded-full bg-[#1D4ED8] animate-live-dot" />
          Querying live match stats...
        </div>
      )}

      {error && (
        <div role="alert" className="p-3.5 rounded-[18px] neu-raised text-xs font-semibold text-[#E11D48]">
          {error}
        </div>
      )}

      {!loading && !error && answer && (
        <section
          aria-live="polite"
          className="rounded-[18px] neu-raised overflow-hidden"
        >
          <div className="px-4 py-2 border-b border-[#0F172A]/[0.07] text-[11px] font-mono-tabular font-medium text-[#475569]">
            Q: {askedQuestion}
          </div>
          <p className="px-4 py-3 text-[13.5px] leading-[1.45] text-[#1E293B] font-medium">
            {answer}
          </p>
        </section>
      )}
    </div>
  );
}
