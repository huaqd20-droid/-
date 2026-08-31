/**
 * Web Speech Recognition helper for real-time speech-to-text subtitles
 */

export class SpeechSubtitleEngine {
  private recognition: any = null;
  private isListening = false;
  private onSubtitleCallback: ((text: string, isFinal: boolean) => void) | null = null;
  private lang = "zh-CN";
  private restartTimeout: any = null;
  private retryCount = 0;
  private readonly MAX_RETRIES = 3;

  constructor(lang: string = "zh-CN") {
    this.lang = lang;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      try {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = this.lang;

        this.recognition.onresult = (event: any) => {
          this.retryCount = 0; // reset on valid result
          let interimTranscript = "";
          let finalTranscript = "";

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }

          if (finalTranscript && this.onSubtitleCallback) {
            this.onSubtitleCallback(finalTranscript.trim(), true);
          } else if (interimTranscript && this.onSubtitleCallback) {
            this.onSubtitleCallback(interimTranscript.trim(), false);
          }
        };

        this.recognition.onerror = (event: any) => {
          if (event.error === "no-speech") {
            // Normal silence, do not treat as fatal
            return;
          }
          console.warn("Speech recognition notice/error:", event.error);

          // Fatal errors where speech recognition shouldn't automatically loop forever
          if (
            event.error === "not-allowed" ||
            event.error === "service-not-allowed" ||
            event.error === "audio-capture" ||
            event.error === "aborted"
          ) {
            this.isListening = false;
          }
        };

        this.recognition.onend = () => {
          // Debounced safe auto-restart only if still listening and under retry threshold
          if (this.isListening) {
            if (this.restartTimeout) clearTimeout(this.restartTimeout);
            if (this.retryCount < this.MAX_RETRIES) {
              this.retryCount++;
              this.restartTimeout = setTimeout(() => {
                if (this.isListening && this.recognition) {
                  try {
                    this.recognition.start();
                  } catch (e) {
                    // Ignore start collisions
                  }
                }
              }, 1000);
            } else {
              this.isListening = false;
            }
          }
        };
      } catch (e) {
        console.warn("Could not instantiate SpeechRecognition:", e);
        this.recognition = null;
      }
    }
  }

  public isSupported(): boolean {
    return !!this.recognition;
  }

  public start(callback: (text: string, isFinal: boolean) => void) {
    if (!this.recognition) return false;
    this.onSubtitleCallback = callback;
    this.isListening = true;
    this.retryCount = 0;
    if (this.restartTimeout) clearTimeout(this.restartTimeout);

    try {
      this.recognition.start();
      return true;
    } catch (e) {
      console.warn("Could not start speech recognition:", e);
      return false;
    }
  }

  public stop() {
    this.isListening = false;
    this.retryCount = 0;
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {}
    }
  }

  public setLang(lang: string) {
    this.lang = lang;
    if (this.recognition) {
      this.recognition.lang = lang;
    }
  }
}
