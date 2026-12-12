"use client";

import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";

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
  brightness: 100, contrast: 100, saturation: 100,
  blur: 0, grayscale: 0, sepia: 0, vignette: 0, grain: 0
};

const effectControls: { key: keyof EffectValues; label: string; min: number; max: number; unit: string }[] = [
  { key: "brightness", label: "Brightness", min: 0, max: 200, unit: "%" },
  { key: "contrast", label: "Contrast", min: 0, max: 200, unit: "%" },
  { key: "saturation", label: "Saturation", min: 0, max: 200, unit: "%" },
  { key: "blur", label: "Blur", min: 0, max: 12, unit: "px" },
  { key: "grayscale", label: "Black & white", min: 0, max: 100, unit: "%" },
  { key: "sepia", label: "Vintage / sepia", min: 0, max: 100, unit: "%" },
  { key: "vignette", label: "Vignette", min: 0, max: 100, unit: "%" },
  { key: "grain", label: "Film grain", min: 0, max: 100, unit: "%" }
];

export default function Home() {
  const [videoUrl, setVideoUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [effects, setEffects] = useState<EffectValues>(initialEffects);
  const [activeTab, setActiveTab] = useState<"effects" | "adjust">("effects");
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl); }, [videoUrl]);

  const filterStyle = useMemo(() => ({
    filter: `brightness(${effects.brightness}%) contrast(${effects.contrast}%) saturate(${effects.saturation}%) blur(${effects.blur}px) grayscale(${effects.grayscale}%) sepia(${effects.sepia}%)`
  }), [effects]);

  function uploadVideo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      alert("Please choose a video file.");
      return;
    }
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(URL.createObjectURL(file));
    setFileName(file.name);
    setCurrentTime(0);
    setDuration(0);
    setPlaying(false);
  }

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
  }

  function updateEffect(key: keyof EffectValues, value: number) {
    setEffects(current => ({ ...current, [key]: value }));
  }

  function seek(value: number) {
    if (videoRef.current) videoRef.current.currentTime = value;
    setCurrentTime(value);
  }

  function resetEffects() { setEffects(initialEffects); }

  const formatTime = (time: number) => {
    if (!Number.isFinite(time)) return "00:00";
    const m = Math.floor(time / 60).toString().padStart(2, "0");
    const s = Math.floor(time % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">S</span><span>SCANTY <b>CUT</b></span></a>
        <div className="top-actions">
          <span className="save-state"><i /> Local project</span>
          <button className="button button-muted" onClick={() => fileInputRef.current?.click()}>＋ Import media</button>
          <button className="button button-primary" onClick={() => alert("Export is planned for the next development stage. Your current effect settings are preview-only.")}>Export video ↗</button>
        </div>
      </header>

      <section className="workspace">
        <aside className="left-panel">
          <div className="panel-heading"><div><span className="eyebrow">YOUR WORKSPACE</span><h2>Media</h2></div><button className="icon-button" onClick={() => fileInputRef.current?.click()}>＋</button></div>
          <button className="upload-card" onClick={() => fileInputRef.current?.click()}>
            <span className="upload-icon">↑</span><strong>Import video</strong><small>Choose a file from your device</small>
          </button>
          {fileName ? <div className="media-item"><div className="media-thumb">▶</div><div className="media-info"><strong>{fileName}</strong><small>Video · local file</small></div></div> : <div className="empty-media">Your imported clips will appear here.</div>}
          <div className="panel-note">Your media stays in this browser session. Nothing is uploaded to a third-party editing service.</div>
        </aside>

        <section className="center-panel">
          <div className="preview-heading"><div><span className="eyebrow">PREVIEW MONITOR</span><h2>{fileName || "Untitled project"}</h2></div><span className="resolution-pill">VIDEO PREVIEW</span></div>
          <div className="preview-stage">
            {videoUrl ? <>
              <div className="video-frame">
                <video ref={videoRef} src={videoUrl} style={filterStyle} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onLoadedMetadata={e => setDuration(e.currentTarget.duration)} onTimeUpdate={e => setCurrentTime(e.currentTarget.currentTime)} />
                {effects.vignette > 0 && <div className="vignette-overlay" style={{ opacity: effects.vignette / 100 }} />}
                {effects.grain > 0 && <div className="grain-overlay" style={{ opacity: effects.grain / 180 }} />}
              </div>
            </> : <div className="preview-empty"><div className="preview-symbol">▶</div><h3>Your story starts here</h3><p>Import a video to begin editing.</p><button className="button button-primary" onClick={() => fileInputRef.current?.click()}>Import video</button></div>}
          </div>
          <div className="transport">
            <button className="play-button" onClick={togglePlayback} disabled={!videoUrl}>{playing ? "Ⅱ" : "▶"}</button>
            <span className="timecode">{formatTime(currentTime)} <span>/</span> {formatTime(duration)}</span>
            <input aria-label="Video position" className="scrub" type="range" min="0" max={duration || 0} step="0.01" value={Math.min(currentTime, duration || 0)} onChange={e => seek(Number(e.target.value))} disabled={!videoUrl} />
            <button className="small-control" onClick={() => seek(0)} disabled={!videoUrl}>↤</button>
          </div>
          <div className="timeline-section">
            <div className="timeline-heading"><div><span className="eyebrow">EDITING TIMELINE</span><h3>Timeline</h3></div><span className="timeline-hint">Starter timeline · one video track</span></div>
            <div className="timeline-ruler"><span>00:00</span><span>00:05</span><span>00:10</span><span>00:15</span><span>00:20</span></div>
            <div className="track-row"><span className="track-label">V1</span><div className="track-lane">{fileName ? <div className="clip-block" style={{ width: `${Math.max(18, Math.min(100, duration / 20 * 100 || 30))}%` }}><span>▰</span>{fileName}</div> : <div className="track-placeholder">Import a video to add it to the timeline</div>}</div></div>
            <div className="track-row audio-row"><span className="track-label">A1</span><div className="track-lane"><div className="track-placeholder">Audio track — coming next</div></div></div>
          </div>
        </section>

        <aside className="right-panel">
          <div className="panel-heading"><div><span className="eyebrow">CLIP CONTROLS</span><h2>Properties</h2></div></div>
          <div className="tabs"><button className={activeTab === "effects" ? "active" : ""} onClick={() => setActiveTab("effects")}>Effects</button><button className={activeTab === "adjust" ? "active" : ""} onClick={() => setActiveTab("adjust")}>Adjust</button></div>
          <div className="effect-intro"><div><strong>{activeTab === "effects" ? "Visual effects" : "Image adjustments"}</strong><small>Changes update the preview live</small></div><button className="reset-button" onClick={resetEffects}>Reset all</button></div>
          <div className="control-list">
            {(activeTab === "effects" ? effectControls.filter(c => ["blur", "grayscale", "sepia", "vignette", "grain"].includes(c.key)) : effectControls.filter(c => ["brightness", "contrast", "saturation"].includes(c.key))).map(control => (
              <div className="control" key={control.key}>
                <div className="control-label"><label htmlFor={control.key}>{control.label}</label><output>{effects[control.key]}{control.unit}</output></div>
                <input id={control.key} type="range" min={control.min} max={control.max} value={effects[control.key]} onChange={e => updateEffect(control.key, Number(e.target.value))} />
              </div>
            ))}
          </div>
          <div className="effect-tip"><span>✦</span><p><strong>Non-destructive editing</strong><br/>Your original video file is not changed by these preview adjustments.</p></div>
        </aside>
      </section>
      <input ref={fileInputRef} className="hidden-input" type="file" accept="video/*" onChange={uploadVideo} />
      <footer className="statusbar"><span>SCANTY CUT <b>EARLY PREVIEW</b></span><span>Browser-based workspace · No generator · No paid editing API</span></footer>
    </main>
  );
}
