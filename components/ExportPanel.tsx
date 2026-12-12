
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
            <span className="sc-export-eyebrow">
              SCANTY CUT
            </span>
            <h2 id="sc-export-title">Export</h2>
            <p>Render your edited video as an MP4 file.</p>
          </div>

          <button
            className="sc-export-close"
            onClick={onClose}
            disabled={isExporting}
            aria-label="Close export"
          >
            ×
          </button>
        </header>

        <div className="sc-export-file">
          <div className="sc-export-file-icon">MP4</div>
          <div className="sc-export-file-info">
            <strong title={fileName}>
              {fileName || "Untitled video"}
            </strong>
            <span>Video export</span>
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
            <div className="sc-export-progress-label">
              <strong>{status || "Preparing export..."}</strong>
              <span>{progress}%</span>
            </div>

            <div
              className="sc-export-progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <span style={{ width: `${progress}%` }} />
            </div>

            {isExporting && (
              <small>
                Keep this tab open while rendering.
              </small>
            )}
          </div>
        )}

        <div className="sc-export-details">
          <div>
            <span>Format</span>
            <strong>MP4</strong>
          </div>
          <div>
            <span>Video codec</span>
            <strong>H.264</strong>
          </div>
          <div>
            <span>Audio codec</span>
            <strong>AAC</strong>
          </div>
        </div>

        <footer className="sc-export-actions">
          <button
            className="sc-export-secondary"
            onClick={onClose}
            disabled={isExporting}
          >
            {outputUrl ? "Close" : "Cancel"}
          </button>

          {outputUrl ? (
            <button
              className="sc-export-primary"
              onClick={onDownload}
            >
              Download video ↓
            </button>
          ) : (
            <button
              className="sc-export-primary"
              onClick={onExport}
              disabled={isExporting}
            >
              {isExporting ? "Exporting..." : "Start export"}
            </button>
          )}
        </footer>
      </section>

      <style jsx>{`
        .sc-export-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: grid;
          place-items: center;
          padding: 16px;
          background: rgba(20, 20, 25, .42);
          backdrop-filter: blur(5px);
        }

        .sc-export-dialog {
          width: min(100%, 440px);
          padding: 22px;
          border: 1px solid #e9e9ed;
          border-radius: 15px;
          background: #fff;
          color: #202027;
          box-shadow: 0 18px 65px rgba(0,0,0,.16);
        }

        .sc-export-heading {
          display: flex;
          justify-content: space-between;
          gap: 14px;
        }

        .sc-export-eyebrow {
          color: #777780;
          font-size: 10px;
          font-weight: 750;
          letter-spacing: 1px;
        }

        .sc-export-heading h2 {
          margin: 7px 0 5px;
          font-size: 22px;
          font-weight: 750;
        }

        .sc-export-heading p {
          margin: 0;
          color: #85858e;
          font-size: 12px;
        }

        .sc-export-close {
          width: 32px;
          height: 32px;
          border: 0;
          border-radius: 50%;
          background: #f3f3f5;
          color: #44444c;
          font-size: 22px;
        }

        .sc-export-file {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 22px 0;
          padding: 13px;
          border: 1px solid #ececf0;
          border-radius: 10px;
          background: #fafafd;
        }

        .sc-export-file-icon {
          padding: 10px;
          border-radius: 7px;
          background: #eeecff;
          color: #675cff;
          font-size: 11px;
          font-weight: 800;
        }

        .sc-export-file-info {
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: 5px;
        }

        .sc-export-file-info strong {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 12px;
        }

        .sc-export-file-info span {
          color: #898992;
          font-size: 10px;
        }

        .sc-export-error {
          padding: 12px;
          border: 1px solid #f0c9ce;
          border-radius: 8px;
          background: #fff4f5;
          color: #a42d3d;
        }

        .sc-export-error p {
          margin: 5px 0 0;
          font-size: 11px;
          line-height: 1.5;
        }

        .sc-export-progress {
          margin: 18px 0;
        }

        .sc-export-progress-label {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 9px;
          font-size: 11px;
        }

        .sc-export-progress-label span {
          color: #675cff;
          font-variant-numeric: tabular-nums;
        }

        .sc-export-progress-track {
          height: 7px;
          overflow: hidden;
          border-radius: 20px;
          background: #eeeeF2;
        }

        .sc-export-progress-track span {
          display: block;
          height: 100%;
          border-radius: 20px;
          background: #675cff;
          transition: width .2s;
        }

        .sc-export-progress small {
          display: block;
          margin-top: 9px;
          color: #85858e;
          font-size: 10px;
        }

        .sc-export-details {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
          margin: 18px 0;
        }

        .sc-export-details div {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 11px 8px;
          border: 1px solid #ededf0;
          border-radius: 8px;
          background: #fafafd;
        }

        .sc-export-details span {
          color: #898992;
          font-size: 10px;
        }

        .sc-export-details strong {
          font-size: 12px;
        }

        .sc-export-actions {
          display: flex;
          justify-content: flex-end;
          gap: 9px;
          margin-top: 20px;
        }

        .sc-export-actions button {
          min-height: 38px;
          padding: 0 16px;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 700;
        }

        .sc-export-secondary {
          border: 1px solid #e5e5e9;
          background: #fff;
          color: #45454d;
        }

        .sc-export-primary {
          border: 1px solid #675cff;
          background: #675cff;
          color: #fff;
        }

        .sc-export-actions button:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        @media (max-width: 480px) {
          .sc-export-dialog {
            padding: 18px;
          }

          .sc-export-actions {
            flex-direction: column-reverse;
          }

          .sc-export-actions button {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
