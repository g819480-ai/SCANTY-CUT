
"use client";

import { useMemo, useState } from "react";

export type TimelineClip = {
  id: string;
  name: string;
  type: "video" | "audio" | "image" | "text";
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

const MIN_CLIP_DURATION = 0.1;

export default function Timeline({
  tracks,
  currentTime,
  duration,
  onSeek,
  onChange,
}: TimelineProps) {
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [draggingClip, setDraggingClip] = useState<string | null>(null);

  const timelineDuration = Math.max(duration, 30);

  const selectedClip = useMemo(
    () =>
      tracks
        .flatMap((track) => track.clips)
        .find((clip) => clip.id === selectedClipId) ?? null,
    [tracks, selectedClipId]
  );

  const pixelsPerSecond = 48 * zoom;

  function updateTracks(nextTracks: TimelineTrack[]) {
    onChange(nextTracks);
  }

  function updateClip(
    clipId: string,
    changes: Partial<TimelineClip>
  ) {
    updateTracks(
      tracks.map((track) => ({
        ...track,
        clips: track.clips.map((clip) =>
          clip.id === clipId ? { ...clip, ...changes } : clip
        ),
      }))
    );
  }

  function deleteSelectedClip() {
    if (!selectedClipId) return;

    updateTracks(
      tracks.map((track) => ({
        ...track,
        clips: track.clips.filter(
          (clip) => clip.id !== selectedClipId
        ),
      }))
    );

    setSelectedClipId(null);
  }

  function duplicateSelectedClip() {
    if (!selectedClip) return;

    const duplicate: TimelineClip = {
      ...selectedClip,
      id: crypto.randomUUID(),
      name: `${selectedClip.name} copy`,
      start: selectedClip.start + selectedClip.duration,
    };

    updateTracks(
      tracks.map((track) => ({
        ...track,
        clips:
          track.clips.some((clip) => clip.id === selectedClip.id)
            ? [...track.clips, duplicate]
            : track.clips,
      }))
    );

    setSelectedClipId(duplicate.id);
  }

  function splitSelectedClip() {
    if (!selectedClip) return;

    const splitPosition = currentTime - selectedClip.start;

    if (
      splitPosition <= MIN_CLIP_DURATION ||
      splitPosition >= selectedClip.duration - MIN_CLIP_DURATION
    ) {
      return;
    }

    const firstDuration = splitPosition;
    const secondDuration = selectedClip.duration - splitPosition;

    const firstClip: TimelineClip = {
      ...selectedClip,
      duration: firstDuration,
    };

    const secondClip: TimelineClip = {
      ...selectedClip,
      id: crypto.randomUUID(),
      name: `${selectedClip.name} part 2`,
      start: currentTime,
      duration: secondDuration,
      sourceStart: selectedClip.sourceStart + firstDuration,
    };

    updateTracks(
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

  function addTrack(type: TimelineTrack["type"]) {
    const labels: Record<TimelineTrack["type"], string> = {
      video: "Video",
      audio: "Audio",
      overlay: "Overlay",
      text: "Text",
    };

    const count = tracks.filter(
      (track) => track.type === type
    ).length;

    updateTracks([
      ...tracks,
      {
        id: crypto.randomUUID(),
        name: `${labels[type]} ${count + 1}`,
        type,
        clips: [],
      },
    ]);
  }

  function moveClip(
    clipId: string,
    destinationTrackId: string,
    destinationTime: number
  ) {
    let movedClip: TimelineClip | undefined;

    const withoutClip = tracks.map((track) => ({
      ...track,
      clips: track.clips.filter((clip) => {
        if (clip.id === clipId) {
          movedClip = clip;
          return false;
        }
        return true;
      }),
    }));

    if (!movedClip) return;

    const destination = withoutClip.find(
      (track) => track.id === destinationTrackId
    );

    if (!destination) return;

    updateTracks(
      withoutClip.map((track) =>
        track.id === destinationTrackId
          ? {
              ...track,
              clips: [
                ...track.clips,
                {
                  ...movedClip!,
                  start: Math.max(0, destinationTime),
                },
              ].sort((a, b) => a.start - b.start),
            }
          : track
      )
    );
  }

  function handleDrop(
    event: React.DragEvent<HTMLDivElement>,
    trackId: string
  ) {
    event.preventDefault();

    const clipId =
      event.dataTransfer.getData("text/timeline-clip");

    if (!clipId) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const position =
      (event.clientX - bounds.left) / pixelsPerSecond;

    moveClip(clipId, trackId, position);
    setDraggingClip(null);
  }

  return (
    <section className="scanty-timeline">
      <div className="scanty-timeline-header">
        <div>
          <span className="eyebrow">EDITING WORKSPACE</span>
          <h2>Timeline</h2>
        </div>

        <div className="timeline-header-actions">
          <button
            type="button"
            onClick={() => setZoom((value) => Math.max(0.5, value - 0.25))}
            aria-label="Zoom out timeline"
          >
            −
          </button>

          <span>{Math.round(zoom * 100)}%</span>

          <button
            type="button"
            onClick={() => setZoom((value) => Math.min(3, value + 0.25))}
            aria-label="Zoom in timeline"
          >
            +
          </button>
        </div>
      </div>

      <div className="timeline-toolbar">
        <button
          type="button"
          onClick={splitSelectedClip}
          disabled={!selectedClip}
        >
          ✂ Split
        </button>

        <button
          type="button"
          onClick={duplicateSelectedClip}
          disabled={!selectedClip}
        >
          ▣ Duplicate
        </button>

        <button
          type="button"
          onClick={deleteSelectedClip}
          disabled={!selectedClip}
        >
          ⌫ Delete
        </button>

        <span className="timeline-toolbar-divider" />

        <button type="button" onClick={() => addTrack("video")}>
          + Video
        </button>

        <button type="button" onClick={() => addTrack("audio")}>
          + Audio
        </button>

        <button type="button" onClick={() => addTrack("overlay")}>
          + Overlay
        </button>

        <button type="button" onClick={() => addTrack("text")}>
          + Text
        </button>
      </div>

      <div className="timeline-scroll">
        <div
          className="timeline-content"
          style={{
            width: `${Math.max(
              900,
              timelineDuration * pixelsPerSecond
            )}px`,
          }}
        >
          <div className="timeline-ruler-new">
            {Array.from(
              {
                length: Math.ceil(timelineDuration / 5) + 1,
              },
              (_, index) => index * 5
            ).map((time) => (
              <button
                key={time}
                type="button"
                style={{
                  left: `${time * pixelsPerSecond}px`,
                }}
                onClick={() => onSeek(time)}
              >
                {Math.floor(time / 60)
                  .toString()
                  .padStart(2, "0")}
                :
                {Math.floor(time % 60)
                  .toString()
                  .padStart(2, "0")}
              </button>
            ))}
          </div>

          {tracks.map((track) => (
            <div className="timeline-track-new" key={track.id}>
              <div className="timeline-track-info">
                <strong>{track.name}</strong>
                <small>{track.type.toUpperCase()}</small>
              </div>

              <div
                className={`timeline-track-lane ${draggingClip ? "drop-ready" : ""}`}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => handleDrop(event, track.id)}
              >
                {track.clips.map((clip) => (
                  <button
                    type="button"
                    key={clip.id}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData(
                        "text/timeline-clip",
                        clip.id
                      );
                      setDraggingClip(clip.id);
                    }}
                    onDragEnd={() => setDraggingClip(null)}
                    onClick={() => setSelectedClipId(clip.id)}
                    className={`timeline-clip-new ${selectedClipId === clip.id ? "selected" : ""} ${clip.type}`}
                    style={{
                      left: `${clip.start * pixelsPerSecond}px`,
                      width: `${Math.max(
                        30,
                        clip.duration * pixelsPerSecond
                      )}px`,
                      backgroundColor: clip.color,
                    }}
                    title={`${clip.name} · ${clip.duration.toFixed(2)} seconds`}
                  >
                    <span>{clip.name}</span>
                    <small>{clip.duration.toFixed(1)}s</small>
                  </button>
                ))}

                {track.clips.length === 0 && (
                  <span className="timeline-track-empty">
                    Drop clips here
                  </span>
                )}
              </div>
            </div>
          ))}

          <div
            className="timeline-playhead"
            style={{
              left: `${currentTime * pixelsPerSecond + 150}px`,
            }}
          >
            <span />
          </div>
        </div>
      </div>

      {selectedClip && (
        <div className="timeline-selection">
          <div>
            <strong>{selectedClip.name}</strong>
            <small>
              {selectedClip.type} · {selectedClip.duration.toFixed(2)}s
            </small>
          </div>

          <label>
            Start
            <input
              type="number"
              min="0"
              step="0.1"
              value={selectedClip.start}
              onChange={(event) =>
                updateClip(selectedClip.id, {
                  start: Math.max(0, Number(event.target.value) || 0),
                })
              }
            />
          </label>

          <label>
            Duration
            <input
              type="number"
              min={MIN_CLIP_DURATION}
              step="0.1"
              value={selectedClip.duration}
              onChange={(event) =>
                updateClip(selectedClip.id, {
                  duration: Math.max(
                    MIN_CLIP_DURATION,
                    Number(event.target.value) || MIN_CLIP_DURATION
                  ),
                })
              }
            />
          </label>
        </div>
      )}
    </section>
  );
}
