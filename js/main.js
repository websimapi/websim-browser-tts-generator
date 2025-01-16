import { TTSManager } from './tts-manager.js';
import { AudioManager } from './audio-manager.js';
import { UIManager } from './ui-manager.js';

class App {
  constructor() {
    this.ttsManager = new TTSManager();
    this.audioManager = new AudioManager();
    this.uiManager = new UIManager(
      this.ttsManager,
      this.audioManager,
      this.handleStatusUpdate.bind(this)
    );
    
    this.init();
  }

  async init() {
    try {
      await this.ttsManager.init();
      this.uiManager.updateVoiceList(this.ttsManager.getVoices());
      this.handleStatusUpdate('Ready to speak!');
    } catch (error) {
      this.handleStatusUpdate('Error initializing speech synthesis: ' + error.message);
    }
  }

  handleStatusUpdate(message) {
    document.getElementById('status-message').textContent = message;
  }
}

// Initialize the application
window.addEventListener('DOMContentLoaded', () => {
  new App();
});