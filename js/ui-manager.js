export class UIManager {
  constructor(ttsManager, audioManager, statusCallback) {
    this.ttsManager = ttsManager;
    this.audioManager = audioManager;
    this.statusCallback = statusCallback;
    
    this.initializeElements();
    this.bindEvents();
  }

  initializeElements() {
    this.elements = {
      text: document.getElementById('text'),
      voice: document.getElementById('voice'),
      rate: document.getElementById('rate'),
      rateValue: document.getElementById('rate-value'),
      pitch: document.getElementById('pitch'),
      pitchValue: document.getElementById('pitch-value'),
      volume: document.getElementById('volume'),
      volumeValue: document.getElementById('volume-value'),
      speak: document.getElementById('speak'),
      pause: document.getElementById('pause'),
      resume: document.getElementById('resume'),
      stop: document.getElementById('stop'),
      download: document.getElementById('download'),
      engine: document.getElementById('engine'),
      language: document.getElementById('language'),
      modelFile: document.getElementById('model-file'),
      customModelUpload: document.getElementById('custom-model-upload')
    };
  }

  bindEvents() {
    // Voice controls
    this.elements.speak.addEventListener('click', () => this.handleSpeak());
    this.elements.pause.addEventListener('click', () => this.ttsManager.pause());
    this.elements.resume.addEventListener('click', () => this.ttsManager.resume());
    this.elements.stop.addEventListener('click', () => this.ttsManager.stop());
    this.elements.download.addEventListener('click', () => this.handleDownload());

    // Range input updates
    this.elements.rate.addEventListener('input', (e) => {
      this.elements.rateValue.textContent = e.target.value;
    });
    
    this.elements.pitch.addEventListener('input', (e) => {
      this.elements.pitchValue.textContent = e.target.value;
    });
    
    this.elements.volume.addEventListener('input', (e) => {
      this.elements.volumeValue.textContent = e.target.value;
    });

    // Add new event listeners
    this.elements.engine.addEventListener('change', () => this.handleEngineChange());
    this.elements.modelFile.addEventListener('change', (e) => this.handleModelUpload(e));
    
    // Initialize language select
    this.updateLanguageList();
  }

  updateVoiceList(voices) {
    // Clear existing options
    this.elements.voice.innerHTML = '';
    
    // Get voices based on current engine
    const availableVoices = this.ttsManager.getVoices();
    
    // Add voices to select element
    availableVoices.forEach((voice, index) => {
      const option = document.createElement('option');
      option.value = index;
      option.textContent = `${voice.name} (${voice.lang})${voice.neural ? ' - Neural' : voice.custom ? ' - Custom' : ''}`;
      this.elements.voice.appendChild(option);
    });
  }

  getSettings() {
    return {
      text: this.elements.text.value,
      voice: this.ttsManager.getVoices()[this.elements.voice.value],
      rate: parseFloat(this.elements.rate.value),
      pitch: parseFloat(this.elements.pitch.value),
      volume: parseFloat(this.elements.volume.value)
    };
  }

  async handleSpeak() {
    const settings = this.getSettings();
    
    if (!settings.text) {
      this.statusCallback('Please enter some text to speak');
      return;
    }

    try {
      const utterance = await this.ttsManager.createUtterance(settings.text, settings);
      
      if (this.ttsManager.currentEngine === 'browser') {
        await this.ttsManager.speak(utterance);
        this.statusCallback('Speaking...');
      } else {
        this.statusCallback('Processing with neural/custom model...');
        await this.ttsManager.synthesizeWithNeuralModel(settings.text, settings);
        this.statusCallback('Speech complete!');
      }
    } catch (error) {
      this.statusCallback('Error while speaking: ' + error.message);
      console.error('Speaking error:', error);
    }
  }

  async handleDownload() {
    const settings = this.getSettings();
    
    if (!settings.text) {
      this.statusCallback('Please enter some text to download');
      return;
    }

    this.statusCallback('Preparing download...');
    
    try {
      const utterance = await this.ttsManager.createUtterance(settings.text, settings);
      
      // Create a new Audio Context for recording
      const audioContext = new AudioContext();
      const mediaStream = audioContext.createMediaStreamDestination();
      
      // Start recording
      const mediaRecorder = new MediaRecorder(mediaStream.stream);
      const audioChunks = [];
      
      mediaRecorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };
      
      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
        this.audioManager.downloadAudio(audioBlob);
        this.statusCallback('Download complete!');
      };
      
      mediaRecorder.start();
      
      // Speak the text
      await this.ttsManager.speak(utterance);
      
      // Stop recording after speech is complete
      setTimeout(() => {
        mediaRecorder.stop();
      }, 1000);
      
    } catch (error) {
      this.statusCallback('Error preparing download: ' + error.message);
    }
  }

  handleEngineChange() {
    const engine = this.elements.engine.value;
    this.ttsManager.setEngine(engine);
    
    // Show/hide custom model upload
    this.elements.customModelUpload.style.display = 
      engine === 'custom' ? 'block' : 'none';
    
    // Update voice list based on engine
    this.updateVoiceList(this.ttsManager.getVoices());
  }

  async handleModelUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    this.statusCallback('Loading custom model...');
    const success = await this.ttsManager.loadCustomModel(file);
    
    if (success) {
      this.statusCallback('Custom model loaded successfully!');
    } else {
      this.statusCallback('Failed to load custom model');
    }
  }

  updateLanguageList() {
    const languages = new Set(
      this.ttsManager.getVoices().map(voice => voice.lang)
    );
    
    this.elements.language.innerHTML = Array.from(languages)
      .map(lang => `
        <option value="${lang}">
          ${new Intl.DisplayNames(['en'], {type: 'language'}).of(lang.split('-')[0])}
        </option>
      `)
      .join('');
  }
}