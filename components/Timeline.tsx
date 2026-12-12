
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
    const clipEnd = tracks.flatMap((track) =>
      track.clips.map((clip) => clip.start + clip.duration)
    );

    return Math.max(
      duration,
      ...clipEnd,
      10
    );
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

    const firstDuration = splitAt;
    const secondDuration = selectedClip.duration - splitAt;

    const firstClip: TimelineClip = {
      ...selectedClip,
      duration: firstDuration,
    };

    const secondClip: TimelineClip = {
      ...selectedClip,
      id: crypto.randomUUID(),
      start: selectedClip.start + firstDuration,
      sourceStart: selectedClip.sourceStart + firstDuration,
      duration: secondDuration,
      name: `${selectedClip.name} (Split)`,
    };

    onChange(
      tracks.map((track) => ({
        ...track,
        clips: track.clips.flatMap((clip) =>
          clip.id === selectedClip.id
            ? [firstClip, secondClip]
            : [clip]
        ),
      }))
    );

    setSelectedClipId(secondClip.id);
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
      })).map((track) => {
        if (!track.clips.some((clip) => clip.id === selectedClip.id)) {
          return track;
        }

        return {
          ...track,
          clips: [...track.clips, duplicate].sort(
            (a, b) => a.start - b.start
          ),
        };
      })
    );

    setSelectedClipId(duplicate.id);
  }

  function deleteSelectedClip() {
    if (!selectedClip) return;

    onChange(
      tracks.map((track) => ({
        ...track,
        clips: track.clips.filter(
          (clip) => clip.id !== selectedClip.id
        ),
      }))
    );

    setSelectedClipId(null);
  }

  function addTrack(type: TimelineTrack["type"]) {
    const count = tracks.filter(
      (track) => track.type === type
    ).length;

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
  }

  function formatTime(time: number) {
    const minutes = Math.floor(time / 60)
      .toString()
      .padStart(2, "0");

    const seconds = Math.floor(time % 60)
      .toString()
      .padStart(2, "0");

    return `${minutes}:${seconds}`;
  }

  function trackColor(type: TimelineTrack["type"]) {
    const colors = {
      video: "#267f75",
      audio: "#8060b7",
      overlay: "#b47a42",
      text: "#527fb9",
    };

    return colors[type];
  }

  return (
    <section
      style={{
        background: "#171a1e",
        color: "#f4f5f6",
        borderRadius: 12,
        border: "1px solid #30343a",
        padding: 12,
        marginTop: 14,
        minWidth: 0,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
          marginBottom: 12,
        }}
      >
        <div>
          <strong style={{ fontSize: 14 }}>Timeline</strong>
          <div style={{ fontSize: 11, color: "#9299a3", marginTop: 3 }}>
            {tracks.reduce(
              (count, track) => count + track.clips.length,
              0
            )}{" "}
            clips
          </div>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button onClick={() => addTrack("video")}>+ Video</button>
          <button onClick={() => addTrack("audio")}>+ Audio</button>
          <button onClick={() => addTrack("overlay")}>+ Overlay</button>
          <button onClick={() => addTrack("text")}>+ Text</button>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: 6,
          flexWrap: "wrap",
          marginBottom: 12,
        }}
      >
        <button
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

        <button
          onClick={() => setZoom((value) => Math.max(0.4, value / 1.25))}
        >
          −
        </button>

        <button
          onClick={() => setZoom((value) => Math.min(4, value * 1.25))}
        >
          +
        </button>
      </div>

      {selectedClip && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            padding: 10,
            marginBottom: 12,
            background: "#22272d",
            borderRadius: 8,
            fontSize: 12,
          }}
        >
          <strong style={{ flex: "1 1 100%" }}>
            {selectedClip.name}
          </strong>

          <label>
            Start
            <input
              aria-label="Selected clip start"
              type="number"
              min="0"
              step="0.1"
              value={selectedClip.start.toFixed(2)}
              onChange={(event) =>
                updateClip(selectedClip.id, (clip) => ({
                  ...clip,
                  start: Math.max(0, Number(event.target.value) || 0),
                }))
              }
              style={{ width: 78, marginLeft: 5 }}
            />
          </label>

          <label>
            Source in
            <input
              aria-label="Selected clip source start"
              type="number"
              min="0"
              step="0.1"
              value={selectedClip.sourceStart.toFixed(2)}
              onChange={(event) =>
                updateClip(selectedClip.id, (clip) => ({
                  ...clip,
                  sourceStart: Math.max(0, Number(event.target.value) || 0),
                }))
              }
              style={{ width: 78, marginLeft: 5 }}
            />
          </label>

          <label>
            Duration
            <input
              aria-label="Selected clip duration"
              type="number"
              min="0.1"
              step="0.1"
              value={selectedClip.duration.toFixed(2)}
              onChange={(event) =>
                updateClip(selectedClip.id, (clip) => ({
                  ...clip,
                  duration: Math.max(0.1, Number(event.target.value) || 0.1),
                }))
              }
              style={{ width: 78, marginLeft: 5 }}
            />
          </label>
        </div>
      )}

      <div
        style={{
          overflowX: "auto",
          overflowY: "hidden",
          position: "relative",
          border: "1px solid #30343a",
          borderRadius: 8,
          background: "#111418",
          touchAction: "pan-x pan-y",
        }}
      >
        <div
          style={{
            width: Math.max(500, timelineWidth + 80),
            minWidth: "100%",
            position: "relative",
          }}
        >
          <div
            style={{
              height: 32,
              display: "flex",
              borderBottom: "1px solid #30343a",
              position: "relative",
              marginLeft: 90,
            }}
          >
            {Array.from(
              { length: Math.ceil(timelineDuration) + 1 },
              (_, second) => (
                <button
                  key={second}
                  onClick={() => onSeek(second)}
                  style={{
                    position: "absolute",
                    left: second * pixelsPerSecond,
                    top: 0,
                    height: 32,
                    width: 1,
                    padding: 0,
                    border: 0,
                    borderLeft: "1px solid #424850",
                    background: "transparent",
                    color: "#a8afb8",
                    fontSize: 9,
                    overflow: "visible",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      left: 4,
                      top: 8,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {formatTime(second)}
                  </span>
                </button>
              )
            )}
          </div>

          <div
            style={{
              position: "absolute",
              top: 32,
              bottom: 0,
              left: 90 + currentTime * pixelsPerSecond,
              width: 2,
              background: "#f05d66",
              zIndex: 5,
              pointerEvents: "none",
            }}
          />

          {tracks.map((track) => (
            <div
              key={track.id}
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
              style={{
                display: "flex",
                minHeight: 64,
                borderBottom: "1px solid #292e34",
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "sticky",
                  left: 0,
                  zIndex: 6,
                  width: 90,
                  minWidth: 90,
                  background: "#1b2025",
                  borderRight: "1px solid #30343a",
                  display: "flex",
                  alignItems: "center",
                  padding: "0 8px",
                  fontSize: 11,
                  color: "#c8cdd4",
                }}
              >
                {track.name}
              </div>

              <div
                style={{
                  position: "relative",
                  flex: 1,
                  minWidth: timelineWidth,
                  minHeight: 64,
                  backgroundImage:
                    "linear-gradient(to right, #252a30 1px, transparent 1px)",
                  backgroundSize: `${pixelsPerSecond}px 100%`,
                }}
              >
                {track.clips.map((clip) => (
                  <button
                    key={clip.id}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData("text/plain", clip.id);
                    }}
                    onClick={() => {
                      setSelectedClipId(clip.id);
                      onSeek(clip.start);
                    }}
                    style={{
                      position: "absolute",
                      left: clip.start * pixelsPerSecond,
                      top: 8,
                      width: Math.max(
                        24,
                        clip.duration * pixelsPerSecond - 3
                      ),
                      height: 46,
                      borderRadius: 6,
                      border:
                        selectedClipId === clip.id
                          ? "2px solid #ffffff"
                          : "1px solid rgba(255,255,255,.18)",
                      background: clip.color || trackColor(track.type),
                      color: "#ffffff",
                      textAlign: "left",
                      overflow: "hidden",
                      padding: "5px 8px",
                      fontSize: 10,
                      whiteSpace: "nowrap",
                      textOverflow: "ellipsis",
                      cursor: "grab",
                    }}
                    title={`${clip.name} · ${clip.duration.toFixed(2)} seconds`}
                  >
                    <strong>{clip.name}</strong>
                    <span style={{ display: "block", opacity: 0.8 }}>
                      {clip.duration.toFixed(1)}s
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          color: "#9299a3",
          fontSize: 10,
          marginTop: 9,
        }}
      >
        <span>Current position: {formatTime(currentTime)}</span>
        <span>Drag clips to reposition</span>
      </div>
    </section>
  );
}
