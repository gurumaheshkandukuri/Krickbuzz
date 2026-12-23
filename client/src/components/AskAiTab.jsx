import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, MessageCircleQuestion, Mic, MicOff, Send, ShieldCheck } from 'lucide-react';
import { askMatch } from '../lib/api';
import { MagneticButton, ProgressSubmitButton } from './MotionPrimitives';

const SUGGESTED_QUESTIONS = [
  'Who is the top scorer?',
  'What is the current score?',
  'Who is the top bowler?',
  'How many boundaries so far?',
];

export function AskAiTab({ matchId, balls = [], scoreboard }) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState(null);
  const [askedQuestion, setAskedQuestion] = useState('');
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const [proofOpen, setProofOpen] = useState(false);

  const groundingFacts = useMemo(() => {
    const innBalls = balls.filter((b) => b.innings === (scoreboard?.currentInnings || 1));
    const batterTotals = new Map();
    let fours = 0;
    let sixes = 0;
    for (const b of innBalls) {
      if (b.runs === 4) fours += 1;
      if (b.runs === 6) sixes += 1;
      if (b.batsman) {
        batterTotals.set(b.batsman, (batterTotals.get(b.batsman) || 0) + (b.runs || 0));
      }
    }
    let topBatter = null;
    for (const [name, runs] of batterTotals.entries()) {
      if (!topBatter || runs > topBatter.runs) {
        topBatter = { name, runs };
      }
    }
    const recent = innBalls.slice(-3).map((b) => `${b.over}.${b.ballInOver} (${b.isWicket ? 'W' : b.totalRuns ?? b.runs})`);
    return {
      score: `${scoreboard?.runs ?? 0}/${scoreboard?.wickets ?? 0}`,
      overs: scoreboard?.overs ?? '0.0',
      runRate: scoreboard?.runRate ?? '0.00',
      deliveriesChecked: balls.length,
      fours,
      sixes,
      topBatter,
      recent,
    };
  }, [balls, scoreboard]);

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
          <div className="px-4 pb-3 pt-1">
            <button
              type="button"
              onClick={() => setProofOpen((v) => !v)}
              aria-expanded={proofOpen}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full neu-soft text-[10px] font-bold text-[#059669] hover:text-[#047857] transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Verified from match stats</span>
              <ChevronDown
                className={`w-3 h-3 transition-transform ${proofOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <AnimatePresence>
              {proofOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="overflow-hidden"
                >
                  <div className="mt-2 p-2.5 rounded-[12px] neu-inset text-[11px] font-mono-tabular text-[#475569] space-y-1">
                    <div className="flex items-center justify-between">
                      <span>Score / Overs</span>
                      <span className="font-bold text-[#0F172A]">
                        {groundingFacts.score} ({groundingFacts.overs} ov · CRR {groundingFacts.runRate})
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Boundaries</span>
                      <span className="font-bold text-[#0F172A]">
                        {groundingFacts.fours}×4s · {groundingFacts.sixes}×6s
                      </span>
                    </div>
                    {groundingFacts.topBatter && (
                      <div className="flex items-center justify-between">
                        <span>Innings Top Scorer</span>
                        <span className="font-bold text-[#0F172A]">
                          {groundingFacts.topBatter.name} ({groundingFacts.topBatter.runs})
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span>Balls Indexed</span>
                      <span className="font-bold text-[#059669]">
                        {groundingFacts.deliveriesChecked} stored deliveries
                      </span>
                    </div>
                    {groundingFacts.recent.length > 0 && (
                      <div className="pt-1 border-t border-[#0F172A]/[0.06] text-[10px] text-[#64748B]">
                        Recent checked: {groundingFacts.recent.join(' · ')}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      )}
    </div>
  );
}
