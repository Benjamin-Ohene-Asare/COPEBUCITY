
import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import "./StreamMainPage.css";

import { getStream } from "../../api/api";

/**
 * Convert common YouTube URLs into valid embed URLs.
 * Supports:
 * - youtube.com/watch?v=VIDEO_ID
 * - youtu.be/VIDEO_ID
 * - youtube.com/embed/VIDEO_ID
 * - youtube.com/shorts/VIDEO_ID
 * - youtube.com/live/VIDEO_ID
 */
const getYouTubeUrls = (url) => {
  if (!url || typeof url !== "string") {
    return null;
  }

  const cleanUrl = url.trim();

  if (!cleanUrl) {
    return null;
  }

  try {
    const parsedUrl = new URL(
      cleanUrl.startsWith("http")
        ? cleanUrl
        : `https://${cleanUrl}`
    );

    const hostname = parsedUrl.hostname
      .toLowerCase()
      .replace(/^www\./, "")
      .replace(/^m\./, "");

    let videoId = null;

    if (hostname === "youtu.be") {
      videoId = parsedUrl.pathname
        .split("/")
        .filter(Boolean)[0];
    } else if (
      hostname === "youtube.com" ||
      hostname === "youtube-nocookie.com"
    ) {
      videoId =
        parsedUrl.searchParams.get("v") ||
        parsedUrl.pathname.match(
          /^\/(?:embed|shorts|live)\/([^/?]+)/
        )?.[1];
    }

    if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return {
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&playsinline=1`,
        watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
      };
    }

    // Allow other valid HTTPS video providers.
    if (
      parsedUrl.protocol === "https:" &&
      !["youtube.com", "youtu.be", "youtube-nocookie.com"].includes(
        hostname
      )
    ) {
      return {
        embedUrl: parsedUrl.href,
        watchUrl: parsedUrl.href,
      };
    }

    return null;
  } catch (error) {
    console.error("Invalid video URL:", error);
    return null;
  }
};

const StreamMainPage = () => {
  const { slug } = useParams();

  const [stream, setStream] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [playerError, setPlayerError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadStream = async () => {
      setLoading(true);
      setLoadError(false);
      setPlayerError(false);
      setStream(null);

      try {
        const data = await getStream(slug);

        if (!isMounted) return;

        if (!data) {
          setStream(null);
          return;
        }

        console.log("STREAM DATA:", data);
        console.log("ORIGINAL EMBED URL:", data.embed_url);

        setStream(data);
      } catch (error) {
        console.error("Failed to load stream:", error);

        if (isMounted) {
          setLoadError(true);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadStream();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <main className="stream-main-page">
        <section className="stream-player-section">
          <div className="stream-player-container">
            <p>Loading video...</p>
          </div>
        </section>
      </main>
    );
  }

  if (loadError || !stream) {
    return (
      <main className="stream-main-page">
        <section className="stream-player-section">
          <div className="stream-player-container">
            <h1>
              {loadError
                ? "Unable to Load Video"
                : "Video Not Found"}
            </h1>

            <p>
              {loadError
                ? "Something went wrong while loading this video. Please try again."
                : "The video you are looking for could not be found."}
            </p>

            <Link to="/watch-live" className="stream-back">
              ← Back to Library
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const streamType = stream.stream_type?.toUpperCase();

  const video = getYouTubeUrls(stream.embed_url);

  return (
    <main className="stream-main-page">
      <section className="stream-player-section">
        <div className="stream-player-container">

          <Link to="/watch-live" className="stream-back">
            ← Back to Library
          </Link>

          <div className="stream-main-header">
            <div>
              {streamType && (
                <span
                  className={
                    streamType === "LIVE"
                      ? "main-stream-status live"
                      : "main-stream-status"
                  }
                >
                  {streamType}
                </span>
              )}

              <h1>{stream.title}</h1>

              <p>{stream.channel_name}</p>
            </div>
          </div>

          <div className="main-video-wrapper">

            {video ? (
              <>
                {!playerError ? (
                  <iframe
                    key={`${slug}-${video.embedUrl}`}
                    src={video.embedUrl}
                    title={stream.title || "Church video"}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    onError={() => setPlayerError(true)}
                  />
                ) : (
                  <div className="stream-no-video">
                    <h3>Video unavailable</h3>

                    <p>
                      This video could not be loaded in the embedded
                      player.
                    </p>

                    <a
                      href={video.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Watch on YouTube
                    </a>
                  </div>
                )}
              </>
            ) : (
              <div className="stream-no-video">
                <h3>Video unavailable</h3>

                <p>
                  No valid video link is available for this stream.
                </p>
              </div>
            )}

          </div>

          {video && !playerError && (
            <p className="stream-watch-fallback">
              Having trouble playing this video?{" "}
              <a
                href={video.watchUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Watch on YouTube
              </a>
            </p>
          )}

          <div className="stream-description">
            <span>ABOUT THIS VIDEO</span>

            <h2>{stream.title}</h2>

            <p>
              {stream.description ||
                "No description has been added for this video."}
            </p>
          </div>

        </div>
      </section>
    </main>
  );
};

export default StreamMainPage;
