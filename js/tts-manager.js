export class TTSManager {
  constructor() {
    this.synth = window.speechSynthesis;
    this.utterance = null;
    this.voices = [];
  }

  async init() {
    // Wait for voices to be loaded
    if (speechSynthesis.onvoiceschanged !== undefined) {
      await new Promise(resolve => {
        speechSynthesis.onvoiceschanged = resolve;
      });
    }
    this.voices = this.synth.getVoices();
  }

  getVoices() {
    return this.voices;
  }

  createUtterance(text, options = {}) {
    this.utterance = new SpeechSynthesisUtterance(text);
    
    if (options.voice) {
      this.utterance.voice = options.voice;
    }
    
    this.utterance.rate = options.rate || 1;
    this.utterance.pitch = options.pitch || 1;
    this.utterance.volume = options.volume || 1;
    
    return this.utterance;
  }

  speak(utterance) {
    this.stop();
    this.synth.speak(utterance);
  }

  pause() {
    this.synth.pause();
  }

  resume() {
    this.synth.resume();
  }

  stop() {
    this.synth.cancel();
  }

  isSpeaking() {
    return this.synth.speaking;
  }

  isPaused() {
    return this.synth.paused;
  }
}