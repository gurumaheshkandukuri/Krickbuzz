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
    <div className="space-y-4">
      <section
        aria-labelledby="ask-ai-heading"
        className="p-4 rounded-[20px] neu-raised"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="ask-ai-heading"
            className="text-sm font-bold text-[#14213D] inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-[#0284C7]" />
            Ask the Match AI
          </h2>
          <span className="px-2.5 py-0.5 rounded-full neu-inset text-[10px] font-mono-tabular font-bold text-[#059669]">
            DATA-GROUNDED
          </span>
        </div>

        <p className="mt-1.5 text-xs text-[#5A6B82]">
          Answers strictly from stored match stats. Never hallucinates numbers; refuses unanswerable questions.
        </p>

        <form onSubmit={handleFormSubmit} className="mt-3.5 flex items-center gap-2">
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
            className="flex-1 px-3.5 py-2.5 rounded-[14px] neu-inset text-xs text-[#14213D] placeholder-[#7C8EA6]"
          />
          <button
            type="button"
            onClick={handleVoiceAsk}
            aria-label={listening ? 'Listening for voice question' : 'Ask using voice'}
            title="Voice Ask the Match"
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all ${
              listening
                ? 'bg-[#0284C7] text-white neu-soft animate-pulse'
                : 'neu-soft text-[#0284C7] hover:text-[#14213D]'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <button
            type="submit"
            disabled={loading}
            aria-label="Ask match AI"
            className="px-4 py-2.5 rounded-[14px] neu-soft bg-[#0284C7] text-white text-xs font-bold inline-flex items-center gap-1 hover:opacity-95 transition-opacity disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            Ask
          </button>
        </form>

        {voiceNote && (
          <p className="mt-2 text-[11px] font-medium text-[#D97706]" role="status">
            {voiceNote}
          </p>
        )}

        {/* Quick-Prompt Chips */}
        <div className="mt-3.5 flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setQuestion(q);
                submitQuestion(q);
              }}
              className="px-3 py-1.5 rounded-full neu-soft text-[11px] font-medium text-[#5A6B82] hover:text-[#0284C7] transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {/* Thinking Indicator */}
      {loading && (
        <div
          className="p-4 rounded-[18px] neu-raised flex items-center gap-2.5 text-xs font-semibold text-[#0284C7]"
          aria-busy="true"
        >
          <span className="w-2 h-2 rounded-full bg-[#0284C7] animate-live-dot" />
          Querying live match stats...
        </div>
      )}

      {error && (
        <div role="alert" className="p-4 rounded-[18px] neu-raised text-xs font-semibold text-[#E11D48]">
          {error}
        </div>
      )}

      {!loading && !error && answer && (
        <section
          aria-live="polite"
          className="p-4 rounded-[20px] neu-raised space-y-2.5"
        >
          <div className="px-3 py-1.5 rounded-[12px] neu-inset text-[11px] font-mono-tabular font-medium text-[#5A6B82]">
            Q: {askedQuestion}
          </div>
          <p className="text-sm leading-relaxed text-[#14213D] font-medium">{answer}</p>
        </section>
      )}
    </div>
  );
}
