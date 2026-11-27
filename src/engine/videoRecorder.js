/**
 * Browser-native 1-click 3D Canvas Video Recorder using MediaRecorder.
 * Captures the Three.js WebGL canvas at 30 FPS and downloads a .webm walkthrough video.
 */
export class WalkthroughRecorder {
  constructor(canvas, onStateChange) {
    this.canvas = canvas;
    this.onStateChange = onStateChange;
    this.recorder = null;
    this.chunks = [];
    this.isRecording = false;
    this.startTime = 0;
    this.timerInterval = null;
  }

  static isSupported() {
    return typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';
  }

  start(filename = 'Flat-601-Gini-Sanskruti-Walkthrough.webm') {
    if (this.isRecording) return false;
    if (!WalkthroughRecorder.isSupported()) {
      alert('Video recording is not supported in this browser. Please use Chrome, Edge, or Firefox.');
      return false;
    }

    const mimeCandidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

    const stream = this.canvas.captureStream(30);
    this.chunks = [];
    this.recorder = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: 6_000_000
    });

    this.recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.chunks.push(e.data);
    };

    this.recorder.onstop = () => {
      clearInterval(this.timerInterval);
      const blob = new Blob(this.chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      stream.getTracks().forEach((t) => t.stop());

      this.isRecording = false;
      this.onStateChange?.({ recording: false, elapsedSec: 0 });
    };

    this.recorder.start(500);
    this.isRecording = true;
    this.startTime = Date.now();
    this.onStateChange?.({ recording: true, elapsedSec: 0 });

    this.timerInterval = setInterval(() => {
      const elapsedSec = Math.floor((Date.now() - this.startTime) / 1000);
      this.onStateChange?.({ recording: true, elapsedSec });
    }, 500);

    return true;
  }

  stop() {
    if (!this.isRecording || !this.recorder) return;
    if (this.recorder.state !== 'inactive') {
      this.recorder.stop();
    }
  }
}
