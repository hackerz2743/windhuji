export function captureVideoFrameAsDataUrl(
  stream: MediaStream,
  maxWidth = 360,
  quality = 0.55
): Promise<string | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;

    const cleanup = () => {
      video.srcObject = null;
    };

    video.onloadedmetadata = () => {
      video
        .play()
        .then(() => {
          const vw = video.videoWidth || maxWidth;
          const vh = video.videoHeight || Math.round((maxWidth * 9) / 16);
          const scale = Math.min(1, maxWidth / vw);
          const w = Math.max(1, Math.round(vw * scale));
          const h = Math.max(1, Math.round(vh * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            cleanup();
            resolve(null);
            return;
          }
          ctx.drawImage(video, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          cleanup();
          resolve(dataUrl);
        })
        .catch(() => {
          cleanup();
          resolve(null);
        });
    };

    video.onerror = () => {
      cleanup();
      resolve(null);
    };
  });
}
