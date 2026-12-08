
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useParams } from "react-router-dom";
import GridLayout from "react-grid-layout/legacy";

import {
  getBibleTranslations,
  getBibleVerses,
} from "../../api/api";

import SongLyrics from "../../component/presenter/components/SongLyrics";
import LowerThirdDesigner from "../../component/presenter/components/LowerThirdDesigner";

import "./PresenterControl.css";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";

/* =========================================================
   1. API CONFIGURATION AND LAYOUT SETTINGS
========================================================= */

const API_ROOT = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

const API_BASE = `${API_ROOT}/presenter`;

const LAYOUT_STORAGE_KEY = "ebucity-presenter-layout-v3";

const DEFAULT_LAYOUT = [
  { i: "quick", x: 0, y: 0, w: 3, h: 5, minW: 2, minH: 4 },
  { i: "scripture", x: 0, y: 5, w: 3, h: 13, minW: 2, minH: 10 },
  { i: "transcript", x: 0, y: 18, w: 3, h: 6, minW: 2, minH: 5 },
  { i: "preview", x: 3, y: 0, w: 5, h: 15, minW: 3, minH: 8 },
  { i: "detections", x: 3, y: 15, w: 5, h: 9, minW: 3, minH: 5 },
  { i: "live", x: 8, y: 0, w: 4, h: 9, minW: 2, minH: 6 },
  { i: "queue", x: 8, y: 9, w: 4, h: 7, minW: 2, minH: 4 },
  { i: "theme", x: 8, y: 16, w: 4, h: 8, minW: 2, minH: 5 },
];

const freshLayout = () =>
  DEFAULT_LAYOUT.map((item) => ({ ...item }));

/*
  Mobile uses a separate temporary layout.
  It does not replace the user's saved desktop layout.
*/

const MOBILE_LAYOUT = DEFAULT_LAYOUT.map((item, index) => ({
  i: item.i,
  x: 0,
  y: index,
  w: 1,
  h: 1,
  minW: 1,
  minH: 1,
}));

/* =========================================================
   2. LOAD AND VALIDATE SAVED LAYOUT
========================================================= */

const loadSavedLayout = () => {
  try {
    const saved = JSON.parse(
      localStorage.getItem(LAYOUT_STORAGE_KEY) || "null"
    );

    const valid =
      Array.isArray(saved) &&
      saved.length === DEFAULT_LAYOUT.length &&
      DEFAULT_LAYOUT.every((item) =>
        saved.some((savedItem) => savedItem.i === item.i)
      );

    return valid ? saved : freshLayout();
  } catch {
    return freshLayout();
  }
};

/* =========================================================
   3. API RESPONSE HANDLING
========================================================= */

const readResponse = async (response) => {
  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(
      `The server returned an invalid response (${response.status}).`
    );
  }

  if (!response.ok) {
    const message =
      data?.detail ||
      data?.message ||
      data?.error ||
      `Request failed (${response.status}).`;

    throw new Error(message);
  }

  return data;
};

const apiRequest = async (endpoint, options = {}) => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...options.headers,
    },
  });

  return readResponse(response);
};

const verseKey = (item) =>
  `${item?.translation_abbreviation || ""}:${
    item?.reference || item?.id || ""
  }`;

const normalizeVerse = (item) => {
  if (!item) return null;

  return {
    ...item,
    reference:
      item.reference ||
      (item.book_name && item.chapter && item.verse
        ? `${item.book_name} ${item.chapter}:${item.verse}`
        : ""),
    text: item.text || "",
  };
};

/* =========================================================
   4. MAIN PRESENTER COMPONENT
========================================================= */

const PresenterControl = () => {
  const { sessionKey } = useParams();

  /* WORKSPACE */

  const [activeWorkspace, setActiveWorkspace] = useState("presenter");

  /* BIBLE AND SESSION */

  const [books, setBooks] = useState([]);
  const [translations, setTranslations] = useState([]);
  const [session, setSession] = useState(null);

  /* SCRIPTURE SEARCH */

  const [book, setBook] = useState("John");
  const [chapter, setChapter] = useState("3");
  const [verse, setVerse] = useState("16");
  const [translation, setTranslation] = useState("KJV");

  const [results, setResults] = useState([]);
  const [selectedVerse, setSelectedVerse] = useState(null);

  /* QUEUE AND DETECTION */

  const [queue, setQueue] = useState([]);
  const [detections, setDetections] = useState([]);

  /* LOADING AND ERRORS */

  const [loading, setLoading] = useState(false);
  const [sendingLive, setSendingLive] = useState(false);
  const [clearingLive, setClearingLive] = useState(false);
  const [error, setError] = useState("");

  /* QUICK SEARCH */

  const [quickSearch, setQuickSearch] = useState("");
  const [quickResults, setQuickResults] = useState([]);
  const [quickLoading, setQuickLoading] = useState(false);

  const [currentContext, setCurrentContext] = useState({
    book: null,
    chapter: null,
  });

  /* TRANSCRIPTION */

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");

  /* DASHBOARD */

  const [layoutLocked, setLayoutLocked] = useState(true);
  const [layout, setLayout] = useState(loadSavedLayout);

  const [gridWidth, setGridWidth] = useState(1200);
  const [gridHeight, setGridHeight] = useState(600);

  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === "undefined") return false;

    return window.matchMedia("(max-width: 768px)").matches;
  });

  const gridRowHeight = Math.max(
    1,
    (gridHeight - 23 * 10) / 24
  );

  /* SCRIPTURE THEME */

  const [theme, setTheme] = useState({
    background: "#0b1730",
    reference: "#ffd447",
    text: "#ffffff",
  });

  /* BIBLE LOWER THIRD */

  const [bibleLowerThirdStatus, setBibleLowerThirdStatus] =
    useState("connecting");

  /* REFERENCES */

  const dashboardRef = useRef(null);

  const quickTimerRef = useRef(null);
  const quickRequestRef = useRef(0);
  const quickAbortRef = useRef(null);

  const recognitionRef = useRef(null);
  const listeningRef = useRef(false);
  const translationRef = useRef(translation);

  const detectionRequestRef = useRef(0);
  const detectionAbortRef = useRef(null);

  const bibleLowerThirdSocketRef = useRef(null);

  /* =========================================================
     5. KEEP TRANSLATION REFERENCE UPDATED
  ========================================================= */

  useEffect(() => {
    translationRef.current = translation;
  }, [translation]);

  /* =========================================================
     6. LOAD INITIAL BIBLE AND SESSION DATA
  ========================================================= */

  useEffect(() => {
    if (!sessionKey) {
      setError("Presenter session key is missing.");
      return;
    }

    const controller = new AbortController();

    const loadInitialData = async () => {
      try {
        setError("");

        const [
          booksData,
          translationsData,
          sessionData,
        ] = await Promise.all([
          apiRequest("/bible/books/", {
            signal: controller.signal,
          }),

          getBibleTranslations({
            signal: controller.signal,
          }),

          apiRequest(`/sessions/${sessionKey}/`, {
            signal: controller.signal,
          }),
        ]);

        if (
          !Array.isArray(booksData) ||
          !Array.isArray(translationsData)
        ) {
          throw new Error(
            "Unexpected Bible data returned by the server."
          );
        }

        setBooks(booksData);
        setTranslations(translationsData);
        setSession(sessionData);

        if (
          translationsData.length > 0 &&
          !translationsData.some(
            (item) => item.abbreviation === "KJV"
          )
        ) {
          const defaultTranslation =
            translationsData.find((item) => item.is_default) ||
            translationsData[0];

          if (defaultTranslation?.abbreviation) {
            setTranslation(defaultTranslation.abbreviation);
          }
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(
            err.message || "Unable to load presenter data."
          );
        }
      }
    };

    loadInitialData();

    return () => controller.abort();
  }, [sessionKey]);

  /* =========================================================
     7. BIBLE LOWER THIRD WEBSOCKET
  ========================================================= */

  useEffect(() => {
    if (!sessionKey) {
      setBibleLowerThirdStatus("disconnected");
      return;
    }

    const protocol =
      window.location.protocol === "https:" ? "wss:" : "ws:";

    const host = window.location.hostname || "127.0.0.1";

    const wsBaseUrl =
      import.meta.env.VITE_WS_BASE_URL ||
      `${protocol}//${host}:8000`;

    const socketUrl =
      `${wsBaseUrl.replace(/\/$/, "")}/ws/presenter/${encodeURIComponent(sessionKey)}/`;

    const socket = new WebSocket(socketUrl);

    bibleLowerThirdSocketRef.current = socket;
    setBibleLowerThirdStatus("connecting");

    socket.onopen = () => {
      setBibleLowerThirdStatus("connected");
      console.log("Bible Lower Third connected.");
    };

    socket.onerror = (event) => {
      console.error("Bible Lower Third connection error:", event);
    };

    socket.onclose = () => {
      setBibleLowerThirdStatus("disconnected");

      if (bibleLowerThirdSocketRef.current === socket) {
        bibleLowerThirdSocketRef.current = null;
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

      if (bibleLowerThirdSocketRef.current === socket) {
        bibleLowerThirdSocketRef.current = null;
      }
    };
  }, [sessionKey]);

  /* =========================================================
     8. MEASURE DASHBOARD AND DETECT SCREEN SIZE
  ========================================================= */

  useEffect(() => {
    const updateScreenSize = () => {
      setIsMobile(
        window.matchMedia("(max-width: 768px)").matches
      );
    };

    updateScreenSize();

    window.addEventListener("resize", updateScreenSize);

    return () => {
      window.removeEventListener("resize", updateScreenSize);
    };
  }, []);

  useEffect(() => {
    if (activeWorkspace !== "presenter") return;

    const element = dashboardRef.current;

    if (!element) return;

    const updateSize = () => {
      setGridWidth(Math.max(1, element.clientWidth));
      setGridHeight(Math.max(1, element.clientHeight));

      setIsMobile(
        window.matchMedia("(max-width: 768px)").matches
      );
    };

    updateSize();

    const observer = new ResizeObserver(updateSize);

    observer.observe(element);

    window.addEventListener("resize", updateSize);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateSize);
    };
  }, [activeWorkspace]);

  /* =========================================================
     9. CLEAN UP TIMERS, REQUESTS AND MICROPHONE
  ========================================================= */

  useEffect(() => {
    return () => {
      clearTimeout(quickTimerRef.current);

      quickAbortRef.current?.abort();
      detectionAbortRef.current?.abort();

      listeningRef.current = false;

      const recognition = recognitionRef.current;

      if (recognition) {
        recognition.onstart = null;
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;

        try {
          recognition.abort();
        } catch {
          // Recognition may already have stopped.
        }
      }

      recognitionRef.current = null;
    };
  }, []);

  /* =========================================================
     10. BIBLE BOOK OPTIONS
  ========================================================= */

  const currentBookOptions = useMemo(
    () => books.map((item) => item.name),
    [books]
  );

  /* =========================================================
     11. SAVE AND RESET DASHBOARD LAYOUT
  ========================================================= */

  const handleLayoutChange = (newLayout) => {
    /*
      Mobile layout is temporary.
      Do not save it over the desktop layout.
    */

    if (isMobile) return;

    setLayout(newLayout);

    try {
      localStorage.setItem(
        LAYOUT_STORAGE_KEY,
        JSON.stringify(newLayout)
      );
    } catch {
      // Browser storage may be unavailable.
    }
  };

  const resetLayout = () => {
    const newLayout = freshLayout();

    setLayout(newLayout);

    try {
      localStorage.removeItem(LAYOUT_STORAGE_KEY);
    } catch {
      // Reset remains available without browser storage.
    }
  };

  /* =========================================================
     12. SELECT SCRIPTURE
  ========================================================= */

  const selectVerse = (rawItem) => {
    const item = normalizeVerse(rawItem);

    if (!item) return;

    setSelectedVerse(item);

    if (item.book_name) {
      setBook(item.book_name);
    }

    if (item.chapter != null) {
      setChapter(String(item.chapter));
    }

    if (item.verse != null) {
      setVerse(String(item.verse));
    }

    if (item.translation_abbreviation) {
      setTranslation(item.translation_abbreviation);
    }

    if (item.book_name && item.chapter != null) {
      setCurrentContext({
        book: item.book_name,
        chapter: item.chapter,
      });
    }
  };

  /* =========================================================
     13. SEARCH THE BIBLE
  ========================================================= */

  const searchVerse = async () => {
    if (!book || !chapter) {
      setError("Please select a Bible book and chapter.");
      return;
    }

    if (
      Number(chapter) < 1 ||
      !Number.isInteger(Number(chapter))
    ) {
      setError("Please enter a valid chapter number.");
      return;
    }

    if (
      verse &&
      (Number(verse) < 1 ||
        !Number.isInteger(Number(verse)))
    ) {
      setError("Please enter a valid verse number.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResults([]);
      setSelectedVerse(null);

      const data = await getBibleVerses({
        book,
        chapter,
        translation,
        ...(verse ? { verse } : {}),
      });

      const verses = Array.isArray(data?.verses)
        ? data.verses.map(normalizeVerse).filter(Boolean)
        : [];

      setResults(verses);

      if (verses.length > 0) {
        setSelectedVerse(verses[0]);

        setCurrentContext({
          book,
          chapter: Number(chapter),
        });
      } else {
        setError(
          "No verses were found. Check the book, chapter, verse and translation."
        );
      }
    } catch (err) {
      setError(err.message || "Unable to search the Bible.");
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     14. SEND SCRIPTURE LIVE
  ========================================================= */

  const goLiveVerse = async (rawItem) => {
    const item = normalizeVerse(rawItem);

    if (!item || sendingLive || !sessionKey) return;

    if (!item.reference || !item.text) {
      setError("The selected scripture has no reference or text.");
      return;
    }

    try {
      setSendingLive(true);
      setError("");

      const data = await apiRequest(
        `/sessions/${sessionKey}/live/`,
        {
          method: "POST",
          body: JSON.stringify({
            reference: item.reference,
            text: item.text,
            translation:
              item.translation_abbreviation || translation,
            theme,
          }),
        }
      );

      setSession((previous) => ({
        ...(previous || {}),
        current_reference: data.reference || item.reference,
        current_text: data.text || item.text,
        current_translation:
          data.translation ||
          item.translation_abbreviation ||
          translation,
        is_live: true,
      }));
    } catch (err) {
      setError(err.message || "Unable to send scripture live.");
    } finally {
      setSendingLive(false);
    }
  };

  /* =========================================================
     15. BIBLE LOWER THIRD CONTROLS
  ========================================================= */

  const sendBibleLowerThird = (
    action,
    rawItem = selectedVerse
  ) => {
    const socket = bibleLowerThirdSocketRef.current;

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      setError(
        "Bible Lower Third is not connected. Please wait."
      );
      return;
    }

    if (action !== "bible_lower_third_hide") {
      const item = normalizeVerse(rawItem);

      if (!item?.reference || !item?.text) {
        setError("Please select a valid scripture first.");
        return;
      }

      const payload = {
        action,
        bible: {
          reference: item.reference,
          text: item.text,
          translation:
            item.translation_abbreviation || translation,
        },
        theme: {
          background: theme.background,
          reference: theme.reference,
          text: theme.text,
        },
      };

      try {
        socket.send(JSON.stringify(payload));
        setError("");
      } catch (err) {
        console.error("Bible Lower Third send error:", err);
        setError("Unable to send Bible Lower Third.");
      }

      return;
    }

    try {
      socket.send(
        JSON.stringify({
          action: "bible_lower_third_hide",
        })
      );

      setError("");
    } catch (err) {
      console.error("Bible Lower Third hide error:", err);
      setError("Unable to hide Bible Lower Third.");
    }
  };

  const showBibleLowerThird = () => {
    sendBibleLowerThird("bible_lower_third_show");
  };

  const hideBibleLowerThird = () => {
    sendBibleLowerThird("bible_lower_third_hide");
  };

  const replayBibleLowerThird = () => {
    sendBibleLowerThird("bible_lower_third_replay");
  };

  const openBibleLowerThirdOutput = () => {
    if (!sessionKey) {
      setError("Presenter session key is missing.");
      return;
    }

    window.open(
      `/presenter/${encodeURIComponent(sessionKey)}/lower-third-output`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  /* =========================================================
     16. CLEAR LIVE SCRIPTURE
  ========================================================= */

  const clearLive = async () => {
    if (!sessionKey || clearingLive) return;

    try {
      setClearingLive(true);
      setError("");

      await apiRequest(
        `/sessions/${sessionKey}/clear/`,
        {
          method: "POST",
        }
      );

      setSession((previous) => ({
        ...(previous || {}),
        is_live: false,
        current_reference: "",
        current_text: "",
        current_translation: "",
      }));
    } catch (err) {
      setError(err.message || "Unable to clear the live screen.");
    } finally {
      setClearingLive(false);
    }
  };

  /* =========================================================
     17. SCRIPTURE QUEUE
  ========================================================= */

  const addToQueue = (rawItem) => {
    const item = normalizeVerse(rawItem);

    if (!item) return;

    setQueue((previous) => {
      const exists = previous.some(
        (queued) => verseKey(queued) === verseKey(item)
      );

      return exists ? previous : [...previous, item];
    });
  };

  const removeFromQueue = (item) => {
    setQueue((previous) =>
      previous.filter(
        (queued) => verseKey(queued) !== verseKey(item)
      )
    );
  };

  /* =========================================================
     18. OPEN OBS OUTPUT
  ========================================================= */

  const openOutput = () => {
    if (!sessionKey) return;

    window.open(
      `/presenter/${encodeURIComponent(sessionKey)}/output`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  /* =========================================================
     19. QUICK SCRIPTURE SEARCH
  ========================================================= */

  const runQuickSearch = async (value) => {
    clearTimeout(quickTimerRef.current);
    quickAbortRef.current?.abort();

    const requestId = ++quickRequestRef.current;
    const query = value.trim();

    if (!query) {
      setQuickResults([]);
      setQuickLoading(false);
      return;
    }

    const controller = new AbortController();

    quickAbortRef.current = controller;

    try {
      setQuickLoading(true);
      setError("");

      const data = await apiRequest(
        "/quick-search/",
        {
          method: "POST",
          signal: controller.signal,
          body: JSON.stringify({
            query,
            translation,
            current_book: currentContext.book,
            current_chapter: currentContext.chapter,
          }),
        }
      );

      if (requestId !== quickRequestRef.current) return;

      const verses = Array.isArray(data.verses)
        ? data.verses.map(normalizeVerse).filter(Boolean)
        : [];

      setQuickResults(verses);

      if (data.match) {
        setCurrentContext({
          book: data.match.book || data.match.book_name,
          chapter: data.match.chapter,
        });
      }
    } catch (err) {
      if (
        err.name !== "AbortError" &&
        requestId === quickRequestRef.current
      ) {
        setError(err.message || "Quick search failed.");
      }
    } finally {
      if (requestId === quickRequestRef.current) {
        setQuickLoading(false);
      }
    }
  };

  /* =========================================================
     20. QUICK SEARCH INPUT
  ========================================================= */

  const handleQuickSearchChange = (event) => {
    const value = event.target.value;

    setQuickSearch(value);

    clearTimeout(quickTimerRef.current);
    quickAbortRef.current?.abort();

    quickRequestRef.current += 1;

    setQuickResults([]);
    setQuickLoading(false);

    if (!value.trim()) return;

    quickTimerRef.current = setTimeout(() => {
      runQuickSearch(value);
    }, 180);
  };

  const handleQuickSearchKeyDown = (event) => {
    if (event.key !== "Enter") return;

    event.preventDefault();

    if (quickResults.length > 0) {
      selectVerse(quickResults[0]);
    } else {
      runQuickSearch(quickSearch);
    }
  };

  /* =========================================================
     21. AUTOMATIC SCRIPTURE DETECTION
  ========================================================= */

  const detectFromTranscript = async (spokenText) => {
    if (!spokenText?.trim()) return;

    const requestId = ++detectionRequestRef.current;

    detectionAbortRef.current?.abort();

    const controller = new AbortController();

    detectionAbortRef.current = controller;

    try {
      const data = await apiRequest(
        "/detect-scriptures/",
        {
          method: "POST",
          signal: controller.signal,
          body: JSON.stringify({
            transcript: spokenText,
            translation: translationRef.current,
          }),
        }
      );

      if (requestId !== detectionRequestRef.current) return;

      if (!Array.isArray(data.detections)) return;

      const newItems = data.detections
        .map(normalizeVerse)
        .filter(
          (item) => item && item.reference && item.text
        );

      if (newItems.length === 0) return;

      setDetections((previous) => {
        const existing = new Set(previous.map(verseKey));

        const uniqueItems = newItems.filter((item) => {
          const key = verseKey(item);

          if (existing.has(key)) return false;

          existing.add(key);
          return true;
        });

        return [...uniqueItems, ...previous].slice(0, 15);
      });
    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("Scripture detection error:", err);
        setError(err.message || "Scripture detection failed.");
      }
    }
  };

  /* =========================================================
     22. START LIVE SERMON TRANSCRIPTION
  ========================================================= */

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Speech recognition is not supported by this browser. Please use Google Chrome or Microsoft Edge."
      );
      return;
    }

    if (recognitionRef.current) {
      setError(
        "The microphone is still starting or stopping. Please wait."
      );
      return;
    }

    setError("");
    setInterimTranscript("");

    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-GH";
    recognition.maxAlternatives = 3;

    recognition.onstart = () => {
      setIsListening(true);
      setError("");
    };

    recognition.onresult = (event) => {
      let interim = "";
      let finalText = "";

      for (
        let index = event.resultIndex;
        index < event.results.length;
        index += 1
      ) {
        const result = event.results[index];
        const spoken = result[0]?.transcript || "";

        if (result.isFinal) {
          finalText += `${spoken} `;
        } else {
          interim += `${spoken} `;
        }
      }

      setInterimTranscript(interim.trim());

      if (finalText.trim()) {
        const cleanText = finalText.trim();

        setTranscript((previous) =>
          `${previous} ${cleanText}`
            .trim()
            .slice(-5000)
        );

        detectFromTranscript(cleanText);
      }
    };

    recognition.onerror = (event) => {
      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed" ||
        event.error === "audio-capture"
      ) {
        listeningRef.current = false;
        setIsListening(false);

        if (event.error === "audio-capture") {
          setError(
            "No microphone is available. Check your microphone connection and Windows microphone settings."
          );
        } else {
          setError(
            "Microphone access was denied. Allow microphone access in your browser and try again."
          );
        }

        return;
      }

      if (event.error === "network") {
        setError(
          "Speech recognition network error. Check your internet connection."
        );
        return;
      }

      if (
        event.error !== "no-speech" &&
        event.error !== "aborted"
      ) {
        setError(`Microphone error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      if (listeningRef.current) {
        try {
          recognition.start();
        } catch {
          listeningRef.current = false;
          recognitionRef.current = null;
          setIsListening(false);

          setError(
            "Microphone stopped unexpectedly. Click Start Listening to try again."
          );
        }
      } else {
        recognitionRef.current = null;
        setIsListening(false);
        setInterimTranscript("");
      }
    };

    recognitionRef.current = recognition;
    listeningRef.current = true;

    try {
      recognition.start();
    } catch (err) {
      listeningRef.current = false;
      recognitionRef.current = null;
      setIsListening(false);

      setError(
        err.message || "Unable to start microphone. Please try again."
      );
    }
  };

  /* =========================================================
     23. STOP LIVE SERMON TRANSCRIPTION
  ========================================================= */

  const stopListening = () => {
    listeningRef.current = false;

    setIsListening(false);
    setInterimTranscript("");

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        recognitionRef.current = null;
      }
    }
  };

  /* =========================================================
     24. SHARED PANEL TITLE STYLE
  ========================================================= */

  const panelTitleClass =
    "pew-panel-title panel-drag-handle";

  /* =========================================================
     25. USER INTERFACE
  ========================================================= */

  return (
    <main className="pew-control">

      {/* HEADER */}

      <header className="pew-topbar">
        <div className="pew-brand">
          <span>EBUCITY MEDIA</span>
          <h1>Scripture Presenter</h1>
        </div>

        <nav className="pew-tabs">
          <button
            type="button"
            className={
              activeWorkspace === "presenter" ? "active" : ""
            }
            onClick={() => setActiveWorkspace("presenter")}
          >
            Scripture Presenter
          </button>

          <button
            type="button"
            className={
              activeWorkspace === "songs" ? "active" : ""
            }
            onClick={() => setActiveWorkspace("songs")}
          >
            Song Lyrics
          </button>

          <button
            type="button"
            className={
              activeWorkspace === "lower-thirds" ? "active" : ""
            }
            onClick={() => setActiveWorkspace("lower-thirds")}
          >
            Lower Third Designer
          </button>
        </nav>

        <div className="pew-status-actions">
          {activeWorkspace === "presenter" && (
            <>
              <button
                type="button"
                className={
                  layoutLocked
                    ? "layout-control-btn"
                    : "layout-control-btn editing"
                }
                onClick={() =>
                  setLayoutLocked((previous) => !previous)
                }
              >
                {layoutLocked ? "Edit Layout" : "Lock Layout"}
              </button>

              <button
                type="button"
                className="layout-control-btn"
                onClick={resetLayout}
              >
                Reset Layout
              </button>

              <button
                type="button"
                className="open-output"
                onClick={openOutput}
              >
                Open OBS Output
              </button>
            </>
          )}

          <div
            className={
              session?.is_live
                ? "broadcast-status live"
                : "broadcast-status"
            }
          >
            <span />
            {session?.is_live ? "LIVE" : "OFF AIR"}
          </div>
        </div>
      </header>

      {/* GLOBAL ERROR */}

      {error && (
        <div className="pew-error" role="alert">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      {/* SCRIPTURE PRESENTER */}

      {activeWorkspace === "presenter" ? (

        <section
          ref={dashboardRef}
          className={`pew-dashboard ${
            layoutLocked
              ? "layout-locked"
              : "layout-editing"
          } ${
            isMobile
              ? "mobile-dashboard"
              : "desktop-dashboard"
          }`}
        >
          <GridLayout
            className="presenter-grid-layout"
            layout={isMobile ? MOBILE_LAYOUT : layout}
            cols={isMobile ? 1 : 12}
            rowHeight={isMobile ? 1 : gridRowHeight}
            width={gridWidth}
            margin={isMobile ? [0, 12] : [10, 10]}
            containerPadding={[0, 0]}
            onLayoutChange={handleLayoutChange}
            isDraggable={!isMobile && !layoutLocked}
            isResizable={!isMobile && !layoutLocked}
            draggableHandle=".panel-drag-handle"
            compactType="vertical"
            maxRows={isMobile ? Infinity : 24}
            isBounded={!isMobile}
          >

            {/* PANEL 1: QUICK SCRIPTURE SEARCH */}

            <section
              key="quick"
              className="quick-scripture-panel"
            >
              <div className="quick-scripture-heading panel-drag-handle">
                <div>
                  <span>QUICK SCRIPTURE</span>
                  <h3>Fast Reference Search</h3>
                </div>

                {currentContext.book && (
                  <div className="quick-current-context">
                    Current:{" "}
                    <strong>
                      {currentContext.book} {currentContext.chapter}
                    </strong>
                  </div>
                )}
              </div>

              <div className="quick-scripture-search">
                <input
                  type="text"
                  aria-label="Quick scripture reference"
                  value={quickSearch}
                  onChange={handleQuickSearchChange}
                  onKeyDown={handleQuickSearchKeyDown}
                  placeholder="Try: j 14 6, rom 8 28, ps 23..."
                  autoComplete="off"
                />

                <button
                  type="button"
                  onClick={() => runQuickSearch(quickSearch)}
                  disabled={quickLoading}
                >
                  {quickLoading ? "..." : "Search"}
                </button>
              </div>

              <div className="quick-scripture-examples">
                <span>Examples:</span>

                {["j 3 16", "rom 8 28", "ps 23"].map(
                  (example) => (
                    <button
                      type="button"
                      key={example}
                      onClick={() => {
                        setQuickSearch(example);
                        runQuickSearch(example);
                      }}
                    >
                      {example}
                    </button>
                  )
                )}
              </div>

              {quickResults.length > 0 && (
                <div className="quick-scripture-results">
                  {quickResults.slice(0, 8).map((item) => (
                    <button
                      type="button"
                      className="quick-result-item"
                      key={verseKey(item)}
                      onClick={() => selectVerse(item)}
                    >
                      <strong>{item.reference}</strong>
                      <span>{item.text}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* PANEL 2: SCRIPTURE SEARCH */}

            <section
              key="scripture"
              className="pew-panel scripture-panel"
            >
              <div className={panelTitleClass}>
                Scripture Search
              </div>

              <div className="quick-search">
                <input
                  type="text"
                  aria-label="Selected scripture reference"
                  value={`${book} ${chapter}${verse ? `:${verse}` : ""}`}
                  readOnly
                />
              </div>

              <div className="pew-form-field">
                <label htmlFor="presenter-translation">
                  Translation
                </label>

                <select
                  id="presenter-translation"
                  value={translation}
                  onChange={(event) =>
                    setTranslation(event.target.value)
                  }
                >
                  {!translations.some(
                    (item) => item.abbreviation === translation
                  ) && (
                    <option value={translation}>
                      {translation}
                    </option>
                  )}

                  {translations.map((item) => (
                    <option
                      key={item.id || item.abbreviation}
                      value={item.abbreviation}
                    >
                      {item.abbreviation}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pew-form-field">
                <label htmlFor="presenter-book">
                  Book
                </label>

                <select
                  id="presenter-book"
                  value={book}
                  onChange={(event) =>
                    setBook(event.target.value)
                  }
                >
                  {!currentBookOptions.includes(book) && (
                    <option value={book}>{book}</option>
                  )}

                  {currentBookOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pew-reference-row">
                <div className="pew-form-field">
                  <label htmlFor="presenter-chapter">
                    Chapter
                  </label>

                  <input
                    id="presenter-chapter"
                    type="number"
                    min="1"
                    value={chapter}
                    onChange={(event) =>
                      setChapter(event.target.value)
                    }
                  />
                </div>

                <div className="pew-form-field">
                  <label htmlFor="presenter-verse">
                    Verse
                  </label>

                  <input
                    id="presenter-verse"
                    type="number"
                    min="1"
                    value={verse}
                    onChange={(event) =>
                      setVerse(event.target.value)
                    }
                  />
                </div>
              </div>

              <button
                type="button"
                className="pew-search-btn"
                onClick={searchVerse}
                disabled={loading}
              >
                {loading ? "Searching..." : "Search Scripture"}
              </button>

              <div className="pew-results-heading">
                <span>Search Results</span>
                <strong>{results.length}</strong>
              </div>

              <div className="pew-results-list">
                {results.map((item) => (
                  <button
                    type="button"
                    key={verseKey(item)}
                    className={
                      selectedVerse &&
                      verseKey(selectedVerse) === verseKey(item)
                        ? "pew-result active"
                        : "pew-result"
                    }
                    onClick={() => selectVerse(item)}
                  >
                    <strong>{item.reference}</strong>
                    <p>{item.text}</p>
                  </button>
                ))}
              </div>
            </section>

            {/* PANEL 3: LIVE SERMON TRANSCRIPT */}

            <section
              key="transcript"
              className="pew-panel transcript-panel"
            >
              <div className="pew-panel-header-row">
                <div className={panelTitleClass}>
                  Live Transcript
                </div>

                <span
                  className={
                    isListening
                      ? "listening-state active"
                      : "listening-state"
                  }
                >
                  {isListening ? "Listening" : "Stopped"}
                </span>
              </div>

              <div
                className={
                  isListening
                    ? "waveform active"
                    : "waveform"
                }
                aria-hidden="true"
              >
                {Array.from({ length: 15 }, (_, index) => (
                  <span key={index} />
                ))}
              </div>

              <div className="live-transcript-box">
                {transcript || interimTranscript ? (
                  <p>
                    {transcript}

                    {interimTranscript && (
                      <span className="interim-text">
                        {" "}
                        {interimTranscript}
                      </span>
                    )}
                  </p>
                ) : (
                  <p className="no-transcript">
                    Start listening to capture the sermon transcript.
                  </p>
                )}
              </div>

              <div className="transcript-actions">
                <button
                  type="button"
                  className={
                    isListening
                      ? "stop-listening active"
                      : "stop-listening"
                  }
                  onClick={
                    isListening
                      ? stopListening
                      : startListening
                  }
                >
                  {isListening
                    ? "Stop Listening"
                    : "Start Listening"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTranscript("");
                    setInterimTranscript("");
                    setDetections([]);
                  }}
                  disabled={
                    !transcript &&
                    !interimTranscript &&
                    detections.length === 0
                  }
                >
                  Clear Transcript
                </button>
              </div>
            </section>

            {/* PANEL 4: SCRIPTURE PREVIEW */}

            <section
              key="preview"
              className="pew-panel preview-panel"
            >
              <div className={panelTitleClass}>
                Preview
              </div>

              <div
                className="pew-preview-canvas"
                style={{ background: theme.background }}
              >
                {selectedVerse ? (
                  <div className="pew-preview-content">
                    <h3 style={{ color: theme.reference }}>
                      {selectedVerse.reference}
                    </h3>

                    <p style={{ color: theme.text }}>
                      {selectedVerse.text}
                    </p>

                    <span>
                      {selectedVerse.translation_abbreviation ||
                        translation}
                    </span>
                  </div>
                ) : (
                  <div className="pew-preview-empty">
                    <h3>No scripture selected</h3>
                    <p>
                      Search and select a scripture to preview.
                    </p>
                  </div>
                )}
              </div>

              <div className="pew-preview-actions">
                <button
                  type="button"
                  className="pew-clear-btn"
                  onClick={clearLive}
                  disabled={sendingLive || clearingLive}
                >
                  {clearingLive ? "Clearing..." : "Clear Screen"}
                </button>

                <button
                  type="button"
                  className="pew-live-btn"
                  onClick={() => goLiveVerse(selectedVerse)}
                  disabled={!selectedVerse || sendingLive}
                >
                  {sendingLive ? "Sending..." : "GO LIVE"}
                </button>
              </div>

              {/* BIBLE LOWER THIRD CONTROLS */}

              <div className="bible-lower-third-controls">
                <div className="bible-lower-third-heading">
                  <div>
                    <h3>Bible Lower Third</h3>
                    <p>
                      Display the selected scripture at the bottom
                      of the output screen.
                    </p>
                  </div>

                  <span
                    className={`bible-lower-third-connection ${bibleLowerThirdStatus}`}
                  >
                    <i />
                    {bibleLowerThirdStatus === "connected"
                      ? "Connected"
                      : bibleLowerThirdStatus === "connecting"
                        ? "Connecting..."
                        : "Disconnected"}
                  </span>
                </div>

                <div className="bible-lower-third-actions">
                  <button
                    type="button"
                    onClick={showBibleLowerThird}
                    disabled={
                      bibleLowerThirdStatus !== "connected" ||
                      !selectedVerse
                    }
                  >
                    SHOW BIBLE LOWER THIRD
                  </button>

                  <button
                    type="button"
                    onClick={replayBibleLowerThird}
                    disabled={
                      bibleLowerThirdStatus !== "connected" ||
                      !selectedVerse
                    }
                  >
                    REPLAY
                  </button>

                  <button
                    type="button"
                    onClick={hideBibleLowerThird}
                    disabled={
                      bibleLowerThirdStatus !== "connected"
                    }
                  >
                    HIDE
                  </button>

                  <button
                    type="button"
                    onClick={openBibleLowerThirdOutput}
                  >
                    OPEN OUTPUT
                  </button>
                </div>
              </div>
            </section>

            {/* PANEL 5: DETECTED SCRIPTURES */}

            <section
              key="detections"
              className="pew-panel detections-panel"
            >
              <div className="pew-panel-header-row">
                <div className={panelTitleClass}>
                  Detected Scriptures
                </div>

                <span className="queue-count">
                  {detections.length}
                </span>
              </div>

              {detections.length > 0 ? (
                <div className="detections-list">
                  {detections.map((item) => (
                    <div
                      className="detection-item"
                      key={verseKey(item)}
                    >
                      <div className="detection-main">
                        <div className="detection-reference">
                          <strong>{item.reference}</strong>

                          {Number.isFinite(item.confidence) && (
                            <span>
                              {Math.round(item.confidence * 100)}%
                            </span>
                          )}
                        </div>

                        <p>{item.text}</p>
                      </div>

                      <div className="detection-actions">
                        <button
                          type="button"
                          onClick={() => selectVerse(item)}
                        >
                          Preview
                        </button>

                        <button
                          type="button"
                          onClick={() => addToQueue(item)}
                        >
                          Queue
                        </button>

                        <button
                          type="button"
                          className="detection-live"
                          onClick={() => goLiveVerse(item)}
                          disabled={sendingLive}
                        >
                          Live
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="detection-empty">
                  <span>No scripture detected</span>
                  <p>
                    Spoken Bible references will automatically appear here.
                  </p>
                </div>
              )}
            </section>

            {/* PANEL 6: CURRENT LIVE OUTPUT */}

            <section
              key="live"
              className="pew-panel live-output-panel"
            >
              <div className={panelTitleClass}>
                Live Output
              </div>

              <div
                className="live-output-preview"
                style={{ background: theme.background }}
              >
                {session?.is_live ? (
                  <div className="live-output-content">
                    <span className="small-live-badge">
                      LIVE
                    </span>

                    <h3 style={{ color: theme.reference }}>
                      {session.current_reference}
                    </h3>

                    <p style={{ color: theme.text }}>
                      {session.current_text}
                    </p>

                    <span className="live-translation">
                      {session.current_translation}
                    </span>
                  </div>
                ) : (
                  <div className="live-output-empty">
                    Nothing on air
                  </div>
                )}
              </div>
            </section>

            {/* PANEL 7: SCRIPTURE QUEUE */}

            <section
              key="queue"
              className="pew-panel queue-panel"
            >
              <div className="pew-panel-header-row">
                <div className={panelTitleClass}>
                  Queue
                </div>

                <span className="queue-count">
                  {queue.length}
                </span>
              </div>

              <div className="queue-list">
                {queue.length > 0 ? (
                  queue.map((item, index) => (
                    <div
                      className="queue-item"
                      key={verseKey(item)}
                    >
                      <span className="queue-index">
                        {index + 1}
                      </span>

                      <div>
                        <strong>{item.reference}</strong>
                        <span>
                          {item.translation_abbreviation}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="queue-live"
                        onClick={() => goLiveVerse(item)}
                        disabled={sendingLive}
                      >
                        Live
                      </button>

                      <button
                        type="button"
                        className="queue-remove"
                        aria-label={`Remove ${item.reference} from queue`}
                        onClick={() => removeFromQueue(item)}
                      >
                        ×
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="queue-empty">
                    No scriptures queued.
                  </div>
                )}
              </div>

              <button
                type="button"
                className="add-queue-btn"
                disabled={!selectedVerse}
                onClick={() => addToQueue(selectedVerse)}
              >
                Add Selected to Queue
              </button>
            </section>

            {/* PANEL 8: SCRIPTURE THEME CONTROLS */}

            <section
              key="theme"
              className="pew-panel theme-panel"
            >
              <div className={panelTitleClass}>
                Theme Controls
              </div>

              <div className="theme-controls">
                {[
                  ["background", "Background"],
                  ["reference", "Reference"],
                  ["text", "Text"],
                ].map(([property, label]) => (
                  <div
                    className="theme-control"
                    key={property}
                  >
                    <label htmlFor={`theme-${property}`}>
                      {label}
                    </label>

                    <input
                      id={`theme-${property}`}
                      type="color"
                      value={theme[property]}
                      onChange={(event) => {
                        const value = event.target.value;

                        setTheme((previous) => ({
                          ...previous,
                          [property]: value,
                        }));
                      }}
                    />
                  </div>
                ))}
              </div>

              <div
                className="theme-mini-preview"
                style={{ background: theme.background }}
              >
                <strong style={{ color: theme.reference }}>
                  {selectedVerse?.reference || "John 3:16"}
                </strong>

                <p style={{ color: theme.text }}>
                  {selectedVerse?.text || "Scripture preview"}
                </p>
              </div>
            </section>

          </GridLayout>
        </section>

      ) : activeWorkspace === "songs" ? (

        /* SONG LYRICS WORKSPACE */

        <section className="pew-dashboard song-dashboard">
          <SongLyrics />
        </section>

      ) : activeWorkspace === "lower-thirds" ? (

        /* NORMAL LOWER THIRD DESIGNER */

        <section className="pew-dashboard lower-third-dashboard">
          <LowerThirdDesigner sessionKey={sessionKey} />
        </section>

      ) : null}

    </main>
  );
};

export default PresenterControl;
