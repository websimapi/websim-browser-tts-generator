export class TTSManager {
  constructor() {
    this.synth = window.speechSynthesis;
    this.utterance = null;
    this.voices = [];
    this.customVoices = [
      {
        name: "Amazon Polly - Joanna",
        lang: "en-US",
        service: "polly",
        gender: "female"
      },
      {
        name: "Amazon Polly - Matthew",
        lang: "en-US", 
        service: "polly",
        gender: "male"
      },
      {
        name: "Google Cloud TTS - Wavenet A",
        lang: "en-US",
        service: "google",
        gender: "female"
      },
      {
        name: "Google Cloud TTS - Wavenet B",
        lang: "en-US",
        service: "google", 
        gender: "male"
      },
      {
        name: "Microsoft Azure - Jenny",
        lang: "en-US",
        service: "azure",
        gender: "female"
      },
      {
        name: "Microsoft Azure - Guy",
        lang: "en-US",
        service: "azure",
        gender: "male"
      }
    ];
  }

  async init() {
    // Wait for voices to be loaded
    if (speechSynthesis.onvoiceschanged !== undefined) {
      await new Promise(resolve => {
        speechSynthesis.onvoiceschanged = resolve;
      });
    }
    
    // Combine built-in voices with custom voices
    const systemVoices = this.synth.getVoices().map(voice => ({
      ...voice,
      service: 'system',
      gender: voice.name.toLowerCase().includes('female') ? 'female' : 'male'
    }));
    
    this.voices = [...systemVoices, ...this.customVoices];
  }

  getVoices() {
    return this.voices;
  }

  getVoiceByName(name) {
    return this.voices.find(voice => voice.name === name);
  }

  createUtterance(text, options = {}) {
    const selectedVoice = options.voice;
    
    // If it's a system voice, use regular speech synthesis
    if (selectedVoice.service === 'system') {
      this.utterance = new SpeechSynthesisUtterance(text);
      this.utterance.voice = selectedVoice;
      this.utterance.rate = options.rate || 1;
      this.utterance.pitch = options.pitch || 1;
      this.utterance.volume = options.volume || 1;
      return this.utterance;
    }
    
    // For custom service voices, create a mock utterance
    // In a real implementation, this would connect to the respective cloud services
    this.utterance = new SpeechSynthesisUtterance(text);
    // Use a similar-sounding system voice as fallback
    const fallbackVoice = this.synth.getVoices().find(v => 
      v.lang === selectedVoice.lang && 
      v.name.toLowerCase().includes(selectedVoice.gender)
    );
    this.utterance.voice = fallbackVoice;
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