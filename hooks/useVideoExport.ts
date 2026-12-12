
"use client";

import { useCallback, useRef, useState } from "react";
import { fetchFile } from "@ffmpeg/util";
import type { FFmpeg } from "@ffmpeg/ffmpeg";
import { getFFmpeg } from "@/lib/ffmpeg";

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

export type ExportPortraitSettings = {
  brightness: number;
  warmth: number;
  softness: number;
  saturation: number;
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

function videoFilter(
  effects: ExportEffects,
  speed: number,
  portrait: ExportPortraitSettings
) {
  const combinedBrightness =
    effects.brightness - 100 + portrait.brightness;

  const combinedSaturation =
    (effects.saturation / 100) *
    (portrait.saturation / 100);

  const combinedBlur =
    effects.blur + portrait.softness / 20;

  const filters = [
    [
      "eq",
      `brightness=${(combinedBrightness / 100).toFixed(3)}`,
      `contrast=${(effects.contrast / 100).toFixed(3)}`,
      `saturation=${combinedSaturation.toFixed(3)}`,
    ].join(":"),
  ];

  if (combinedBlur > 0) {
    filters.push(
      `boxblur=${Math.max(1, Math.round(combinedBlur))}:1`
    );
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
        (Math.PI / 4) *
        effects.vignette /
        100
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

  if (speed !== 1) {
    filters.push(`setpts=PTS/${speed.toFixed(5)}`);
  }

  return filters.join(",");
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
      portrait: ExportPortraitSettings = defaultPortrait
    ) => {
      if (isExporting) return;

      setIsExporting(true);
      setProgress(2);
      setStatus("Starting browser export engine…");
      setError("");
      setOutputUrl("");
      setOutputName("");

      if (outputUrlRef.current) {
        URL.revokeObjectURL(outputUrlRef.current);
      }

      outputUrlRef.current = null;

      let inputName = "";
      let outputFileName = "";

      try {
        const ffmpeg = await getFFmpeg();
        ffmpegRef.current = ffmpeg;

        ffmpeg.on("progress", ({ progress: value }) => {
          setProgress(
            Math.max(
              5,
              Math.min(96, Math.round(value * 90 + 5))
            )
          );
          setStatus("Rendering your video…");
        });

        const ext = (
          file.name.split(".").pop() || "mp4"
        )
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");

        inputName = `scanty-input.${ext}`;
        outputFileName = "scanty-export.mp4";

        setStatus("Loading source video…");

        await ffmpeg.writeFile(
          inputName,
          await fetchFile(file)
        );

        const args = [
          "-i",
          inputName,
          "-map",
          "0:v:0",
          "-map",
          "0:a?",
          "-vf",
          videoFilter(effects, speed, portrait),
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
        ];

        if (speed !== 1) {
          args.push(
            "-af",
            audioSpeedFilter(speed)
          );
        }

        args.push("-y", outputFileName);

        setProgress(8);
        setStatus("Applying adjustments and rendering MP4…");

        await ffmpeg.exec(args);

        const result = await ffmpeg.readFile(outputFileName);

        if (typeof result === "string") {
          throw new Error(
            "The export engine returned an invalid video."
          );
        }

        const bytes = new Uint8Array(result.byteLength);
        bytes.set(result);

        const blob = new Blob(
          [bytes.buffer],
          { type: "video/mp4" }
        );

        const url = URL.createObjectURL(blob);

        const name =
          `${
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
            ? "This video is too large for available browser memory. Try a shorter or lower-resolution clip."
            : message
        );

        setStatus("Export failed");
      } finally {
        if (ffmpegRef.current) {
          for (const name of [
            inputName,
            outputFileName,
          ]) {
            if (!name) continue;

            try {
              await ffmpegRef.current.deleteFile(name);
            } catch {
              // Temporary file may already be cleared.
            }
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
