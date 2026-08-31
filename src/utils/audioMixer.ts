/**
 * Web Audio API Mixer for Host & Viewer
 * Mixes microphone audio with screen share system audio into a single output MediaStreamTrack
 * Provides real-time volume gain nodes and frequency/volume analysers.
 */

export class AudioMixer {
  private ctx: AudioContext | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private screenSource: MediaStreamAudioSourceNode | null = null;
  private remoteSource: MediaStreamAudioSourceNode | null = null;

  private micGain: GainNode | null = null;
  private screenGain: GainNode | null = null;
  private peerGain: GainNode | null = null;

  private micAnalyser: AnalyserNode | null = null;
  private screenAnalyser: AnalyserNode | null = null;
  private remoteAnalyser: AnalyserNode | null = null;

  private destination: MediaStreamAudioDestinationNode | null = null;

  constructor() {
    // AudioContext will be initialized on first user interaction / capture
  }

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {
        // May fail without user gesture, will auto-resume on next interaction
      });
    }
  }

  /**
   * Set up local mixing of mic and screen streams
   */
  public setupLocalMixer(micStream: MediaStream | null, screenStream: MediaStream | null): MediaStreamTrack | null {
    this.initContext();
    if (!this.ctx) return null;

    if (!this.destination) {
      this.destination = this.ctx.createMediaStreamDestination();
    }

    // 1. Microphone setup
    if (micStream && micStream.getAudioTracks().length > 0) {
      if (this.micSource) {
        try { this.micSource.disconnect(); } catch (e) {}
      }
      try {
        this.micSource = this.ctx.createMediaStreamSource(micStream);
        this.micGain = this.ctx.createGain();
        this.micGain.gain.value = 1.0;

        this.micAnalyser = this.ctx.createAnalyser();
        this.micAnalyser.fftSize = 64;

        this.micSource.connect(this.micGain);
        this.micGain.connect(this.micAnalyser);
        this.micGain.connect(this.destination);
      } catch (e) {
        console.warn("Could not attach mic audio track to mixer:", e);
      }
    }

    // 2. Screen System Audio setup
    if (screenStream && screenStream.getAudioTracks().length > 0) {
      if (this.screenSource) {
        try { this.screenSource.disconnect(); } catch (e) {}
      }
      try {
        this.screenSource = this.ctx.createMediaStreamSource(screenStream);
        this.screenGain = this.ctx.createGain();
        this.screenGain.gain.value = 1.0;

        this.screenAnalyser = this.ctx.createAnalyser();
        this.screenAnalyser.fftSize = 64;

        this.screenSource.connect(this.screenGain);
        this.screenGain.connect(this.screenAnalyser);
        this.screenGain.connect(this.destination);
      } catch (e) {
        console.warn("Could not attach screen audio track to mixer:", e);
      }
    }

    const mixedTracks = this.destination.stream.getAudioTracks();
    return mixedTracks.length > 0 ? mixedTracks[0] : null;
  }

  /**
   * Attach remote peer stream for level analysis & volume gain control
   */
  public setupRemoteAudio(remoteStream: MediaStream) {
    this.initContext();
    if (!this.ctx || remoteStream.getAudioTracks().length === 0) return;

    if (this.remoteSource) {
      try { this.remoteSource.disconnect(); } catch (e) {}
    }

    try {
      this.remoteSource = this.ctx.createMediaStreamSource(remoteStream);
      this.peerGain = this.ctx.createGain();
      this.peerGain.gain.value = 1.0;

      this.remoteAnalyser = this.ctx.createAnalyser();
      this.remoteAnalyser.fftSize = 64;

      this.remoteSource.connect(this.peerGain);
      this.peerGain.connect(this.remoteAnalyser);
      // Note: Do not connect to ctx.destination as the HTML5 video element already plays the remote stream
    } catch (e) {
      console.warn("Could not setup remote audio nodes:", e);
    }
  }

  public setMicVolume(vol: number) {
    if (this.micGain && this.ctx) {
      this.micGain.gain.setValueAtTime(Math.max(0, Math.min(2.0, vol)), this.ctx.currentTime);
    }
  }

  public setScreenVolume(vol: number) {
    if (this.screenGain && this.ctx) {
      this.screenGain.gain.setValueAtTime(Math.max(0, Math.min(2.0, vol)), this.ctx.currentTime);
    }
  }

  public setPeerVolume(vol: number) {
    if (this.peerGain && this.ctx) {
      this.peerGain.gain.setValueAtTime(Math.max(0, Math.min(2.0, vol)), this.ctx.currentTime);
    }
  }

  /**
   * Get instant audio meter level (0 to 100) for visualizer
   */
  public getLevel(type: "mic" | "screen" | "remote"): number {
    let analyser: AnalyserNode | null = null;
    if (type === "mic") analyser = this.micAnalyser;
    else if (type === "screen") analyser = this.screenAnalyser;
    else if (type === "remote") analyser = this.remoteAnalyser;

    if (!analyser) return 0;

    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);

    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      sum += data[i];
    }
    const avg = sum / data.length;
    return Math.min(100, Math.round((avg / 255) * 100 * 1.5));
  }

  public dispose() {
    try {
      this.micSource?.disconnect();
      this.screenSource?.disconnect();
      this.remoteSource?.disconnect();
      this.destination?.disconnect();
      if (this.ctx && this.ctx.state !== "closed") {
        this.ctx.close();
      }
    } catch (e) {
      console.warn("AudioMixer dispose error:", e);
    }
    this.ctx = null;
  }
}
