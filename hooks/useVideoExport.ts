
"use client";

import { useCallback, useRef, useState } from "react";
import { fetchFile } from "@ffmpeg/util";
import type { FFmpeg } from "@ffmpeg/ffmpeg";
import { getFFmpeg } from "@/lib/ffmpeg";
import { effectFfmpegFilters, type AppliedEffect } from "@/lib/effects";

export type ExportEffects = {
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
  grayscale: number;
  sepia: number;
  vignette: number;
  grain: number;
};

export type ExportFormatSettings = {
  ratio: string;
  fit: "contain" | "cover";
};

export type ExportAudioSettings = {
  volume: number;
  offset: number;
  fadeIn: number;
  fadeOut: number;
};

export type ExportPortraitSettings = {
  brightness: number;
  warmth: number;
  softness: number;
  saturation: number;
};

export type ExportTimelineClip = {
  id: string;
  name: string;
  type: "video";
  start: number;
  duration: number;
  sourceStart: number;
  speed: number;
  effects: AppliedEffect[];
  color?: string;
};

const defaultPortrait: ExportPortraitSettings = {
  brightness: 0,
  warmth: 0,
  softness: 0,
  saturation: 100,
};

function audioSpeedFilter(speed: number) {
  let remaining = speed;
  const filters: string[] = [];

  while (remaining < 0.5) {
    filters.push("atempo=0.5");
    remaining /= 0.5;
  }

  while (remaining > 2) {
    filters.push("atempo=2");
    remaining /= 2;
  }

  filters.push(`atempo=${remaining.toFixed(5)}`);
  return filters.join(",");
}

function formatFilter(format: ExportFormatSettings) {
  const dimensions: Record<string, [number, number]> = {
    "9 / 16": [1080, 1920],
    "16 / 9": [1920, 1080],
    "1 / 1": [1080, 1080],
    "4 / 5": [1080, 1350],
    "3 / 4": [1080, 1440],
    "4 / 3": [1440, 1080],
  };
  const size = dimensions[format.ratio];
  if (!size) return "";
  const [width, height] = size;
  return format.fit === "cover"
    ? `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}`
    : `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=black`;
}

function videoFilter(
  effects: ExportEffects,
  portrait: ExportPortraitSettings,
  format?: ExportFormatSettings
) {
  const brightness =
    effects.brightness - 100 + portrait.brightness;

  const saturation =
    (effects.saturation / 100) *
    (portrait.saturation / 100);

  const blur = effects.blur + portrait.softness / 20;

  const filters = [
    [
      "eq",
      `brightness=${(brightness / 100).toFixed(3)}`,
      `contrast=${(effects.contrast / 100).toFixed(3)}`,
      `saturation=${saturation.toFixed(3)}`,
    ].join(":"),
  ];

  if (blur > 0) {
    filters.push(`boxblur=${Math.max(1, Math.round(blur))}:1`);
  }

  if (effects.grayscale > 0) {
    filters.push(
      `hue=s=${(1 - effects.grayscale / 100).toFixed(3)}`
    );
  }

  if (effects.sepia > 0) {
    const amount = effects.sepia / 100;

    filters.push(
      "colorchannelmixer=" +
        [
          `rr=${(1 - 0.607 * amount).toFixed(4)}`,
          `rg=${(0.769 * amount).toFixed(4)}`,
          `rb=${(0.189 * amount).toFixed(4)}`,
          `gr=${(0.349 * amount).toFixed(4)}`,
          `gg=${(1 - 0.314 * amount).toFixed(4)}`,
          `gb=${(0.168 * amount).toFixed(4)}`,
          `br=${(0.272 * amount).toFixed(4)}`,
          `bg=${(0.534 * amount).toFixed(4)}`,
          `bb=${(1 - 0.869 * amount).toFixed(4)}`,
        ].join(":")
    );
  }

  if (portrait.warmth !== 0) {
    const warmth = portrait.warmth / 100;
    const red = warmth * 0.22;
    const blue = -warmth * 0.22;

    filters.push(
      [
        "colorbalance",
        `rs=${red.toFixed(3)}`,
        `bs=${blue.toFixed(3)}`,
        `rm=${(red * 0.65).toFixed(3)}`,
        `bm=${(blue * 0.65).toFixed(3)}`,
      ].join(":")
    );
  }

  if (effects.vignette > 0) {
    filters.push(
      `vignette=angle=${(
        (Math.PI / 4) * effects.vignette / 100
      ).toFixed(4)}`
    );
  }

  if (effects.grain > 0) {
    filters.push(
      `noise=alls=${Math.max(
        1,
        Math.round(effects.grain * 0.4)
      )}:allf=t+u`
    );
  }

  const outputFormat = format ? formatFilter(format) : "";
  if (outputFormat) filters.push(outputFormat);
  return filters.join(",");
}

function buildTimelineFilter(
  clips: ExportTimelineClip[],
  effects: ExportEffects,
  speed: number,
  portrait: ExportPortraitSettings,
  includeAudio: boolean,
  format?: ExportFormatSettings
) {
  const count = clips.length;
  const parts: string[] = [];

  const videoSources = clips.map(
    (_, index) => `[videoSource${index}]`
  );

  parts.push(
    `[0:v:0]split=${count}${videoSources.join("")}`
  );

  if (includeAudio) {
    const audioSources = clips.map(
      (_, index) => `[audioSource${index}]`
    );

    parts.push(
      `[0:a:0]asplit=${count}${audioSources.join("")}`
    );
  }

  clips.forEach((clip, index) => {
    const clipSpeed =
      Number.isFinite(clip.speed) && clip.speed > 0
        ? clip.speed
        : speed;
    const sourceDuration = clip.duration * clipSpeed;
    const videoSpeed =
      clipSpeed === 1
        ? "setpts=PTS-STARTPTS"
        : `setpts=(PTS-STARTPTS)/${clipSpeed.toFixed(5)}`;

    parts.push(
      `[videoSource${index}]` +
        `trim=start=${clip.sourceStart.toFixed(4)}` +
        `:duration=${sourceDuration.toFixed(4)},` +
        `${videoSpeed},` +
        `${[videoFilter(effects, portrait, format), ...effectFfmpegFilters(clip.effects)].filter(Boolean).join(",")}` +
        `[videoClip${index}]`
    );

    if (includeAudio) {
      parts.push(
        `[audioSource${index}]` +
          `atrim=start=${clip.sourceStart.toFixed(4)}` +
          `:duration=${sourceDuration.toFixed(4)},` +
          `asetpts=PTS-STARTPTS,` +
          `${audioSpeedFilter(clipSpeed)}` +
          `[audioClip${index}]`
      );
    }
  });

  if (includeAudio) {
    const inputs = clips
      .map((_, index) =>
        `[videoClip${index}][audioClip${index}]`
      )
      .join("");

    parts.push(
      `${inputs}concat=n=${count}:v=1:a=1[outv][outa]`
    );
  } else {
    const inputs = clips
      .map((_, index) => `[videoClip${index}]`)
      .join("");

    parts.push(
      `${inputs}concat=n=${count}:v=1:a=0[outv]`
    );
  }

  return parts.join(";");
}

export function useVideoExport() {
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const outputUrlRef = useRef<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [outputUrl, setOutputUrl] = useState("");
  const [outputName, setOutputName] = useState("");

  const exportVideo = useCallback(
    async (
      file: File,
      effects: ExportEffects,
      speed: number,
      portrait: ExportPortraitSettings = defaultPortrait,
      timelineClips?: ExportTimelineClip[],
      additionalAudio?: File | null,
      format: ExportFormatSettings = { ratio: "auto", fit: "contain" },
      audioSettings: ExportAudioSettings = { volume: 1, offset: 0, fadeIn: 0, fadeOut: 0 }
    ) => {
      if (isExporting) return;

      setIsExporting(true);
      setProgress(2);
      setStatus("Starting export…");
      setError("");
      setOutputUrl("");
      setOutputName("");

      if (outputUrlRef.current) {
        URL.revokeObjectURL(outputUrlRef.current);
      }

      outputUrlRef.current = null;

      let inputName = "";
      let audioName = "";
      let outputFileName = "";

      try {
        if (!Number.isFinite(speed) || speed <= 0) {
          throw new Error("Choose a valid playback speed.");
        }

        const ffmpeg = await getFFmpeg();
        ffmpegRef.current = ffmpeg;

        ffmpeg.on("progress", ({ progress: value }) => {
          setProgress(
            Math.max(5, Math.min(96, Math.round(value * 90 + 5)))
          );
          setStatus("Rendering video…");
        });

        const ext = (
          file.name.split(".").pop() || "mp4"
        )
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");

        inputName = `scanty-input.${ext}`;
        audioName = "scanty-added-audio";
        outputFileName = "scanty-export.mp4";

        setStatus("Loading source video…");

        await ffmpeg.writeFile(
          inputName,
          await fetchFile(file)
        );

        const validClips = (timelineClips || [])
          .filter(
            (clip) =>
              clip.type === "video" &&
              Number.isFinite(clip.start) &&
              Number.isFinite(clip.duration) &&
              Number.isFinite(clip.sourceStart) &&
              clip.duration > 0 &&
              clip.sourceStart >= 0
          )
          .sort((a, b) => a.start - b.start);

        const args: string[] = ["-i", inputName];

        if (validClips.length > 1) {
          const graphWithAudio = buildTimelineFilter(
            validClips,
            effects,
            speed,
            portrait,
            true,
            format
          );

          const graphWithoutAudio = buildTimelineFilter(
            validClips,
            effects,
            speed,
            portrait,
            false,
            format
          );

          const commonOutputArgs = [
            "-c:v",
            "libx264",
            "-preset",
            "ultrafast",
            "-crf",
            "23",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            "-y",
            outputFileName,
          ];

          setStatus("Joining video clips…");

          try {
            await ffmpeg.exec([
              ...args,
              "-filter_complex",
              graphWithAudio,
              "-map",
              "[outv]",
              "-map",
              "[outa]",
              ...commonOutputArgs.slice(0, -2),
              "-c:a",
              "aac",
              "-b:a",
              "192k",
              ...commonOutputArgs.slice(-2),
            ]);
          } catch {
            try {
              await ffmpeg.deleteFile(outputFileName);
            } catch {}

            await ffmpeg.exec([
              ...args,
              "-filter_complex",
              graphWithoutAudio,
              "-map",
              "[outv]",
              ...commonOutputArgs,
            ]);
          }
        } else {
          const clip = validClips[0];
          const clipSpeed = clip?.speed && clip.speed > 0 ? clip.speed : speed;

          if (clip) {
            args.push(
              "-ss",
              clip.sourceStart.toFixed(4),
              "-t",
              (clip.duration * clipSpeed).toFixed(4)
            );
          }

          args.push(
            "-map",
            "0:v:0",
            "-map",
            "0:a?",
            "-vf",
            [
              videoFilter(effects, portrait, format),
              ...effectFfmpegFilters(clip.effects),
              clipSpeed !== 1
                ? `setpts=PTS/${clipSpeed.toFixed(5)}`
                : "",
            ]
              .filter(Boolean)
              .join(",")
          );

          if (clipSpeed !== 1) {
            args.push("-af", audioSpeedFilter(clipSpeed));
          }

          args.push(
            "-c:v",
            "libx264",
            "-preset",
            "ultrafast",
            "-crf",
            "23",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-movflags",
            "+faststart",
            "-y",
            outputFileName
          );

          setStatus("Applying edits and rendering MP4…");
          await ffmpeg.exec(args);
        }

        if (additionalAudio) {
          setStatus("Adding imported audio…");

          const audioExt = (
            additionalAudio.name.split(".").pop() || "mp3"
          )
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");

          const audioInput = `${audioName}.${audioExt}`;

          await ffmpeg.writeFile(
            audioInput,
            await fetchFile(additionalAudio)
          );

          const muxOutput = "scanty-audio-mix.mp4";

          const delay = Math.max(0, Math.round(audioSettings.offset * 1000));
          const extraAudio = [
            `[1:a]volume=${Math.max(0, audioSettings.volume).toFixed(3)}`,
            delay ? `adelay=${delay}:all=1` : "",
            audioSettings.fadeIn > 0 ? `afade=t=in:st=0:d=${audioSettings.fadeIn.toFixed(3)}` : "",
            audioSettings.fadeOut > 0 ? `areverse,afade=t=in:st=0:d=${audioSettings.fadeOut.toFixed(3)},areverse` : "",
            "asetpts=PTS-STARTPTS[added]",
          ].filter(Boolean).join(",");
          await ffmpeg.exec([
            "-i", outputFileName,
            "-i", audioInput,
            "-filter_complex",
            `[0:a]aresample=async=1[original];${extraAudio};[original][added]amix=inputs=2:duration=shortest:dropout_transition=2[mixed]`,
            "-map", "0:v:0",
            "-map", "[mixed]",
            "-c:v", "copy",
            "-c:a", "aac",
            "-b:a", "192k",
            "-shortest",
            "-movflags", "+faststart",
            "-y", muxOutput,
          ]);

          try {
            await ffmpeg.deleteFile(outputFileName);
          } catch {}

          await ffmpeg.rename(muxOutput, outputFileName);

          try {
            await ffmpeg.deleteFile(audioInput);
          } catch {}
        }

        setProgress(97);
        setStatus("Preparing finished video…");

        const result = await ffmpeg.readFile(outputFileName);

        if (typeof result === "string") {
          throw new Error("The export engine returned an invalid video.");
        }

        const bytes = new Uint8Array(result.byteLength);
        bytes.set(result);

        const blob = new Blob([bytes.buffer], {
          type: "video/mp4",
        });

        const url = URL.createObjectURL(blob);

        const name = `${
          file.name.replace(/\.[^.]+$/, "") ||
          "scanty-cut-export"
        }.mp4`;

        outputUrlRef.current = url;
        setOutputUrl(url);
        setOutputName(name);
        setProgress(100);
        setStatus("Export complete");
      } catch (cause) {
        const message =
          cause instanceof Error
            ? cause.message
            : "Unknown export error";

        setError(
          /memory|allocation|out of memory/i.test(message)
            ? "This video is too large for available browser memory. Try a shorter video."
            : message
        );

        setStatus("Export failed");
      } finally {
        if (ffmpegRef.current) {
          for (const name of [
            inputName,
            audioName,
            outputFileName,
            "scanty-audio-mix.mp4",
          ]) {
            if (!name) continue;

            try {
              await ffmpegRef.current.deleteFile(name);
            } catch {}
          }
        }

        setIsExporting(false);
      }
    },
    [isExporting]
  );

  const downloadExport = useCallback(() => {
    if (!outputUrl || !outputName) return;

    const link = document.createElement("a");
    link.href = outputUrl;
    link.download = outputName;

    document.body.appendChild(link);
    link.click();
    link.remove();
  }, [outputName, outputUrl]);

  const clearExport = useCallback(() => {
    if (outputUrlRef.current) {
      URL.revokeObjectURL(outputUrlRef.current);
    }

    outputUrlRef.current = null;
    setOutputUrl("");
    setOutputName("");
    setProgress(0);
    setStatus("");
    setError("");
  }, []);

  return {
    isExporting,
    progress,
    status,
    error,
    outputUrl,
    outputName,
    exportVideo,
    downloadExport,
    clearExport,
  };
}
