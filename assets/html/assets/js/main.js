// DOM Elements
const radioGrid = document.getElementById('radio-grid');
const playerBar = document.getElementById('player-bar');
const audioWrapper = document.getElementById('audio-wrapper');
const stationNameEl = document.getElementById('station-name');
const stationStatusEl = document.getElementById('station-status');
const volumeSlider = document.getElementById('volumeSlider');

// State
let currentAudio = null;
let currentButton = null;

// Initialize
function init() {
  renderGrid();
  setupVolumeControl();
}

// Render Grid of Radios
function renderGrid() {
  radioGrid.innerHTML = '';
  
  radiosJson.forEach((radio, index) => {
    const card = document.createElement('div');
    card.className = 'radio-card';
    card.dataset.url = radio.url;
    card.dataset.name = radio.name;
    
    // Icon (generic for now, or could use radio specific if available)
    const icon = document.createElement('div');
    icon.className = 'radio-icon';
    icon.textContent = '📻'; // Emoji as icon or use font awesome if desired
    
    const title = document.createElement('div');
    title.className = 'radio-name';
    title.textContent = radio.name;
    
    card.appendChild(icon);
    card.appendChild(title);
    
    card.addEventListener('click', () => playRadio(radio, card));
    
    radioGrid.appendChild(card);
  });
}

// Helper to update Station Status UI
function setStationStatus(state, message) {
  if (
    state === 'loading' &&
    stationStatusEl.classList.contains('is-loading') &&
    stationStatusEl.dataset.message === message
  ) {
    return;
  }

  stationStatusEl.classList.remove('is-loading', 'is-error');
  stationStatusEl.dataset.message = message;
  stationStatusEl.textContent = '';

  if (state === 'loading') {
    stationStatusEl.classList.add('is-loading');

    const loader = document.createElement('span');
    loader.className = 'status-loader';
    loader.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.className = 'status-text';
    text.textContent = message;

    const dots = document.createElement('span');
    dots.className = 'loading-dots';
    dots.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) {
      const dot = document.createElement('span');
      dot.textContent = '.';
      dots.appendChild(dot);
    }

    stationStatusEl.appendChild(loader);
    stationStatusEl.appendChild(text);
    stationStatusEl.appendChild(dots);
    return;
  }

  if (state === 'error') {
    stationStatusEl.classList.add('is-error');
  }

  stationStatusEl.textContent = message;
}

// Stop and cleanly dispose of previous audio element without triggering stale error events
function stopCurrentAudio() {
  if (!currentAudio) return;

  const oldAudio = currentAudio;
  currentAudio = null;

  oldAudio.onloadstart = null;
  oldAudio.onplaying = null;
  oldAudio.onpause = null;
  oldAudio.onwaiting = null;
  oldAudio.onerror = null;

  oldAudio.pause();
  oldAudio.removeAttribute('src');
  oldAudio.innerHTML = '';
  oldAudio.load();
}

// Play Selected Radio
function playRadio(radio, cardEl) {
  // Update UI Active State
  const allCards = document.querySelectorAll('.radio-card');
  allCards.forEach(c => c.classList.remove('active'));
  cardEl.classList.add('active');

  // Stop previous audio cleanly before loading the new one
  stopCurrentAudio();

  // Update Player Info
  stationNameEl.textContent = radio.name;
  setStationStatus('loading', 'Carregando stream');
  playerBar.classList.remove('hidden');

  // Force reflow for animation if needed or simple add class
  playerBar.classList.add('visible');

  // Create and Play New Audio
  audioWrapper.innerHTML = '';
  const audio = createAudioElement(radio.url);
  currentAudio = audio;
  audioWrapper.appendChild(audio);

  audio.volume = volumeSlider.value;

  const playPromise = audio.play();

  if (playPromise !== undefined) {
    playPromise
      .then(() => {
        if (audio !== currentAudio) return;
        if (!audio.paused && audio.readyState >= 3) {
          setStationStatus('playing', 'Reproduzindo');
        }
      })
      .catch(error => {
        if (audio !== currentAudio) return;
        if (error.name === 'AbortError') return;

        console.error("Auto-play prevented", error);
        if (error.name === 'NotAllowedError') {
          setStationStatus('idle', 'Clique no play para iniciar');
        } else {
          setStationStatus('error', 'Erro ao carregar stream');
        }
      });
  }
}

// Helper to create Audio Element
function createAudioElement(url) {
  const audio = document.createElement('audio');
  audio.controls = true;
  audio.autoplay = true;

  // Add sources
  const types = ['application/x-mpegURL', 'audio/aac', 'audio/mpeg'];
  types.forEach(type => {
    const source = document.createElement('source');
    source.src = url;
    source.type = type;
    audio.appendChild(source);
  });

  // Fallback for direct src if sources fail or for simple streams
  if (!audio.canPlayType('application/x-mpegURL')) {
    audio.src = url;
  }

  // Events
  audio.onloadstart = () => {
    if (audio !== currentAudio) return;
    setStationStatus('loading', 'Carregando stream');
  };
  audio.onplaying = () => {
    if (audio !== currentAudio) return;
    setStationStatus('playing', 'Reproduzindo');
  };
  audio.onpause = () => {
    if (audio !== currentAudio) return;
    if (audio.error) return;
    setStationStatus('idle', 'Pausado');
  };
  audio.onwaiting = () => {
    if (audio !== currentAudio) return;
    setStationStatus('loading', 'Bufferizando');
  };
  audio.onerror = () => {
    if (audio !== currentAudio) return;
    setStationStatus('error', 'Erro ao carregar stream');
  };

  return audio;
}

// Volume Control
function setupVolumeControl() {
  volumeSlider.addEventListener('input', (e) => {
    const val = e.target.value;
    if (currentAudio) {
      currentAudio.volume = val;
    }
  });
}

// Start
document.addEventListener('DOMContentLoaded', init);
