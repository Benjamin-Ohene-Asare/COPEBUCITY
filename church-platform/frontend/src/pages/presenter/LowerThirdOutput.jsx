
import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import "./LowerThirdOutput.css";

const DEFAULT_THEME = {
  background: "#102C50",
  reference: "#F5B82E",
  text: "#FFFFFF",
};

const LowerThirdOutput = () => {
  const { sessionKey } = useParams();

  const [bible, setBible] = useState(null);
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [visible, setVisible] = useState(false);
  const [animationKey, setAnimationKey] = useState(0);

  useEffect(() => {
    if (!sessionKey) return;

    const protocol =
      window.location.protocol === "https:" ? "wss:" : "ws:";

    const host = window.location.hostname || "127.0.0.1";

    const wsBaseUrl =
      import.meta.env.VITE_WS_BASE_URL || `${protocol}//${host}:8000`;

    const socketUrl =
      `${wsBaseUrl.replace(/\/$/, "")}/ws/presenter/${encodeURIComponent(sessionKey)}/`;

    const socket = new WebSocket(socketUrl);

    socket.onopen = () => {
      console.log("Bible Lower Third connected.");
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

if (
  data.action === "bible_lower_third_show" ||
  data.action === "bible_lower_third_replay"
) {          if (!data.bible?.reference || !data.bible?.text) return;

          setBible(data.bible);

          setTheme({
            ...DEFAULT_THEME,
            ...(data.theme || {}),
          });

          setVisible(true);
          setAnimationKey((previous) => previous + 1);
        }

        if (data.action === "bible_lower_third_hide") {
          setVisible(false);
        }
      } catch (error) {
        console.error("Bible Lower Third message error:", error);
      }
    };

    socket.onerror = (error) => {
      console.error("Bible Lower Third WebSocket error:", error);
    };

    socket.onclose = (event) => {
      console.warn(
        "Bible Lower Third disconnected:",
        event.code,
        event.reason
      );
    };

    return () => {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;

      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {
        socket.close();
      }
    };
  }, [sessionKey]);

  if (!visible || !bible) {
    return (
      <main className="bible-lower-third-output">
        <div className="bible-lt-stage" />
      </main>
    );
  }

  const outputStyle = {
    "--bible-lt-background": theme.background,
    "--bible-lt-accent": theme.reference,
    "--bible-lt-text": theme.text,
  };

  return (
    <main className="bible-lower-third-output">
      <div className="bible-lt-stage">
        <div
          key={animationKey}
          className="bible-lt-graphic"
          style={outputStyle}
        >
          <div className="bible-lt-accent" />

          <div className="bible-lt-content">
            <h2 className="bible-lt-reference">
              {bible.reference}
            </h2>

            <p className="bible-lt-text">
              {bible.text}
            </p>

            <span className="bible-lt-translation">
              {bible.translation || "KJV"}
            </span>
          </div>
        </div>
      </div>
    </main>
  );
};

export default LowerThirdOutput;
