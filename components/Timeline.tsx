
"use client";

import { useMemo, useState } from "react";

export type TimelineClip = {
  id: string;
  name: string;
  type: "video" | "audio" | "image" | "text" | "overlay";
  start: number;
  duration: number;
  sourceStart: number;
  color?: string;
};

export type TimelineTrack = {
  id: string;
  name: string;
  type: "video" | "audio" | "overlay" | "text";
  clips: TimelineClip[];
};

type TimelineProps = {
  tracks: TimelineTrack[];
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  onChange: (tracks: TimelineTrack[]) => void;
};

const trackColors: Record<TimelineTrack["type"], string> = {
  video: "#62a9f7",
  audio: "#b18ae9",
  overlay: "#e8a45c",
  text: "#55bda5",
};

export default function Timeline({
  tracks,
  currentTime,
  duration,
  onSeek,
  onChange,
}: TimelineProps) {
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  const timelineDuration = useMemo(() => {
    const ends = tracks.flatMap((track) =>
      track.clips.map((clip) => clip.start + clip.duration)
    );

    return Math.max(duration, ...ends, 10);
  }, [duration, tracks]);

  const selectedClip = tracks
    .flatMap((track) => track.clips)
    .find((clip) => clip.id === selectedClipId);

  const pixelsPerSecond = 70 * zoom;
  const timelineWidth = timelineDuration * pixelsPerSecond;

  function updateClip(
    clipId: string,
    updater: (clip: TimelineClip) => TimelineClip
  ) {
    onChange(
      tracks.map((track) => ({
        ...track,
        clips: track.clips.map((clip) =>
          clip.id === clipId ? updater(clip) : clip
        ),
      }))
    );
  }

  function splitSelectedClip() {
    if (!selectedClip) return;

    const splitAt = currentTime - selectedClip.start;

    if (
      splitAt <= 0.05 ||
      splitAt >= selectedClip.duration - 0.05
    ) {
      return;
    }

    const first: TimelineClip = {
      ...selectedClip,
      duration: splitAt,
    };

    const second: TimelineClip = {
      ...selectedClip,
      id: crypto.randomUUID(),
      name: `${selectedClip.name} (Split)`,
      start: selectedClip.start + splitAt,
      sourceStart: selectedClip.sourceStart + splitAt,
      duration: selectedClip.duration - splitAt,
    };

    onChange(
      tracks.map((track) => ({
        ...track,
        clips: track.clips.flatMap((clip) =>
          clip.id === selectedClip.id ? [first, second] : [clip]
        ),
      }))
    );

    setSelectedClipId(second.id);
  }

  function duplicateSelectedClip() {
    if (!selectedClip) return;

    const duplicate: TimelineClip = {
      ...selectedClip,
      id: crypto.randomUUID(),
      name: `${selectedClip.name} (Copy)`,
      start: selectedClip.start + selectedClip.duration,
    };

    onChange(
      tracks.map((track) => ({
        ...track,
        clips: track.clips.map((clip) => clip.id === selectedClip.id
          ? clip
          : clip),
      })).map((track) =>
        track.clips.some((clip) => clip.id === selectedClip.id)
          ? {
              ...track,
              clips: [...track.clips, duplicate].sort(
                (a, b) => a.start - b.start
              ),
            }
          : track
      )
    );

    setSelectedClipId(duplicate.id);
  }

  function deleteSelectedClip() {
    if (!selectedClip) return;

    onChange(
      tracks.map((track) => ({
        ...track,
        clips: track.clips.filter((clip) => clip.id !== selectedClip.id),
      }))
    );

    setSelectedClipId(null);
  }

  function addTrack(type: TimelineTrack["type"]) {
    const count = tracks.filter((track) => track.type === type).length;

    const names: Record<TimelineTrack["type"], string> = {
      video: "Video",
      audio: "Audio",
      overlay: "Overlay",
      text: "Text",
    };

    onChange([
      ...tracks,
      {
        id: crypto.randomUUID(),
        name: `${names[type]} ${count + 1}`,
        type,
        clips: [],
      },
    ]);
  }

  function removeTrack(trackId: string) {
    const track = tracks.find((item) => item.id === trackId);
    if (!track || track.clips.length > 0) return;

    onChange(tracks.filter((item) => item.id !== trackId));
  }

  function moveClip(
    clipId: string,
    targetTrackId: string,
    targetTime: number
  ) {
    let movingClip: TimelineClip | undefined;

    const withoutClip = tracks.map((track) => ({
      ...track,
      clips: track.clips.filter((clip) => {
        if (clip.id === clipId) {
          movingClip = clip;
          return false;
        }
        return true;
      }),
    }));

    if (!movingClip) return;

    const destination = withoutClip.find(
      (track) => track.id === targetTrackId
    );

    if (!destination) return;

    const moved = {
      ...movingClip,
      start: Math.max(0, targetTime),
    };

    onChange(
      withoutClip.map((track) =>
        track.id === targetTrackId
          ? {
              ...track,
              clips: [...track.clips, moved].sort(
                (a, b) => a.start - b.start
              ),
            }
          : track
      )
    );

    setSelectedClipId(clipId);
  }

  function formatTime(value: number) {
    const safe = Math.max(0, value);
    const minutes = Math.floor(safe / 60).toString().padStart(2, "0");
    const seconds = Math.floor(safe % 60).toString().padStart(2, "0");
    const frames = Math.floor((safe % 1) * 30).toString().padStart(2, "0");

    return `${minutes}:${seconds}.${frames}`;
  }

  const clipCount = tracks.reduce(
    (total, track) => total + track.clips.length,
    0
  );

  return (
    <section className="sc-timeline">
      <style jsx>{`
        .sc-timeline {
          width: 100%;
          margin-top: 12px;
          padding: 12px;
          color: #202127;
          background: #fff;
          border: 1px solid #e7e7eb;
          border-radius: 12px;
          font-family: inherit;
          min-width: 0;
        }

        .sc-timeline button {
          font: inherit;
          cursor: pointer;
        }

        .sc-timeline button:disabled {
          opacity: .38;
          cursor: not-allowed;
        }

        .timeline-head,
        .timeline-actions,
        .timeline-tools,
        .timeline-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
        }

        .timeline-head {
          margin-bottom: 12px;
        }

        .timeline-title {
          font-size: 14px;
          font-weight: 750;
        }

        .timeline-subtitle {
          color: #92929b;
          font-size: 11px;
          margin-top: 3px;
        }

        .timeline-actions button,
        .timeline-tools button,
        .track-add button {
          border: 1px solid #e6e6eb;
          color: #34343c;
          background: #fff;
          border-radius: 7px;
          padding: 7px 10px;
          font-size: 11px;
          font-weight: 650;
        }

        .timeline-actions button.primary {
          color: #fff;
          background: #675cff;
          border-color: #675cff;
        }

        .timeline-tools {
          justify-content: flex-start;
          padding: 9px 0;
          border-top: 1px solid #f0f0f2;
          border-bottom: 1px solid #f0f0f2;
          margin-bottom: 10px;
        }

        .selected-editor {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 12px;
          padding: 11px;
          margin-bottom: 10px;
          border: 1px solid #e9e7ff;
          background: #f8f7ff;
          border-radius: 9px;
          font-size: 11px;
        }

        .selected-name {
          width: 100%;
          font-weight: 750;
          overflow-wrap: anywhere;
        }

        .selected-editor label {
          display: flex;
          flex-direction: column;
          gap: 5px;
          color: #777782;
        }

        .selected-editor input {
          width: 88px;
          padding: 7px;
          border: 1px solid #dedee5;
          border-radius: 6px;
          color: #292933;
          background: white;
          font-size: 12px;
        }

        .timeline-scroll {
          overflow-x: auto;
          overflow-y: hidden;
          border: 1px solid #e9e9ed;
          border-radius: 8px;
          background: #fff;
          -webkit-overflow-scrolling: touch;
          touch-action: pan-x pan-y;
        }

        .timeline-inner {
          position: relative;
          min-width: 100%;
        }

        .ruler {
          height: 34px;
          margin-left: 94px;
          position: relative;
          border-bottom: 1px solid #ececf0;
          background: #fafafd;
        }

        .ruler-mark {
          position: absolute;
          top: 0;
          height: 34px;
          width: 1px;
          padding: 0;
          border: 0;
          border-left: 1px solid #dedee5;
          background: transparent;
        }

        .ruler-mark span {
          position: absolute;
          top: 9px;
          left: 5px;
          white-space: nowrap;
          color: #898994;
          font-size: 9px;
        }

        .playhead {
          position: absolute;
          top: 34px;
          bottom: 0;
          width: 2px;
          background: #ff5268;
          z-index: 8;
          pointer-events: none;
        }

        .track-row {
          display: flex;
          min-height: 66px;
          position: relative;
          border-bottom: 1px solid #eeeeF1;
        }

        .track-label {
          position: sticky;
          left: 0;
          z-index: 6;
          width: 94px;
          min-width: 94px;
          padding: 8px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 4px;
          background: #fafafd;
          border-right: 1px solid #e9e9ed;
          color: #51515c;
          font-size: 10px;
          font-weight: 700;
        }

        .track-remove {
          border: 0;
          background: transparent;
          color: #a1a1aa;
          font-size: 15px;
          padding: 2px;
        }

        .track-content {
          position: relative;
          min-height: 66px;
          background-image: linear-gradient(
            to right,
            #ededf1 1px,
            transparent 1px
          );
        }

        .timeline-clip {
          position: absolute;
          top: 9px;
          height: 47px;
          border-radius: 6px;
          padding: 5px 8px;
          text-align: left;
          color: #20232a;
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
          font-size: 10px;
          border: 1px solid rgba(0,0,0,.09);
        }

        .timeline-clip.selected {
          outline: 2px solid #675cff;
          outline-offset: 1px;
          z-index: 4;
        }

        .timeline-clip strong {
          display: block;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .timeline-clip small {
          display: block;
          opacity: .7;
          margin-top: 3px;
        }

        .track-add {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
          padding-top: 10px;
        }

        .timeline-footer {
          margin-top: 10px;
          color: #898994;
          font-size: 10px;
        }

        @media (max-width: 520px) {
          .sc-timeline {
            padding: 9px;
          }

          .timeline-head {
            align-items: flex-start;
          }

          .timeline-actions {
            width: 100%;
          }

          .timeline-actions button {
            flex: 1;
          }

          .selected-editor {
            gap: 8px;
          }

          .selected-editor label {
            flex: 1;
            min-width: 76px;
          }

          .selected-editor input {
            width: 100%;
            min-width: 0;
          }
        }
      `}</style>

      <div className="timeline-head">
        <div>
          <div className="timeline-title">Timeline</div>
          <div className="timeline-subtitle">
            {clipCount} clips · {tracks.length} tracks
          </div>
        </div>

        <div className="timeline-actions">
          <button
            className="primary"
            onClick={splitSelectedClip}
            disabled={!selectedClip}
          >
            Split
          </button>
          <button
            onClick={duplicateSelectedClip}
            disabled={!selectedClip}
          >
            Duplicate
          </button>
          <button
            onClick={deleteSelectedClip}
            disabled={!selectedClip}
          >
            Delete
          </button>
        </div>
      </div>

      <div className="timeline-tools">
        <button
          onClick={() => setZoom((value) => Math.max(0.4, value / 1.25))}
          aria-label="Zoom out"
        >
          −
        </button>
        <button
          onClick={() => setZoom((value) => Math.min(4, value * 1.25))}
          aria-label="Zoom in"
        >
          +
        </button>
        <span className="timeline-subtitle">
          Timeline zoom
        </span>
      </div>

      {selectedClip && (
        <div className="selected-editor">
          <div className="selected-name">{selectedClip.name}</div>

          <label>
            Timeline start
            <input
              type="number"
              min="0"
              step="0.05"
              value={selectedClip.start.toFixed(2)}
              onChange={(event) =>
                updateClip(selectedClip.id, (clip) => ({
                  ...clip,
                  start: Math.max(0, Number(event.target.value) || 0),
                }))
              }
            />
          </label>

          <label>
            Source in
            <input
              type="number"
              min="0"
              step="0.05"
              value={selectedClip.sourceStart.toFixed(2)}
              onChange={(event) =>
                updateClip(selectedClip.id, (clip) => ({
                  ...clip,
                  sourceStart: Math.max(
                    0,
                    Number(event.target.value) || 0
                  ),
                }))
              }
            />
          </label>

          <label>
            Duration
            <input
              type="number"
              min="0.1"
              step="0.05"
              value={selectedClip.duration.toFixed(2)}
              onChange={(event) =>
                updateClip(selectedClip.id, (clip) => ({
                  ...clip,
                  duration: Math.max(
                    0.1,
                    Number(event.target.value) || 0.1
                  ),
                }))
              }
            />
          </label>
        </div>
      )}

      <div className="timeline-scroll">
        <div
          className="timeline-inner"
          style={{
            width: Math.max(500, timelineWidth + 94),
          }}
        >
          <div className="ruler">
            {Array.from(
              { length: Math.ceil(timelineDuration) + 1 },
              (_, second) => (
                <button
                  key={second}
                  className="ruler-mark"
                  style={{ left: second * pixelsPerSecond }}
                  onClick={() => onSeek(second)}
                  aria-label={`Seek to ${second} seconds`}
                >
                  <span>{formatTime(second)}</span>
                </button>
              )
            )}
          </div>

          <div
            className="playhead"
            style={{
              left: 94 + currentTime * pixelsPerSecond,
            }}
          />

          {tracks.map((track) => (
            <div
              key={track.id}
              className="track-row"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();

                const clipId = event.dataTransfer.getData("text/plain");
                const bounds = event.currentTarget.getBoundingClientRect();

                const targetTime = Math.max(
                  0,
                  (event.clientX - bounds.left) / pixelsPerSecond
                );

                moveClip(clipId, track.id, targetTime);
              }}
            >
              <div className="track-label">
                <span>{track.name}</span>
                {track.clips.length === 0 && (
                  <button
                    className="track-remove"
                    onClick={() => removeTrack(track.id)}
                    aria-label={`Remove ${track.name} track`}
                  >
                    ×
                  </button>
                )}
              </div>

              <div
                className="track-content"
                style={{
                  width: timelineWidth,
                  backgroundSize: `${pixelsPerSecond}px 100%`,
                }}
              >
                {track.clips.map((clip) => (
                  <button
                    key={clip.id}
                    className={`timeline-clip ${
                      selectedClipId === clip.id ? "selected" : ""
                    }`}
                    draggable
                    onDragStart={(event) =>
                      event.dataTransfer.setData("text/plain", clip.id)
                    }
                    onClick={() => {
                      setSelectedClipId(clip.id);
                      onSeek(clip.start);
                    }}
                    style={{
                      left: clip.start * pixelsPerSecond,
                      width: Math.max(
                        24,
                        clip.duration * pixelsPerSecond - 3
                      ),
                      background: clip.color || trackColors[track.type],
                    }}
                    title={`${clip.name} · ${clip.duration.toFixed(2)} seconds`}
                  >
                    <strong>{clip.name}</strong>
                    <small>{clip.duration.toFixed(1)}s</small>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="track-add">
        <button onClick={() => addTrack("video")}>＋ Video track</button>
        <button onClick={() => addTrack("audio")}>＋ Audio track</button>
        <button onClick={() => addTrack("overlay")}>＋ Overlay track</button>
        <button onClick={() => addTrack("text")}>＋ Text track</button>
      </div>

      <div className="timeline-footer">
        <span>Position: {formatTime(currentTime)}</span>
        <span>Drag clips to move them</span>
      </div>
    </section>
  );
}
