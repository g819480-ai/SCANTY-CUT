export type EffectCategory =
  | "Basic Effects"
  | "Glitch Effects"
  | "Light Effects"
  | "Lens and Distortion"
  | "Retro and Film"
  | "Creative Effects";

export type EffectKind =
  | "blur"
  | "glow"
  | "sharpen"
  | "vignette"
  | "noise"
  | "pixelate"
  | "glitch"
  | "scanlines"
  | "flicker"
  | "light"
  | "mirror"
  | "distort"
  | "retro"
  | "mono"
  | "sepia"
  | "shake"
  | "zoom"
  | "pulse"
  | "strobe"
  | "freeze"
  | "creative";

export type AppliedEffect = {
  id: string;
  key: string;
  name: string;
  category: EffectCategory;
  kind: EffectKind;
  intensity: number;
  duration: number;
  speed: number;
  scale: number;
  direction: number;
};

export type EffectDefinition = {
  key: string;
  name: string;
  category: EffectCategory;
  kind: EffectKind;
  controls: ("intensity" | "duration" | "speed" | "scale" | "direction")[];
  description: string;
};

const definitions: [EffectCategory, string[], EffectKind][] = [
  ["Basic Effects", ["Motion Blur", "Gaussian Blur", "Radial Blur", "Zoom Blur", "Directional Blur", "Glow", "Soft Focus", "Sharpen", "Vignette", "Film Grain", "Noise", "Mosaic", "Pixelate"], "blur"],
  ["Glitch Effects", ["RGB Split", "Chromatic Aberration", "Digital Glitch", "VHS Glitch", "Signal Distortion", "Scan Lines", "Flicker"], "glitch"],
  ["Light Effects", ["Light Leak", "Lens Flare", "Glow Burst", "Flash", "Neon Glow", "Bloom", "Prism Light", "Light Rays", "Bokeh"], "light"],
  ["Lens and Distortion", ["Fisheye", "Barrel Distortion", "Wave", "Ripple", "Swirl", "Bulge", "Pinch", "Perspective Distortion", "Mirror", "Kaleidoscope"], "distort"],
  ["Retro and Film", ["VHS", "Retro Film", "Vintage", "8mm Film", "Old Camera", "Film Burn", "Dust and Scratches", "Sepia", "Black and White", "Cinematic Grain"], "retro"],
  ["Creative Effects", ["Shake", "Camera Shake", "Pulse", "Zoom In", "Zoom Out", "Flash Transition", "Spin", "Blur Transition", "Strobe", "Freeze Frame"], "creative"],
];

const kindForName = (name: string, fallback: EffectKind): EffectKind => {
  if (/blur/i.test(name)) return "blur";
  if (/grain|noise|dust/i.test(name)) return "noise";
  if (/mosaic|pixelate/i.test(name)) return "pixelate";
  if (/glow|bloom|light|flare|flash|neon|bokeh/i.test(name)) return "light";
  if (/mirror|kaleidoscope|fisheye|barrel|wave|ripple|swirl|bulge|pinch|perspective/i.test(name)) return name === "Mirror" ? "mirror" : "distort";
  if (/sepia/i.test(name)) return "sepia";
  if (/black and white/i.test(name)) return "mono";
  if (/vhs|retro|vintage|film|old camera/i.test(name)) return "retro";
  if (/shake/i.test(name)) return "shake";
  if (/zoom/i.test(name)) return "zoom";
  if (/spin/i.test(name)) return "distort";
  if (/pulse/i.test(name)) return "pulse";
  if (/strobe/i.test(name)) return "strobe";
  if (/freeze/i.test(name)) return "freeze";
  if (/scan lines/i.test(name)) return "scanlines";
  if (/flicker/i.test(name)) return "flicker";
  if (/sharpen/i.test(name)) return "sharpen";
  if (/vignette/i.test(name)) return "vignette";
  return fallback;
};

export const effectLibrary: EffectDefinition[] = definitions.flatMap(
  ([category, names, fallback]) =>
    names.map((name) => {
      const kind = kindForName(name, fallback);
      const controls: EffectDefinition["controls"] = ["intensity", "duration"];
      if (["zoom", "distort", "pixelate"].includes(kind)) controls.push("scale");
      if (["shake", "distort", "glitch"].includes(kind)) controls.push("direction");
      return {
        key: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        name,
        category,
        kind,
        controls,
        description: `${name} applied to the selected clip`,
      };
    })
);

export const effectCategories = Array.from(
  new Set(effectLibrary.map((effect) => effect.category))
);

export function makeAppliedEffect(definition: EffectDefinition): AppliedEffect {
  return {
    id: crypto.randomUUID(),
    key: definition.key,
    name: definition.name,
    category: definition.category,
    kind: definition.kind,
    intensity: 50,
    duration: 100,
    speed: 50,
    scale: 50,
    direction: 0,
  };
}

export function effectPreviewStyle(effects: AppliedEffect[]) {
  const filters: string[] = [];
  const transforms: string[] = [];

  for (const effect of effects) {
    const amount = effect.intensity / 100;
    switch (effect.kind) {
      case "blur":
        filters.push(`blur(${(amount * 8).toFixed(2)}px)`);
        break;
      case "glow":
      case "light":
        filters.push(`brightness(${(100 + amount * 35).toFixed(1)}%)`, `saturate(${(100 + amount * 40).toFixed(1)}%)`, `drop-shadow(0 0 ${(amount * 18).toFixed(1)}px #fff8)`);
        break;
      case "sharpen":
        filters.push(`contrast(${(100 + amount * 45).toFixed(1)}%)`, `saturate(${(100 + amount * 20).toFixed(1)}%)`);
        break;
      case "vignette":
        filters.push(`contrast(${(100 + amount * 18).toFixed(1)}%)`);
        break;
      case "noise":
        filters.push(`contrast(${(100 + amount * 25).toFixed(1)}%)`);
        break;
      case "pixelate":
        filters.push(`contrast(${(100 + amount * 20).toFixed(1)}%)`);
        break;
      case "glitch":
        filters.push(`contrast(${(100 + amount * 45).toFixed(1)}%)`, `saturate(${(100 + amount * 80).toFixed(1)}%)`, `hue-rotate(${(amount * 24).toFixed(1)}deg)`);
        transforms.push(`skewX(${((effect.direction / 100) * amount * 3).toFixed(2)}deg)`);
        break;
      case "scanlines":
        filters.push(`contrast(${(100 + amount * 35).toFixed(1)}%)`);
        break;
      case "flicker":
      case "strobe":
        filters.push(`brightness(${(100 + amount * 45).toFixed(1)}%)`);
        break;
      case "mirror":
        transforms.push("scaleX(-1)");
        break;
      case "distort":
        transforms.push(`scale(${(1 + amount * 0.12).toFixed(3)})`, `skew(${((effect.direction / 100) * amount * 5).toFixed(2)}deg, ${((effect.scale - 50) / 100 * amount * 5).toFixed(2)}deg)`);
        break;
      case "retro":
        filters.push(`sepia(${(amount * 45).toFixed(1)}%)`, `contrast(${(100 + amount * 18).toFixed(1)}%)`, `saturate(${(100 - amount * 20).toFixed(1)}%)`);
        break;
      case "sepia":
        filters.push(`sepia(${(amount * 100).toFixed(1)}%)`);
        break;
      case "mono":
        filters.push(`grayscale(${(amount * 100).toFixed(1)}%)`);
        break;
      case "shake":
        transforms.push(`translate(${((effect.direction / 100) * amount * 3).toFixed(2)}px, ${((effect.scale - 50) / 100 * amount * 3).toFixed(2)}px)`);
        break;
      case "zoom":
        transforms.push(`scale(${(1 + (effect.key.includes("out") ? -1 : 1) * amount * 0.15).toFixed(3)})`);
        break;
      case "pulse":
        filters.push(`brightness(${(100 + amount * 20).toFixed(1)}%)`);
        break;
      case "freeze":
        filters.push("saturate(0.9)");
        break;
    }
  }

  return {
    filter: filters.join(" ") || "none",
    transform: transforms.join(" ") || "none",
  };
}

export function effectFfmpegFilters(effects: AppliedEffect[]) {
  const filters: string[] = [];
  for (const effect of effects) {
    const amount = effect.intensity / 100;
    switch (effect.kind) {
      case "blur": filters.push(`boxblur=${Math.max(1, Math.round(amount * 8))}:1`); break;
      case "glow":
      case "light": filters.push(`eq=brightness=${(amount * 0.18).toFixed(3)}:saturation=${(1 + amount * 0.35).toFixed(3)}`); break;
      case "sharpen": filters.push(`unsharp=5:5:${(amount * 2).toFixed(2)}:5:5:0`); break;
      case "vignette": filters.push(`vignette=angle=${(Math.PI / 4 * amount).toFixed(4)}`); break;
      case "noise": filters.push(`noise=alls=${Math.max(1, Math.round(amount * 24))}:allf=t+u`); break;
      case "pixelate": filters.push(`scale=iw/${Math.max(2, Math.round(2 + amount * 10))}:ih/${Math.max(2, Math.round(2 + amount * 10))},scale=iw*${Math.max(2, Math.round(2 + amount * 10))}:ih*${Math.max(2, Math.round(2 + amount * 10))}:flags=neighbor`); break;
      case "glitch": filters.push(`eq=contrast=${(1 + amount * 0.35).toFixed(3)}:saturation=${(1 + amount * 0.5).toFixed(3)}`); break;
      case "scanlines": filters.push("noise=alls=8:allf=t"); break;
      case "flicker":
      case "strobe": filters.push(`eq=brightness=${(amount * 0.15).toFixed(3)}`); break;
      case "mirror": filters.push("hflip"); break;
      case "distort": filters.push(`scale=iw*${(1 + amount * 0.05).toFixed(3)}:ih*${(1 + amount * 0.05).toFixed(3)},crop=iw/${(1 + amount * 0.05).toFixed(3)}:ih/${(1 + amount * 0.05).toFixed(3)}`); break;
      case "retro": filters.push(`eq=contrast=${(1 + amount * 0.15).toFixed(3)}:saturation=${(1 - amount * 0.12).toFixed(3)}`, `noise=alls=${Math.max(1, Math.round(amount * 10))}:allf=t+u`); break;
      case "sepia": filters.push(`colorchannelmixer=rr=1:rg=${(amount * 0.25).toFixed(3)}:rb=0:gr=${(amount * 0.1).toFixed(3)}:gg=1:gb=0:br=0:bg=${(amount * 0.15).toFixed(3)}:bb=1`); break;
      case "mono": filters.push(`hue=s=${(1 - amount).toFixed(3)}`); break;
      case "shake": filters.push("crop=iw-8:ih-8:4:4"); break;
      case "zoom": filters.push(`scale=iw*${(1 + amount * 0.12).toFixed(3)}:ih*${(1 + amount * 0.12).toFixed(3)},crop=iw/${(1 + amount * 0.12).toFixed(3)}:ih/${(1 + amount * 0.12).toFixed(3)}`); break;
      case "pulse": filters.push(`eq=brightness=${(amount * 0.08).toFixed(3)}`); break;
      case "freeze": break;
    }
  }
  return filters;
}
