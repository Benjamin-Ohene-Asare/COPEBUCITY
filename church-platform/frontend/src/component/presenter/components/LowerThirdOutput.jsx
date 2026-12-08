
import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import "./LowerThirdOutput.css";

const DEFAULT_DESIGN = {
  name: "",
  role: "",
  organization: "",
  background: "#102C50",
  accent: "#E7B83F",
  textColor: "#FFFFFF",
  template: "modern",
  variant: "modern",
  position: "bottom-left",
  textAlign: "left",
  size: "wide",
  fontFamily: "Arial",
  nameSize: 30,
  roleSize: 15,
  showOrganization: true,
  showAccent: true,
  animation: "slide",
  animationDuration: 800,
};

const LowerThirdOutput = () => {
  const { sessionKey } = useParams();

  const [design, setDesign] = useState(DEFAULT_DESIGN);
  const [visible, setVisible] = useState(false);
  const [animationKey, setAnimationKey] = useState(0);

  useEffect(() => {
    if (!sessionKey) return;

    const protocol =
      window.location.protocol === "https:" ? "wss:" : "ws:";

    const host = window.location.hostname || "127.0.0.1";

    const wsBaseUrl =
      import.meta.env.VITE_WS_BASE_URL ||
      `${protocol}//${host}:8000`;

    const socketUrl =
      `${wsBaseUrl.replace(/\/$/, "")}/ws/presenter/${encodeURIComponent(sessionKey)}/`;

    const socket = new WebSocket(socketUrl);

    socket.onopen = () => {
      console.log("Lower Third OBS output connected.");
    };

    socket.onerror = (error) => {
      console.error("Lower Third output WebSocket error:", error);
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.action === "lower_third_show") {
          setDesign({
            ...DEFAULT_DESIGN,
            ...(data.lowerThird || {}),
          });

          setVisible(true);
          setAnimationKey((current) => current + 1);
        }

        if (data.action === "lower_third_hide") {
          setVisible(false);
        }

        if (data.action === "lower_third_replay") {
          setDesign({
            ...DEFAULT_DESIGN,
            ...(data.lowerThird || {}),
          });

          setVisible(false);

          requestAnimationFrame(() => {
            setAnimationKey((current) => current + 1);
            setVisible(true);
          });
        }
      } catch (error) {
        console.error("Unable to process lower third:", error);
      }
    };

    return () => {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;

      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {
        socket.close();
      }
    };
  }, [sessionKey]);

  const graphicClass = [
    "lower-third-graphic",
    `lt-template-${design.template || design.variant}`,
    `lt-size-${design.size}`,
    `lt-align-${design.textAlign}`,
    `lt-animation-${design.animation}`,
  ].join(" ");

  return (
    <main className="lower-third-output">
      {visible && (
        <div
          key={animationKey}
          className="lower-third-output-stage"
        >
          <div
            className={graphicClass}
            style={{
              "--lt-background": design.background,
              "--lt-accent": design.accent,
              "--lt-text": design.textColor,
              "--lt-font-family": design.fontFamily,
              "--lt-name-size": `${design.nameSize}px`,
              "--lt-role-size": `${design.roleSize}px`,
              "--lt-animation-duration": `${design.animationDuration}ms`,
            }}
          >
            <div className="ltd-graphic-shape" />
            <div className="ltd-graphic-glow" />

            {design.showAccent && (
              <div className="ltd-accent-bar" />
            )}

            <div className="ltd-graphic-content">
              {design.showOrganization && design.organization && (
                <span className="ltd-organization">
                  {design.organization}
                </span>
              )}

              <h2>{design.name}</h2>
              <p>{design.role}</p>
            </div>

            {design.showAccent && (
              <>
                <div className="ltd-accent-end" />
                <div className="ltd-graphic-detail" />
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
};

export default LowerThirdOutput;
