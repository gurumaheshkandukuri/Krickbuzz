import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, MessageSquare, Sparkles, Trophy } from 'lucide-react';
import {
  getBalls,
  getChatMessages,
  getLeaderboard,
  getMatches,
  simulateBall,
} from './lib/api';
import {
  loadOfflineSnapshot,
  saveOfflineSnapshot,
  useMatchSocket,
} from './hooks/useMatchSocket';
import { BroadcastScoreboard } from './components/BroadcastScoreboard';
import { AuthModal } from './components/AuthModal';
import { LiveFeedTab } from './components/LiveFeedTab';
import { PredictTab } from './components/PredictTab';
import { ChatTab } from './components/ChatTab';
import { AskAiTab } from './components/AskAiTab';

const MATCH_ID = 'demo';

const DEFAULT_SCOREBOARD = {
  runs: 0,
  wickets: 0,
  legalBalls: 0,
  overs: '0.0',
  runRate: '0.00',
  currentInnings: 1,
  lastSeq: 0,
};

function loadStoredAuth() {
  try {
    const raw = localStorage.getItem('krikbuzz_auth');
    return raw ? JSON.parse(raw) : { token: null, user: null };
  } catch {
    return { token: null, user: null };
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('live');
  const [auth, setAuth] = useState(loadStoredAuth);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const cached = useMemo(() => loadOfflineSnapshot(MATCH_ID), []);
  const [match, setMatch] = useState(cached?.match || null);
  const [scoreboard, setScoreboard] = useState(cached?.scoreboard || DEFAULT_SCOREBOARD);
  const [balls, setBalls] = useState(cached?.balls || []);
  const [feedLoading, setFeedLoading] = useState(!cached);
  const [feedError, setFeedError] = useState('');
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState('');

  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');

  const [flashEvent, setFlashEvent] = useState(null);
  const flashTimerRef = useRef(null);
  const [inningsSummary, setInningsSummary] = useState(null);
  const [simulating, setSimulating] = useState(false);
  const [wicketAlertsEnabled, setWicketAlertsEnabled] = useState(false);

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const triggerFlashAndAlert = useCallback(
    (ball) => {
      let kind = null;
      let label = '';
      if (ball.isWicket) {
        kind = 'WICKET';
        label = `WICKET! ${ball.batsman} (${ball.wicketType || 'out'})`;
      } else if (ball.runs === 6) {
        kind = 'SIX';
        label = `MAXIMUM SIX! ${ball.batsman} hits 6`;
      } else if (ball.runs === 4) {
        kind = 'FOUR';
        label = `FOUR! ${ball.batsman} finds the boundary`;
      }

      if (kind) {
        setFlashEvent({ kind, label, seq: ball.seq });
        if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
        flashTimerRef.current = setTimeout(() => setFlashEvent(null), 2600);
      }

      if (
        ball.isWicket &&
        wicketAlertsEnabled &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        new Notification('Krikbuzz Live · WICKET!', {
          body: `${ball.batsman} ${ball.wicketType || 'out'} off ${ball.bowler} (${ball.over}.${ball.ballInOver})`,
        });
      }
    },
    [wicketAlertsEnabled]
  );

  const loadInitialData = useCallback(async () => {
    setFeedLoading((prev) => (balls.length === 0 ? true : prev));
    setFeedError('');
    try {
      const [matchesData, ballsData] = await Promise.all([
        getMatches(),
        getBalls(MATCH_ID, 0),
      ]);
      const foundMatch = matchesData.matches?.find((m) => m.id === MATCH_ID) || matchesData.matches?.[0];
      if (foundMatch) {
        setMatch(foundMatch);
        if (foundMatch.scoreboard) {
          setScoreboard(foundMatch.scoreboard);
        }
      }
      if (Array.isArray(ballsData.balls)) {
        setBalls(ballsData.balls);
      }
    } catch (err) {
      if (balls.length === 0) {
        setFeedError(err.message || 'Unable to load live match data');
      }
    } finally {
      setFeedLoading(false);
    }
  }, [balls.length]);

  const refreshLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    setLeaderboardError('');
    try {
      const data = await getLeaderboard(MATCH_ID);
      setLeaderboard(data.leaderboard || []);
    } catch (err) {
      setLeaderboardError(err.message || 'Failed to load leaderboard');
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  const refreshChat = useCallback(async () => {
    setChatLoading(true);
    setChatError('');
    try {
      const data = await getChatMessages(MATCH_ID);
      setChatMessages(data.messages || []);
    } catch (err) {
      setChatError(err.message || 'Failed to load chat');
    } finally {
      setChatLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
    refreshLeaderboard();
    refreshChat();
  }, [loadInitialData, refreshLeaderboard, refreshChat]);

  // Persist offline scorecard snapshot whenever scoreboard or balls update
  useEffect(() => {
    saveOfflineSnapshot(MATCH_ID, {
      match,
      scoreboard,
      balls: balls.slice(-30),
    });
  }, [match, scoreboard, balls]);

  const initialSeq = balls.length > 0 ? balls[balls.length - 1].seq : 0;

  const { connectionState, latencyMs, lastSeq } = useMatchSocket(MATCH_ID, {
    initialSeq,
    onBall: (msg) => {
      setBalls((prev) => {
        if (prev.some((b) => b.seq === msg.seq)) return prev;
        // Handle match loop reset cleanly if innings resets to 1 and seq jumps after 20 overs
        if (
          prev.length > 0 &&
          prev[prev.length - 1].innings === 2 &&
          msg.innings === 1
        ) {
          return [msg];
        }
        return [...prev, msg];
      });
      if (msg.scoreboard) {
        setScoreboard(msg.scoreboard);
      }
      triggerFlashAndAlert(msg);
    },
    onCommentary: (msg) => {
      setBalls((prev) =>
        prev.map((b) => (b.seq === msg.seq ? { ...b, commentary: msg.commentary } : b))
      );
    },
    onChat: (msg) => {
      if (!msg.message) return;
      setChatMessages((prev) => {
        if (prev.some((m) => m.id === msg.message.id)) return prev;
        return [...prev, msg.message];
      });
    },
    onLeaderboard: (msg) => {
      if (Array.isArray(msg.leaderboard)) {
        setLeaderboard(msg.leaderboard);
      }
    },
    onInningsSummary: (msg) => {
      if (Array.isArray(msg.highlights)) {
        setInningsSummary({ innings: msg.innings, highlights: msg.highlights });
      }
    },
  });

  // Compute current over balls for the header dot strip
  const currentOverBalls = useMemo(() => {
    const inningsBalls = balls.filter((b) => b.innings === scoreboard.currentInnings);
    if (inningsBalls.length === 0) return [];
    const latestOver = inningsBalls[inningsBalls.length - 1].over;
    return inningsBalls.filter((b) => b.over === latestOver);
  }, [balls, scoreboard.currentInnings]);

  function handleAuthSuccess(data) {
    const next = { token: data.token, user: data.user };
    setAuth(next);
    localStorage.setItem('krikbuzz_auth', JSON.stringify(next));
  }

  function handleLogout() {
    setAuth({ token: null, user: null });
    localStorage.removeItem('krikbuzz_auth');
  }

  async function handleSimulateBall() {
    if (!auth.token) return;
    setSimulating(true);
    try {
      await simulateBall(MATCH_ID, auth.token, {});
    } catch (err) {
      setFeedError(err.message || 'Simulation failed');
    } finally {
      setSimulating(false);
    }
  }

  async function handleToggleWicketAlerts() {
    if (wicketAlertsEnabled) {
      setWicketAlertsEnabled(false);
      return;
    }
    if (typeof Notification === 'undefined') return;
    if (Notification.permission === 'granted') {
      setWicketAlertsEnabled(true);
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setWicketAlertsEnabled(true);
    }
  }

  const tabs = [
    { id: 'live', label: 'Live', icon: Activity },
    { id: 'predict', label: 'Predict', icon: Trophy },
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'ask', label: 'Ask AI', icon: Sparkles },
  ];

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F3F4F6] flex flex-col">
      <BroadcastScoreboard
        match={match}
        scoreboard={scoreboard}
        currentOverBalls={currentOverBalls}
        connectionState={connectionState}
        latencyMs={latencyMs}
        lastSeq={lastSeq}
        flashEvent={flashEvent}
        user={auth.user}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
        onSimulateBall={handleSimulateBall}
        simulating={simulating}
        wicketAlertsEnabled={wicketAlertsEnabled}
        onToggleWicketAlerts={handleToggleWicketAlerts}
        isOffline={isOffline}
      />

      {/* Tab Navigation */}
      <nav
        aria-label="Match sections"
        className="bg-[#0B0D10] border-b border-[#262A33] sticky top-[132px] z-20"
      >
        <div role="tablist" className="max-w-md mx-auto px-3 grid grid-cols-4 gap-1 py-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-2 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 border transition-colors ${
                  active
                    ? 'bg-[#14171C] border-[#00E676] text-[#00E676]'
                    : 'bg-transparent border-transparent text-[#9CA3AF] hover:text-[#F3F4F6]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-md w-full mx-auto px-3 py-3">
        {activeTab === 'live' && (
          <LiveFeedTab
            balls={balls}
            loading={feedLoading}
            error={feedError}
            onRetry={loadInitialData}
            inningsSummary={inningsSummary}
          />
        )}

        {activeTab === 'predict' && (
          <PredictTab
            matchId={MATCH_ID}
            scoreboard={scoreboard}
            balls={balls}
            leaderboard={leaderboard}
            leaderboardLoading={leaderboardLoading}
            leaderboardError={leaderboardError}
            user={auth.user}
            token={auth.token}
            onOpenAuth={() => setAuthModalOpen(true)}
            onRefreshLeaderboard={refreshLeaderboard}
          />
        )}

        {activeTab === 'chat' && (
          <ChatTab
            matchId={MATCH_ID}
            messages={chatMessages}
            loading={chatLoading}
            error={chatError}
            user={auth.user}
            token={auth.token}
            onOpenAuth={() => setAuthModalOpen(true)}
            onLocalMessage={(msg) =>
              setChatMessages((prev) =>
                prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
              )
            }
          />
        )}

        {activeTab === 'ask' && <AskAiTab matchId={MATCH_ID} />}
      </main>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
