
"use client";

type Props = {
  open: boolean;
  fileName: string;
  isExporting: boolean;
  progress: number;
  status: string;
  error: string;
  outputUrl: string;
  outputName: string;
  onClose: () => void;
  onExport: () => void;
  onDownload: () => void;
};

export default function ExportPanel({
  open,
  fileName,
  isExporting,
  progress,
  status,
  error,
  outputUrl,
  outputName,
  onClose,
  onExport,
  onDownload,
}: Props) {
  if (!open) return null;

  return (
    <div
      className="sc-export-backdrop"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !isExporting
        ) {
          onClose();
        }
      }}
    >
      <section
        className="sc-export-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sc-export-title"
      >
        <header className="sc-export-heading">
          <div>
            <span className="eyebrow">
              SCANTY CUT STUDIO
            </span>

            <h2 id="sc-export-title">
              Export your video
            </h2>

            <p>
              Your edits will be rendered into a
              downloadable MP4.
            </p>
          </div>

          <button
            className="sc-export-close"
            onClick={onClose}
            disabled={isExporting}
            aria-label="Close"
          >
            ×
          </button>
        </header>

        <div className="sc-export-file">
          <span className="sc-export-mp4">MP4</span>

          <div>
            <strong title={fileName}>
              {fileName || "Untitled video"}
            </strong>

            <small>
              Local video · Browser processing
            </small>
          </div>
        </div>

        {error && (
          <div className="sc-export-error" role="alert">
            <strong>Export failed</strong>
            <p>{error}</p>
          </div>
        )}

        {(isExporting || outputUrl) && (
          <div className="sc-export-progress">
            <div>
              <strong>
                {status || "Preparing export…"}
              </strong>

              <span>{progress}%</span>
            </div>

            <div
              className="sc-export-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <span style={{ width: `${progress}%` }} />
            </div>

            {isExporting && (
              <small>
                Keep this tab open while your video is rendering.
              </small>
            )}
          </div>
        )}

        <div className="sc-export-includes">
          <span>✓ Visual adjustments included</span>
          <span>✓ Playback speed and audio timing included</span>
          <span>✓ MP4 · H.264 video · AAC audio</span>
        </div>

        <footer className="sc-export-actions">
          <button
            className="button button-secondary"
            onClick={onClose}
            disabled={isExporting}
          >
            {outputUrl ? "Close" : "Cancel"}
          </button>

          {outputUrl ? (
            <button
              className="button button-primary"
              onClick={onDownload}
            >
              Download MP4 ↓
            </button>
          ) : (
            <button
              className="button button-primary"
              onClick={onExport}
              disabled={isExporting}
            >
              {isExporting
                ? "Exporting…"
                : "Start MP4 export ↗"}
            </button>
          )}
        </footer>

        <p className="sc-export-privacy">
          Your source video is processed in this browser
          and is not uploaded to an editing service.
        </p>
      </section>

      <style jsx>{`
        .sc-export-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: grid;
          place-items: center;
          padding: 18px;
          background: rgba(3, 5, 10, .78);
          backdrop-filter: blur(9px);
        }

        .sc-export-dialog {
          width: min(100%, 480px);
          padding: 25px;
          border: 1px solid #3b354d;
          border-radius: 16px;
          background: #151822;
          color: #f3f0fa;
          box-shadow: 0 25px 90px #0009;
        }

        .sc-export-heading {
          display: flex;
          justify-content: space-between;
          gap: 16px;
        }

        .sc-export-heading h2 {
          margin: 7px 0;
          font: 700 22px Manrope, Arial, sans-serif;
        }

        .sc-export-heading p,
        .sc-export-privacy {
          margin: 0;
          color: #9aa2b4;
          font-size: 12px;
          line-height: 1.6;
        }

        .sc-export-close {
          width: 32px;
          height: 32px;
          border: 1px solid #393448;
          border-radius: 8px;
          background: #211e2b;
          color: #ddd;
          font-size: 22px;
        }

        .sc-export-file {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 22px 0;
          padding: 13px;
          border: 1px solid #343244;
          border-radius: 10px;
          background: #1b1e2a;
        }

        .sc-export-mp4 {
          padding: 10px;
          border-radius: 7px;
          background: #382a50;
          color: #d8c4ff;
          font-size: 11px;
          font-weight: 800;
        }

        .sc-export-file div {
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: 5px;
        }

        .sc-export-file strong {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 12px;
        }

        .sc-export-file small,
        .sc-export-progress small {
          color: #929bad;
          font-size: 10px;
        }

        .sc-export-error {
          padding: 12px;
          border: 1px solid #713d48;
          border-radius: 8px;
          background: #351e27;
          color: #ffdce1;
        }

        .sc-export-error p {
          margin: 5px 0 0;
          font-size: 11px;
          line-height: 1.5;
        }

        .sc-export-progress {
          margin: 18px 0;
        }

        .sc-export-progress > div:first-child {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 9px;
          font-size: 11px;
        }

        .sc-export-progress > div:first-child span {
          color: #d0b8ff;
          font-variant-numeric: tabular-nums;
        }

        .sc-export-track {
          height: 7px;
          overflow: hidden;
          border-radius: 20px;
          background: #303243;
        }

        .sc-export-track span {
          display: block;
          height: 100%;
          border-radius: 20px;
          background: linear-gradient(
            90deg,
            #8c69c7,
            #d3b8ff
          );
          transition: width .2s;
        }

        .sc-export-progress small {
          display: block;
          margin-top: 9px;
        }

        .sc-export-includes {
          display: grid;
          gap: 10px;
          margin: 20px 0;
          padding: 15px;
          border: 1px solid #303344;
          border-radius: 9px;
          color: #c5c9d5;
          font-size: 11px;
        }

        .sc-export-actions {
          display: flex;
          justify-content: flex-end;
          gap: 9px;
          margin-top: 21px;
        }

        .sc-export-privacy {
          margin-top: 14px;
          text-align: center;
          font-size: 10px;
        }

        @media (max-width: 480px) {
          .sc-export-dialog {
            padding: 19px;
          }

          .sc-export-heading h2 {
            font-size: 19px;
          }

          .sc-export-actions {
            flex-direction: column-reverse;
          }

          .sc-export-actions :global(button) {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
