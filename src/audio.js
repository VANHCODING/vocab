let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

let speechTimeoutId = null;
let currentActiveAudio = null;
let currentActiveUtterance = null;
let cachedSpeechVoices = null;

const AudioManager = {
  requestId: 0,

  isAvailable() {
    return (
      ('speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') ||
      (AppState.user.onlineSpeech && navigator.onLine !== false && typeof Audio !== 'undefined')
    );
  },

  init() {
    if ('speechSynthesis' in window) {
      const loadVoices = () => {
        cachedSpeechVoices = window.speechSynthesis.getVoices() || [];
      };
      loadVoices();
      window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    }
    document.addEventListener('pointerdown', () => this.unlockAudioSession(), { once: true, passive: true });
  },

  unlockAudioSession() {
    try {
      const context = getAudioContext();
      if (context?.state === 'suspended') context.resume().catch(() => {});
    } catch (error) {}
  },

  setStatus(message, failed = false) {
    if (failed) toast(message);
    const status = document.getElementById('audio-status');
    if (status) {
      status.textContent = message;
      status.dataset.failed = String(failed);
    }
  },

  stop() {
    this.requestId++;
    clearTimeout(speechTimeoutId);
    speechTimeoutId = null;
    if (currentActiveAudio) {
      currentActiveAudio.onended = null;
      currentActiveAudio.onerror = null;
      currentActiveAudio.onplaying = null;
      currentActiveAudio.pause();
      currentActiveAudio.removeAttribute('src');
      currentActiveAudio.load();
      currentActiveAudio = null;
    }
    if (currentActiveUtterance) currentActiveUtterance._cancelled = true;
    currentActiveUtterance = null;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    this.setStatus('');
  },

  speak(text, forcedAccent = null, forcedRate = null, automatic = false) {
    if (automatic && !AppState.user.speechEnabled) return;
    const cleanText = String(text || '').trim();
    if (!cleanText) return;
    this.stop();
    this.unlockAudioSession();
    const requestId = this.requestId;
    const accent = forcedAccent || AppState.user.voiceAccent || 'us';
    const rate = Math.min(1.5, Math.max(0.5, Number(forcedRate || AppState.user.speechRate) || 1));
    const voices = 'speechSynthesis' in window ? window.speechSynthesis.getVoices() : [];
    cachedSpeechVoices = voices.length ? voices : cachedSpeechVoices || [];
    const englishVoices = cachedSpeechVoices.filter((voice) => /^en(?:[-_]|$)/i.test(voice.lang));
    const language = accent === 'uk' ? 'en-GB' : 'en-US';
    const availableVoices = englishVoices.filter(
      (item) => (AppState.user.onlineSpeech && navigator.onLine !== false) || item.localService !== false,
    );
    const matchesAccent = (item) => item.lang.replace(/_/g, '-').toLowerCase() === language.toLowerCase();
    const voice =
      availableVoices.find((item) => matchesAccent(item) && item.localService === true) ||
      availableVoices.find(matchesAccent) ||
      (!AppState.user.onlineSpeech || navigator.onLine === false ? availableVoices[0] : null);
    if (
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined' &&
      (voice || (!englishVoices.length && AppState.user.onlineSpeech))
    ) {
      this.speakWithWebSpeech(cleanText, accent, rate, requestId, voice);
    } else {
      this.speakRemote(cleanText, accent, rate, requestId);
    }
  },

  speakWithWebSpeech(cleanText, accent, rate, requestId = this.requestId, voice = null) {
    if (requestId !== this.requestId) return;
    try {
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = voice?.lang.replace(/_/g, '-') || (accent === 'uk' ? 'en-GB' : 'en-US');
      utterance.rate = rate;
      if (voice) utterance.voice = voice;
      currentActiveUtterance = utterance;
      let started = false;
      let fellBack = false;
      const fallback = () => {
        if (fellBack || requestId !== this.requestId || utterance._cancelled) return;
        fellBack = true;
        clearTimeout(speechTimeoutId);
        utterance._cancelled = true;
        currentActiveUtterance = null;
        window.speechSynthesis.cancel();
        this.speakRemote(cleanText, accent, rate, requestId);
      };
      utterance.onstart = () => {
        if (requestId !== this.requestId || fellBack) return;
        started = true;
        clearTimeout(speechTimeoutId);
        const requestedLanguage = accent === 'uk' ? 'en-GB' : 'en-US';
        const accentLabel =
          utterance.lang.toLowerCase() === requestedLanguage.toLowerCase()
            ? accent.toUpperCase()
            : `${utterance.lang} (thay cho ${accent.toUpperCase()} trên thiết bị)`;
        this.setStatus(`Đang đọc · ${accentLabel} · ${rate}× · giọng thiết bị`);
      };
      utterance.onend = () => {
        if (requestId !== this.requestId || fellBack) return;
        clearTimeout(speechTimeoutId);
        currentActiveUtterance = null;
        this.setStatus('Đã đọc xong');
      };
      utterance.onerror = (event) => {
        if (utterance._cancelled || requestId !== this.requestId) return;
        if (['canceled', 'interrupted'].includes(event.error)) return;
        fallback();
      };
      this.setStatus('Đang chuẩn bị giọng đọc…');
      speechTimeoutId = setTimeout(() => {
        if (!started) fallback();
      }, 2500);
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      clearTimeout(speechTimeoutId);
      this.speakRemote(cleanText, accent, rate, requestId);
    }
  },

  speakRemote(cleanText, accent, rate, requestId) {
    if (requestId !== this.requestId) return;
    if (!AppState.user.onlineSpeech) {
      this.setStatus('Hãy cài giọng tiếng Anh trên thiết bị hoặc bật giọng đọc dự phòng.', true);
      return;
    }
    if (navigator.onLine === false) {
      this.setStatus(
        'Không có giọng đọc khả dụng khi ngoại tuyến. Hãy cài giọng tiếng Anh hoặc thử lại khi có mạng.',
        true,
      );
      return;
    }
    const isSentence = cleanText.length > 100 || /[.!?]/.test(cleanText);
    const language = accent === 'uk' ? 'en-gb' : 'en-us';
    const url = isSentence
      ? `https://translate.google.com/translate_tts?ie=UTF-8&tl=${language}&client=tw-ob&q=${encodeURIComponent(cleanText)}`
      : `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(cleanText)}&type=${accent === 'uk' ? '1' : '2'}`;
    let audio;
    const fail = () => {
      if (requestId !== this.requestId || currentActiveAudio !== audio) return;
      clearTimeout(speechTimeoutId);
      audio.onended = null;
      audio.onerror = null;
      audio.onplaying = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      currentActiveAudio = null;
      this.setStatus(
        'Chưa phát được âm thanh. Hãy bấm Nghe để thử lại. Kiểm tra mạng, âm lượng và giọng tiếng Anh trên thiết bị.',
        true,
      );
    };
    try {
      audio = new Audio(url);
      audio.playbackRate = rate;
      currentActiveAudio = audio;
      this.setStatus('Đang tải âm thanh dự phòng qua mạng…');
      audio.onplaying = () => {
        if (requestId !== this.requestId) return;
        clearTimeout(speechTimeoutId);
        this.setStatus(`Đang đọc · ${accent.toUpperCase()} · ${rate}× · âm thanh trực tuyến`);
      };
      audio.onended = () => {
        if (requestId !== this.requestId) return;
        clearTimeout(speechTimeoutId);
        currentActiveAudio = null;
        this.setStatus('Đã đọc xong');
      };
      audio.onerror = fail;
      speechTimeoutId = setTimeout(fail, 7000);
      const playback = audio.play();
      if (playback?.catch) playback.catch(fail);
    } catch (error) {
      clearTimeout(speechTimeoutId);
      if (audio && currentActiveAudio === audio) fail();
      else
        this.setStatus(
          'Trình duyệt chưa hỗ trợ phát âm thanh. Hãy thử Chrome, Edge hoặc Safari và bấm Nghe.',
          true,
        );
    }
  },

  playCorrectSound() {
    if (!AppState.user.soundEffectsEnabled) return;
    this.unlockAudioSession();
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, now);
      osc1.frequency.setValueAtTime(659.25, now + 0.12);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(783.99, now + 0.12);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now + 0.12);
      osc1.stop(now + 0.35);
      osc2.stop(now + 0.35);
    } catch (e) {
      console.warn('[AudioManager] Tone error:', e);
    }
  },

  playErrorSound() {
    if (!AppState.user.soundEffectsEnabled) return;
    this.unlockAudioSession();
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(196, now + 0.1);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.3);
    } catch (e) {
      console.warn('[AudioManager] Tone error:', e);
    }
  },
};
