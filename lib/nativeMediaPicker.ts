import { Capacitor, registerPlugin } from "@capacitor/core";

type NativeMediaKind = "video" | "photo";

type NativePickedFile = {
  uri: string;
  name: string;
  mimeType: string;
  size: number;
};

type ScantyMediaPickerPlugin = {
  pick(options: { kind: NativeMediaKind }): Promise<{ files: NativePickedFile[] }>;
};

const ScantyMediaPicker = registerPlugin<ScantyMediaPickerPlugin>("ScantyMediaPicker");

export function isNativeMediaPickerAvailable() {
  return Capacitor.isNativePlatform();
}

/**
 * Uses the native PHPicker bridge on an installed Capacitor app. The bridge
 * returns file URLs rather than base64 so large videos do not get duplicated
 * through the JavaScript bridge. A normal browser returns null and continues
 * through the existing <input type=file> fallback.
 */
export async function pickNativeMedia(kind: NativeMediaKind): Promise<File[] | null> {
  if (!isNativeMediaPickerAvailable()) return null;

  const { files } = await ScantyMediaPicker.pick({ kind });
  const orderedFiles: File[] = [];

  for (const file of files) {
    const response = await fetch(Capacitor.convertFileSrc(file.uri));
    if (!response.ok) throw new Error(`Could not read selected media: ${response.status}`);
    const blob = await response.blob();
    orderedFiles.push(new File([blob], file.name, {
      type: file.mimeType || blob.type || (kind === "video" ? "video/mp4" : "image/jpeg"),
      lastModified: Date.now(),
    }));
  }

  return orderedFiles;
}
