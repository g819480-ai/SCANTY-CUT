
# SCANTY CUT MP4 Export — integration

## 1. Copy the files

Add these files to the matching folders:

- lib/ffmpeg.ts
- hooks/useVideoExport.ts
- components/ExportPanel.tsx

Install the FFmpeg dependencies:

npm install @ffmpeg/ffmpeg @ffmpeg/util

## 2. Connect app/page.tsx

Add these imports:

import ExportPanel from "@/components/ExportPanel";
import { useVideoExport } from "@/hooks/useVideoExport";

Inside the Home component, add:

const [videoFile, setVideoFile] = useState<File | null>(null);
const [exportOpen, setExportOpen] = useState(false);
const exportState = useVideoExport();

Inside the existing uploadVideo function, after validating the
selected file, add:

setVideoFile(file);
exportState.clearExport();

Replace the current Export video button's onClick with:

onClick={() => {
  if (!videoFile) {
    alert("Import a video before exporting.");
    return;
  }

  exportState.clearExport();
  setExportOpen(true);
}}

Immediately before the final closing </main>, add:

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
  onExport={() => {
    if (videoFile) {
      void exportState.exportVideo(videoFile, effects, speed);
    }
  }}
  onDownload={exportState.downloadExport}
/>

## 3. Build and test

npm install
npm run build
npm run dev

Test with a short MP4 first.

## Notes

- FFmpeg WebAssembly is loaded from jsDelivr on first export.
- Video effects and playback speed are applied during MP4 rendering.
- Audio timing is adjusted with FFmpeg's atempo filter.
- Large videos may exceed browser memory limits.
- This first export version handles one source clip, not a multi-clip timeline.
