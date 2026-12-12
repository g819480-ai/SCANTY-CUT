
"use client";

import {
  type ChangeEvent,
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

type EditorTab =
  | "media"
  | "audio"
  | "text"
  | "effects"
  | "adjust"
  | "speed"
  | "portrait"
  | "stickers"
  | "overlay"
  | "captions"
  | "filters"
  | "format";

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

type PortraitSettings = {
  brightness: number;
  warmth: number;
  softness: number;
  saturation: number;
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

const initialPortrait: PortraitSettings = {
  brightness: 0,
  warmth: 0,
  softness: 0,
  saturation: 100,
};

const initialTracks: TimelineTrack[] = [
  {
    id: "video-track-1",
    name: "Video 1",
    type: "video",
    clips: [],
  },
  {
    id: "audio-track-1",
    name: "Audio 1",
    type: "audio",
    clips: [],
  },
  {
    id: "overlay-track-1",
    name: "Overlay 1",
    type: "overlay",
    clips: [],
  },
  {
    id: "text-track-1",
    name: "Text 1",
    type: "text",
    clips: [],
  },
];

const speedPresets = [
  0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4,
];

const aspectRatios = [
  { label: "Original", value: "auto" },
  { label: "9:16", value: "9 / 16" },
  { label: "4:5", value: "4 / 5" },
  { label: "3:4", value: "3 / 4" },
  { label: "1:1", value: "1 / 1" },
  { label: "16:9", value: "16 / 9" },
];

const tools: {
  id: EditorTab;
  icon: string;
  label: string;
}[] = [
  { id: "media", icon: "▧", label: "Media" },
  { id: "audio", icon: "♫", label: "Audio" },
  { id: "text", icon: "T", label: "Text" },
  { id: "stickers", icon: "✿", label: "Stickers" },
  { id: "effects", icon: "✧", label: "Effects" },
  { id: "overlay", icon: "▣", label: "Overlay" },
  { id: "captions", icon: "CC", label: "Captions" },
  { id: "filters", icon: "◒", label: "Filters" },
  { id: "adjust", icon: "◐", label: "Adjust" },
  { id: "portrait", icon: "◉", label: "Portrait" },
  { id: "speed", icon: "◷", label: "Speed" },
  { id: "format", icon: "▤", label: "Format" },
];

const effectControls: {
  key: keyof EffectValues;
  label: string;
  min: number;
  max: number;
  unit: string;
  group: "adjust" | "effects";
}[] = [
  {
    key: "brightness",
    label: "Brightness",
    min: 0,
    max: 200,
    unit: "%",
    group: "adjust",
  },
  {
    key: "contrast",
    label: "Contrast",
    min: 0,
    max: 200,
    unit: "%",
    group: "adjust",
  },
  {
    key: "saturation",
    label: "Saturation",
    min: 0,
    max: 200,
    unit: "%",
    group: "adjust",
  },
  {
    key: "blur",
    label: "Blur",
    min: 0,
    max: 12,
    unit: "px",
    group: "effects",
  },
  {
    key: "grayscale",
    label: "Black & white",
    min: 0,
    max: 100,
    unit: "%",
    group: "effects",
  },
  {
    key: "sepia",
    label: "Vintage",
    min: 0,
    max: 100,
    unit: "%",
    group: "effects",
  },
  {
    key: "vignette",
    label: "Vignette",
    min: 0,
    max: 100,
    unit: "%",
    group: "effects",
  },
  {
    key: "grain",
    label: "Film grain",
    min: 0,
    max: 100,
    unit: "%",
    group: "effects",
  },
];

export default function Home() {
  const [videoUrl, setVideoUrl] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");

  const [effects, setEffects] =
    useState<EffectValues>(initialEffects);

  const [portrait, setPortrait] =
    useState<PortraitSettings>(initialPortrait);

  const [aspectRatio, setAspectRatio] = useState("auto");

  const [fitMode, setFitMode] =
    useState<"contain" | "cover">("contain");

  const [activeTab, setActiveTab] =
    useState<EditorTab>("media");

  const [mobilePanelOpen, setMobilePanelOpen] =
    useState(false);

  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [exportOpen, setExportOpen] = useState(false);

  const [tracks, setTracks] =
    useState<TimelineTrack[]>(initialTracks);

  const exportState = useVideoExport();

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed, videoUrl]);

  const filterStyle = useMemo(() => {
    const brightness =
      effects.brightness + portrait.brightness;

    const warmth = portrait.warmth / 100;

    return {
      filter: `
        brightness(${brightness}%)
        contrast(${effects.contrast}%)
        saturate(${effects.saturation * portrait.saturation / 100}%)
        blur(${effects.blur + portrait.softness / 20}px)
        grayscale(${effects.grayscale}%)
        sepia(${Math.max(effects.sepia, warmth * 35)}%)
      `,
      objectFit: fitMode,
    } as React.CSSProperties;
  }, [effects, portrait, fitMode]);

  const visibleControls = effectControls.filter((control) =>
    activeTab === "effects"
      ? control.group === "effects"
      : control.group === "adjust"
  );

  function openTool(tab: EditorTab) {
    if (tab === "media") {
      fileInputRef.current?.click();
      return;
    }

    setActiveTab(tab);
    setMobilePanelOpen(true);
  }

  function uploadVideo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("video/")) {
      alert("Please select a valid video file.");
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
    setPortrait(initialPortrait);
    setAspectRatio("auto");
    setFitMode("contain");

    setTracks(initialTracks);
    setExportOpen(false);

    exportState.clearExport();

    event.target.value = "";
  }

  function addImportedVideoToTimeline(
    videoDuration: number
  ) {
    const clip: TimelineClip = {
      id: crypto.randomUUID(),
      name: fileName,
      type: "video",
      start: 0,
      duration: videoDuration,
      sourceStart: 0,
      color: "#315766",
    };

    setTracks((current) => {
      const videoTrack = current.find(
        (track) => track.type === "video"
      );

      if (!videoTrack) {
        return [
          ...current,
          {
            id: crypto.randomUUID(),
            name: "Video 1",
            type: "video",
            clips: [clip],
          },
        ];
      }

      return current.map((track) =>
        track.id === videoTrack.id
          ? { ...track, clips: [clip] }
          : track
      );
    });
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

  function seek(value: number) {
    const safeTime = Math.max(
      0,
      Math.min(value, duration || value)
    );

    if (videoRef.current) {
      videoRef.current.currentTime = safeTime;
    }

    setCurrentTime(safeTime);
  }

  function updateEffect(
    key: keyof EffectValues,
    value: number
  ) {
    setEffects((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function updatePortrait(
    key: keyof PortraitSettings,
    value: number
  ) {
    setPortrait((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function resetEffects() {
    setEffects(initialEffects);
  }

  function resetPortrait() {
    setPortrait(initialPortrait);
    setAspectRatio("auto");
    setFitMode("contain");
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

  function openExport() {
    if (!videoFile) {
      alert("Import a video before exporting.");
      return;
    }

    exportState.clearExport();
    setExportOpen(true);
    setMobilePanelOpen(false);
  }

  function startExport() {
    if (!videoFile) return;

    void exportState.exportVideo(
      videoFile,
      effects,
      speed,
      portrait
    );
  }

  function panelTitle() {
    const titles: Record<EditorTab, string> = {
      media: "Media",
      audio: "Audio Studio",
      text: "Text Studio",
      effects: "Effects",
      adjust: "Adjustments",
      speed: "Speed",
      portrait: "Portrait Studio",
      stickers: "Stickers",
      overlay: "Overlay",
      captions: "Captions",
      filters: "Filters",
      format: "Canvas format",
    };

    return titles[activeTab];
  }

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
            ＋ Import
          </button>

          <button
            className="button button-primary"
            onClick={openExport}
            disabled={!videoFile || exportState.isExporting}
          >
            Export ↗
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="left-panel">
          <div className="sidebar-section">
            <div className="section-heading">
              <span>WORKSPACE</span>
              <span className="section-count">01</span>
            </div>

            {tools.map((tool) => (
              <button
                key={tool.id}
                className={`sidebar-link ${
                  activeTab === tool.id ? "active" : ""
                }`}
                onClick={() => openTool(tool.id)}
              >
                <span className="nav-icon">{tool.icon}</span>
                {tool.label}
              </button>
            ))}
          </div>

          <div className="sidebar-divider" />

          <div className="media-heading">
            <div>
              <span className="eyebrow">PROJECT ASSETS</span>
              <h2>Media library</h2>
            </div>

            <button
              className="icon-button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Import media"
            >
              +
            </button>
          </div>

          <button
            className="upload-card"
            onClick={() => fileInputRef.current?.click()}
          >
            <span className="upload-symbol">↑</span>
            <strong>Import media</strong>
            <small>Choose a video from your device</small>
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
              <p>Your imported media will appear here.</p>
            </div>
          )}

          <div className="storage-note">
            <span className="note-icon">◈</span>
            <p>
              Your source media stays on your device
              during this editing session.
            </p>
          </div>

          <div className="sidebar-bottom">
            <div className="profile-avatar">S</div>
            <div>
              <strong>SCANTY CUT</strong>
              <small>Video editing studio</small>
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
              <span className="preview-badge">
                LOCAL SESSION
              </span>
            </div>
          </div>

          <div className="preview-stage">
            {videoUrl ? (
              <div
                className="video-frame"
                style={{
                  aspectRatio:
                    aspectRatio === "auto"
                      ? undefined
                      : aspectRatio,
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
                    const actualDuration =
                      event.currentTarget.duration;

                    setDuration(actualDuration);
                    event.currentTarget.playbackRate = speed;

                    if (Number.isFinite(actualDuration)) {
                      addImportedVideoToTimeline(actualDuration);
                    }
                  }}
                  onTimeUpdate={(event) =>
                    setCurrentTime(
                      event.currentTarget.currentTime
                    )
                  }
                />

                {effects.vignette > 0 && (
                  <div
                    className="vignette-overlay"
                    style={{
                      opacity: effects.vignette / 100,
                    }}
                  />
                )}

                {effects.grain > 0 && (
                  <div
                    className="grain-overlay"
                    style={{
                      opacity: effects.grain / 180,
                    }}
                  />
                )}
              </div>
            ) : (
              <div className="preview-empty">
                <div className="preview-empty-icon">▶</div>
                <span className="eyebrow">
                  YOUR CREATIVE SPACE
                </span>
                <h2>Your story starts here.</h2>
                <p>
                  Import a video to begin editing your project.
                </p>

                <button
                  className="button button-primary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  ＋ Import your first video
                </button>

                <div className="supported-formats">
                  Video files from your device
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
              onChange={(event) =>
                seek(Number(event.target.value))
              }
              disabled={!videoUrl}
            />

            <div className="speed-control">
              <span>Speed</span>
              <select
                aria-label="Playback speed"
                value={speed}
                onChange={(event) =>
                  setSpeed(Number(event.target.value))
                }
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

          <Timeline
            tracks={tracks}
            currentTime={currentTime}
            duration={duration}
            onSeek={seek}
            onChange={setTracks}
          />

          <div className="timeline-footer">
            <span>Playback speed: {speed}x</span>
            <span>
              {tracks.reduce(
                (total, track) => total + track.clips.length,
                0
              )}{" "}
              timeline clips
            </span>
          </div>
        </section>

        <aside
          className={`right-panel ${
            mobilePanelOpen ? "mobile-panel-open" : ""
          }`}
        >
          <div className="properties-heading">
            <div>
              <span className="eyebrow">EDIT YOUR PROJECT</span>
              <h2>{panelTitle()}</h2>
            </div>

            <button
              className="mobile-panel-close"
              onClick={() => setMobilePanelOpen(false)}
              aria-label="Close editing panel"
            >
              ×
            </button>

            <span className="properties-menu">···</span>
          </div>

          {activeTab === "portrait" ? (
            <div className="portrait-panel">
              <div className="portrait-intro">
                <span className="portrait-icon">◉</span>
                <div>
                  <strong>Portrait workspace</strong>
                  <small>
                    Format, framing and portrait finishing
                  </small>
                </div>
              </div>

              <div className="portrait-group">
                <strong>Canvas ratio</strong>
                <div className="portrait-ratios">
                  {aspectRatios.map((ratio) => (
                    <button
                      key={ratio.value}
                      type="button"
                      className={
                        aspectRatio === ratio.value
                          ? "selected"
                          : ""
                      }
                      onClick={() =>
                        setAspectRatio(ratio.value)
                      }
                    >
                      {ratio.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="portrait-group">
                <strong>Video framing</strong>
                <div className="properties-tabs">
                  <button
                    className={
                      fitMode === "contain" ? "active" : ""
                    }
                    onClick={() => setFitMode("contain")}
                  >
                    Fit
                  </button>
                  <button
                    className={
                      fitMode === "cover" ? "active" : ""
                    }
                    onClick={() => setFitMode("cover")}
                  >
                    Fill
                  </button>
                </div>
              </div>

              <div className="portrait-group">
                <strong>Portrait finishing</strong>
                <small>
                  These adjustments currently affect the whole
                  video frame, not individual facial features.
                </small>

                {(
                  [
                    {
                      key: "brightness",
                      label: "Portrait brightness",
                      min: -50,
                      max: 50,
                      unit: "",
                    },
                    {
                      key: "warmth",
                      label: "Warmth",
                      min: -100,
                      max: 100,
                      unit: "",
                    },
                    {
                      key: "softness",
                      label: "Soft focus",
                      min: 0,
                      max: 20,
                      unit: "",
                    },
                    {
                      key: "saturation",
                      label: "Color",
                      min: 0,
                      max: 200,
                      unit: "%",
                    },
                  ] as const
                ).map((control) => (
                  <div className="control" key={control.key}>
                    <div className="control-label">
                      <label>{control.label}</label>
                      <output>
                        {portrait[control.key]}
                        {control.unit}
                      </output>
                    </div>

                    <input
                      type="range"
                      min={control.min}
                      max={control.max}
                      value={portrait[control.key]}
                      disabled={!videoUrl}
                      onChange={(event) =>
                        updatePortrait(
                          control.key,
                          Number(event.target.value)
                        )
                      }
                    />
                  </div>
                ))}
              </div>

              <div className="portrait-notice">
                <strong>Advanced portrait tools</strong>
                <p>
                  Face-aware skin retouching, eye enhancement,
                  subject separation and background replacement
                  require dedicated face detection and
                  segmentation processing. They are not
                  simulated by these controls.
                </p>
              </div>

              <button
                className="reset-all-button"
                onClick={resetPortrait}
              >
                Reset portrait settings
              </button>
            </div>
          ) : activeTab === "effects" ||
            activeTab === "adjust" ? (
            <>
              <div className="properties-tabs">
                <button
                  className={
                    activeTab === "effects" ? "active" : ""
                  }
                  onClick={() => setActiveTab("effects")}
                >
                  Effects
                </button>
                <button
                  className={
                    activeTab === "adjust" ? "active" : ""
                  }
                  onClick={() => setActiveTab("adjust")}
                >
                  Adjust
                </button>
              </div>

              <div className="effect-intro">
                <div>
                  <strong>
                    {activeTab === "effects"
                      ? "Visual effects"
                      : "Image adjustments"}
                  </strong>
                  <small>Changes update the preview live</small>
                </div>

                <button
                  className="reset-button"
                  onClick={resetEffects}
                >
                  Reset
                </button>
              </div>

              <div className="control-list">
                {visibleControls.map((control) => (
                  <div
                    className="control"
                    key={control.key}
                  >
                    <div className="control-label">
                      <label htmlFor={control.key}>
                        {control.label}
                      </label>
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
                        updateEffect(
                          control.key,
                          Number(event.target.value)
                        )
                      }
                    />
                  </div>
                ))}
              </div>
            </>
          ) : activeTab === "speed" ? (
            <section className="speed-panel">
              <div className="speed-heading">
                <div>
                  <strong>Playback speed</strong>
                  <small>Adjust your clip speed</small>
                </div>
                <output>{speed.toFixed(2)}x</output>
              </div>

              <input
                type="range"
                min="0.25"
                max="4"
                step="0.05"
                value={speed}
                disabled={!videoUrl}
                onChange={(event) =>
                  setSpeed(Number(event.target.value))
                }
              />

              <div className="speed-range-labels">
                <span>0.25x</span>
                <span>4.00x</span>
              </div>

              <div className="speed-presets">
                {speedPresets.map((value) => (
                  <button
                    key={value}
                    className={
                      speed === value ? "selected" : ""
                    }
                    onClick={() => setSpeed(value)}
                    disabled={!videoUrl}
                  >
                    {value}x
                  </button>
                ))}
              </div>
            </section>
          ) : activeTab === "format" ? (
            <div className="portrait-panel">
              <div className="portrait-group">
                <strong>Canvas ratio</strong>
                <div className="portrait-ratios">
                  {aspectRatios.map((ratio) => (
                    <button
                      key={ratio.value}
                      type="button"
                      className={
                        aspectRatio === ratio.value
                          ? "selected"
                          : ""
                      }
                      onClick={() =>
                        setAspectRatio(ratio.value)
                      }
                    >
                      {ratio.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="portrait-group">
                <strong>Fit or Fill</strong>
                <div className="properties-tabs">
                  <button
                    className={fitMode === "contain" ? "active" : ""}
                    onClick={() => setFitMode("contain")}
                  >
                    Fit
                  </button>
                  <button
                    className={fitMode === "cover" ? "active" : ""}
                    onClick={() => setFitMode("cover")}
                  >
                    Fill
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="effect-tip">
              <span>✦</span>
              <p>
                <strong>{panelTitle()}</strong>
                <br />
                This tool is included in the editor navigation,
                but its editing engine has not been implemented
                yet. We will connect its real functionality
                before presenting it as a working feature.
              </p>
            </div>
          )}

          <div className="effect-tip">
            <span>✦</span>
            <p>
              <strong>Non-destructive editing</strong>
              <br />
              Your original video stays unchanged. Export
              creates a new video file.
            </p>
          </div>

          <button
            className="reset-all-button"
            onClick={() => {
              resetEffects();
              resetPortrait();
              setSpeed(1);
            }}
          >
            Reset project adjustments
          </button>
        </aside>
      </div>

      <nav className="mobile-tool-dock" aria-label="Editing tools">
        {tools.map((tool) => (
          <button
            key={tool.id}
            type="button"
            className={
              activeTab === tool.id && mobilePanelOpen
                ? "active"
                : ""
            }
            onClick={() => openTool(tool.id)}
          >
            <span>{tool.icon}</span>
            <small>{tool.label}</small>
          </button>
        ))}
      </nav>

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
          <span className="status-version">STUDIO</span>
        </span>

        <span className="status-right">
          Browser-based editing · Local media processing
        </span>
      </footer>
    </main>
  );
}
