
import React, { useEffect, useRef, useState } from "react";
import "./SongLyrics.css";

const STORAGE_KEY = "ebucity-presenter-songs";

const SongLyrics = () => {
  const [songs, setSongs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [slides, setSlides] = useState([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(false);
  const [activeSongId, setActiveSongId] = useState(null);

  const fileInput = useRef(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(songs));
  }, [songs]);

  const resetEditor = () => {
    setTitle("");
    setArtist("");
    setLyrics("");
    setSlides([]);
    setActiveSlide(0);
    setEditing(false);
    setActiveSongId(null);
  };

  const splitLyrics = (text) => {
    return text
      .split(/\n\s*\n/)
      .map((slide) => slide.trim())
      .filter(Boolean);
  };

  const handleGenerateSlides = () => {
    if (!lyrics.trim()) {
      alert("Please enter or import some lyrics first.");
      return;
    }

    const generated = splitLyrics(lyrics);

    if (!generated.length) return;

    setSlides(generated);
    setActiveSlide(0);
  };

  const handleImport = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".txt")) {
      alert("Please select a .txt lyrics file.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = (e) => {
      const content = String(e.target.result || "");

      setLyrics(content);

      const name = file.name.replace(/\.txt$/i, "");

      if (!title.trim()) {
        setTitle(name);
      }

      const generated = splitLyrics(content);
      setSlides(generated);
      setActiveSlide(0);
    };

    reader.onerror = () => {
      alert("Unable to read this file.");
    };

    reader.readAsText(file);
    event.target.value = "";
  };

  const handleSave = () => {
    if (!title.trim()) {
      alert("Enter the song title.");
      return;
    }

    if (!slides.length) {
      alert("Generate the presentation slides first.");
      return;
    }

    const song = {
      id: activeSongId || Date.now(),
      title: title.trim(),
      artist: artist.trim(),
      lyrics,
      slides,
      updatedAt: new Date().toISOString(),
    };

    setSongs((previous) => {
      const exists = previous.some((item) => item.id === song.id);

      return exists
        ? previous.map((item) =>
            item.id === song.id ? song : item
          )
        : [song, ...previous];
    });

    setActiveSongId(song.id);
    setEditing(true);
    alert("Song saved successfully.");
  };

  const handleOpenSong = (song) => {
    setTitle(song.title);
    setArtist(song.artist || "");
    setLyrics(song.lyrics || "");
    setSlides([...song.slides]);
    setActiveSlide(0);
    setActiveSongId(song.id);
    setEditing(true);
  };

  const handleDeleteSong = (id) => {
    if (!window.confirm("Delete this song from your library?")) return;

    setSongs((previous) =>
      previous.filter((song) => song.id !== id)
    );

    if (activeSongId === id) resetEditor();
  };

  const updateSlide = (value) => {
    setSlides((previous) =>
      previous.map((slide, index) =>
        index === activeSlide ? value : slide
      )
    );
  };

  const addSlide = () => {
    setSlides((previous) => {
      const next = [...previous, ""];
      setActiveSlide(next.length - 1);
      return next;
    });
  };

  const deleteSlide = () => {
    if (!slides.length) return;

    setSlides((previous) =>
      previous.filter((_, index) => index !== activeSlide)
    );

    setActiveSlide((previous) =>
      Math.max(0, previous - 1)
    );
  };

  const moveSlide = (direction) => {
    const target = activeSlide + direction;

    if (target < 0 || target >= slides.length) return;

    setSlides((previous) => {
      const next = [...previous];

      [next[activeSlide], next[target]] = [
        next[target],
        next[activeSlide],
      ];

      return next;
    });

    setActiveSlide(target);
  };

  const filteredSongs = songs.filter((song) =>
    `${song.title} ${song.artist}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="song-workspace">

      <div className="song-header">
        <div>
          <span className="song-eyebrow">
            MEDIA PRESENTATION
          </span>

          <h2>Song Lyrics</h2>

          <p>
            Prepare, organize and present worship songs.
          </p>
        </div>

        <button
          className="song-primary-btn"
          onClick={resetEditor}
        >
          + New Song
        </button>
      </div>

      <div className="song-layout">

        {/* SONG LIBRARY */}

        <aside className="song-library">

          <div className="song-library-heading">
            <h3>Song Library</h3>
            <span>{songs.length} songs</span>
          </div>

          <input
            className="song-search"
            placeholder="Search songs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="song-list">

            {filteredSongs.length === 0 ? (
              <div className="song-empty">
                <span className="song-empty-icon">♫</span>
                <p>No songs found.</p>
                <small>Add your first song to get started.</small>
              </div>
            ) : (
              filteredSongs.map((song) => (
                <div
                  className={`song-library-item ${
                    activeSongId === song.id ? "active" : ""
                  }`}
                  key={song.id}
                >
                  <button
                    className="song-library-open"
                    onClick={() => handleOpenSong(song)}
                  >
                    <strong>{song.title}</strong>
                    <small>{song.artist || "Unknown artist"}</small>
                    <span>
                      {song.slides.length} slides
                    </span>
                  </button>

                  <button
                    className="song-delete-btn"
                    title="Delete song"
                    onClick={() => handleDeleteSong(song.id)}
                  >
                    ×
                  </button>
                </div>
              ))
            )}

          </div>
        </aside>

        {/* SONG EDITOR */}

        <main className="song-editor">

          <div className="song-editor-heading">
            <div>
              <h3>Song Editor</h3>
              <p>Create and arrange your presentation slides.</p>
            </div>

            <div className="song-editor-actions">
              <button
                className="song-secondary-btn"
                onClick={() => fileInput.current?.click()}
              >
                Import TXT
              </button>

              <input
                ref={fileInput}
                type="file"
                accept=".txt,text/plain"
                hidden
                onChange={handleImport}
              />

              <button
                className="song-primary-btn"
                onClick={handleSave}
              >
                Save Song
              </button>
            </div>
          </div>

          <div className="song-details">

            <div className="song-field">
              <label>SONG TITLE</label>
              <input
                placeholder="Enter song title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="song-field">
              <label>ARTIST / MINISTER</label>
              <input
                placeholder="Enter artist name"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
              />
            </div>

          </div>

          <div className="song-lyrics-section">

            <div className="song-section-heading">
              <div>
                <h4>Lyrics Content</h4>
                <p>
                  Separate each slide with a blank line.
                </p>
              </div>

              <button
                className="song-secondary-btn"
                onClick={handleGenerateSlides}
              >
                Generate Slides
              </button>
            </div>

            <textarea
              className="song-lyrics-input"
              placeholder={`Enter your lyrics here...

Amazing grace, how sweet the sound
That saved a wretch like me

I once was lost, but now am found
Was blind, but now I see`}
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
            />

          </div>

          {/* SLIDE EDITOR */}

          <div className="song-slide-section">

            <div className="song-section-heading">
              <div>
                <h4>Presentation Slides</h4>
                <p>
                  {slides.length} slides prepared
                </p>
              </div>

              <button
                className="song-secondary-btn"
                onClick={addSlide}
              >
                + Add Slide
              </button>
            </div>

            {slides.length > 0 ? (
              <div className="song-slide-editor">

                <div className="song-slide-sidebar">

                  {slides.map((slide, index) => (
                    <button
                      key={index}
                      className={`song-slide-number ${
                        activeSlide === index ? "active" : ""
                      }`}
                      onClick={() => setActiveSlide(index)}
                    >
                      <span>{index + 1}</span>
                      <small>
                        {slide.slice(0, 35) || "Empty slide"}
                      </small>
                    </button>
                  ))}

                </div>

                <div className="song-slide-workarea">

                  <div className="song-slide-toolbar">
                    <span>
                      SLIDE {activeSlide + 1} OF {slides.length}
                    </span>

                    <div>
                      <button
                        onClick={() => moveSlide(-1)}
                        disabled={activeSlide === 0}
                        title="Move up"
                      >
                        ↑
                      </button>

                      <button
                        onClick={() => moveSlide(1)}
                        disabled={activeSlide === slides.length - 1}
                        title="Move down"
                      >
                        ↓
                      </button>

                      <button
                        onClick={deleteSlide}
                        title="Delete slide"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <textarea
                    className="song-slide-textarea"
                    value={slides[activeSlide] ?? ""}
                    onChange={(e) => updateSlide(e.target.value)}
                    placeholder="Enter slide lyrics..."
                  />

                  <div className="song-slide-preview">
                    <span>PREVIEW</span>

                    <div className="song-preview-screen">
                      <p>{slides[activeSlide]}</p>
                    </div>
                  </div>

                </div>

              </div>
            ) : (
              <div className="song-no-slides">
                <span>♫</span>
                <h4>No presentation slides yet</h4>
                <p>
                  Enter your lyrics above and select Generate Slides.
                </p>
              </div>
            )}

          </div>

        </main>

      </div>

    </div>
  );
};

export default SongLyrics;
