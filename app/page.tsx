
"use client";

import {
  type ChangeEvent,
  type CSSProperties,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import ExportPanel from "@/components/ExportPanel";
import Timeline, {
  type TimelineClip,
  type TimelineTrack,
} from "@/components/Timeline";
import { useVideoExport } from "@/hooks/useVideoExport";
import "./capcut-mobile.css";

type Tab = "media" | "effects" | "adjust" | "speed" | "format";

type Effects = {
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
  grayscale: number;
  sepia: number;
  vignette: number;
  grain: number;
};

const defaults: Effects = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  blur: 0,
  grayscale: 0,
  sepia: 0,
  vignette: 0,
  grain: 0,
};

const emptyTracks: TimelineTrack[] = [
  { id: "video-track-1", name: "Video", type: "video", clips: [] },
  { id: "audio-track-1", name: "Audio", type: "audio", clips: [] },
  { id: "overlay-track-1", name: "Overlay", type: "overlay", clips: [] },
  { id: "text-track-1", name: "Text", type: "text", clips: [] },
];

const editorTools: { id: Tab; label: string; icon: string }[] = [
  { id: "media", label: "Media", icon: "▧" },
  { id: "effects", label: "Effects", icon: "✧" },
  { id: "adjust", label: "Adjust", icon: "◐" },
  { id: "speed", label: "Speed", icon: "◷" },
  { id: "format", label: "Format", icon: "▣" },
];

const ratios = [
  { label: "Original", value: "auto" },
  { label: "9:16", value: "9 / 16" },
  { label: "4:5", value: "4 / 5" },
  { label: "3:4", value: "3 / 4" },
  { label: "1:1", value: "1 / 1" },
  { label: "16:9", value: "16 / 9" },
];

const controls: {
  key: keyof Effects;
  label: string;
  min: number;
  max: number;
  unit: string;
  tab: "effects" | "adjust";
}[] = [
  { key: "brightness", label: "Brightness", min: 0, max: 200, unit: "%", tab: "adjust" },
  { key: "contrast", label: "Contrast", min: 0, max: 200, unit: "%", tab: "adjust" },
  { key: "saturation", label: "Saturation", min: 0, max: 200, unit: "%", tab: "adjust" },
  { key: "blur", label: "Blur", min: 0, max: 12, unit: "", tab: "effects" },
  { key: "grayscale", label: "Black & white", min: 0, max: 100, unit: "%", tab: "effects" },
  { key: "sepia", label: "Vintage", min: 0, max: 100, unit: "%", tab: "effects" },
  { key: "vignette", label: "Vignette", min: 0, max: 100, unit: "%", tab: "effects" },
  { key: "grain", label: "Film grain", min: 0, max: 100, unit: "%", tab: "effects" },
];

const speeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];

export default function Home() {
  const [videoUrl, setVideoUrl] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [effects, setEffects] = useState<Effects>(defaults);
  const [aspectRatio, setAspectRatio] = useState("auto");
  const [fitMode, setFitMode] = useState<"contain" | "cover">("contain");
  const [activeTab, setActiveTab] = useState<Tab>("media");
  const [panelOpen, setPanelOpen] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [exportOpen, setExportOpen] = useState(false);
  const [tracks, setTracks] = useState<TimelineTrack[]>(emptyTracks);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportState = useVideoExport();

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = speed;
  }, [speed, videoUrl]);

  const filterStyle = useMemo<CSSProperties>(() => ({
    filter: [
      `brightness(${effects.brightness}%)`,
      `contrast(${effects.contrast}%)`,
      `saturate(${effects.saturation}%)`,
      `blur(${effects.blur}px)`,
      `grayscale(${effects.grayscale}%)`,
      `sepia(${effects.sepia}%)`,
    ].join(" "),
    objectFit: fitMode,
  }), [effects, fitMode]);

  function timeLabel(value: number) {
    if (!Number.isFinite(value)) return "00:00";
    const minutes = Math.floor(value / 60).toString().padStart(2, "0");
    const seconds = Math.floor(value % 60).toString().padStart(2, "0");
    return `${minutes}:${seconds}`;
  }

  function importVideo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      alert("Please select a video file.");
      event.target.value = "";
      return;
    }

    if (videoUrl) URL.revokeObjectURL(videoUrl);

    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setVideoFile(file);
    setFileName(file.name);
    setCurrentTime(0);
    setDuration(0);
    setPlaying(false);
    setSpeed(1);
    setEffects(defaults);
    setAspectRatio("auto");
    setFitMode("contain");
    setTracks(emptyTracks);
    setPanelOpen(false);
    exportState.clearExport();
    event.target.value = "";
  }

  function addVideoToTimeline(videoDuration: number) {
    const clip: TimelineClip = {
      id: crypto.randomUUID(),
      name: fileName,
      type: "video",
      start: 0,
      duration: videoDuration,
      sourceStart: 0,
      color: "#42a5f5",
    };

    setTracks((current) =>
      current.map((track) =>
        track.type === "video" ? { ...track, clips: [clip] } : track
      )
    );
  }

  function seek(value: number) {
    const next = Math.max(0, Math.min(value, duration || value));
    if (videoRef.current) videoRef.current.currentTime = next;
    setCurrentTime(next);
  }

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      void video.play().catch(() => setPlaying(false));
    } else {
      video.pause();
    }
  }

  function openTool(tab: Tab) {
    if (tab === "media") {
      setActiveTab("media");
      setPanelOpen(true);
      return;
    }
    setActiveTab(tab);
    setPanelOpen(true);
  }

  function updateEffect(key: keyof Effects, value: number) {
    setEffects((current) => ({ ...current, [key]: value }));
  }

  function startExport() {
    if (!videoFile) return;

    const clips = tracks
      .flatMap((track) => track.clips)
      .filter((clip) => clip.type === "video")
      .map((clip) => ({
        id: clip.id,
        name: clip.name,
        type: "video" as const,
        start: clip.start,
        duration: clip.duration,
        sourceStart: clip.sourceStart,
        color: clip.color,
      }));

    if (!clips.length) {
      alert("Add a video clip to the timeline first.");
      return;
    }

    void exportState.exportVideo(
      videoFile,
      effects,
      speed,
      undefined,
      clips
    );
  }

  const selectedTitle = {
    media: "Media",
    effects: "Effects",
    adjust: "Adjust",
    speed: "Speed",
    format: "Format",
  }[activeTab];

  const visibleControls = controls.filter((control) =>
    activeTab === "effects"
      ? control.tab === "effects"
      : control.tab === "adjust"
  );

  return (
    <main className="sc-editor">
      <header className="sc-topbar">
        <div className="sc-brand">
          <span className="sc-brand-mark">S</span>
          <strong>SCANTY CUT</strong>
        </div>

        <div className="sc-project-title">
          <span>{fileName || "New project"}</span>
          <small>Editing</small>
        </div>

        <div className="sc-top-actions">
          <button
            className="sc-button sc-button-muted"
            onClick={() => fileInputRef.current?.click()}
          >
            Import
          </button>
          <button
            className="sc-button sc-button-accent"
            disabled={!videoFile || exportState.isExporting}
            onClick={() => {
              if (!videoFile) return;
              exportState.clearExport();
              setExportOpen(true);
              setPanelOpen(false);
            }}
          >
            Export
          </button>
        </div>
      </header>

      <div className="sc-workspace">
        <aside className="sc-media-sidebar">
          <div className="sc-sidebar-tabs">
            <button className="selected">Media</button>
            <button onClick={() => openTool("effects")}>Effects</button>
          </div>

          <div className="sc-sidebar-heading">
            <strong>Project media</strong>
            <button
              aria-label="Import media"
              onClick={() => fileInputRef.current?.click()}
            >
              +
            </button>
          </div>

          <button
            className="sc-import-tile"
            onClick={() => fileInputRef.current?.click()}
          >
            <span>＋</span>
            <strong>Import</strong>
            <small>Video files</small>
          </button>

          {videoUrl && (
            <button className="sc-media-item" onClick={() => seek(0)}>
              <video src={videoUrl} muted preload="metadata" />
              <span>{fileName}</span>
            </button>
          )}
        </aside>

        <section className="sc-center-workspace">
          <div className="sc-preview-toolbar">
            <span>Preview</span>
            <div>
              <button
                onClick={() =>
                  setFitMode((mode) => mode === "contain" ? "cover" : "contain")
                }
              >
                {fitMode === "contain" ? "Fit" : "Fill"}
              </button>
              <button onClick={() => setAspectRatio("auto")}>Reset canvas</button>
            </div>
          </div>

          <div className="sc-preview-stage">
            {videoUrl ? (
              <div
                className="sc-video-canvas"
                style={{
                  aspectRatio: aspectRatio === "auto" ? undefined : aspectRatio,
                }}
              >
                <video
                  ref={videoRef}
                  src={videoUrl}
                  style={filterStyle}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onEnded={() => setPlaying(false)}
                  onLoadedMetadata={(event) => {
                    const value = event.currentTarget.duration;
                    setDuration(value);
                    event.currentTarget.playbackRate = speed;
                    if (Number.isFinite(value)) addVideoToTimeline(value);
                  }}
                  onTimeUpdate={(event) =>
                    setCurrentTime(event.currentTarget.currentTime)
                  }
                />
              </div>
            ) : (
              <button
                className="sc-empty-preview"
                onClick={() => fileInputRef.current?.click()}
              >
                <span className="sc-empty-plus">＋</span>
                <strong>Import media to start editing</strong>
                <small>Choose a video from your device</small>
              </button>
            )}
          </div>

          <div className="sc-playback-bar">
            <span>{timeLabel(currentTime)}</span>
            <button onClick={() => seek(0)} disabled={!videoUrl} aria-label="Go to start">|◀</button>
            <button
              className="sc-play-button"
              onClick={togglePlayback}
              disabled={!videoUrl}
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? "Ⅱ" : "▶"}
            </button>
            <button onClick={() => seek(duration)} disabled={!videoUrl} aria-label="Go to end">▶|</button>
            <span>{timeLabel(duration)}</span>
          </div>
        </section>

        <aside className="sc-inspector">
          <div className="sc-inspector-heading">
            <strong>{selectedTitle}</strong>
            <button
              onClick={() => setPanelOpen(false)}
              aria-label="Close panel"
            >
              ×
            </button>
          </div>

          {!panelOpen && (
            <div className="sc-inspector-empty">
              Select a tool to edit your video.
            </div>
          )}

          {panelOpen && activeTab === "media" && (
            <div className="sc-inspector-content">
              <button
                className="sc-large-import"
                onClick={() => fileInputRef.current?.click()}
              >
                ＋ Import media
              </button>
              {videoUrl && <p className="sc-file-name">{fileName}</p>}
            </div>
          )}

          {panelOpen && (activeTab === "effects" || activeTab === "adjust") && (
            <div className="sc-inspector-content">
              {visibleControls.map((control) => (
                <div className="sc-control" key={control.key}>
                  <div>
                    <label htmlFor={`effect-${control.key}`}>
                      {control.label}
                    </label>
                    <output>
                      {effects[control.key]}{control.unit}
                    </output>
                  </div>
                  <input
                    id={`effect-${control.key}`}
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
              <button
                className="sc-reset-button"
                onClick={() => setEffects(defaults)}
              >
                Reset
              </button>
            </div>
          )}

          {panelOpen && activeTab === "speed" && (
            <div className="sc-inspector-content">
              <div className="sc-control">
                <div>
                  <label>Speed</label>
                  <output>{speed}x</output>
                </div>
                <input
                  type="range"
                  min="0.25"
                  max="4"
                  step="0.05"
                  value={speed}
                  disabled={!videoUrl}
                  onChange={(event) => setSpeed(Number(event.target.value))}
                />
              </div>
              <div className="sc-speed-grid">
                {speeds.map((value) => (
                  <button
                    key={value}
                    className={speed === value ? "selected" : ""}
                    disabled={!videoUrl}
                    onClick={() => setSpeed(value)}
                  >
                    {value}x
                  </button>
                ))}
              </div>
            </div>
          )}

          {panelOpen && activeTab === "format" && (
            <div className="sc-inspector-content">
              <strong className="sc-section-label">Canvas ratio</strong>
              <div className="sc-ratio-grid">
                {ratios.map((ratio) => (
                  <button
                    key={ratio.value}
                    className={aspectRatio === ratio.value ? "selected" : ""}
                    onClick={() => setAspectRatio(ratio.value)}
                  >
                    {ratio.label}
                  </button>
                ))}
              </div>

              <strong className="sc-section-label">Video framing</strong>
              <div className="sc-ratio-grid">
                <button
                  className={fitMode === "contain" ? "selected" : ""}
                  onClick={() => setFitMode("contain")}
                >
                  Fit
                </button>
                <button
                  className={fitMode === "cover" ? "selected" : ""}
                  onClick={() => setFitMode("cover")}
                >
                  Fill
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>

      <section className="sc-timeline-workspace">
        <div className="sc-timeline-top">
          <strong>Timeline</strong>
          <span>{tracks.reduce((total, track) => total + track.clips.length, 0)} clips</span>
        </div>

        <div className="sc-timeline-scrubber">
          <span>{timeLabel(currentTime)}</span>
          <input
            type="range"
            min="0"
            max={duration || 0}
            step="0.01"
            value={Math.min(currentTime, duration || 0)}
            disabled={!videoUrl}
            onChange={(event) => seek(Number(event.target.value))}
            aria-label="Timeline position"
          />
          <span>{timeLabel(duration)}</span>
        </div>

        <Timeline
          tracks={tracks}
          currentTime={currentTime}
          duration={duration}
          onSeek={seek}
          onChange={setTracks}
        />
      </section>

      <nav className="sc-mobile-tools" aria-label="Editing tools">
        {editorTools.map((tool) => (
          <button
            key={tool.id}
            className={panelOpen && activeTab === tool.id ? "selected" : ""}
            onClick={() => openTool(tool.id)}
          >
            <span>{tool.icon}</span>
            <small>{tool.label}</small>
          </button>
        ))}
      </nav>

      <input
        ref={fileInputRef}
        className="sc-hidden-input"
        type="file"
        accept="video/*"
        onChange={importVideo}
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
    </main>
  );
}
