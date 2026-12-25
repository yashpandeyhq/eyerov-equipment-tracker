import { useEffect, useRef, useState } from "react";
import type { ConnectionState, EquipmentWsEvent } from "../types";

const WS_URL =
  import.meta.env.VITE_WS_URL ?? "ws://127.0.0.1:8000/ws/equipment";

interface UseEquipmentSocketOptions {
  onEvent: (event: EquipmentWsEvent) => void;
  onOpen?: () => void;
}

export function useEquipmentSocket({
  onEvent,
  onOpen,
}: UseEquipmentSocketOptions): ConnectionState {
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("connecting");

  const onEventRef = useRef(onEvent);
  const onOpenRef = useRef(onOpen);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    onOpenRef.current = onOpen;
  }, [onOpen]);

  useEffect(() => {
    let isDisposed = false;
    let reconnectTimer: number | undefined;
    let ws: WebSocket | null = null;

    const connect = () => {
      if (isDisposed) return;

      setConnectionState("connecting");
      ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        if (isDisposed) return;
        setConnectionState("connected");
        onOpenRef.current?.();
      };

      ws.onmessage = (messageEvent) => {
        try {
          const parsed = JSON.parse(messageEvent.data) as EquipmentWsEvent;
          onEventRef.current(parsed);
        } catch (err) {
          console.error("Failed to parse WebSocket message:", err);
        }
      };

      ws.onerror = () => {
        ws?.close();
      };

      ws.onclose = () => {
        if (isDisposed) return;
        setConnectionState("disconnected");
        reconnectTimer = window.setTimeout(connect, 2500);
      };
    };

    connect();

    return () => {
      isDisposed = true;
      if (reconnectTimer !== undefined) {
        window.clearTimeout(reconnectTimer);
      }
      ws?.close();
    };
  }, []);

  return connectionState;
}