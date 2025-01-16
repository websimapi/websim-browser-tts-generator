export class TTSManager {
  constructor() {
    this.synth = window.speechSynthesis;
    this.utterance = null;
    this.voices = [];
    this.customVoices = [
      // Standard English Voices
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
        name: "Amazon Polly - Ivy",
        lang: "en-US",
        service: "polly",
        gender: "female"
      },
      {
        name: "Amazon Polly - Justin",
        lang: "en-US",
        service: "polly",
        gender: "male"
      },
      // British English Voices
      {
        name: "Amazon Polly - Amy",
        lang: "en-GB",
        service: "polly",
        gender: "female"
      },
      {
        name: "Amazon Polly - Brian",
        lang: "en-GB",
        service: "polly",
        gender: "male"
      },
      // Google Cloud Voices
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
        name: "Google Cloud TTS - Wavenet C",
        lang: "en-GB",
        service: "google",
        gender: "female"
      },
      {
        name: "Google Cloud TTS - Wavenet D",
        lang: "en-GB",
        service: "google",
        gender: "male"
      },
      // Azure Voices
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
      },
      {
        name: "Microsoft Azure - Nancy",
        lang: "en-US",
        service: "azure",
        gender: "female"
      },
      {
        name: "Microsoft Azure - Christopher",
        lang: "en-GB",
        service: "azure",
        gender: "male"
      },
      // Additional language voices
      {
        name: "Amazon Polly - Carla",
        lang: "es-ES",
        service: "polly",
        gender: "female"
      },
      {
        name: "Amazon Polly - Hans",
        lang: "de-DE",
        service: "polly",
        gender: "male"
      },
      {
        name: "Google Cloud TTS - Wavenet FR",
        lang: "fr-FR",
        service: "google",
        gender: "female"
      },
      {
        name: "Microsoft Azure - Xiaomei",
        lang: "zh-CN",
        service: "azure",
        gender: "female"
      }
    ];
  }

  async init() {
    try {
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
        gender: voice.name.toLowerCase().includes('female') ? 'female' : 'male',
        lang: voice.lang || 'unknown'
      }));
      
      this.voices = [...systemVoices, ...this.customVoices];
    } catch (error) {
      console.error('Error loading voices:', error);
      // Fallback to just custom voices if system voices fail to load
      this.voices = [...this.customVoices];
    }
  }

  getVoices() {
    return this.voices;
  }

  getVoiceByName(name) {
    return this.voices.find(voice => voice.name === name);
  }

  createUtterance(text, options = {}) {
    const selectedVoice = options.voice || this.voices[0]; // Fallback to first available voice
    
    this.utterance = new SpeechSynthesisUtterance(text);
    
    // If it's a system voice, use it directly
    if (selectedVoice.service === 'system') {
      this.utterance.voice = selectedVoice;
    } else {
      // For custom service voices, find a similar system voice as fallback
      const systemVoices = this.synth.getVoices();
      const fallbackVoice = systemVoices.find(v => 
        v.lang === selectedVoice.lang && 
        v.name.toLowerCase().includes(selectedVoice.gender || '')
      ) || systemVoices[0]; // Fallback to first system voice if no match
      
      this.utterance.voice = fallbackVoice;
    }
    
    // Set other properties with fallback values
    this.utterance.rate = options.rate || 1;
    this.utterance.pitch = options.pitch || 1;
    this.utterance.volume = options.volume || 1;
    this.utterance.lang = selectedVoice.lang || 'en-US';
    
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