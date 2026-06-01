"use client";

import { useEffect, useRef, useState, useCallback } from "react";

interface MarketTick {
  type: string;
  symbol: string;
  instrument_key: string;
  ltp: number;
  close: number;
  timestamp: string;
}

interface UseWebSocketOptions {
  clientId: string;
  symbols?: string[];
  onTick?: (tick: MarketTick) => void;
}

export function useWebSocket({ clientId, symbols = [], onTick }: UseWebSocketOptions) {
  const ws = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastTick, setLastTick] = useState<MarketTick | null>(null);
  const reconnectTimeout = useRef<NodeJS.Timeout | null>(null);

  const WS_URL =
    process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";

  const connect = useCallback(() => {
    if (ws.current?.readyState === WebSocket.OPEN) return;

    const socket = new WebSocket(`${WS_URL}/ws/market-data/${clientId}`);

    socket.onopen = () => {
      setIsConnected(true);
      // Subscribe to symbols
      symbols.forEach((symbol) => {
        socket.send(JSON.stringify({ action: "subscribe", symbol }));
      });
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "tick") {
          setLastTick(data as MarketTick);
          onTick?.(data as MarketTick);
        }
      } catch {
        // ignore parse errors
      }
    };

    socket.onclose = () => {
      setIsConnected(false);
      // Reconnect after 3 seconds
      reconnectTimeout.current = setTimeout(connect, 3000);
    };

    socket.onerror = () => {
      socket.close();
    };

    ws.current = socket;
  }, [clientId, symbols, onTick, WS_URL]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeout.current) clearTimeout(reconnectTimeout.current);
      ws.current?.close();
    };
  }, [connect]);

  const subscribe = useCallback((symbol: string) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ action: "subscribe", symbol }));
    }
  }, []);

  const unsubscribe = useCallback((symbol: string) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ action: "unsubscribe", symbol }));
    }
  }, []);

  return { isConnected, lastTick, subscribe, unsubscribe };
}
