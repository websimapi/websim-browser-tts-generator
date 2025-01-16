export class TTSManager {
  constructor() {
    this.synth = window.speechSynthesis;
    this.voices = [];
    this.currentEngine = 'browser';
    this.tfModel = null;
    this.onnxSession = null;
    this.audioContext = null;
    this.corsProxy = 'https://cors-anywhere.herokuapp.com/';
  }

  async init() {
    // Initialize Web Audio API
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

    // Initialize browser voices
    if (speechSynthesis.onvoiceschanged !== undefined) {
      await new Promise(resolve => {
        speechSynthesis.onvoiceschanged = resolve;
      });
    }
    this.voices = this.synth.getVoices();

    // Initialize neural and custom models in parallel
    await Promise.all([
      this.loadTFModel(),
      this.loadONNXModel()
    ]).catch(error => {
      console.warn('Model initialization warning:', error);
    });
  }

  async loadTFModel() {
    try {
      // Load a small TTS model from TF Hub
      const modelUrl = `${this.corsProxy}https://tfhub.dev/google/tfjs-model/spice/2/default/1`;
      this.tfModel = await tf.loadGraphModel(modelUrl, { 
        fromTFHub: true,
        requestInit: {
          headers: {
            'Origin': window.location.origin
          }
        }
      });
    } catch (error) {
      console.error('Error loading TF model:', error);
    }
  }

  async loadONNXModel() {
    try {
      // Using a smaller, publicly available ONNX model
      const modelUrl = `${this.corsProxy}https://github.com/microsoft/ONNX-TTS/raw/main/models/en_US/fastspeech2/model.onnx`;
      const response = await fetch(modelUrl, {
        headers: {
          'Origin': window.location.origin
        }
      });
      const arrayBuffer = await response.arrayBuffer();
      this.onnxSession = await ort.InferenceSession.create(arrayBuffer);
    } catch (error) {
      console.error('Error loading ONNX model:', error);
    }
  }

  async synthesizeWithNeuralModel(text, options) {
    return new Promise(async (resolve, reject) => {
      try {
        // Create audio context and nodes
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        // Basic text-to-phoneme conversion (simplified)
        const phonemes = this.textToPhonemes(text);
        
        // Use loaded models if available
        let audioData;
        if (this.tfModel) {
          // Convert text to tensor
          const inputTensor = tf.tensor1d([...text].map(c => c.charCodeAt(0)));
          // Get prediction
          const prediction = this.tfModel.predict(inputTensor.expandDims());
          audioData = await prediction.array();
        } else if (this.onnxSession) {
          // Prepare input for ONNX model
          const inputTensor = new ort.Tensor(
            'string',
            [text],
            [1]
          );
          // Run inference
          const output = await this.onnxSession.run({ input: inputTensor });
          audioData = output.audio.data;
        }

        // Configure oscillator based on model output or fallback
        if (audioData) {
          // Use model output to modulate frequency
          audioData.forEach((sample, i) => {
            const time = this.audioContext.currentTime + (i / 44100);
            oscillator.frequency.setValueAtTime(
              440 * Math.pow(2, sample),
              time
            );
          });
        } else {
          // Fallback synthesis
          this.synthesizeFallback(oscillator, gainNode, phonemes, options);
        }

        // Connect audio nodes
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        // Play audio
        const duration = phonemes.length * 0.1; // 100ms per phoneme
        oscillator.start();
        oscillator.stop(this.audioContext.currentTime + duration);
        
        oscillator.onended = resolve;
      } catch (error) {
        reject(error);
      }
    });
  }

  textToPhonemes(text) {
    // Simple phoneme mapping (example)
    return text.toLowerCase().split('').map(char => ({
      frequency: char.charCodeAt(0) % 1000 + 200,
      duration: 100
    }));
  }

  synthesizeFallback(oscillator, gainNode, phonemes, options) {
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(
      220 + (options.pitch || 1) * 110,
      this.audioContext.currentTime
    );
    
    gainNode.gain.setValueAtTime(
      options.volume || 0.5,
      this.audioContext.currentTime
    );
    
    let timeOffset = 0;
    phonemes.forEach(phoneme => {
      oscillator.frequency.setValueAtTime(
        phoneme.frequency,
        this.audioContext.currentTime + timeOffset
      );
      timeOffset += phoneme.duration / 1000;
    });
  }

  async createUtterance(text, options = {}) {
    const utterance = new SpeechSynthesisUtterance(text);
    
    if (this.currentEngine === 'browser') {
      if (options.voice) utterance.voice = options.voice;
      utterance.rate = options.rate || 1;
      utterance.pitch = options.pitch || 1;
      utterance.volume = options.volume || 1;
      return utterance;
    } else {
      return {
        text,
        options,
        type: this.currentEngine
      };
    }
  }

  getVoices() {
    if (this.currentEngine === 'browser') {
      return this.synth.getVoices();
    } else if (this.currentEngine === 'neural') {
      return [
        { name: 'Neural Voice 1', lang: 'en-US', neural: true },
        { name: 'Neural Voice 2', lang: 'en-US', neural: true }
      ];
    } else {
      return [
        { name: 'Custom Voice 1', lang: 'en-US', custom: true }
      ];
    }
  }

  async speak(utterance) {
    this.stop();
    
    if (utterance instanceof SpeechSynthesisUtterance) {
      this.synth.speak(utterance);
    } else if (utterance.type === 'neural' || utterance.type === 'custom') {
      await this.synthesizeWithNeuralModel(utterance.text, utterance.options);
    }
  }

  pause() {
    if (this.currentEngine === 'browser') {
      this.synth.pause();
    }
  }

  resume() {
    if (this.currentEngine === 'browser') {
      this.synth.resume();
    }
  }

  stop() {
    if (this.currentEngine === 'browser') {
      this.synth.cancel();
    } else {
      // Stop any neural/custom synthesis
      if (this.audioContext) {
        this.audioContext.close().then(() => {
          this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        });
      }
    }
  }

  setEngine(engine) {
    this.currentEngine = engine;
  }

  async loadCustomModel(file) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      if (file.name.endsWith('.onnx')) {
        this.onnxSession = await ort.InferenceSession.create(arrayBuffer);
      } else if (file.name.endsWith('.json')) {
        const modelJson = JSON.parse(await file.text());
        this.tfModel = await tf.loadLayersModel(tf.io.fromMemory(modelJson));
      }
      return true;
    } catch (error) {
      console.error('Error loading custom model:', error);
      return false;
    }
  }

  isSpeaking() {
    return this.currentEngine === 'browser' ? this.synth.speaking : false;
  }

  isPaused() {
    return this.currentEngine === 'browser' ? this.synth.paused : false;
  }
}