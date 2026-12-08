export class CinematicGlowChild extends JSWindowActorChild {
  receiveMessage(message) {
    if (message.name !== "frame") return null;
    const doc = this.document;
    if (!doc || doc.fullscreenElement || doc.hidden) return null;

    let video = null;
    let area = 0;
    for (const candidate of doc.querySelectorAll("video")) {
      if (candidate.readyState < 2 || !candidate.videoWidth) continue;
      const rect = candidate.getBoundingClientRect();
      const size = rect.width * rect.height;
      if (size > area) {
        video = candidate;
        area = size;
      }
    }
    if (!video || area < 200 * 120) return null;

    const { width, height } = message.data;
    if (!this.canvas) {
      this.canvas = doc.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
      this.context = this.canvas.getContext("2d", { willReadFrequently: true });
    }
    this.canvas.width = width;
    this.canvas.height = height;

    let pixels;
    try {
      this.context.drawImage(video, 0, 0, width, height);
      pixels = this.context.getImageData(0, 0, width, height).data;
    } catch {
      return null;
    }

    const rect = video.getBoundingClientRect();
    return {
      width,
      height,
      pixels: new Uint8ClampedArray(pixels),
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      playing: !video.paused,
    };
  }
}
