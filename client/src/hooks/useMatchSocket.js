import { useEffect, useRef, useState } from 'react';

function getWsEndpoint(matchId, since) {
  const configured = import.meta.env.VITE_WS_URL;
  let base;
  if (configured) {
    const clean = configured.replace(/\/+$/, '');
    base = clean.endsWith('/ws') ? clean : `${clean}/ws`;
  } else {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    base = `${protocol}//${window.location.host}/ws`;
  }
  return `${base}?matchId=${encodeURIComponent(matchId)}&since=${since}`;
}

export function loadOfflineSnapshot(matchId) {
  try {
    const raw = localStorage.getItem(`krikbuzz_snapshot_${matchId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveOfflineSnapshot(matchId, snapshot) {
  try {
    localStorage.setItem(`krikbuzz_snapshot_${matchId}`, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * WebSocket hook that connects to /ws?matchId=<id>&since=<lastSeq>,
 * tracks lastSeq strictly across reconnects to prevent gaps or duplicates,
 * and dispatches ball, commentary, chat, and leaderboard events.
 */
export function useMatchSocket(
  matchId,
  { initialSeq = 0, onBall, onCommentary, onChat, onLeaderboard, onInningsSummary }
) {
  const [connectionState, setConnectionState] = useState('connecting');
  const [latencyMs, setLatencyMs] = useState(null);
  const [lastSeq, setLastSeq] = useState(initialSeq);

  const lastSeqRef = useRef(initialSeq);
  const callbacksRef = useRef({ onBall, onCommentary, onChat, onLeaderboard, onInningsSummary });
  callbacksRef.current = { onBall, onCommentary, onChat, onLeaderboard, onInningsSummary };

  useEffect(() => {
    if (initialSeq > lastSeqRef.current) {
      lastSeqRef.current = initialSeq;
      setLastSeq(initialSeq);
    }
  }, [initialSeq]);

  useEffect(() => {
    let ws = null;
    let reconnectTimer = null;
    let disposed = false;
    let attempt = 0;

    function connect() {
      if (disposed) return;

      const since = lastSeqRef.current || 0;
      const url = getWsEndpoint(matchId, since);
      const connectStartedAt = performance.now();

      setConnectionState(attempt === 0 ? 'connecting' : 'reconnecting');
      ws = new WebSocket(url);

      ws.onopen = () => {
        if (disposed) return;
        attempt = 0;
        const rtt = Math.max(1, Math.round(performance.now() - connectStartedAt));
        setLatencyMs(rtt);
        setConnectionState('live');
      };

      ws.onmessage = (event) => {
        if (disposed) return;
        try {
          const msg = JSON.parse(event.data);

          if (msg.type === 'ball') {
            if (typeof msg.seq === 'number' && msg.seq <= lastSeqRef.current) {
              return; // Deduplicate on reconnect
            }
            if (typeof msg.seq === 'number') {
              lastSeqRef.current = msg.seq;
              setLastSeq(msg.seq);
            }
            if (msg.createdAt) {
              const delta = Date.now() - new Date(msg.createdAt).getTime();
              if (Number.isFinite(delta) && delta >= 0 && delta < 30000) {
                setLatencyMs(Math.max(1, Math.round(delta)));
              }
            }
            callbacksRef.current.onBall?.(msg);
          } else if (msg.type === 'commentary') {
            callbacksRef.current.onCommentary?.(msg);
          } else if (msg.type === 'chat') {
            callbacksRef.current.onChat?.(msg);
          } else if (msg.type === 'leaderboard') {
            callbacksRef.current.onLeaderboard?.(msg);
          } else if (msg.type === 'innings_summary') {
            callbacksRef.current.onInningsSummary?.(msg);
          }
        } catch {
          // Ignore malformed WS payloads
        }
      };

      ws.onclose = () => {
        if (disposed) return;
        attempt += 1;
        setConnectionState('reconnecting');
        const delay = Math.min(4000, 600 * attempt);
        reconnectTimer = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws?.close();
      };
    }

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, [matchId]);

  return {
    connectionState,
    latencyMs,
    lastSeq,
  };
}
