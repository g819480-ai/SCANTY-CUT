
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

type Tool =
  | "Edit"
  | "Audio"
  | "Text"
  | "Stickers"
  | "Overlay"
  | "Effects"
  | "Filters"
  | "Captions"
  | "Enhance"
  | "Adjust"
  | "Speed"
  | "Format";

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

const initialTracks: TimelineTrack[] = [
  { id: "video-1", name: "Video", type: "video", clips: [] },
  { id: "audio-1", name: "Audio", type: "audio", clips: [] },
  { id: "overlay-1", name: "Overlay", type: "overlay", clips: [] },
  { id: "text-1", name: "Text", type: "text", clips: [] },
];

const tools: { id: Tool; icon: string }[] = [
  { id: "Edit", icon: "✂" },
  { id: "Audio", icon: "♫" },
  { id: "Text", icon: "T" },
  { id: "Stickers", icon: "☺" },
  { id: "Overlay", icon: "▣" },
  { id: "Effects", icon: "✧" },
  { id: "Filters", icon: "◒" },
  { id: "Captions", icon: "▤" },
  { id: "Enhance", icon: "✦" },
  { id: "Adjust", icon: "◐" },
  { id: "Speed", icon: "◷" },
  { id: "Format", icon: "▢" },
];

const effectControls: {
  key: keyof Effects;
  label: string;
  min: number;
  max: number;
  unit: string;
}[] = [
  { key: "brightness", label: "Brightness", min: 0, max: 200, unit: "%" },
  { key: "contrast", label: "Contrast", min: 0, max: 200, unit: "%" },
  { key: "saturation", label: "Saturation", min: 0, max: 200, unit: "%" },
  { key: "blur", label: "Blur", min: 0, max: 12, unit: "" },
  { key: "grayscale", label: "Black & white", min: 0, max: 100, unit: "%" },
  { key: "sepia", label: "Vintage", min: 0, max: 100, unit: "%" },
  { key: "vignette", label: "Vignette", min: 0, max: 100, unit: "%" },
  { key: "grain", label: "Film grain", min: 0, max: 100, unit: "%" },
];

const ratios = [
  { label: "Original", value: "auto" },
  { label: "9:16", value: "9 / 16" },
  { label: "4:5", value: "4 / 5" },
  { label: "3:4", value: "3 / 4" },
  { label: "1:1", value: "1 / 1" },
  { label: "16:9", value: "16 / 9" },
];

const speedOptions = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];

export default function Home() {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [effects, setEffects] = useState<Effects>(defaults);
  const [speed, setSpeed] = useState(1);
  const [ratio, setRatio] = useState("auto");
  const [fit, setFit] = useState<"contain" | "cover">("contain");
  const [activeTool, setActiveTool] = useState<Tool>("Edit");
  const [panelOpen, setPanelOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [tracks, setTracks] = useState<TimelineTrack[]>(initialTracks);
  const [exportOpen, setExportOpen] = useState(false);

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

  const previewStyle = useMemo<CSSProperties>(() => ({
    filter: [
      `brightness(${effects.brightness}%)`,
      `contrast(${effects.contrast}%)`,
      `saturate(${effects.saturation}%)`,
      `blur(${effects.blur}px)`,
      `grayscale(${effects.grayscale}%)`,
      `sepia(${effects.sepia}%)`,
    ].join(" "),
    objectFit: fit,
  }), [effects, fit]);

  function timeLabel(value: number) {
    if (!Number.isFinite(value)) return "00:00";
    const m = Math.floor(value / 60).toString().padStart(2, "0");
    const s = Math.floor(value % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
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
    setVideoFile(file);
    setVideoUrl(url);
    setFileName(file.name);
    setCurrentTime(0);
    setDuration(0);
    setPlaying(false);
    setSpeed(1);
    setEffects(defaults);
    setRatio("auto");
    setFit("contain");
    setTracks(initialTracks);
    exportState.clearExport();
    event.target.value = "";
  }

  function addVideoToTimeline(value: number) {
    const clip: TimelineClip = {
      id: crypto.randomUUID(),
      name: fileName,
      type: "video",
      start: 0,
      duration: value,
      sourceStart: 0,
      color: "#8ab7f8",
    };

    setTracks((current) =>
      current.map((track) =>
        track.type === "video"
          ? { ...track, clips: [clip] }
          : track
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

  function openTool(tool: Tool) {
    setActiveTool(tool);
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

  const selectedTool = tools.find((tool) => tool.id === activeTool);

  return (
    <main className="sc-editor">
      <header className="sc-topbar">
        <button
          className="sc-back-button"
          onClick={() => {
            if (panelOpen) setPanelOpen(false);
          }}
          aria-label="Back"
        >
          ‹
        </button>

        <div className="sc-brand">
          <strong>SCANTY CUT</strong>
          <span>{fileName || "New project"}</span>
        </div>

        <div className="sc-top-actions">
          <button
            className="sc-top-export"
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

      <section className="sc-preview-area">
        <div className="sc-preview-toolbar">
          <button onClick={() => setFit("contain")}>Fit</button>
          <span>Preview</span>
          <button onClick={() => setRatio("auto")}>Reset</button>
        </div>

        <div className="sc-preview-stage">
          {videoUrl ? (
            <div
              className="sc-video-canvas"
              style={{
                aspectRatio: ratio === "auto" ? undefined : ratio,
              }}
            >
              <video
                ref={videoRef}
                src={videoUrl}
                style={previewStyle}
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
              <span>＋</span>
              <strong>Add a video</strong>
            </button>
          )}
        </div>

        <div className="sc-playback-bar">
          <span>{timeLabel(currentTime)}</span>
          <button
            onClick={() => seek(0)}
            disabled={!videoUrl}
            aria-label="Go to beginning"
          >
            |◀
          </button>
          <button
            className="sc-play-button"
            onClick={togglePlayback}
            disabled={!videoUrl}
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? "Ⅱ" : "▶"}
          </button>
          <button
            onClick={() => seek(duration)}
            disabled={!videoUrl}
            aria-label="Go to end"
          >
            ▶|
          </button>
          <span>{timeLabel(duration)}</span>
        </div>
      </section>

      <section className="sc-timeline-area">
        <div className="sc-timeline-heading">
          <strong>Timeline</strong>
          <div className="sc-timeline-actions">
            <button
              onClick={() => seek(Math.max(0, currentTime - 1))}
              disabled={!videoUrl}
              aria-label="Previous second"
            >
              −
            </button>
            <button
              onClick={() => seek(Math.min(duration, currentTime + 1))}
              disabled={!videoUrl}
              aria-label="Next second"
            >
              +
            </button>
          </div>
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

      <nav className="sc-tool-dock" aria-label="Editing tools">
        {tools.map((tool) => (
          <button
            key={tool.id}
            className={activeTool === tool.id && panelOpen ? "active" : ""}
            onClick={() => openTool(tool.id)}
          >
            <span className="sc-tool-icon">{tool.icon}</span>
            <span className="sc-tool-label">{tool.id}</span>
          </button>
        ))}
      </nav>

      {panelOpen && (
        <section className="sc-tool-panel">
          <header className="sc-tool-panel-heading">
            <strong>{selectedTool?.id}</strong>
            <button
              onClick={() => setPanelOpen(false)}
              aria-label="Close tool panel"
            >
              ×
            </button>
          </header>

          {activeTool === "Edit" && (
            <div className="sc-tool-panel-content">
              <button onClick={() => seek(0)} disabled={!videoUrl}>
                Go to beginning
              </button>
              <button onClick={() => setFit("contain")} disabled={!videoUrl}>
                Fit video
              </button>
              <button onClick={() => setFit("cover")} disabled={!videoUrl}>
                Fill video
              </button>
            </div>
          )}

          {activeTool === "Audio" && (
            <div className="sc-tool-panel-content">
              <p>Audio tracks can be arranged in the timeline.</p>
              <button
                onClick={() => alert("Audio import will be connected with the audio timeline engine in the next implementation step.")}
              >
                Add audio
              </button>
            </div>
          )}

          {activeTool === "Text" && (
            <div className="sc-tool-panel-content">
              <p>Text overlays require the text rendering and export engine.</p>
            </div>
          )}

          {activeTool === "Stickers" && (
            <div className="sc-tool-panel-content">
              <p>Sticker placement and export rendering are not connected yet.</p>
            </div>
          )}

          {activeTool === "Overlay" && (
            <div className="sc-tool-panel-content">
              <p>Overlay media compositing is not connected yet.</p>
            </div>
          )}

          {activeTool === "Effects" && (
            <div className="sc-tool-panel-content">
              {effectControls.slice(3).map((control) => (
                <div className="sc-control" key={control.key}>
                  <label>
                    {control.label}
                    <output>
                      {effects[control.key]}{control.unit}
                    </output>
                  </label>
                  <input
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
          )}

          {activeTool === "Filters" && (
            <div className="sc-tool-panel-content">
              <button
                disabled={!videoUrl}
                onClick={() => setEffects(defaults)}
              >
                Original
              </button>
              <button
                disabled={!videoUrl}
                onClick={() =>
                  setEffects((current) => ({
                    ...current,
                    saturation: 125,
                    contrast: 110,
                  }))
                }
              >
                Vivid
              </button>
              <button
                disabled={!videoUrl}
                onClick={() =>
                  setEffects((current) => ({
                    ...current,
                    sepia: 35,
                    saturation: 80,
                  }))
                }
              >
                Warm
              </button>
              <button
                disabled={!videoUrl}
                onClick={() =>
                  setEffects((current) => ({
                    ...current,
                    grayscale: 100,
                  }))
                }
              >
                B&W
              </button>
            </div>
          )}

          {activeTool === "Captions" && (
            <div className="sc-tool-panel-content">
              <p>Caption generation and subtitle timing are not connected yet.</p>
            </div>
          )}

          {activeTool === "Enhance" && (
            <div className="sc-tool-panel-content">
              <p>Portrait and enhancement processing is not connected yet.</p>
            </div>
          )}

          {activeTool === "Adjust" && (
            <div className="sc-tool-panel-content">
              {effectControls.slice(0, 3).map((control) => (
                <div className="sc-control" key={control.key}>
                  <label>
                    {control.label}
                    <output>
                      {effects[control.key]}{control.unit}
                    </output>
                  </label>
                  <input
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
                onClick={() => setEffects(defaults)}
                className="sc-reset-button"
              >
                Reset adjustments
              </button>
            </div>
          )}

          {activeTool === "Speed" && (
            <div className="sc-tool-panel-content">
              <div className="sc-control">
                <label>
                  Speed
                  <output>{speed}x</output>
                </label>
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
              <div className="sc-speed-options">
                {speedOptions.map((value) => (
                  <button
                    key={value}
                    className={speed === value ? "active" : ""}
                    disabled={!videoUrl}
                    onClick={() => setSpeed(value)}
                  >
                    {value}x
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTool === "Format" && (
            <div className="sc-tool-panel-content">
              <div className="sc-ratio-options">
                {ratios.map((item) => (
                  <button
                    key={item.value}
                    className={ratio === item.value ? "active" : ""}
                    onClick={() => setRatio(item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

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
