import { useEffect, useMemo, useRef, useState } from "react";

type ViewerMessage =
  | { type: "connected"; role: "viewer" }
  | { type: "subscribed"; userId: string }
  | { type: "no-frame-yet"; userId: string }
  | {
      type: "photo-frame";
      userId: string;
      requestId: string;
      timestamp: number;
      dataUrl: string;
    }
  | { type: "publisher-disconnected" }
  | { type: "error"; error: string };

interface LatestImageViewerProps {
  userId: string;
}

export default function LatestImageViewer({
  userId,
}: LatestImageViewerProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>("--");
  const [status, setStatus] = useState<string>("Connecting...");
  const [isConnected, setIsConnected] = useState(false);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const lastRequestIdRef = useRef<string | null>(null);

  const wsUrl = useMemo(() => {
    const hostname = window.location.hostname;
    const isLocalhost = hostname === "localhost" || hostname === "127.0.0.1";

    return isLocalhost
      ? "wss://allen.hardmode.ngrok.app/view"
      : `wss://allen.hardmode.ngrok.app/view`;
  }, []);

  useEffect(() => {
    let isActive = true;

    const connect = () => {
      if (!isActive) return;

      setStatus("Connecting...");
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        if (!isActive) return;
        setIsConnected(true);
        setStatus("Connected");

        socket.send(
          JSON.stringify({
            type: "subscribe-latest",
            userId,
          }),
        );
      };

      socket.onmessage = (event) => {
        if (typeof event.data !== "string") return;

        try {
          const message = JSON.parse(event.data) as ViewerMessage;

          if (message.type === "connected") {
            setStatus("Viewer connected");
            return;
          }

          if (message.type === "subscribed") {
            setStatus(`Subscribed to ${message.userId}`);
            return;
          }

          if (message.type === "no-frame-yet") {
            setStatus(`No frame yet for ${message.userId}`);
            return;
          }

          if (message.type === "photo-frame") {
            if (lastRequestIdRef.current === message.requestId) return;

            lastRequestIdRef.current = message.requestId;
            setImageUrl(message.dataUrl);
            setLastUpdated(new Date(message.timestamp).toLocaleTimeString());
            setStatus("Receiving live frames");
            return;
          }

          if (message.type === "publisher-disconnected") {
            setStatus("Publisher disconnected");
            return;
          }

          if (message.type === "error") {
            setStatus(`Error: ${message.error}`);
          }
        } catch {
          setStatus("Received invalid server message");
        }
      };

      socket.onclose = () => {
        setIsConnected(false);

        if (!isActive) return;
        setStatus("Disconnected, reconnecting...");

        reconnectTimerRef.current = setTimeout(() => {
          connect();
        }, 3000);
      };

      socket.onerror = () => {
        setStatus("WebSocket error");
      };
    };

    connect();

    return () => {
      isActive = false;
      setIsConnected(false);

      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }

      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [userId, wsUrl]);

  return (
    <div className="viewer-shell">
      <div className="viewer-header">
        <div>
          <h1 className="title">Live Glasses View</h1>
          <p className="subtitle">User ID: {userId}</p>
        </div>

        <div className="status-block">
          <div>
            Status:{" "}
            <span className={isConnected ? "ok" : "warn"}>{status}</span>
          </div>
          <div className="muted">Last updated: {lastUpdated}</div>
        </div>
      </div>

      <div className="viewer-frame">
        {imageUrl ? (
          <img src={imageUrl} alt="Latest live frame" className="viewer-image" />
        ) : (
          <div className="empty-state">
            <div>Waiting for live frame...</div>
            <div className="muted">{status}</div>
          </div>
        )}
      </div>
    </div>
  );
}