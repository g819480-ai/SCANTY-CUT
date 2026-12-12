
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

type EditorTab = "media" | "effects" | "adjust" | "speed" | "format";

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

const initialTracks: TimelineTrack[] = [
  { id: "video-track-1", name: "Video", type: "video", clips: [] },
  { id: "audio-track-1", name: "Audio", type: "audio", clips: [] },
  { id: "overlay-track-1", name: "Overlay", type: "overlay", clips: [] },
  { id: "text-track-1", name: "Text", type: "text", clips: [] },
];

const tools: {
  id: EditorTab;
  icon: string;
  label: string;
}[] = [
  { id: "media", icon: "▧", label: "Media" },
  { id: "effects", icon: "✧", label: "Effects" },
  { id: "adjust", icon: "◐", label: "Adjust" },
  { id: "speed", icon: "◷", label: "Speed" },
  { id: "format", icon: "▣", label: "Format" },
];

const ratios = [
  { label: "Original", value: "auto" },
  { label: "9:16", value: "9 / 16" },
  { label: "4:5", value: "4 / 5" },
  { label: "3:4", value: "3 / 4" },
  { label: "1:1", value: "1 / 1" },
  { label: "16:9", value: "16 / 9" },
];

const effectControls: {
  key: keyof EffectValues;
  label: string;
  min: number;
  max: number;
  unit: string;
  group: "effects" | "adjust";
}[] = [
  { key: "brightness", label: "Brightness", min: 0, max: 200, unit: "%", group: "adjust" },
  { key: "contrast", label: "Contrast", min: 0, max: 200, unit: "%", group: "adjust" },
  { key: "saturation", label: "Saturation", min: 0, max: 200, unit: "%", group: "adjust" },
  { key: "blur", label: "Blur", min: 0, max: 12, unit: "", group: "effects" },
  { key: "grayscale", label: "Black & white", min: 0, max: 100, unit: "%", group: "effects" },
  { key: "sepia", label: "Vintage", min: 0, max: 100, unit: "%", group: "effects" },
  { key: "vignette", label: "Vignette", min: 0, max: 100, unit: "%", group: "effects" },
  { key: "grain", label: "Film grain", min: 0, max: 100, unit: "%", group: "effects" },
];

const speedPresets = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];

export default function Home() {
  const [videoUrl, setVideoUrl] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [effects, setEffects] = useState<EffectValues>(initialEffects);
  const [aspectRatio, setAspectRatio] = useState("auto");
  const [fitMode, setFitMode] = useState<"contain" | "cover">("contain");
  const [activeTab, setActiveTab] = useState<EditorTab>("media");
  const [panelOpen, setPanelOpen] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [exportOpen, setExportOpen] = useState(false);
  const [tracks, setTracks] = useState<TimelineTrack[]>(initialTracks);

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

  function formatTime(value: number) {
    if (!Number.isFinite(value)) return "00:00";
    const minutes = Math.floor(value / 60).toString().padStart(2, "0");
    const seconds = Math.floor(value % 60).toString().padStart(2, "0");
    return `${minutes}:${seconds}`;
  }

  function uploadVideo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      alert("Please choose a video file.");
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
    setEffects(initialEffects);
    setAspectRatio("auto");
    setFitMode("contain");
    setTracks(initialTracks);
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
      color: "#5b8eaa",
    };

    setTracks((current) =>
      current.map((track) =>
        track.type === "video"
          ? { ...track, clips: [clip] }
          : track
      )
    );
  }

  function openTool(tab: EditorTab) {
    if (tab === "media") {
      fileInputRef.current?.click();
      return;
    }
    setActiveTab(tab);
    setPanelOpen(true);
  }

  function seek(value: number) {
    const safe = Math.max(0, Math.min(value, duration || value));
    if (videoRef.current) videoRef.current.currentTime = safe;
    setCurrentTime(safe);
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

  function updateEffect(key: keyof EffectValues, value: number) {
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

  const title = {
    media: "Media",
    effects: "Effects",
    adjust: "Adjust",
    speed: "Speed",
    format: "Format",
  }[activeTab];

  const visibleControls = effectControls.filter((control) =>
    activeTab === "effects"
      ? control.group === "effects"
      : control.group === "adjust"
  );

  return (
    <main className="app-shell capcut-editor">
      <header className="topbar capcut-topbar">
        <button
          className="editor-back"
          onClick={() => setPanelOpen(false)}
          aria-label="Close panel"
        >
          ‹
        </button>

        <div className="capcut-project-name">
          <strong>{fileName || "New project"}</strong>
          <small>SCANTY CUT</small>
        </div>

        <div className="top-actions">
          <button
            className="button button-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            Import
          </button>
          <button
            className="button button-primary"
            onClick={() => {
              if (!videoFile) {
                alert("Import a video before exporting.");
                return;
              }
              exportState.clearExport();
              setExportOpen(true);
              setPanelOpen(false);
            }}
            disabled={!videoFile || exportState.isExporting}
          >
            Export
          </button>
        </div>
      </header>

      <section className="capcut-preview-area">
        <div className="capcut-preview-toolbar">
          <span>Preview</span>
          <button onClick={() => setFitMode(fitMode === "contain" ? "cover" : "contain")}>
            {fitMode === "contain" ? "Fit" : "Fill"}
          </button>
        </div>

        <div className="preview-stage capcut-preview-stage">
          {videoUrl ? (
            <div
              className="video-frame capcut-video-frame"
              style={{
                aspectRatio: aspectRatio === "auto" ? undefined : aspectRatio,
                maxHeight: "100%",
                margin: "auto",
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
                onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
              />
            </div>
          ) : (
            <div className="preview-empty capcut-empty">
              <div className="preview-empty-icon">＋</div>
              <h2>Start your edit</h2>
              <p>Import a video to begin creating.</p>
              <button
                className="button button-primary"
                onClick={() => fileInputRef.current?.click()}
              >
                Import video
              </button>
            </div>
          )}
        </div>

        <div className="capcut-playback">
          <span>{formatTime(currentTime)}</span>
          <button onClick={() => seek(0)} disabled={!videoUrl} aria-label="Go to start">↤</button>
          <button
            className="capcut-play-button"
            onClick={togglePlayback}
            disabled={!videoUrl}
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? "Ⅱ" : "▶"}
          </button>
          <button onClick={() => seek(duration)} disabled={!videoUrl} aria-label="Go to end">↦</button>
          <span>{formatTime(duration)}</span>
        </div>
      </section>

      <section className="capcut-timeline-area">
        <div className="capcut-timeline-heading">
          <strong>Timeline</strong>
          <span>{tracks.reduce((total, track) => total + track.clips.length, 0)} clips</span>
        </div>

        <div className="capcut-scrubber">
          <input
            type="range"
            min="0"
            max={duration || 0}
            step="0.01"
            value={Math.min(currentTime, duration || 0)}
            onChange={(event) => seek(Number(event.target.value))}
            disabled={!videoUrl}
            aria-label="Timeline position"
          />
        </div>

        <Timeline
          tracks={tracks}
          currentTime={currentTime}
          duration={duration}
          onSeek={seek}
          onChange={setTracks}
        />
      </section>

      <section className="capcut-tool-area">
        {panelOpen && (
          <div className="capcut-edit-panel">
            <div className="capcut-panel-heading">
              <strong>{title}</strong>
              <button onClick={() => setPanelOpen(false)} aria-label="Close editing panel">×</button>
            </div>

            {activeTab === "effects" || activeTab === "adjust" ? (
              <div className="capcut-controls">
                {visibleControls.map((control) => (
                  <div className="control" key={control.key}>
                    <div className="control-label">
                      <label htmlFor={`control-${control.key}`}>{control.label}</label>
                      <output>{effects[control.key]}{control.unit}</output>
                    </div>
                    <input
                      id={`control-${control.key}`}
                      type="range"
                      min={control.min}
                      max={control.max}
                      value={effects[control.key]}
                      disabled={!videoUrl}
                      onChange={(event) => updateEffect(control.key, Number(event.target.value))}
                    />
                  </div>
                ))}
                <button
                  className="reset-all-button"
                  onClick={() => setEffects(initialEffects)}
                >
                  Reset
                </button>
              </div>
            ) : null}

            {activeTab === "speed" && (
              <div className="capcut-speed-panel">
                <div className="control-label">
                  <strong>Playback speed</strong>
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
                <div className="capcut-speed-presets">
                  {speedPresets.map((value) => (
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
              </div>
            )}

            {activeTab === "format" && (
              <div className="capcut-format-panel">
                <strong>Canvas ratio</strong>
                <div className="capcut-ratio-list">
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
                <strong>Video framing</strong>
                <div className="capcut-ratio-list">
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
          </div>
        )}

        <nav className="mobile-tool-dock capcut-tool-dock" aria-label="Editing tools">
          {tools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              className={panelOpen && activeTab === tool.id ? "active" : ""}
              onClick={() => openTool(tool.id)}
            >
              <span>{tool.icon}</span>
              <small>{tool.label}</small>
            </button>
          ))}
        </nav>
      </section>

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
    </main>
  );
}
