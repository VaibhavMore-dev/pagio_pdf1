/**
 * Downloads a PDF Blob via a temporary same-origin object URL and revokes it promptly.
 */
export function downloadPdfBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Delay revocation slightly so mobile browsers finish initiating the save stream
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export type SharePdfResult = 'shared' | 'cancelled' | 'fallback-downloaded';

/**
 * Shares a PDF using the Web Share API when file sharing is supported,
 * falling back cleanly to direct download when unsupported.
 */
export async function sharePdfBlob(blob: Blob, filename: string): Promise<SharePdfResult> {
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File === 'function'
  ) {
    try {
      const file = new File([blob], filename, { type: 'application/pdf' });
      const canShareFiles =
        typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] });
      if (canShareFiles) {
        await navigator.share({
          files: [file],
          title: filename,
        });
        return 'shared';
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to direct download on unexpected share failure
    }
  }

  downloadPdfBlob(blob, filename);
  return 'fallback-downloaded';
}
