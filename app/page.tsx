
"use client";

import {
  ChangeEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import ExportPanel from "@/components/ExportPanel";
import { useVideoExport } from "@/hooks/useVideoExport";

type EffectValues = {
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
  grayscale: number;
  sepia: number;
  vignette: number;
  grain: number;
};

const initialEffects: EffectValues = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  blur: 0,
  grayscale: 0,
  sepia: 0,
  vignette: 0,
  grain: 0,
};

const effectControls: {
  key: keyof EffectValues;
  label: string;
  min: number;
  max: number;
  unit: string;
  group: "adjust" | "effects";
}[] = [
  { key: "brightness", label: "Brightness", min: 0, max: 200, unit: "%", group: "adjust" },
  { key: "contrast", label: "Contrast", min: 0, max: 200, unit: "%", group: "adjust" },
  { key: "saturation", label: "Saturation", min: 0, max: 200, unit: "%", group: "adjust" },
  { key: "blur", label: "Blur", min: 0, max: 12, unit: "px", group: "effects" },
  { key: "grayscale", label: "Black & white", min: 0, max: 100, unit: "%", group: "effects" },
  { key: "sepia", label: "Vintage / sepia", min: 0, max: 100, unit: "%", group: "effects" },
  { key: "vignette", label: "Vignette", min: 0, max: 100, unit: "%", group: "effects" },
  { key: "grain", label: "Film grain", min: 0, max: 100, unit: "%", group: "effects" },
];

const speedPresets = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];

export default function Home() {
  const [videoUrl, setVideoUrl] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [effects, setEffects] = useState<EffectValues>(initialEffects);
  const [activeTab, setActiveTab] = useState<"effects" | "adjust">("effects");
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [exportOpen, setExportOpen] = useState(false);

  const exportState = useVideoExport();

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed, videoUrl]);

  const filterStyle = useMemo(
    () => ({
      filter: `
        brightness(${effects.brightness}%)
        contrast(${effects.contrast}%)
        saturate(${effects.saturation}%)
        blur(${effects.blur}px)
        grayscale(${effects.grayscale}%)
        sepia(${effects.sepia}%)
      `,
    }),
    [effects]
  );

  function uploadVideo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("video/")) {
      alert("Please choose a valid video file.");
      event.target.value = "";
      return;
    }

    const nextUrl = URL.createObjectURL(file);

    setVideoUrl(nextUrl);
    setVideoFile(file);
    setFileName(file.name);
    setCurrentTime(0);
    setDuration(0);
    setPlaying(false);
    setSpeed(1);
    setEffects(initialEffects);
    setExportOpen(false);
    exportState.clearExport();

    event.target.value = "";
  }

  function openExport() {
    if (!videoFile) {
      alert("Import a video before exporting.");
      return;
    }

    exportState.clearExport();
    setExportOpen(true);
  }

  function startExport() {
    if (!videoFile) return;

    void exportState.exportVideo(videoFile, effects, speed);
  }

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      void video.play().catch(() => {
        setPlaying(false);
      });
    } else {
      video.pause();
    }
  }

  function updateEffect(key: keyof EffectValues, value: number) {
    setEffects((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function seek(value: number) {
    if (videoRef.current) {
      videoRef.current.currentTime = value;
    }

    setCurrentTime(value);
  }

  function resetEffects() {
    setEffects(initialEffects);
  }

  function formatTime(time: number) {
    if (!Number.isFinite(time)) return "00:00";

    const minutes = Math.floor(time / 60)
      .toString()
      .padStart(2, "0");

    const seconds = Math.floor(time % 60)
      .toString()
      .padStart(2, "0");

    return `${minutes}:${seconds}`;
  }

  const visibleControls = effectControls.filter((control) =>
    activeTab === "effects"
      ? control.group === "effects"
      : control.group === "adjust"
  );

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#">
          <span className="brand-mark">S</span>
          <span className="brand-name">
            SCANTY<span>CUT</span>
          </span>
        </a>

        <div className="project-title">
          <span className="project-dot" />
          <span>{fileName || "Untitled project"}</span>
          <span className="project-status">Local project</span>
        </div>

        <div className="top-actions">
          <button
            className="button button-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <span>＋</span> Import media
          </button>

          <button
            className="button button-primary"
            onClick={openExport}
            disabled={!videoFile || exportState.isExporting}
          >
            Export video <span>↗</span>
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="left-panel">
          <div className="sidebar-section">
            <div className="section-heading">
              <span>PROJECT</span>
              <span className="section-count">01</span>
            </div>

            <button className="sidebar-link active">
              <span className="nav-icon">▦</span>
              Media library
            </button>

            <button
              className="sidebar-link"
              onClick={() => fileInputRef.current?.click()}
            >
              <span className="nav-icon">＋</span>
              Import files
            </button>
          </div>

          <div className="sidebar-divider" />

          <div className="media-heading">
            <div>
              <span className="eyebrow">YOUR ASSETS</span>
              <h2>Media</h2>
            </div>

            <button
              className="icon-button"
              aria-label="Import media"
              onClick={() => fileInputRef.current?.click()}
            >
              +
            </button>
          </div>

          <button
            className="upload-card"
            onClick={() => fileInputRef.current?.click()}
          >
            <span className="upload-symbol">↑</span>
            <strong>Import video</strong>
            <small>Choose a file from your device</small>
          </button>

          {fileName ? (
            <div className="media-item">
              <div className="media-thumbnail">▶</div>
              <div className="media-info">
                <strong title={fileName}>{fileName}</strong>
                <small>Video · Local file</small>
              </div>
            </div>
          ) : (
            <div className="empty-media">
              <span className="empty-media-icon">▧</span>
              <p>Your imported clips will appear here.</p>
            </div>
          )}

          <div className="storage-note">
            <span className="note-icon">◈</span>
            <p>
              Your media stays on your device during this editing session.
              Nothing is uploaded to a third-party editing service.
            </p>
          </div>

          <div className="sidebar-bottom">
            <div className="profile-avatar">S</div>
            <div>
              <strong>SCANTY CUT</strong>
              <small>Creative workspace</small>
            </div>
            <span className="profile-menu">···</span>
          </div>
        </aside>

        <section className="editor-area">
          <div className="editor-heading">
            <div>
              <span className="eyebrow">EDITING STUDIO</span>
              <h1>{fileName || "Create something amazing"}</h1>
            </div>

            <div className="preview-badges">
              <span className="preview-badge">
                <span className="live-dot" /> PREVIEW
              </span>
              <span className="preview-badge">LOCAL SESSION</span>
            </div>
          </div>

          <div className="preview-stage">
            {videoUrl ? (
              <div className="video-frame">
                <video
                  ref={videoRef}
                  src={videoUrl}
                  style={filterStyle}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onEnded={() => setPlaying(false)}
                  onLoadedMetadata={(event) => {
                    setDuration(event.currentTarget.duration);
                    event.currentTarget.playbackRate = speed;
                  }}
                  onTimeUpdate={(event) =>
                    setCurrentTime(event.currentTarget.currentTime)
                  }
                />

                {effects.vignette > 0 && (
                  <div
                    className="vignette-overlay"
                    style={{ opacity: effects.vignette / 100 }}
                  />
                )}

                {effects.grain > 0 && (
                  <div
                    className="grain-overlay"
                    style={{ opacity: effects.grain / 180 }}
                  />
                )}
              </div>
            ) : (
              <div className="preview-empty">
                <div className="preview-empty-icon">▶</div>
                <span className="eyebrow">YOUR CREATIVE SPACE</span>
                <h2>Your story starts here.</h2>
                <p>Import a video to begin editing your project.</p>

                <button
                  className="button button-primary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  ＋ Import your first video
                </button>

                <div className="supported-formats">
                  Supports video files from your device
                </div>
              </div>
            )}
          </div>

          <div className="transport-bar">
            <div className="transport-left">
              <button
                className="transport-button"
                onClick={() => seek(0)}
                disabled={!videoUrl}
                aria-label="Go to beginning"
              >
                ↤
              </button>

              <button
                className="play-button"
                onClick={togglePlayback}
                disabled={!videoUrl}
                aria-label={playing ? "Pause video" : "Play video"}
              >
                {playing ? "Ⅱ" : "▶"}
              </button>

              <button
                className="transport-button"
                onClick={() => seek(duration)}
                disabled={!videoUrl}
                aria-label="Go to end"
              >
                ↦
              </button>
            </div>

            <div className="timecode">
              <strong>{formatTime(currentTime)}</strong>
              <span>/</span>
              {formatTime(duration)}
            </div>

            <input
              aria-label="Video position"
              className="scrub"
              type="range"
              min="0"
              max={duration || 0}
              step="0.01"
              value={Math.min(currentTime, duration || 0)}
              onChange={(event) => seek(Number(event.target.value))}
              disabled={!videoUrl}
            />

            <div className="speed-control">
              <span>Speed</span>
              <select
                aria-label="Playback speed"
                value={speed}
                onChange={(event) => setSpeed(Number(event.target.value))}
                disabled={!videoUrl}
              >
                {speedPresets.map((value) => (
                  <option key={value} value={value}>
                    {value}x
                  </option>
                ))}
              </select>
            </div>
          </div>

          <section className="timeline-section">
            <div className="timeline-header">
              <div>
                <span className="eyebrow">ARRANGE YOUR CLIPS</span>
                <h2>Timeline</h2>
              </div>

              <span className="timeline-mode">Single-track starter</span>
            </div>

            <div className="timeline-ruler">
              <span>00:00</span>
              <span>00:05</span>
              <span>00:10</span>
              <span>00:15</span>
              <span>00:20</span>
              <span>00:25</span>
            </div>

            <div className="track-row">
              <div className="track-label">
                <strong>V1</strong>
                <small>Video</small>
              </div>

              <div className="track-lane">
                {fileName ? (
                  <div
                    className="clip-block"
                    style={{
                      width: `${Math.max(
                        18,
                        Math.min(100, (duration / 25) * 100 || 30)
                      )}%`,
                    }}
                  >
                    <span className="clip-icon">▰</span>
                    <span className="clip-name">{fileName}</span>
                    <span className="clip-speed">{speed}x</span>
                  </div>
                ) : (
                  <div className="track-placeholder">
                    Import a video to start your timeline
                  </div>
                )}
              </div>
            </div>

            <div className="track-row">
              <div className="track-label audio-label">
                <strong>A1</strong>
                <small>Audio</small>
              </div>

              <div className="track-lane">
                <div className="track-placeholder">
                  Audio track · Coming soon
                </div>
              </div>
            </div>

            <div className="timeline-footer">
              <span>Current speed: {speed}x</span>
              <span>Export includes your current adjustments</span>
            </div>
          </section>
        </section>

        <aside className="right-panel">
          <div className="properties-heading">
            <div>
              <span className="eyebrow">EDIT YOUR CLIP</span>
              <h2>Properties</h2>
            </div>

            <span className="properties-menu">···</span>
          </div>

          <div className="properties-tabs">
            <button
              className={activeTab === "effects" ? "active" : ""}
              onClick={() => setActiveTab("effects")}
            >
              Effects
            </button>

            <button
              className={activeTab === "adjust" ? "active" : ""}
              onClick={() => setActiveTab("adjust")}
            >
              Adjust
            </button>
          </div>

          <section className="speed-panel">
            <div className="speed-heading">
              <div>
                <strong>Playback speed</strong>
                <small>Slow down or speed up your clip</small>
              </div>

              <output>{speed.toFixed(2)}x</output>
            </div>

            <input
              aria-label="Custom playback speed"
              type="range"
              min="0.25"
              max="4"
              step="0.05"
              value={speed}
              disabled={!videoUrl}
              onChange={(event) => setSpeed(Number(event.target.value))}
            />

            <div className="speed-range-labels">
              <span>0.25x</span>
              <span>4.00x</span>
            </div>

            <div className="speed-presets">
              {[0.25, 0.5, 1, 1.5, 2, 4].map((value) => (
                <button
                  key={value}
                  className={speed === value ? "selected" : ""}
                  onClick={() => setSpeed(value)}
                  disabled={!videoUrl}
                >
                  {value}x
                </button>
              ))}
            </div>
          </section>

          <div className="effect-intro">
            <div>
              <strong>
                {activeTab === "effects"
                  ? "Visual effects"
                  : "Image adjustments"}
              </strong>
              <small>Changes update the preview live</small>
            </div>

            <button className="reset-button" onClick={resetEffects}>
              Reset
            </button>
          </div>

          <div className="control-list">
            {visibleControls.map((control) => (
              <div className="control" key={control.key}>
                <div className="control-label">
                  <label htmlFor={control.key}>{control.label}</label>
                  <output>
                    {effects[control.key]}
                    {control.unit}
                  </output>
                </div>

                <input
                  id={control.key}
                  type="range"
                  min={control.min}
                  max={control.max}
                  value={effects[control.key]}
                  disabled={!videoUrl}
                  onChange={(event) =>
                    updateEffect(control.key, Number(event.target.value))
                  }
                />
              </div>
            ))}
          </div>

          <div className="effect-tip">
            <span>✦</span>
            <p>
              <strong>Non-destructive editing</strong>
              <br />
              Your original video file stays unchanged. Export renders your
              adjustments into a new MP4.
            </p>
          </div>

          <button
            className="reset-all-button"
            onClick={() => {
              resetEffects();
              setSpeed(1);
            }}
          >
            Reset all clip settings
          </button>
        </aside>
      </div>

      <input
        ref={fileInputRef}
        className="hidden-input"
        type="file"
        accept="video/*"
        onChange={uploadVideo}
      />

      <ExportPanel
        open={exportOpen}
        fileName={fileName}
        isExporting={exportState.isExporting}
        progress={exportState.progress}
        status={exportState.status}
        error={exportState.error}
        outputUrl={exportState.outputUrl}
        outputName={exportState.outputName}
        onClose={() => setExportOpen(false)}
        onExport={startExport}
        onDownload={exportState.downloadExport}
      />

      <footer className="statusbar">
        <span>
          <strong>SCANTY CUT</strong>
          <span className="status-version">STUDIO PREVIEW</span>
        </span>

        <span className="status-right">
          Browser-based editor · No generator · No paid editing API
        </span>
      </footer>
    </main>
  );
}
