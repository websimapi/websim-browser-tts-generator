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
      download: document.getElementById('download')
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
  }

  updateVoiceList(voices) {
    this.elements.voice.innerHTML = voices
      .map((voice, index) => `
        <option value="${index}">
          ${voice.name} (${voice.lang})
        </option>
      `)
      .join('');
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

  handleSpeak() {
    const settings = this.getSettings();
    
    if (!settings.text) {
      this.statusCallback('Please enter some text to speak');
      return;
    }

    const utterance = this.ttsManager.createUtterance(settings.text, settings);
    this.ttsManager.speak(utterance);
    this.statusCallback('Speaking...');
  }

  async handleDownload() {
    const settings = this.getSettings();
    
    if (!settings.text) {
      this.statusCallback('Please enter some text to download');
      return;
    }

    this.statusCallback('Preparing download...');
    
    try {
      // Create audio element to capture speech
      const audio = new Audio();
      const utterance = this.ttsManager.createUtterance(settings.text, settings);
      
      // Convert speech to audio file
      const blob = await new Promise((resolve) => {
        utterance.onend = () => {
          resolve(new Blob([audio], { type: 'audio/wav' }));
        };
        this.ttsManager.speak(utterance);
      });

      this.audioManager.downloadAudio(blob);
      this.statusCallback('Download complete!');
    } catch (error) {
      this.statusCallback('Error preparing download: ' + error.message);
    }
  }
}