
"use client";

import {
  type ChangeEvent,
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import ExportPanel from "@/components/ExportPanel";
import HomeScreen from "@/components/HomeScreen";
import { useVideoExport } from "@/hooks/useVideoExport";
import {
  clearProjects,
  deleteProject,
  listProjects,
  saveProject,
  type StoredProject,
} from "@/lib/projectStore";
import {
  effectCategories,
  effectLibrary,
  effectPreviewStyle,
  makeAppliedEffect,
  type AppliedEffect,
} from "@/lib/effects";
import "./capcut-mobile.css";

type TimelineClip = {
  id: string;
  name: string;
  type: "video" | "audio" | "image" | "text" | "overlay";
  start: number;
  duration: number;
  sourceStart: number;
  speed: number;
  effects: AppliedEffect[];
  color?: string;
};

type TimelineTrack = {
  id: string;
  name: string;
  type: "video" | "audio" | "overlay" | "text";
  clips: TimelineClip[];
};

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

type TextLayer = {
  id: string;
  text: string;
  start: number;
  duration: number;
  color: string;
  size: number;
};

type StickerLayer = {
  id: string;
  emoji: string;
  start: number;
  duration: number;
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
  { key: "blur", label: "Blur", min: 0, max: 12, unit: "px" },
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

const filterLooks = [
  "Natural", "Warm", "Cool", "Cinematic", "Vintage", "Film", "Moody",
  "Dramatic", "Black and White", "Fade", "Vivid", "Soft", "Golden", "Night",
  "Urban", "Portrait",
];

function makeId() {
  return crypto.randomUUID();
}

export default function Home() {
  const [view, setView] = useState<"home" | "editor">("home");
  const [projects, setProjects] = useState<StoredProject[]>([]);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [theme, setTheme] = useState<"light" | "system">("light");
  const [exportPreference, setExportPreference] = useState<"mp4" | "webm">("mp4");
  const projectsRef = useRef<StoredProject[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState("");

  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [audioVolume, setAudioVolume] = useState(1);
  const [audioOffset, setAudioOffset] = useState(0);
  const [audioFadeIn, setAudioFadeIn] = useState(0);
  const [audioFadeOut, setAudioFadeOut] = useState(0);

  const [overlayFile, setOverlayFile] = useState<File | null>(null);
  const [overlayUrl, setOverlayUrl] = useState("");

  const [effects, setEffects] = useState<Effects>(defaults);
  const [speed, setSpeed] = useState(1);
  const [ratio, setRatio] = useState("auto");
  const [fit, setFit] = useState<"contain" | "cover">("contain");

  const [activeTool, setActiveTool] = useState<Tool>("Edit");
  const [panelOpen, setPanelOpen] = useState(false);
  const [effectCategory, setEffectCategory] = useState(effectCategories[0]);
  const [selectedAppliedEffectId, setSelectedAppliedEffectId] = useState<string | null>(null);
  const [filterIntensity, setFilterIntensity] = useState(100);
  const [selectedFilter, setSelectedFilter] = useState("Natural");
  const [playing, setPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  const [tracks, setTracks] = useState<TimelineTrack[]>(initialTracks);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [pastTracks, setPastTracks] = useState<TimelineTrack[][]>([]);
  const [futureTracks, setFutureTracks] = useState<TimelineTrack[][]>([]);
  const [exportOpen, setExportOpen] = useState(false);

  const [textValue, setTextValue] = useState("");
  const [textLayers, setTextLayers] = useState<TextLayer[]>([]);
  const [stickers, setStickers] = useState<StickerLayer[]>([]);
  const [captionValue, setCaptionValue] = useState("");
  const [captionLayers, setCaptionLayers] = useState<TextLayer[]>([]);
  const [overlayVisible, setOverlayVisible] = useState(true);
  const [overlayOpacity, setOverlayOpacity] = useState(75);

  const [textColor, setTextColor] = useState("#ffffff");
  const [textSize, setTextSize] = useState(30);

  const videoRef = useRef<HTMLVideoElement>(null);
  const previewStageRef = useRef<HTMLDivElement>(null);
  const compositionTimeRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const overlayInputRef = useRef<HTMLInputElement>(null);

  const exportState = useVideoExport();

  useEffect(() => {
    void listProjects().then((items) => { projectsRef.current = items; setProjects(items); }).catch(() => setProjects([]));
  }, []);

  useEffect(() => {
    document.documentElement.dataset.scTheme = theme;
  }, [theme]);

  const persistCurrentProject = useCallback(async () => {
    const media = videoFile ?? imageFile;
    if (!projectId || !media) return;
    const existing = projectsRef.current.find((project) => project.id === projectId);
    await saveProject({
      id: projectId,
      name: fileName || existing?.name || "Untitled project",
      createdAt: existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      mediaType: videoFile ? "video" : "image",
      mediaBlob: media,
      audioBlob: audioFile ?? undefined,
      overlayBlob: overlayFile ?? undefined,
      state: { tracks, effects, speed, ratio, fit, duration, currentTime, textLayers, captionLayers, stickers, overlayVisible, overlayOpacity, textColor, textSize, selectedFilter, filterIntensity, audioVolume, audioOffset, audioFadeIn, audioFadeOut },
    });
    const items = await listProjects();
    projectsRef.current = items;
    setProjects(items);
  }, [audioFadeIn, audioFadeOut, audioFile, audioOffset, audioVolume, captionLayers, currentTime, duration, effects, fileName, fit, imageFile, overlayFile, overlayOpacity, overlayVisible, projectId, ratio, selectedFilter, filterIntensity, speed, stickers, textColor, textLayers, textSize, tracks, videoFile]);

  useEffect(() => {
    if (view !== "editor" || !projectId || (!videoFile && !imageFile)) return;
    const timer = window.setTimeout(() => void persistCurrentProject(), 700);
    return () => window.clearTimeout(timer);
  }, [view, projectId, videoFile, imageFile, tracks, effects, speed, ratio, fit, currentTime, textLayers, captionLayers, stickers, overlayVisible, overlayOpacity, persistCurrentProject]);

  async function beginProject(file: File) {
    const id = crypto.randomUUID();
    setProjectId(id);
    setView("editor");
    if (file.type.startsWith("image/")) {
      setImageFile(file);
      setImageUrl(URL.createObjectURL(file));
      setVideoFile(null);
      setVideoUrl("");
      setFileName(file.name);
      setTracks(initialTracks);
      return;
    }
    const event = { target: { files: [file], value: "" } } as unknown as ChangeEvent<HTMLInputElement>;
    importVideo(event);
    setProjectId(id);
    setView("editor");
  }

  async function beginProjects(files: File[]) {
    if (!files.length) return;
    await beginProject(files[0]);

    // The existing editor intentionally opens one source per project. Preserve
    // the user's native/browser selection order by persisting the remaining
    // selected assets as additional local projects, then open the first item.
    for (const [index, file] of files.slice(1).entries()) {
      const timestamp = Date.now() + index + 1;
      await saveProject({
        id: crypto.randomUUID(),
        name: file.name || `Untitled ${index + 2}`,
        createdAt: timestamp,
        updatedAt: timestamp,
        mediaType: file.type.startsWith("image/") ? "image" : "video",
        mediaBlob: file,
        state: {
          tracks: initialTracks,
          effects: defaults,
          speed: 1,
          ratio: "auto",
          fit: "contain",
          currentTime: 0,
          textLayers: [],
          captionLayers: [],
          stickers: [],
          overlayVisible: true,
          overlayOpacity: 75,
          textColor: "#ffffff",
          textSize: 30,
        },
      });
    }

    const items = await listProjects();
    projectsRef.current = items;
    setProjects(items);
  }

  async function openProject(project: StoredProject) {
    const file = new File([project.mediaBlob], project.name, { type: project.mediaBlob.type });
    setProjectId(project.id);
    setFileName(project.name);
    setView("editor");
    if (project.mediaType === "image") {
      setImageFile(file); setImageUrl(URL.createObjectURL(file)); setVideoFile(null); setVideoUrl("");
    } else {
      setVideoFile(file); setVideoUrl(URL.createObjectURL(file)); setImageFile(null); setImageUrl("");
    }
    const state = project.state as Partial<{ tracks: TimelineTrack[]; effects: Effects; speed: number; ratio: string; fit: "contain" | "cover"; duration: number; currentTime: number; textLayers: TextLayer[]; captionLayers: TextLayer[]; stickers: StickerLayer[]; overlayVisible: boolean; overlayOpacity: number; textColor: string; textSize: number; selectedFilter: string; filterIntensity: number; audioVolume: number; audioOffset: number; audioFadeIn: number; audioFadeOut: number }>;
    if (state.tracks) setTracks(state.tracks); if (state.effects) setEffects(state.effects); if (state.speed !== undefined) setSpeed(state.speed); if (state.ratio) setRatio(state.ratio); if (state.fit) setFit(state.fit); if (state.duration !== undefined) setDuration(state.duration); if (state.currentTime !== undefined) setCurrentTime(state.currentTime); if (state.textLayers) setTextLayers(state.textLayers); if (state.captionLayers) setCaptionLayers(state.captionLayers); if (state.stickers) setStickers(state.stickers); if (state.overlayVisible !== undefined) setOverlayVisible(state.overlayVisible); if (state.overlayOpacity !== undefined) setOverlayOpacity(state.overlayOpacity); if (state.textColor) setTextColor(state.textColor); if (state.textSize !== undefined) setTextSize(state.textSize); if (state.selectedFilter) setSelectedFilter(state.selectedFilter); if (state.filterIntensity !== undefined) setFilterIntensity(state.filterIntensity); if (state.audioVolume !== undefined) setAudioVolume(state.audioVolume); if (state.audioOffset !== undefined) setAudioOffset(state.audioOffset); if (state.audioFadeIn !== undefined) setAudioFadeIn(state.audioFadeIn); if (state.audioFadeOut !== undefined) setAudioFadeOut(state.audioFadeOut);
    if (project.audioBlob) { setAudioFile(new File([project.audioBlob], "project-audio", { type: project.audioBlob.type })); setAudioUrl(URL.createObjectURL(project.audioBlob)); } else { setAudioFile(null); setAudioUrl(""); }
    if (project.overlayBlob) { setOverlayFile(new File([project.overlayBlob], "project-overlay", { type: project.overlayBlob.type })); setOverlayUrl(URL.createObjectURL(project.overlayBlob)); } else { setOverlayFile(null); setOverlayUrl(""); }
  }

  async function leaveEditor() { await persistCurrentProject(); setView("home"); setProjects(await listProjects()); }
  async function renameProject(project: StoredProject) { const name = window.prompt("Project name", project.name)?.trim(); if (!name || name === project.name) return; await saveProject({ ...project, name, updatedAt: Date.now() }); setProjects(await listProjects()); }
  async function removeProject(project: StoredProject) { if (!window.confirm(`Delete “${project.name}”? This cannot be undone.`)) return; await deleteProject(project.id); setProjects(await listProjects()); }
  async function clearAllProjects() { if (!window.confirm("Clear all saved SCANTY CUT projects from this device?")) return; await clearProjects(); projectsRef.current = []; setProjects([]); }

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === previewStageRef.current);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  async function toggleFullscreen() {
    const stage = previewStageRef.current;
    if (!stage) return;

    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }

    await stage.requestFullscreen();
  }

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (overlayUrl) URL.revokeObjectURL(overlayUrl);
    };
  }, [videoUrl, audioUrl, overlayUrl]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed, videoUrl]);

  useEffect(() => {
    if (!audioRef.current) return;

    audioRef.current.playbackRate = speed;

    if (playing) {
      void audioRef.current.play().catch(() => {});
    } else {
      audioRef.current.pause();
    }
  }, [playing, speed, audioUrl]);

  const previewStyle = useMemo<CSSProperties>(
    () => ({
      filter: [
        `brightness(${effects.brightness}%)`,
        `contrast(${effects.contrast}%)`,
        `saturate(${effects.saturation}%)`,
        `blur(${effects.blur}px)`,
        `grayscale(${effects.grayscale}%)`,
        `sepia(${effects.sepia}%)`,
      ].join(" "),
      objectFit: fit,
    }),
    [effects, fit]
  );

  const visibleText = textLayers.filter(
    (layer) =>
      currentTime >= layer.start &&
      currentTime <= layer.start + layer.duration
  );

  const visibleCaptions = captionLayers.filter(
    (layer) =>
      currentTime >= layer.start &&
      currentTime <= layer.start + layer.duration
  );

  const visibleStickers = stickers.filter(
    (layer) =>
      currentTime >= layer.start &&
      currentTime <= layer.start + layer.duration
  );

  function timeLabel(value: number) {
    if (!Number.isFinite(value)) return "00:00";

    const minutes = Math.floor(value / 60).toString().padStart(2, "0");
    const seconds = Math.floor(value % 60).toString().padStart(2, "0");

    return `${minutes}:${seconds}`;
  }

  function addTimelineClip(
    trackType: TimelineTrack["type"],
    name: string,
    type: TimelineClip["type"],
    clipDuration: number,
    color: string
  ) {
    const clip: TimelineClip = {
      id: makeId(),
      name,
      type,
      start: currentTime,
      duration: Math.max(0.1, clipDuration),
      sourceStart: 0,
      speed,
      effects: [],
      color,
    };

    setTracks((current) =>
      current.map((track) =>
        track.type === trackType
          ? { ...track, clips: [...track.clips, clip] }
          : track
      )
    );

    setSelectedClipId(clip.id);
  }

  function importVideo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      alert("Choose a valid video file.");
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
    setSelectedClipId(null);
    setPastTracks([]);
    setFutureTracks([]);
    setTextLayers([]);
    setCaptionLayers([]);
    setStickers([]);
    exportState.clearExport();

    event.target.value = "";
  }

  function importAudio(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("audio/")) {
      alert("Choose a valid audio file.");
      event.target.value = "";
      return;
    }

    if (audioUrl) URL.revokeObjectURL(audioUrl);

    const url = URL.createObjectURL(file);

    setAudioFile(file);
    setAudioUrl(url);

    addTimelineClip("audio", file.name, "audio", duration || 30, "#b18ae9");

    event.target.value = "";
  }

  function importOverlay(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Choose an image file.");
      event.target.value = "";
      return;
    }

    if (overlayUrl) URL.revokeObjectURL(overlayUrl);

    const url = URL.createObjectURL(file);

    setOverlayFile(file);
    setOverlayUrl(url);
    setOverlayVisible(true);

    addTimelineClip(
      "overlay",
      file.name,
      "overlay",
      duration || 10,
      "#e8a45c"
    );

    event.target.value = "";
  }

  function addVideoToTimeline(value: number) {
    const clip: TimelineClip = {
      id: makeId(),
      name: fileName,
      type: "video",
      start: 0,
      duration: value,
      sourceStart: 0,
      speed,
      effects: [],
      color: "#8ab7f8",
    };

    setTracks((current) =>
      current.map((track) =>
        track.type === "video"
          ? { ...track, clips: [clip] }
          : track
      )
    );

    setSelectedClipId(clip.id);
  }

  function seek(value: number) {
    const next = Math.max(
      0,
      Math.min(value, compositionDuration || duration || value)
    );
    compositionTimeRef.current = next;

    const clip = clipAtCompositionTime(next);

    if (videoRef.current) {
      if (clip) {
        videoRef.current.playbackRate = clip.speed;
        videoRef.current.currentTime =
          clip.sourceStart + (next - clip.start) * clip.speed;
      } else {
        videoRef.current.playbackRate = speed;
        videoRef.current.currentTime = next;
      }
    }

    if (audioRef.current) {
      audioRef.current.currentTime = next;
    }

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

  function applyFilter(name: string, intensity: number) {
    const amount = intensity / 100;
    const next = { ...defaults };
    switch (name) {
      case "Warm": next.sepia = 35 * amount; next.saturation = 80 + 20 * amount; break;
      case "Cool": next.saturation = 85 + 15 * amount; next.contrast = 105 * amount + 95; break;
      case "Cinematic": next.contrast = 100 + 25 * amount; next.saturation = 100 - 15 * amount; next.vignette = 25 * amount; break;
      case "Vintage": next.sepia = 45 * amount; next.saturation = 100 - 25 * amount; next.grain = 20 * amount; break;
      case "Film": next.grain = 35 * amount; next.contrast = 100 + 10 * amount; break;
      case "Moody": next.brightness = 100 - 18 * amount; next.contrast = 100 + 25 * amount; next.saturation = 100 - 15 * amount; break;
      case "Dramatic": next.contrast = 100 + 45 * amount; next.saturation = 100 + 10 * amount; next.vignette = 35 * amount; break;
      case "Black and White": next.grayscale = 100 * amount; break;
      case "Fade": next.brightness = 100 + 12 * amount; next.contrast = 100 - 25 * amount; next.saturation = 100 - 20 * amount; break;
      case "Vivid": next.saturation = 100 + 50 * amount; next.contrast = 100 + 15 * amount; break;
      case "Soft": next.blur = 3 * amount; next.contrast = 100 - 10 * amount; break;
      case "Golden": next.sepia = 25 * amount; next.brightness = 100 + 8 * amount; next.saturation = 100 + 15 * amount; break;
      case "Night": next.brightness = 100 - 30 * amount; next.saturation = 100 - 20 * amount; next.contrast = 100 + 15 * amount; break;
      case "Urban": next.contrast = 100 + 30 * amount; next.saturation = 100 - 30 * amount; next.grain = 10 * amount; break;
      case "Portrait": next.brightness = 100 + 6 * amount; next.contrast = 100 + 5 * amount; next.saturation = 100 + 8 * amount; break;
    }
    setEffects(next);
    setSelectedFilter(name);
    setFilterIntensity(intensity);
  }

  function updateSpeed(value: number) {
    setSpeed(value);
    setTracks((current) =>
      current.map((track) =>
        track.type === "video"
          ? {
              ...track,
              clips: track.clips.map((clip) => ({ ...clip, speed: value })),
            }
          : track
      )
    );
  }

  function applyEffect(effectKey: string) {
    if (!selectedClip || selectedClip.type !== "video") {
      alert("Select a video clip before applying an effect.");
      return;
    }

    const definition = effectLibrary.find((effect) => effect.key === effectKey);
    if (!definition) return;

    const applied = makeAppliedEffect(definition);
    setSelectedAppliedEffectId(applied.id);
    applyTracks((current) =>
      current.map((track) => ({
        ...track,
        clips: track.clips.map((clip) =>
          clip.id === selectedClip.id
            ? { ...clip, effects: [...clip.effects, applied] }
            : clip
        ),
      }))
    );
  }

  function updateAppliedEffect(effectId: string, updates: Partial<AppliedEffect>) {
    if (!selectedClip) return;
    applyTracks((current) =>
      current.map((track) => ({
        ...track,
        clips: track.clips.map((clip) =>
          clip.id === selectedClip.id
            ? {
                ...clip,
                effects: clip.effects.map((effect) =>
                  effect.id === effectId ? { ...effect, ...updates } : effect
                ),
              }
            : clip
        ),
      }))
    );
  }

  function removeAppliedEffect(effectId: string) {
    if (!selectedClip) return;
    applyTracks((current) =>
      current.map((track) => ({
        ...track,
        clips: track.clips.map((clip) =>
          clip.id === selectedClip.id
            ? { ...clip, effects: clip.effects.filter((effect) => effect.id !== effectId) }
            : clip
        ),
      }))
    );
  }

  function moveAppliedEffect(effectId: string, direction: -1 | 1) {
    if (!selectedClip) return;
    applyTracks((current) =>
      current.map((track) =>
        track.clips.some((clip) => clip.id === selectedClip.id)
          ? {
              ...track,
              clips: track.clips.map((clip) => {
                if (clip.id !== selectedClip.id) return clip;
                const index = clip.effects.findIndex((effect) => effect.id === effectId);
                const nextIndex = index + direction;
                if (index < 0 || nextIndex < 0 || nextIndex >= clip.effects.length) return clip;
                const effects = [...clip.effects];
                [effects[index], effects[nextIndex]] = [effects[nextIndex], effects[index]];
                return { ...clip, effects };
              }),
            }
          : track
      )
    );
  }

  function addText() {
    const value = textValue.trim();
    if (!value) return;

    const layer: TextLayer = {
      id: makeId(),
      text: value,
      start: currentTime,
      duration: Math.max(1, duration - currentTime),
      color: textColor,
      size: textSize,
    };

    setTextLayers((current) => [...current, layer]);

    addTimelineClip("text", value, "text", layer.duration, "#55bda5");

    setTextValue("");
  }

  function addCaption() {
    const value = captionValue.trim();
    if (!value) return;

    const layer: TextLayer = {
      id: makeId(),
      text: value,
      start: currentTime,
      duration: 3,
      color: "#ffffff",
      size: 22,
    };

    setCaptionLayers((current) => [...current, layer]);
    addTimelineClip("text", `Caption: ${value}`, "text", 3, "#55bda5");
    setCaptionValue("");
  }

  function addSticker(emoji: string) {
    const sticker: StickerLayer = {
      id: makeId(),
      emoji,
      start: currentTime,
      duration: Math.max(1, duration - currentTime),
    };

    setStickers((current) => [...current, sticker]);
    addTimelineClip("overlay", emoji, "overlay", sticker.duration, "#f1c86a");
  }

  const videoClips = tracks
    .filter((track) => track.type === "video")
    .flatMap((track) => track.clips)
    .sort((a, b) => a.start - b.start);

  const selectedClip =
    tracks.flatMap((track) => track.clips).find(
      (clip) => clip.id === selectedClipId
    ) ?? null;

  const previewClip = videoClips.find(
    (clip) =>
      currentTime >= clip.start &&
      currentTime < clip.start + clip.duration
  ) ?? selectedClip;
  const clipProgress = previewClip
    ? ((currentTime - previewClip.start) / previewClip.duration) * 100
    : 0;
  const activePreviewEffects = (previewClip?.effects ?? []).filter(
    (effect) => clipProgress <= effect.duration
  );
  const appliedPreviewStyle = effectPreviewStyle(activePreviewEffects);

  const compositionDuration = videoClips.reduce(
    (end, clip) => Math.max(end, clip.start + clip.duration),
    0
  );

  function clipAtCompositionTime(value: number) {
    return videoClips.find(
      (clip) =>
        value >= clip.start - 0.001 &&
        value < clip.start + clip.duration - 0.001
    );
  }

  function applyTracks(
    updater: (current: TimelineTrack[]) => TimelineTrack[],
    nextSelectedClipId?: string | null
  ) {
    setTracks((current) => {
      const next = updater(current);
      setPastTracks((history) => [...history, current]);
      setFutureTracks([]);
      return next;
    });

    if (nextSelectedClipId !== undefined) {
      setSelectedClipId(nextSelectedClipId);
    }
  }

  function undo() {
    const previous = pastTracks[pastTracks.length - 1];
    if (!previous) return;

    setPastTracks((history) => history.slice(0, -1));
    setFutureTracks((history) => [...history, tracks]);
    setTracks(previous);
    setSelectedClipId(previous.flatMap((track) => track.clips)[0]?.id ?? null);
  }

  function redo() {
    const next = futureTracks[futureTracks.length - 1];
    if (!next) return;

    setFutureTracks((history) => history.slice(0, -1));
    setPastTracks((history) => [...history, tracks]);
    setTracks(next);
    setSelectedClipId(next.flatMap((track) => track.clips)[0]?.id ?? null);
  }

  function splitSelectedClip() {
    if (!selectedClip || selectedClip.type !== "video") {
      alert("Select a video clip before splitting.");
      return;
    }

    const splitAt = currentTime;
    const clipEnd = selectedClip.start + selectedClip.duration;

    if (
      splitAt <= selectedClip.start + 0.05 ||
      splitAt >= clipEnd - 0.05
    ) {
      alert("Move the playhead inside the selected clip before splitting.");
      return;
    }

    const firstDuration = splitAt - selectedClip.start;
    const sourceOffset = firstDuration * selectedClip.speed;

    const secondClip: TimelineClip = {
      ...selectedClip,
      id: makeId(),
      name: selectedClip.name + " (Split)",
      start: splitAt,
      duration: selectedClip.duration - firstDuration,
      sourceStart: selectedClip.sourceStart + sourceOffset,
    };

    applyTracks((current) =>
      current.map((track) => ({
        ...track,
        clips: track.clips.flatMap((clip) =>
          clip.id === selectedClip.id
            ? [{ ...clip, duration: firstDuration }, secondClip]
            : [clip]
        ),
      })), secondClip.id);

    seek(splitAt);
  }

  function duplicateSelectedClip() {
    if (!selectedClip) return;

    const duplicate: TimelineClip = {
      ...selectedClip,
      id: makeId(),
      name: selectedClip.name + " copy",
      start: selectedClip.start + selectedClip.duration,
    };

    applyTracks((current) =>
      current.map((track) =>
        track.clips.some((clip) => clip.id === selectedClip.id)
          ? { ...track, clips: [...track.clips, duplicate] }
          : track
      ), duplicate.id);
  }

  function deleteSelectedClip() {
    if (!selectedClip) return;

    applyTracks((current) =>
      current.map((track) => ({
        ...track,
        clips: track.clips.filter((clip) => clip.id !== selectedClip.id),
      })), null);
  }

  function trimSelectedClipStart() {
    if (!selectedClip || selectedClip.type !== "video") return;

    if (
      currentTime <= selectedClip.start ||
      currentTime >= selectedClip.start + selectedClip.duration - 0.1
    ) {
      return;
    }

    const removed = currentTime - selectedClip.start;

    applyTracks((current) =>
      current.map((track) => ({
        ...track,
        clips: track.clips.map((clip) =>
          clip.id === selectedClip.id
            ? {
                ...clip,
                start: currentTime,
                sourceStart: clip.sourceStart + removed * clip.speed,
                duration: clip.duration - removed,
              }
            : clip
        ),
      }))
    );
  }

  function trimSelectedClipEnd() {
    if (!selectedClip || selectedClip.type !== "video") return;

    if (
      currentTime <= selectedClip.start + 0.1 ||
      currentTime >= selectedClip.start + selectedClip.duration
    ) {
      return;
    }

    applyTracks((current) =>
      current.map((track) => ({
        ...track,
        clips: track.clips.map((clip) =>
          clip.id === selectedClip.id
            ? { ...clip, duration: currentTime - clip.start }
            : clip
        ),
      }))
    );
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
        speed: clip.speed,
        effects: clip.effects,
        color: clip.color,
      }));

    if (!clips.length) {
      alert("Add a video clip before exporting.");
      return;
    }

    void exportState.exportVideo(
      videoFile, effects, speed, undefined, clips, audioFile,
      { ratio, fit },
      { volume: audioVolume, offset: audioOffset, fadeIn: audioFadeIn, fadeOut: audioFadeOut }
    );
  }

  const selectedTool = tools.find((tool) => tool.id === activeTool);

  if (view === "home") {
    return (
      <HomeScreen
        projects={projects}
        theme={theme}
        exportPreference={exportPreference}
        onThemeChange={setTheme}
        onExportPreferenceChange={setExportPreference}
        onNewProjects={(files) => void beginProjects(files)}
        onOpenProject={(project) => void openProject(project)}
        onRenameProject={(project) => void renameProject(project)}
        onDeleteProject={(project) => void removeProject(project)}
        onClearProjects={() => void clearAllProjects()}
      />
    );
  }

  return (
    <main className="sc-editor">
      <header className="sc-topbar">
        <button
          className="sc-back-button"
          onClick={() => void leaveEditor()}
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

        <div
          ref={previewStageRef}
          className={`sc-preview-stage ${isFullscreen ? "is-fullscreen" : ""}`}
        >
          {videoUrl ? (
            <div
              className="sc-video-canvas"
              style={{
                aspectRatio: ratio === "auto" ? undefined : ratio,
                position: "relative",
                overflow: "hidden",
              }}
            >
              <video
                ref={videoRef}
                src={videoUrl}
                playsInline
                controls={false}
                style={{
                  ...previewStyle,
                  filter:
                    appliedPreviewStyle.filter === "none"
                      ? previewStyle.filter
                      : `${previewStyle.filter} ${appliedPreviewStyle.filter}`,
                  transform: appliedPreviewStyle.transform,
                }}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
                onLoadedMetadata={(event) => {
                  const value = event.currentTarget.duration;
                  setDuration(value);
                  event.currentTarget.playbackRate = speed;

                  if (Number.isFinite(value) && videoClips.length === 0) {
                    addVideoToTimeline(value);
                  }
                }}
                onTimeUpdate={(event) => {
                  const sourceTime = event.currentTarget.currentTime;
                  const clip = videoClips.find(
                    (item) =>
                      sourceTime >= item.sourceStart - 0.03 &&
                      sourceTime <
                        item.sourceStart + item.duration * item.speed + 0.03
                  );

                  const next = clip
                    ? clip.start +
                      (sourceTime - clip.sourceStart) / clip.speed
                    : sourceTime;

                  compositionTimeRef.current = next;
                  setCurrentTime(Math.max(0, next));

                  if (clip && event.currentTarget.playbackRate !== clip.speed) {
                    event.currentTarget.playbackRate = clip.speed;
                  }
                }}
              />

              {overlayUrl && overlayVisible && (
                <img
                  src={overlayUrl}
                  alt="Image overlay"
                  style={{
                    position: "absolute",
                    inset: "10%",
                    width: "80%",
                    height: "80%",
                    objectFit: "contain",
                    opacity: overlayOpacity / 100,
                    pointerEvents: "none",
                  }}
                />
              )}

              {visibleText.map((layer) => (
                <div
                  key={layer.id}
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "45%",
                    transform: "translate(-50%, -50%)",
                    color: layer.color,
                    fontSize: `${layer.size}px`,
                    fontWeight: 800,
                    textAlign: "center",
                    width: "90%",
                    textShadow: "0 2px 7px #000",
                    pointerEvents: "none",
                  }}
                >
                  {layer.text}
                </div>
              ))}

              {visibleCaptions.map((layer) => (
                <div
                  key={layer.id}
                  style={{
                    position: "absolute",
                    bottom: "8%",
                    left: "5%",
                    width: "90%",
                    textAlign: "center",
                    color: layer.color,
                    fontSize: `${layer.size}px`,
                    fontWeight: 700,
                    textShadow: "0 2px 6px #000",
                    pointerEvents: "none",
                  }}
                >
                  {layer.text}
                </div>
              ))}

              {visibleStickers.map((layer) => (
                <div
                  key={layer.id}
                  style={{
                    position: "absolute",
                    top: "20%",
                    right: "12%",
                    fontSize: 48,
                    pointerEvents: "none",
                  }}
                >
                  {layer.emoji}
                </div>
              ))}
            </div>
          ) : imageUrl ? (
            <div className="sc-video-canvas sc-image-canvas">
              <img src={imageUrl} alt={fileName || "Imported image"} />
            </div>
          ) : (
            <button
              className="sc-empty-preview"
              onClick={() => videoInputRef.current?.click()}
            >
              <span>＋</span>
              <strong>Add a video</strong>
            </button>
          )}

          {videoUrl && (
            <button
              className="sc-fullscreen-button"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? "×" : "⛶"}
            </button>
          )}
        </div>

        <div className="sc-playback-bar">
          <span>{timeLabel(currentTime)}</span>

          <button onClick={() => seek(0)} disabled={!videoUrl}>
            |◀
          </button>

          <button
            className="sc-play-button"
            onClick={togglePlayback}
            disabled={!videoUrl}
          >
            {playing ? "Ⅱ" : "▶"}
          </button>

          <button onClick={() => seek(duration)} disabled={!videoUrl}>
            ▶|
          </button>

          <span>{timeLabel(duration)}</span>
        </div>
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
            <button onClick={() => setPanelOpen(false)}>×</button>
          </header>

          {activeTool === "Edit" && (
            <div className="sc-tool-panel-content">
              <div className="sc-edit-action-grid">
                <button
                  onClick={splitSelectedClip}
                  disabled={!selectedClip || selectedClip.type !== "video"}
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
                  onClick={trimSelectedClipStart}
                  disabled={!selectedClip || selectedClip.type !== "video"}
                >
                  Trim start here
                </button>

                <button
                  onClick={trimSelectedClipEnd}
                  disabled={!selectedClip || selectedClip.type !== "video"}
                >
                  Trim end here
                </button>

                <button onClick={undo} disabled={!pastTracks.length}>
                  Undo
                </button>

                <button onClick={redo} disabled={!futureTracks.length}>
                  Redo
                </button>
              </div>

              <div className="sc-edit-clip-list">
                <strong>Video clips</strong>

                {videoClips.length === 0 ? (
                  <p>Add a video to begin editing.</p>
                ) : (
                  videoClips.map((clip, index) => (
                    <button
                      key={clip.id}
                      className={selectedClipId === clip.id ? "active" : ""}
                      onClick={() => {
                        setSelectedClipId(clip.id);
                        seek(clip.start);
                      }}
                    >
                      <span>
                        {index + 1}. {clip.name}
                      </span>
                      <small>{timeLabel(clip.duration)}</small>
                    </button>
                  ))
                )}
              </div>

              <button onClick={() => seek(0)} disabled={!videoUrl}>
                Go to beginning
              </button>

              <button onClick={() => setFit("contain")} disabled={!videoUrl}>
                Fit
              </button>

              <button onClick={() => setFit("cover")} disabled={!videoUrl}>
                Fill
              </button>

              <button onClick={() => videoInputRef.current?.click()}>
                Replace video
              </button>
            </div>
          )}

          {activeTool === "Audio" && (
            <div className="sc-tool-panel-content">
              <button onClick={() => audioInputRef.current?.click()}>
                ＋ Add audio
              </button>

              {audioFile && (
                <>
                  <p>{audioFile.name}</p>
                  <audio
                    ref={audioRef}
                    src={audioUrl}
                    controls
                    style={{ width: "100%" }}
                  />

                  <label>
                    Added audio volume: {Math.round(audioVolume * 100)}%
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.05"
                      value={audioVolume}
                      onChange={(event) => setAudioVolume(Number(event.target.value))}
                    />
                  </label>

                  <label>
                    Start offset: {audioOffset.toFixed(1)}s
                    <input
                      type="range"
                      min="0"
                      max={Math.max(30, duration)}
                      step="0.1"
                      value={audioOffset}
                      onChange={(event) => setAudioOffset(Number(event.target.value))}
                    />
                  </label>

                  <label>
                    Fade in: {audioFadeIn.toFixed(1)}s
                    <input
                      type="range"
                      min="0"
                      max="10"
                      step="0.1"
                      value={audioFadeIn}
                      onChange={(event) => setAudioFadeIn(Number(event.target.value))}
                    />
                  </label>

                  <label>
                    Fade out: {audioFadeOut.toFixed(1)}s
                    <input
                      type="range"
                      min="0"
                      max="10"
                      step="0.1"
                      value={audioFadeOut}
                      onChange={(event) => setAudioFadeOut(Number(event.target.value))}
                    />
                  </label>

                  <button
                    onClick={() => {
                      if (audioUrl) URL.revokeObjectURL(audioUrl);
                      setAudioFile(null);
                      setAudioUrl("");

                      if (audioRef.current) {
                        audioRef.current.pause();
                      }

                      setTracks((current) =>
                        current.map((track) =>
                          track.type === "audio"
                            ? { ...track, clips: [] }
                            : track
                        )
                      );
                    }}
                  >
                    Remove audio
                  </button>
                </>
              )}
            </div>
          )}

          {activeTool === "Text" && (
            <div className="sc-tool-panel-content">
              <textarea
                value={textValue}
                onChange={(event) => setTextValue(event.target.value)}
                placeholder="Enter your text"
                rows={3}
              />

              <label>
                Text color
                <input
                  type="color"
                  value={textColor}
                  onChange={(event) => setTextColor(event.target.value)}
                />
              </label>

              <label>
                Text size: {textSize}px
                <input
                  type="range"
                  min="12"
                  max="72"
                  value={textSize}
                  onChange={(event) => setTextSize(Number(event.target.value))}
                />
              </label>

              <button
                onClick={addText}
                disabled={!textValue.trim() || !videoUrl}
              >
                Add text to video
              </button>

              {textLayers.map((layer) => (
                <div key={layer.id} className="sc-control">
                  <span>{layer.text}</span>
                  <button
                    onClick={() =>
                      setTextLayers((current) =>
                        current.filter((item) => item.id !== layer.id)
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTool === "Stickers" && (
            <div className="sc-tool-panel-content">
              <p>Choose a sticker</p>

              <div className="sc-speed-options">
                {["❤️", "⭐", "🔥", "😂", "✨", "🎉", "🌸", "💯", "👍", "🎵"].map(
                  (emoji) => (
                    <button
                      key={emoji}
                      onClick={() => addSticker(emoji)}
                      disabled={!videoUrl}
                      style={{ fontSize: 24 }}
                    >
                      {emoji}
                    </button>
                  )
                )}
              </div>

              {stickers.map((sticker) => (
                <div key={sticker.id} className="sc-control">
                  <span>{sticker.emoji}</span>
                  <button
                    onClick={() =>
                      setStickers((current) =>
                        current.filter((item) => item.id !== sticker.id)
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTool === "Overlay" && (
            <div className="sc-tool-panel-content">
              <button onClick={() => overlayInputRef.current?.click()}>
                ＋ Add image overlay
              </button>

              {overlayFile && (
                <>
                  <p>{overlayFile.name}</p>

                  <label>
                    Opacity: {overlayOpacity}%
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={overlayOpacity}
                      onChange={(event) =>
                        setOverlayOpacity(Number(event.target.value))
                      }
                    />
                  </label>

                  <button onClick={() => setOverlayVisible((value) => !value)}>
                    {overlayVisible ? "Hide overlay" : "Show overlay"}
                  </button>

                  <button
                    onClick={() => {
                      if (overlayUrl) URL.revokeObjectURL(overlayUrl);
                      setOverlayFile(null);
                      setOverlayUrl("");
                    }}
                  >
                    Remove overlay
                  </button>
                </>
              )}
            </div>
          )}

          {activeTool === "Effects" && (
            <div className="sc-tool-panel-content">
              <div className="sc-effect-categories">
                {effectCategories.map((category) => (
                  <button
                    key={category}
                    className={effectCategory === category ? "active" : ""}
                    onClick={() => setEffectCategory(category)}
                  >
                    {category}
                  </button>
                ))}
              </div>

              <div className="sc-effect-grid">
                {effectLibrary
                  .filter((effect) => effect.category === effectCategory)
                  .map((effect) => (
                    <button
                      key={effect.key}
                      className="sc-effect-card"
                      disabled={!videoUrl || !selectedClip}
                      onClick={() => applyEffect(effect.key)}
                      title={effect.description}
                    >
                      <span className={`sc-effect-preview sc-effect-${effect.kind}`} />
                      <strong>{effect.name}</strong>
                    </button>
                  ))}
              </div>

              {selectedClip?.effects.length ? (
                <div className="sc-applied-effects">
                  <strong>Applied to {selectedClip.name}</strong>
                  {selectedClip.effects.map((effect, index) => (
                    <div
                      key={effect.id}
                      className={selectedAppliedEffectId === effect.id ? "sc-applied-effect active" : "sc-applied-effect"}
                    >
                      <button onClick={() => setSelectedAppliedEffectId(effect.id)}>
                        <span>{effect.name}</span>
                        <small>{Math.round(effect.intensity)}%</small>
                      </button>
                      <div className="sc-applied-actions">
                        <button onClick={() => moveAppliedEffect(effect.id, -1)} disabled={index === 0} aria-label="Move effect up">↑</button>
                        <button onClick={() => moveAppliedEffect(effect.id, 1)} disabled={index === selectedClip.effects.length - 1} aria-label="Move effect down">↓</button>
                        <button onClick={() => removeAppliedEffect(effect.id)} aria-label={`Remove ${effect.name}`}>×</button>
                      </div>
                    </div>
                  ))}

                  {selectedClip.effects.map((effect) =>
                    selectedAppliedEffectId === effect.id ? (
                      <div className="sc-effect-settings" key={`${effect.id}-settings`}>
                        <strong>{effect.name} settings</strong>
                        {(["intensity", "duration", "speed", "scale", "direction"] as const)
                          .filter((control) => {
                            const definition = effectLibrary.find((item) => item.key === effect.key);
                            return definition?.controls.includes(control);
                          })
                          .map((control) => (
                            <label key={control}>
                              {control[0].toUpperCase() + control.slice(1)}
                              <output>{Math.round(effect[control])}%</output>
                              <input
                                type="range"
                                min={control === "direction" ? -100 : 0}
                                max="100"
                                value={effect[control]}
                                onChange={(event) =>
                                  updateAppliedEffect(effect.id, { [control]: Number(event.target.value) })
                                }
                              />
                            </label>
                          ))}
                      </div>
                    ) : null
                  )}
                </div>
              ) : (
                <p>Select a clip, then tap an effect to apply it.</p>
              )}
            </div>
          )}

          {activeTool === "Filters" && (
            <div className="sc-tool-panel-content">
              <div className="sc-filter-grid">
                {filterLooks.map((filter) => (
                  <button
                    key={filter}
                    className={selectedFilter === filter ? "active" : ""}
                    disabled={!videoUrl}
                    onClick={() => applyFilter(filter, filterIntensity)}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              <div className="sc-control">
                <label>
                  {selectedFilter} intensity
                  <output>{Math.round(filterIntensity)}%</output>
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={filterIntensity}
                  disabled={!videoUrl}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    setFilterIntensity(value);
                    applyFilter(selectedFilter, value);
                  }}
                />
              </div>

              <button onClick={() => applyFilter("Natural", 0)} disabled={!videoUrl}>
                Reset filter
              </button>
            </div>
          )}

          {activeTool === "Captions" && (
            <div className="sc-tool-panel-content">
              <textarea
                rows={3}
                value={captionValue}
                onChange={(event) => setCaptionValue(event.target.value)}
                placeholder="Type a caption for this moment"
              />

              <button
                onClick={addCaption}
                disabled={!captionValue.trim() || !videoUrl}
              >
                Add caption at current position
              </button>

              {captionLayers.map((layer) => (
                <div key={layer.id} className="sc-control">
                  <span>{layer.text}</span>
                  <button
                    onClick={() =>
                      setCaptionLayers((current) =>
                        current.filter((item) => item.id !== layer.id)
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTool === "Enhance" && (
            <div className="sc-tool-panel-content">
              <button
                disabled={!videoUrl}
                onClick={() =>
                  setEffects((current) => ({
                    ...current,
                    brightness: 108,
                    contrast: 108,
                    saturation: 112,
                    blur: 0,
                  }))
                }
              >
                Auto enhance
              </button>

              <button
                disabled={!videoUrl}
                onClick={() =>
                  setEffects((current) => ({
                    ...current,
                    brightness: 115,
                    contrast: 105,
                    saturation: 105,
                  }))
                }
              >
                Brighten video
              </button>

              <button
                disabled={!videoUrl}
                onClick={() =>
                  setEffects((current) => ({
                    ...current,
                    blur: 0,
                    contrast: 115,
                  }))
                }
              >
                Sharpen appearance
              </button>

              <button
                disabled={!videoUrl}
                onClick={() => setEffects(defaults)}
              >
                Reset enhancement
              </button>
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

              <button onClick={() => setEffects(defaults)}>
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
                  onChange={(event) => updateSpeed(Number(event.target.value))}
                />
              </div>

              <div className="sc-speed-options">
                {speedOptions.map((value) => (
                  <button
                    key={value}
                    className={speed === value ? "active" : ""}
                    disabled={!videoUrl}
                    onClick={() => updateSpeed(value)}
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
        ref={videoInputRef}
        className="sc-hidden-input"
        type="file"
        accept="video/*"
        onChange={importVideo}
      />

      <input
        ref={audioInputRef}
        className="sc-hidden-input"
        type="file"
        accept="audio/*"
        onChange={importAudio}
      />

      <input
        ref={overlayInputRef}
        className="sc-hidden-input"
        type="file"
        accept="image/*"
        onChange={importOverlay}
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
