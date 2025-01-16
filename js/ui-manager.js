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
      voiceSearch: document.getElementById('voice-search'),
      voiceList: document.getElementById('voice-list'),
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
      previewVoice: document.getElementById('preview-voice')
    };
  }

  bindEvents() {
    // Voice controls
    this.elements.speak.addEventListener('click', () => this.handleSpeak());
    this.elements.pause.addEventListener('click', () => this.ttsManager.pause());
    this.elements.resume.addEventListener('click', () => this.ttsManager.resume());
    this.elements.stop.addEventListener('click', () => this.ttsManager.stop());
    this.elements.download.addEventListener('click', () => this.handleDownload());
    this.elements.previewVoice.addEventListener('click', () => this.previewSelectedVoice());

    // Voice search
    this.elements.voiceSearch.addEventListener('input', (e) => {
      this.filterVoices(e.target.value);
    });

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
    // Group voices by service first, then by language
    const voicesByService = voices.reduce((acc, voice) => {
      const service = voice.service || 'system';
      if (!acc[service]) {
        acc[service] = {};
      }
      // Safely handle missing lang property
      const lang = (voice.lang || 'unknown').split('-')[0];
      if (!acc[service][lang]) {
        acc[service][lang] = [];
      }
      acc[service][lang].push(voice);
      return acc;
    }, {});

    // Create voice list HTML with service and language grouping
    this.elements.voiceList.innerHTML = Object.entries(voicesByService)
      .map(([service, languages]) => `
        <optgroup label="${this.getServiceName(service)}">
          ${Object.entries(languages)
            .sort(([langA], [langB]) => langA.localeCompare(langB))
            .map(([lang, langVoices]) => `
              <optgroup label="${this.getLanguageName(lang)}">
                ${langVoices.map(voice => `
                  <option value="${voice.name}" 
                          data-lang="${voice.lang || 'unknown'}"
                          data-service="${service}"
                          ${voice.default ? 'selected' : ''}>
                    ${voice.name} ${voice.default ? '(Default)' : ''}
                  </option>
                `).join('')}
              </optgroup>
            `).join('')}
        </optgroup>
      `).join('');
  }

  getServiceName(service) {
    const serviceNames = {
      'system': 'System Voices',
      'polly': 'Amazon Polly',
      'google': 'Google Cloud TTS',
      'azure': 'Microsoft Azure'
    };
    return serviceNames[service] || service;
  }

  getLanguageName(langCode) {
    try {
      return new Intl.DisplayNames(['en'], { type: 'language' }).of(langCode);
    } catch (e) {
      return langCode;
    }
  }

  filterVoices(searchTerm) {
    const options = this.elements.voiceList.getElementsByTagName('option');
    const groups = this.elements.voiceList.getElementsByTagName('optgroup');
    
    searchTerm = searchTerm.toLowerCase();

    for (let option of options) {
      const voiceName = option.textContent.toLowerCase();
      const voiceLang = option.dataset.lang.toLowerCase();
      const matches = voiceName.includes(searchTerm) || voiceLang.includes(searchTerm);
      option.style.display = matches ? '' : 'none';
    }

    // Hide empty optgroups
    for (let group of groups) {
      const visibleOptions = Array.from(group.getElementsByTagName('option'))
        .filter(opt => opt.style.display !== 'none');
      group.style.display = visibleOptions.length ? '' : 'none';
    }
  }

  previewSelectedVoice() {
    const selectedOption = this.elements.voiceList.selectedOptions[0];
    if (!selectedOption) {
      this.statusCallback('Please select a voice first');
      return;
    }

    const previewText = "Hello! This is a preview of my voice.";
    const settings = this.getSettings();
    
    try {
      const utterance = this.ttsManager.createUtterance(previewText, settings);
      this.ttsManager.speak(utterance);
      this.statusCallback('Playing voice preview...');
    } catch (error) {
      this.statusCallback('Error previewing voice: ' + error.message);
    }
  }

  getSettings() {
    const selectedVoice = this.ttsManager.getVoiceByName(this.elements.voiceList.value);
    
    return {
      text: this.elements.text.value,
      voice: selectedVoice, // This might be undefined, but createUtterance handles that
      rate: parseFloat(this.elements.rate.value) || 1,
      pitch: parseFloat(this.elements.pitch.value) || 1,
      volume: parseFloat(this.elements.volume.value) || 1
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