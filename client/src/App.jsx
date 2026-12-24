import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, LazyMotion, MotionConfig, domMax, m } from 'framer-motion';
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
import { LiveFeedTab } from './components/LiveFeedTab';
import { CricketLoader } from './components/CricketLoader';
import { PredictTab } from './components/PredictTab';

const ScorecardTab = lazy(() =>
  import('./components/ScorecardTab').then((m) => ({ default: m.ScorecardTab }))
);
const ChartsTab = lazy(() =>
  import('./components/ChartsTab').then((m) => ({ default: m.ChartsTab }))
);
const InfoTab = lazy(() =>
  import('./components/InfoTab').then((m) => ({ default: m.InfoTab }))
);
const FixturesTab = lazy(() =>
  import('./components/FixturesTab').then((m) => ({ default: m.FixturesTab }))
);
const ChatTab = lazy(() =>
  import('./components/ChatTab').then((m) => ({ default: m.ChatTab }))
);
const AskAiTab = lazy(() =>
  import('./components/AskAiTab').then((m) => ({ default: m.AskAiTab }))
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const PlayerModal = lazy(() =>
  import('./components/PlayerModal').then((m) => ({ default: m.PlayerModal }))
);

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
  const scoreboardRef = useRef(null);
  const [scoreboardOutOfView, setScoreboardOutOfView] = useState(false);

  useEffect(() => {
    const el = scoreboardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setScoreboardOutOfView(!entry.isIntersecting);
      },
      { threshold: 0, rootMargin: '-48px 0px 0px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
        flashTimerRef.current = setTimeout(() => setFlashEvent(null), 1400);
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
    ballStatus,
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
    if (Notification.permission === 'denied') return;
    if (Notification.permission === 'granted') {
      setWicketAlertsEnabled(true);
      return;
    }
    setWicketAlertsEnabled(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setWicketAlertsEnabled(false);
      }
    } catch {
      setWicketAlertsEnabled(false);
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
    {
      id: 'predict',
      label: 'Predict',
      icon: Trophy,
      subtitle: 'Pick the next over run bracket to earn leaderboard points.',
    },
    {
      id: 'chat',
      label: 'Chat',
      icon: MessageSquare,
      subtitle: 'Live fan room with rate-limit protection and AI moderation.',
    },
    {
      id: 'ask',
      label: 'Ask AI',
      icon: MessageCircleQuestion,
      subtitle: 'Ask match questions grounded strictly in stored ball data.',
    },
  ];

  const tabFallback = (
    <div className="bg-white border border-[#D8E1EC] rounded-2xl p-4">
      <CricketLoader variant="stadium" label="Loading match view..." />
    </div>
  );

  const renderMainView = (viewId) => {
    if (viewId === 'scorecard') {
      return (
        <Suspense fallback={tabFallback}>
          <ScorecardTab
            balls={balls}
            currentInnings={scoreboard.currentInnings}
            onSelectPlayer={setSelectedPlayer}
          />
        </Suspense>
      );
    }
    if (viewId === 'charts') {
      return (
        <Suspense fallback={tabFallback}>
          <ChartsTab
            balls={balls}
            scoreboard={scoreboard}
            currentInnings={scoreboard.currentInnings}
            totalOvers={match?.total_overs || 20}
          />
        </Suspense>
      );
    }
    if (viewId === 'info') {
      return (
        <Suspense fallback={tabFallback}>
          <InfoTab match={match} onSelectPlayer={setSelectedPlayer} />
        </Suspense>
      );
    }
    if (viewId === 'fixtures') {
      return (
        <Suspense fallback={tabFallback}>
          <FixturesTab />
        </Suspense>
      );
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
          ballStatus={ballStatus}
          onOpenAuth={() => setAuthModalOpen(true)}
          onRefreshLeaderboard={refreshLeaderboard}
        />
      );
    }
    if (tabId === 'chat') {
      return (
        <Suspense fallback={tabFallback}>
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
        </Suspense>
      );
    }
    return (
      <Suspense fallback={tabFallback}>
        <AskAiTab matchId={MATCH_ID} balls={balls} scoreboard={scoreboard} />
      </Suspense>
    );
  };

  return (
    <LazyMotion features={domMax} strict>
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-[#E8EDF4] text-[#101B2E] flex flex-col">
      <Navbar
        match={match}
        activeDesktopView={mainViewTab}
        activeMobileView={mobileTab}
        onSelectDesktopView={(viewId) => {
          setMainViewTab(viewId);
          setMobileTab(viewId);
        }}
        onSelectMobileView={(viewId) => {
          setMobileTab(viewId);
          if (viewTabs.some((v) => v.id === viewId)) {
            setMainViewTab(viewId);
          }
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
        simulating={simulating}
      />

      {/* Reconnect Replay Catch-Up Toast */}
      <AnimatePresence>
        {caughtUpNotice && (
          <m.div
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
          </m.div>
        )}
      </AnimatePresence>

      {/* Slim Fixtures / Series Ticker Strip */}
      <div className="bg-[#E8EDF4] px-4 pt-2">
        <div className="max-w-6xl mx-auto flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 text-[11px]">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1D4FC4] text-white font-semibold shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] animate-live-dot" />
            LIVE · IND vs AUS (T20I)
          </span>
          <span className="px-3 py-1 rounded-full bg-[#F4F7FB] border border-[#66758F]/30 text-[#45536B] font-semibold shrink-0">
            UPCOMING · ENG vs SA · 7:30 PM
          </span>
          <span className="px-3 py-1 rounded-full bg-[#F4F7FB] border border-[#66758F]/30 text-[#45536B] font-semibold shrink-0">
            RESULT · NZ vs PAK · NZ won by 5 wkts
          </span>
        </div>
      </div>

      <div ref={scoreboardRef}>
        <BroadcastScoreboard
          match={match}
          scoreboard={scoreboard}
          balls={balls}
          currentOverBalls={currentOverBalls}
          flashEvent={flashEvent}
          ballStatus={ballStatus}
        />
      </div>

      {/* Mobile Sticky Mini-Score Overlay (CLS = 0, fixed below top navbar) */}
      <AnimatePresence>
        {scoreboardOutOfView && (
          <m.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="lg:hidden fixed top-12 inset-x-0 z-30 h-10 bg-[#0F2957]/95 backdrop-blur-sm text-white border-b border-white/10 px-4 flex items-center justify-between"
            aria-label="Sticky mobile mini score"
          >
            <div className="flex items-center gap-2 font-score">
              <span className="text-sm font-bold tracking-wide">
                {scoreboard.currentInnings === 2
                  ? match?.team_b_short || 'AUS'
                  : match?.team_a_short || 'IND'}{' '}
                {scoreboard.runs}/{scoreboard.wickets}
              </span>
              <span className="text-xs text-white/75 font-semibold">
                ({scoreboard.overs} ov)
              </span>
            </div>

            {ballStatus === 'in_air' ? (
              <span className="px-2 py-0.5 rounded-full bg-[#FFB224] text-[#874300] text-[10px] font-score font-bold uppercase tracking-wider">
                IN AIR
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-score font-bold uppercase tracking-wider text-[#34D399]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] animate-live-dot" />
                LIVE
              </span>
            )}
          </m.div>
        )}
      </AnimatePresence>

      <MiniScorecard
        balls={balls}
        currentInnings={scoreboard.currentInnings}
        loading={feedLoading}
        onSelectPlayer={setSelectedPlayer}
      />

      {/* Main Content: Single column on mobile (pb-20 clears fixed bottom nav), locked 2-column Broadcast Grid on Desktop */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 pt-3 pb-20 lg:pb-6">
        {/* Mobile View */}
        <div className="lg:hidden">
          {viewTabs.some((v) => v.id === mobileTab)
            ? renderMainView(mobileTab)
            : renderInteractivePanel(mobileTab)}
        </div>

        {/* Desktop 2-Column Broadcast Dashboard */}
        <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_370px] xl:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-5">
          {/* Left Column: Active Match Centre View (controlled cleanly by Global Navbar) */}
          <section className="min-w-0 space-y-3" aria-label="Match centre views">
            <AnimatePresence mode="wait" initial={false}>
              <m.div
                key={mainViewTab}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
              >
                {renderMainView(mainViewTab)}
              </m.div>
            </AnimatePresence>
          </section>

          {/* Right Column: Sticky Docked Interactive Panel */}
          <aside
            className="min-w-0 lg:sticky lg:top-[72px] space-y-3"
            aria-label="Interactive match panel"
          >
            <div className="space-y-1.5">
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
                        <m.span
                          layoutId="activeDockTab"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-[12px] neu-soft bg-[#1D4FC4]"
                        />
                      )}
                      <Icon className="relative z-10 w-3.5 h-3.5" />
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="px-1 text-[11px] text-[#475569]">
                {desktopTabs.find((t) => t.id === desktopTab)?.subtitle}
              </p>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <m.div
                key={desktopTab}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
              >
                {renderInteractivePanel(desktopTab)}
              </m.div>
            </AnimatePresence>
          </aside>
        </div>
      </main>

      <Suspense fallback={null}>
        {authModalOpen && (
          <AuthModal
            isOpen={authModalOpen}
            onClose={() => setAuthModalOpen(false)}
            onAuthSuccess={handleAuthSuccess}
            liveScoreText={
              scoreboard.legalBalls > 0 || scoreboard.runs > 0
                ? `${
                    scoreboard.currentInnings === 2
                      ? match?.team_b_short || 'AUS'
                      : match?.team_a_short || 'IND'
                  } ${scoreboard.runs}/${scoreboard.wickets} · ${scoreboard.overs} ov`
                : ''
            }
          />
        )}
        {selectedPlayer && (
          <PlayerModal
            playerName={selectedPlayer}
            balls={balls}
            onClose={() => setSelectedPlayer(null)}
          />
        )}
      </Suspense>
    </div>
    </MotionConfig>
    </LazyMotion>
  );
}
