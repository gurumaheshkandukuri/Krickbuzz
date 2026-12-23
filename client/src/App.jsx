import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  MessageCircleQuestion,
  MessageSquare,
  Trophy,
  Users,
} from 'lucide-react';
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
import { Navbar } from './components/Navbar';
import { BroadcastScoreboard } from './components/BroadcastScoreboard';
import { MiniScorecard } from './components/MiniScorecard';
import { PitchMapCard } from './components/PitchMapCard';
import { IntroScrollHero } from './components/IntroScrollHero';
import { AuthModal } from './components/AuthModal';
import { LiveFeedTab } from './components/LiveFeedTab';
import { ScorecardTab } from './components/ScorecardTab';
import { ChartsTab } from './components/ChartsTab';
import { InfoTab } from './components/InfoTab';
import { FixturesTab } from './components/FixturesTab';
import { PlayerModal } from './components/PlayerModal';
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
  const [showIntro, setShowIntro] = useState(true);
  const [mainViewTab, setMainViewTab] = useState('live');
  const [mobileTab, setMobileTab] = useState('live');
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [desktopTab, setDesktopTab] = useState('predict');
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

  useEffect(() => {
    saveOfflineSnapshot(MATCH_ID, {
      match,
      scoreboard,
      balls: balls.slice(-30),
    });
  }, [match, scoreboard, balls]);

  const initialSeq = balls.length > 0 ? balls[balls.length - 1].seq : 0;

  const {
    connectionState,
    latencyMs,
    lastSeq,
    heldSeq,
    caughtUpNotice,
    dismissCaughtUpNotice,
    simulateReconnect,
  } = useMatchSocket(MATCH_ID, {
    initialSeq,
    onBall: (msg) => {
      setBalls((prev) => {
        if (prev.some((b) => b.seq === msg.seq)) return prev;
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

  const viewTabs = [
    { id: 'live', label: 'Live', icon: Activity },
    { id: 'scorecard', label: 'Scorecard', icon: ClipboardList },
    { id: 'charts', label: 'Overs & Charts', icon: BarChart3 },
    { id: 'info', label: 'Squads & Info', icon: Users },
    { id: 'fixtures', label: 'Fixtures', icon: CalendarDays },
  ];

  const mobileTabs = [
    { id: 'live', label: 'Live', icon: Activity },
    { id: 'scorecard', label: 'Scorecard', icon: ClipboardList },
    { id: 'charts', label: 'Charts', icon: BarChart3 },
    { id: 'info', label: 'Squads', icon: Users },
    { id: 'fixtures', label: 'Fixtures', icon: CalendarDays },
    { id: 'predict', label: 'Predict', icon: Trophy },
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'ask', label: 'Ask AI', icon: MessageCircleQuestion },
  ];

  const desktopTabs = [
    { id: 'predict', label: 'Predict', icon: Trophy },
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'ask', label: 'Ask AI', icon: MessageCircleQuestion },
  ];

  const renderMainView = (viewId) => {
    if (viewId === 'scorecard') {
      return (
        <ScorecardTab
          balls={balls}
          currentInnings={scoreboard.currentInnings}
          onSelectPlayer={setSelectedPlayer}
        />
      );
    }
    if (viewId === 'charts') {
      return (
        <ChartsTab
          balls={balls}
          scoreboard={scoreboard}
          currentInnings={scoreboard.currentInnings}
          totalOvers={match?.total_overs || 20}
        />
      );
    }
    if (viewId === 'info') {
      return <InfoTab match={match} onSelectPlayer={setSelectedPlayer} />;
    }
    if (viewId === 'fixtures') {
      return <FixturesTab />;
    }
    return (
      <div className="space-y-3">
        <LiveFeedTab
          balls={balls}
          loading={feedLoading}
          error={feedError}
          onRetry={loadInitialData}
          inningsSummary={inningsSummary}
        />
        <PitchMapCard balls={balls} currentInnings={scoreboard.currentInnings} />
      </div>
    );
  };

  const renderInteractivePanel = (tabId) => {
    if (tabId === 'predict') {
      return (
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
      );
    }
    if (tabId === 'chat') {
      return (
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
      );
    }
    return <AskAiTab matchId={MATCH_ID} balls={balls} scoreboard={scoreboard} />;
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-[#D8E2F0] text-[#0F172A] flex flex-col">
      {showIntro && (
        <IntroScrollHero
          matchTitle={match?.title || 'IND vs AUS · T20I LIVE'}
          onSkip={() => {
            setShowIntro(false);
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
        />
      )}

      <Navbar
        match={match}
        activeView={mainViewTab}
        onSelectView={(viewId) => {
          setMainViewTab(viewId);
          setMobileTab(viewId);
        }}
        connectionState={connectionState}
        latencyMs={latencyMs}
        lastSeq={lastSeq}
        heldSeq={heldSeq}
        isOffline={isOffline}
        onSimulateReconnect={simulateReconnect}
        wicketAlertsEnabled={wicketAlertsEnabled}
        onToggleWicketAlerts={handleToggleWicketAlerts}
        user={auth.user}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
        onSimulateBall={handleSimulateBall}
        onReplayIntro={() => {
          setShowIntro(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        simulating={simulating}
      />

      {/* Reconnect Replay Catch-Up Toast */}
      <AnimatePresence>
        {caughtUpNotice && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed top-16 right-4 z-50 max-w-xs rounded-[14px] neu-raised bg-[#059669] text-white px-3.5 py-2.5 shadow-lg flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-white" />
            <div className="text-xs leading-snug">
              <div className="font-bold">
                {caughtUpNotice.count > 0
                  ? `Caught up ${caughtUpNotice.count} missed ${
                      caughtUpNotice.count === 1 ? 'delivery' : 'deliveries'
                    }`
                  : 'Reconnected cleanly · up to date'}
              </div>
              <div className="text-[10px] font-mono-tabular opacity-90">
                Replayed from seq #{caughtUpNotice.fromSeq} → #{caughtUpNotice.toSeq}
              </div>
            </div>
            <button
              type="button"
              onClick={dismissCaughtUpNotice}
              aria-label="Dismiss reconnect notice"
              className="ml-1 text-white/80 hover:text-white text-xs font-bold"
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slim Fixtures / Series Ticker Strip */}
      <div className="bg-[#D8E2F0] px-4 pt-2">
        <div className="max-w-6xl mx-auto flex items-center gap-2 overflow-x-auto pb-0.5 text-[11px]">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full neu-soft bg-[#1D4ED8] text-white font-bold shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] animate-live-dot" />
            LIVE · IND vs AUS (T20I)
          </span>
          <span className="px-3 py-1 rounded-full neu-inset text-[#475569] font-medium shrink-0">
            UPCOMING · ENG vs SA · 7:30 PM
          </span>
          <span className="px-3 py-1 rounded-full neu-inset text-[#475569] font-medium shrink-0">
            RESULT · NZ vs PAK · NZ won by 5 wkts
          </span>
        </div>
      </div>

      <BroadcastScoreboard
        match={match}
        scoreboard={scoreboard}
        balls={balls}
        currentOverBalls={currentOverBalls}
        flashEvent={flashEvent}
      />

      <MiniScorecard
        balls={balls}
        currentInnings={scoreboard.currentInnings}
        loading={feedLoading}
        onSelectPlayer={setSelectedPlayer}
      />

      {/* Mobile-only Scrollable Inset Trough Tab Navigation */}
      <nav aria-label="Match sections" className="lg:hidden px-4 pt-2 pb-1">
        <div
          role="tablist"
          className="flex items-center gap-1 p-1.5 neu-inset rounded-[16px] overflow-x-auto"
        >
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setMobileTab(tab.id)}
                className={`relative py-2 px-3 rounded-[12px] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98] shrink-0 ${
                  active ? 'text-white' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeMobileTab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-[12px] neu-soft bg-[#1D4ED8]"
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content: Single column on mobile, locked 2-column Broadcast Grid on Desktop */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-3">
        {/* Mobile View */}
        <div className="lg:hidden">
          {viewTabs.some((v) => v.id === mobileTab)
            ? renderMainView(mobileTab)
            : renderInteractivePanel(mobileTab)}
        </div>

        {/* Desktop 2-Column Broadcast Dashboard */}
        <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_370px] xl:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-5">
          {/* Left Column: Secondary View Switcher + Active Match Centre View */}
          <section className="min-w-0 space-y-3" aria-label="Match centre views">
            <div className="flex items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Match centre tabs"
                className="inline-flex items-center gap-1 p-1 neu-inset rounded-[14px]"
              >
                {viewTabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = mainViewTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => setMainViewTab(tab.id)}
                      className={`relative py-1.5 px-3 rounded-[10px] text-xs font-bold inline-flex items-center gap-1.5 transition-colors active:scale-[0.98] ${
                        active ? 'text-white' : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="activeViewTab"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-[10px] neu-soft bg-[#1D4ED8]"
                        />
                      )}
                      <Icon className="relative z-10 w-3.5 h-3.5" />
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <span className="text-[10px] font-mono-tabular font-semibold uppercase tracking-[0.08em] text-[#64748B] shrink-0">
                {balls.length} deliveries
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={mainViewTab}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
              >
                {renderMainView(mainViewTab)}
              </motion.div>
            </AnimatePresence>
          </section>

          {/* Right Column: Sticky Docked Interactive Panel */}
          <aside
            className="min-w-0 lg:sticky lg:top-[72px] space-y-3"
            aria-label="Interactive match panel"
          >
            <div
              role="tablist"
              aria-label="Interactive features"
              className="grid grid-cols-3 gap-1 p-1 neu-inset rounded-[16px]"
            >
              {desktopTabs.map((tab) => {
                const Icon = tab.icon;
                const active = desktopTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setDesktopTab(tab.id)}
                    className={`relative py-1.5 px-2 rounded-[12px] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98] ${
                      active ? 'text-white' : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="activeDockTab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-[12px] neu-soft bg-[#1D4ED8]"
                      />
                    )}
                    <Icon className="relative z-10 w-3.5 h-3.5" />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={desktopTab}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
              >
                {renderInteractivePanel(desktopTab)}
              </motion.div>
            </AnimatePresence>
          </aside>
        </div>
      </main>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      <PlayerModal
        playerName={selectedPlayer}
        balls={balls}
        onClose={() => setSelectedPlayer(null)}
      />
    </div>
    </MotionConfig>
  );
}
