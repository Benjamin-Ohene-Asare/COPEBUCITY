
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import "./LowerThirdDesigner.css";

/* =========================================================
   BROADCAST TEMPLATES
========================================================= */

const TEMPLATES = [
  { id: "modern", name: "Modern Broadcast", category: "Broadcast", background: "#102C50", accent: "#E7B83F", text: "#FFFFFF" },
  { id: "gold", name: "Luxury Gold", category: "Premium", background: "#171717", accent: "#D6AD55", text: "#FFFFFF" },
  { id: "cinematic", name: "Cinematic Edge", category: "Cinematic", background: "#171D2A", accent: "#E34D4D", text: "#FFFFFF" },
  { id: "glass", name: "Glass Effect", category: "Modern", background: "#142B3D", accent: "#52D6D0", text: "#FFFFFF" },
  { id: "editorial", name: "Editorial", category: "Clean", background: "#F3F0E8", accent: "#B58A45", text: "#172033" },
  { id: "royal", name: "Royal Purple", category: "Elegant", background: "#30204E", accent: "#D6B5FF", text: "#FFFFFF" },
  { id: "sports", name: "Dynamic Sports", category: "Energetic", background: "#101820", accent: "#E7F044", text: "#FFFFFF" },
  { id: "minimal", name: "Minimal Clean", category: "Minimal", background: "#FFFFFF", accent: "#2455A4", text: "#172033" },
];

const ANIMATIONS = [
  { id: "slide", name: "Slide In", description: "Moves in from the left" },
  { id: "reveal", name: "Reveal", description: "Unfolds into view" },
  { id: "rise", name: "Rise Up", description: "Smooth upward motion" },
  { id: "zoom", name: "Zoom In", description: "Scales into position" },
  { id: "sweep", name: "Sweep", description: "Fast broadcast sweep" },
  { id: "none", name: "No Animation", description: "Static graphic" },
];

const DEFAULT_DESIGN = {
  name: "Pastor John Mensah",
  role: "Resident Minister",
  organization: "THE CHURCH OF PENTECOST",
  background: "#102C50",
  accent: "#E7B83F",
  textColor: "#FFFFFF",
  selectedTemplate: "modern",
  variant: "modern",
  position: "left",
  size: "wide",
  fontFamily: "Arial",
  nameSize: 30,
  roleSize: 15,
  showOrganization: true,
  showAccent: true,
  animation: "slide",
  animationDuration: 800,
};

/* =========================================================
   MAIN DESIGNER
========================================================= */

const LowerThirdDesigner = ({ sessionKey }) => {
  const socketRef = useRef(null);

  const [connectionStatus, setConnectionStatus] = useState("connecting");
  const [broadcastMessage, setBroadcastMessage] = useState("");

  const [name, setName] = useState(DEFAULT_DESIGN.name);
  const [role, setRole] = useState(DEFAULT_DESIGN.role);
  const [organization, setOrganization] = useState(DEFAULT_DESIGN.organization);

  const [background, setBackground] = useState(DEFAULT_DESIGN.background);
  const [accent, setAccent] = useState(DEFAULT_DESIGN.accent);
  const [textColor, setTextColor] = useState(DEFAULT_DESIGN.textColor);

  const [selectedTemplate, setSelectedTemplate] = useState("modern");
  const [variant, setVariant] = useState("modern");

  const [position, setPosition] = useState("left");
  const [size, setSize] = useState("wide");

  const [fontFamily, setFontFamily] = useState("Arial");
  const [nameSize, setNameSize] = useState(30);
  const [roleSize, setRoleSize] = useState(15);

  const [showOrganization, setShowOrganization] = useState(true);
  const [showAccent, setShowAccent] = useState(true);

  const [animation, setAnimation] = useState("slide");
  const [animationDuration, setAnimationDuration] = useState(800);
  const [animationKey, setAnimationKey] = useState(0);

  // Designer preview state is independent of OBS program state.
  const [isPreviewVisible, setIsPreviewVisible] = useState(true);
  const [previewBackground, setPreviewBackground] = useState("video");

  const [isOnAir, setIsOnAir] = useState(false);

  /* =======================================================
     WEBSOCKET
  ======================================================= */

  useEffect(() => {
    if (!sessionKey) {
      setConnectionStatus("disconnected");
      setBroadcastMessage("Session key is missing.");
      return;
    }

    const protocol =
      window.location.protocol === "https:" ? "wss:" : "ws:";

    const host = window.location.hostname || "127.0.0.1";

    const wsBaseUrl =
      import.meta.env.VITE_WS_BASE_URL ||
      `${protocol}//${host}:8000`;

    const wsUrl =
      `${wsBaseUrl.replace(/\/$/, "")}/ws/presenter/${encodeURIComponent(sessionKey)}/`;

    const socket = new WebSocket(wsUrl);

    socketRef.current = socket;
    setConnectionStatus("connecting");

    socket.onopen = () => {
      setConnectionStatus("connected");
      setBroadcastMessage("");
      console.log("Lower Third Designer connected.");
    };

    socket.onerror = (error) => {
      console.error("Lower Third WebSocket error:", error);
    };

    socket.onclose = () => {
      setConnectionStatus("disconnected");

      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };

    return () => {
      socket.onopen = null;
      socket.onerror = null;
      socket.onclose = null;

      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {
        socket.close();
      }

      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [sessionKey]);

  /* =======================================================
     BROADCAST HELPER
  ======================================================= */

  const sendBroadcast = (payload) => {
    const socket = socketRef.current;

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      setBroadcastMessage(
        "Connection unavailable. Check that the presenter output is running."
      );
      return false;
    }

    try {
      socket.send(JSON.stringify(payload));
      setBroadcastMessage("");
      return true;
    } catch (error) {
      console.error("Broadcast error:", error);
      setBroadcastMessage("Unable to send the graphic.");
      return false;
    }
  };

  /* =======================================================
     BUILD DESIGN PAYLOAD
  ======================================================= */

  const buildLowerThirdPayload = () => ({
    name,
    role,
    organization,

    background,
    accent,
    textColor,

    template: selectedTemplate === "custom" ? variant : selectedTemplate,
    variant,

    position: "bottom-left",
    textAlign: position,

    size,

    width: {
      compact: "420px",
      medium: "520px",
      wide: "620px",
    }[size],

    fontFamily,
    nameSize,
    roleSize,

    showOrganization,
    showAccent,

    animation,
    animationDuration,
  });

  /* =======================================================
     TEMPLATE SELECTION
  ======================================================= */

  const applyTemplate = (template) => {
    setSelectedTemplate(template.id);
    setVariant(template.id);
    setBackground(template.background);
    setAccent(template.accent);
    setTextColor(template.text);

    setIsPreviewVisible(true);
    setAnimationKey((current) => current + 1);
  };

  const updateCustomColour = (type, value) => {
    setSelectedTemplate("custom");

    if (type === "background") setBackground(value);
    if (type === "accent") setAccent(value);
    if (type === "text") setTextColor(value);
  };

  /* =======================================================
     LOCAL PREVIEW CONTROLS
     These functions never send anything to OBS.
  ======================================================= */

  const previewDesign = () => {
    setIsPreviewVisible(true);
    setAnimationKey((current) => current + 1);
    setBroadcastMessage("Design preview updated. Program output is unchanged.");
  };

  const replayPreview = () => {
    setIsPreviewVisible(true);
    setAnimationKey((current) => current + 1);
  };

  const hidePreview = () => {
    setIsPreviewVisible(false);
  };

  /* =======================================================
     PROGRAM OUTPUT CONTROLS
  ======================================================= */

  const takeLive = () => {
    const sent = sendBroadcast({
      action: "lower_third_show",
      lowerThird: buildLowerThirdPayload(),
    });

    if (sent) {
      setIsOnAir(true);
      setBroadcastMessage("Graphic is now on the program output.");
    }
  };

  const takeOff = () => {
    const sent = sendBroadcast({
      action: "lower_third_hide",
    });

    if (sent) {
      setIsOnAir(false);
      setBroadcastMessage("Graphic taken off the program output.");
    }
  };

  const replayOnAir = () => {
    const sent = sendBroadcast({
      action: "lower_third_replay",
      lowerThird: buildLowerThirdPayload(),
    });

    if (sent) {
      setIsOnAir(true);
      setBroadcastMessage("Live graphic animation replayed.");
    }
  };

  /* =======================================================
     OPEN OBS OUTPUT
  ======================================================= */

  const openLowerThirdOutput = () => {
    if (!sessionKey) {
      setBroadcastMessage("Session key is missing.");
      return;
    }

    const outputUrl =
      `${window.location.origin}/presenter/${encodeURIComponent(sessionKey)}/lower-third-output`;

    window.open(outputUrl, "_blank", "noopener,noreferrer");
  };

  /* =======================================================
     RESET DESIGN
  ======================================================= */

  const resetDesign = () => {
    setName(DEFAULT_DESIGN.name);
    setRole(DEFAULT_DESIGN.role);
    setOrganization(DEFAULT_DESIGN.organization);

    setBackground(DEFAULT_DESIGN.background);
    setAccent(DEFAULT_DESIGN.accent);
    setTextColor(DEFAULT_DESIGN.textColor);

    setSelectedTemplate(DEFAULT_DESIGN.selectedTemplate);
    setVariant(DEFAULT_DESIGN.variant);

    setPosition(DEFAULT_DESIGN.position);
    setSize(DEFAULT_DESIGN.size);

    setFontFamily(DEFAULT_DESIGN.fontFamily);
    setNameSize(DEFAULT_DESIGN.nameSize);
    setRoleSize(DEFAULT_DESIGN.roleSize);

    setShowOrganization(DEFAULT_DESIGN.showOrganization);
    setShowAccent(DEFAULT_DESIGN.showAccent);

    setAnimation(DEFAULT_DESIGN.animation);
    setAnimationDuration(DEFAULT_DESIGN.animationDuration);

    setPreviewBackground("video");
    setIsPreviewVisible(true);
    setAnimationKey((current) => current + 1);
    setBroadcastMessage("Designer has been reset. Program output was not changed.");
  };

  /* =======================================================
     PREVIEW CLASSES
     These now match LowerThirdDesigner.css.
  ======================================================= */

  const graphicClass = useMemo(
    () =>
      [
        "lower-third-graphic",
        `lt-template-${variant}`,
        `lt-size-${size}`,
        `lt-align-${position}`,
        isPreviewVisible ? "is-visible" : "is-hidden",
        `lt-animation-${animation}`,
      ].join(" "),
    [variant, size, position, isPreviewVisible, animation]
  );

  const connectionLabel = {
    connecting: "Connecting...",
    connected: "Connected to output",
    disconnected: "Output disconnected",
  }[connectionStatus];

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="lower-third-designer">
      <div className="ltd-workspace-heading">
        <div>
          <span className="ltd-eyebrow">EBUCITY MEDIA Â· GRAPHICS</span>
          <h2>Lower Third Designer</h2>
          <p>Create and prepare broadcast graphics before taking them on air.</p>
        </div>

        <div className="ltd-workspace-actions">
          <span className={`ltd-connection-status ${connectionStatus}`}>
            <i />
            {connectionLabel}
          </span>

          <button type="button" className="ltd-reset-btn" onClick={resetDesign}>
            Reset Design
          </button>
        </div>
      </div>

      <div className="ltd-main">

        {/* */}

        <aside className="ltd-sidebar">

          <section className="ltd-control-section">
            <div className="ltd-section-heading">
              <span>01</span>
              <div>
                <h3>Speaker Information</h3>
                <p>Enter the information to display</p>
              </div>
            </div>

            <div className="ltd-field">
              <label htmlFor="ltd-name">Full Name</label>
              <input
                id="ltd-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter speaker's name"
              />
            </div>

            <div className="ltd-field">
              <label htmlFor="ltd-role">Position / Title</label>
              <input
                id="ltd-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Resident Minister"
              />
            </div>

            <div className="ltd-field">
              <label htmlFor="ltd-organization">Organization</label>
              <input
                id="ltd-organization"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="Church or organization"
              />
            </div>
          </section>

          <section className="ltd-control-section">
            <div className="ltd-section-heading">
              <span>02</span>
              <div>
                <h3>Design Collection</h3>
                <p>Choose a broadcast style</p>
              </div>
            </div>

            <div className="ltd-template-grid">
              {TEMPLATES.map((template) => (
                <button
                  type="button"
                  key={template.id}
                  className={`ltd-template ${
                    selectedTemplate === template.id ? "active" : ""
                  }`}
                  onClick={() => applyTemplate(template)}
                >
                  <span
                    className={`ltd-template-art template-${template.id}`}
                    style={{
                      "--template-bg": template.background,
                      "--template-accent": template.accent,
                      "--template-text": template.text,
                    }}
                  >
                    <i />
                    <b />
                    <em />
                  </span>

                  <span className="ltd-template-info">
                    <strong>{template.name}</strong>
                    <small>{template.category}</small>
                  </span>

                  {selectedTemplate === template.id && (
                    <span className="ltd-template-check">âœ“</span>
                  )}
                </button>
              ))}
            </div>
          </section>

          <section className="ltd-control-section">
            <div className="ltd-section-heading">
              <span>03</span>
              <div>
                <h3>Colour Studio</h3>
                <p>Customize your brand colours</p>
              </div>
            </div>

            <div className="ltd-color-controls">
              {[
                { id: "ltd-background", label: "Background", value: background, type: "background" },
                { id: "ltd-accent", label: "Accent colour", value: accent, type: "accent" },
                { id: "ltd-text", label: "Text colour", value: textColor, type: "text" },
              ].map((colour) => (
                <div className="ltd-color-field" key={colour.id}>
                  <label htmlFor={colour.id}>{colour.label}</label>
                  <div>
                    <input
                      id={colour.id}
                      type="color"
                      value={colour.value}
                      onChange={(e) => updateCustomColour(colour.type, e.target.value)}
                    />
                    <span>{colour.value.toUpperCase()}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="ltd-control-section">
            <div className="ltd-section-heading">
              <span>04</span>
              <div>
                <h3>Typography</h3>
                <p>Control the text appearance</p>
              </div>
            </div>

            <div className="ltd-field">
              <label htmlFor="ltd-font">Font Family</label>
              <select
                id="ltd-font"
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
              >
                <option value="Arial">Arial</option>
                <option value="Georgia">Georgia</option>
                <option value="Verdana">Verdana</option>
                <option value="Tahoma">Tahoma</option>
                <option value="Trebuchet MS">Trebuchet MS</option>
              </select>
            </div>

            <div className="ltd-range-field">
              <label>Name Size <strong>{nameSize}px</strong></label>
              <input
                type="range"
                min="20"
                max="44"
                value={nameSize}
                onChange={(e) => setNameSize(Number(e.target.value))}
              />
            </div>

            <div className="ltd-range-field">
              <label>Title Size <strong>{roleSize}px</strong></label>
              <input
                type="range"
                min="11"
                max="24"
                value={roleSize}
                onChange={(e) => setRoleSize(Number(e.target.value))}
              />
            </div>
          </section>

          <section className="ltd-control-section">
            <div className="ltd-section-heading">
              <span>05</span>
              <div>
                <h3>Layout & Visibility</h3>
                <p>Adjust the graphic appearance</p>
              </div>
            </div>

            <div className="ltd-field">
              <label htmlFor="ltd-position">Text Alignment</label>
              <select
                id="ltd-position"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>

            <div className="ltd-field">
              <label htmlFor="ltd-size">Graphic Width</label>
              <select
                id="ltd-size"
                value={size}
                onChange={(e) => setSize(e.target.value)}
              >
                <option value="compact">Compact</option>
                <option value="medium">Medium</option>
                <option value="wide">Wide</option>
              </select>
            </div>

            <label className="ltd-toggle">
              <input
                type="checkbox"
                checked={showOrganization}
                onChange={(e) => setShowOrganization(e.target.checked)}
              />
              <span>Show organization</span>
            </label>

            <label className="ltd-toggle">
              <input
                type="checkbox"
                checked={showAccent}
                onChange={(e) => setShowAccent(e.target.checked)}
              />
              <span>Show accent decorations</span>
            </label>
          </section>

          <section className="ltd-control-section">
            <div className="ltd-section-heading">
              <span>06</span>
              <div>
                <h3>Motion Design</h3>
                <p>Choose the entrance animation</p>
              </div>
            </div>

            <div className="ltd-animation-list">
              {ANIMATIONS.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`ltd-animation-option ${
                    animation === item.id ? "active" : ""
                  }`}
                  onClick={() => {
                    setAnimation(item.id);
                    setIsPreviewVisible(true);
                    setAnimationKey((current) => current + 1);
                  }}
                >
                  <span className={`ltd-animation-icon icon-${item.id}`}>
                    <i />
                  </span>

                  <span>
                    <strong>{item.name}</strong>
                    <small>{item.description}</small>
                  </span>

                  {animation === item.id && (
                    <span className="ltd-animation-selected">âœ“</span>
                  )}
                </button>
              ))}
            </div>

            <div className="ltd-range-field ltd-duration-field">
              <label>
                Animation Duration
                <strong>{(animationDuration / 1000).toFixed(1)}s</strong>
              </label>
              <input
                type="range"
                min="300"
                max="1600"
                step="100"
                value={animationDuration}
                onChange={(e) => setAnimationDuration(Number(e.target.value))}
              />
            </div>
          </section>

        </aside>

        {/* */}

        <section className="ltd-preview-area">
{/*
          <div className="ltd-preview-header">
            <div>
              <span className="ltd-eyebrow">DESIGN WORKSPACE</span>
              <h3>Broadcast Preview</h3>
              <p>Prepare and review your graphic before taking it on air.</p>
            </div>

            <div className="ltd-preview-resolution">
              <strong>16:9</strong>
              <span>1920 Ã— 1080</span>
            </div>
          </div> */}

          {/*
            <span>Preview Background</span>

            <div>
              {[
                ["video", "Video"],
                ["dark", "Dark"],
                ["transparent", "Grid"],
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={previewBackground === value ? "active" : ""}
                  onClick={() => setPreviewBackground(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div> */}

          <div className={`ltd-canvas ${previewBackground}`}>
            <div className="ltd-canvas-scene">
              <div className="ltd-scene-label">
                <span className="ltd-live-dot" />
                EBUCITY MEDIA Â· PREVIEW
              </div>

              <div className="ltd-scene-content">
                <span>CHURCH SERVICE</span>
                <h2>Worship & The Word</h2>
                <p>Experience the presence of God</p>
              </div>

              <div className="ltd-scene-decoration ltd-scene-circle" />
              <div className="ltd-scene-decoration ltd-scene-line" />
            </div>

            {isPreviewVisible && (
              <div
                key={animationKey}
                className={graphicClass}
                style={{
                  "--lt-background": background,
                  "--lt-accent": accent,
                  "--lt-text": textColor,
                  "--lt-font-family": fontFamily,
                  "--lt-name-size": `${nameSize}px`,
                  "--lt-role-size": `${roleSize}px`,
                  "--lt-animation-duration": `${animationDuration}ms`,
                }}
              >
                <div className="ltd-graphic-shape" />
                <div className="ltd-graphic-glow" />

                {showAccent && <div className="ltd-accent-bar" />}

                <div className="ltd-graphic-content">
                  {showOrganization && organization && (
                    <span className="ltd-organization">{organization}</span>
                  )}

                  <h2>{name || "Speaker Name"}</h2>
                  <p>{role || "Speaker Position"}</p>
                </div>

                {showAccent && (
                  <>
                    <div className="ltd-accent-end" />
                    <div className="ltd-graphic-detail" />
                  </>
                )}
              </div>
            )}
          </div>

          <div className="ltd-preview-footer">
            <div>
              <span className="ltd-status-dot" />
              {isPreviewVisible ? "Preview visible" : "Preview hidden"}
            </div>

            <span>
              Animation: {ANIMATIONS.find((item) => item.id === animation)?.name}
            </span>
          </div>

          {/* */}

          <div className="ltd-preview-controls">
            <div>
              <span className="ltd-eyebrow">DESIGN PREVIEW</span>
              <h3>Review your graphic</h3>
              <p>These controls affect the designer preview only.</p>
            </div>

            <div className="ltd-preview-actions">
              <button type="button" className="ltd-preview-btn" onClick={previewDesign}>
                PREVIEW DESIGN
              </button>

              <button type="button" className="ltd-replay-live-btn" onClick={replayPreview}>
                REPLAY PREVIEW
              </button>

              <button type="button" className="ltd-hide-btn" onClick={hidePreview}>
                HIDE PREVIEW
              </button>
            </div>
          </div>

          {/* */}

          <div className="ltd-broadcast-panel">
            <div className="ltd-broadcast-heading">
              <div>
                <span className="ltd-eyebrow">OBS PROGRAM OUTPUT</span>
                <h3>Program Control</h3>
                <p>Only these controls send graphics to the OBS output.</p>
              </div>

              <span className={`ltd-program-status ${isOnAir ? "on-air" : "off-air"}`}>
                <i />
                {isOnAir ? "ON AIR" : "OFF AIR"}
              </span>
            </div>

            <div className="ltd-broadcast-actions">
              <button
                type="button"
                className="ltd-go-live-btn"
                onClick={takeLive}
                disabled={connectionStatus !== "connected"}
              >
                TAKE LIVE
              </button>

              <button
                type="button"
                className="ltd-replay-live-btn"
                onClick={replayOnAir}
                disabled={connectionStatus !== "connected" || !isOnAir}
              >
                REPLAY ON AIR
              </button>

              <button
                type="button"
                className="ltd-hide-live-btn"
                onClick={takeOff}
                disabled={connectionStatus !== "connected" || !isOnAir}
              >
                TAKE OFF
              </button>

              <button
                type="button"
                className="ltd-output-btn"
                onClick={openLowerThirdOutput}
              >
                OPEN OUTPUT
              </button>
            </div>

            {broadcastMessage && (
              <p className="ltd-broadcast-message" role="status">
                {broadcastMessage}
              </p>
            )}
          </div>

          <div className="ltd-production-panel">
            <div className="ltd-production-heading">
              <div>
                <span className="ltd-eyebrow">PRODUCTION WORKFLOW</span>
                <h3>Broadcast Graphics Workspace</h3>
              </div>

              <span className="ltd-production-badge">OUTPUT READY</span>
            </div>

            <div className="ltd-production-features">
              <div>
                <span className="ltd-feature-number">01</span>
                <strong>Design & Preview</strong>
                <small>Prepare your graphic without affecting the live output.</small>
              </div>

              <div>
                <span className="ltd-feature-number">02</span>
                <strong>Program Control</strong>
                <small>Take the approved graphic live or remove it from air.</small>
              </div>

              <div>
                <span className="ltd-feature-number">03</span>
                <strong>OBS Integration</strong>
                <small>Use the independent transparent browser output.</small>
              </div>
            </div>
          </div>

        </section>
      </div>
    </div>
  );
};

export default LowerThirdDesigner;
