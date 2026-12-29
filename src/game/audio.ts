import { loadAudioSettings, saveAudioSettings, saveMuted } from './storage';
import type { AudioSettings, EnemyKind, MapId, MeleeWeaponId, WeaponId } from './types';

class GameAudio {
  // Temporarily disable voice dialogue audio to accommodate future higher-quality voice assets.
  // Set to true to re-enable all voice cues, TTS, and recorded voice clips.
  static readonly VOICE_DIALOGUE_ENABLED = false;

  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private tensionOsc: OscillatorNode | null = null;
  private tensionGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private settings: AudioSettings = loadAudioSettings();
  private currentMap: MapId = 'square';
  private bossActive = false;
  private lastHitTime = 0;
  private lastKillTime = 0;
  private lastGroanTime = 0;
  private lastMaterialTime = 0;
  private musicStep = 0;
  private musicTimer = 0;
  private lastAlarmTime = 0;
  private lastVoiceTime = 0;
  private lastVoicePriority = 0;
  private lastLineByGroup = new Map<string, string>();
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private voicesListenerBound = false;
  private voiceBuffers = new Map<string, AudioBuffer | null>();
  private voiceLoading = new Set<string>();
  private voiceClipsPreloaded = false;

  // Subtitle system
  private subtitleQueue: Array<{ text: string; speaker: string; duration: number }> = [];
  private subtitleTimer = 0;
  private currentSubtitle: { text: string; speaker: string } | null = null;

  private static readonly VOICE_CLIP_BY_TEXT: Record<string, string> = {
    'Paalala sa mga residente: manatiling kalmado. Walang emergency sa barangay.': 'megaphone_wave1',
    'Hindi sila bumabagal. Lalong lumalala yung bulok.': 'mutation_tier1',
    'Kung nababasa mo ’to, walang dumating na backup.': 'responder_note',
    'Hawakan ang linya! Baka may makarinig sa radyo.': 'holdout_start',
    'Hala, may malaki! Maghanda kayo!': 'boss_01',
    'Nandiyan na yung malaking bulok! Iwas muna!': 'boss_02',
    'Ingat! Mabigat yan, ’wag palapit!': 'boss_03',
    'Pulang buwan… labas lahat sila!': 'blood_moon',
    'Aray! Layo ka sa’kin!': 'hurt_01',
    'Lintek, ang sakit!': 'hurt_02',
    '’Wag mo ’kong kagatin!': 'hurt_03',
    'Tama na, pare!': 'hurt_04',
    'Diyos ko, muntik na!': 'hurt_05',
    'Paldo! Ayos ’to!': 'loot_01',
    'Swerte, may magandang gamit!': 'loot_02',
    'Ayan, mabubuhay pa!': 'loot_03',
    'Kainin kitaaa…': 'infected_01',
    'Amoy sariwa…': 'infected_02',
    'Dito ka na…': 'infected_03',
    'Gutoooom…': 'infected_04',
    '’Wag kang tumakbo…': 'infected_05',
    'Tatay, tulong po…': 'distress_01',
    'May tao ba diyan? Buksan n’yo…': 'distress_02',
    'Ma, nasaan ka…': 'distress_03',
  };

  /**
   * Optional preloader for real Filipino voice clips in `public/audio/voice/`.
   * Falls back cleanly to Tagalog speechSynthesis when a clip is absent or undecodable.
   */
  preloadVoiceClip(key: string, url: string): void {
    if (!this.ctx || this.voiceBuffers.has(key) || this.voiceLoading.has(key)) return;
    this.voiceLoading.add(key);
    fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => (buf && this.ctx ? this.ctx.decodeAudioData(buf) : null))
      .then((decoded) => {
        this.voiceBuffers.set(key, decoded);
      })
      .catch(() => {
        this.voiceBuffers.set(key, null);
      })
      .finally(() => {
        this.voiceLoading.delete(key);
      });
  }

  private preloadKnownVoiceClips(): void {
    if (this.voiceClipsPreloaded || !this.ctx) return;
    this.voiceClipsPreloaded = true;
    for (const key of Object.values(GameAudio.VOICE_CLIP_BY_TEXT)) {
      this.preloadVoiceClip(key, `/audio/voice/${key}.ogg`);
    }
  }

  playVoiceClip(
    key: string,
    voice: 'survivor' | 'infected' | 'radio',
    priority: 1 | 2 | 3 = voice === 'radio' ? 3 : voice === 'survivor' ? 2 : 1
  ): boolean {
    if (!GameAudio.VOICE_DIALOGUE_ENABLED) {
      this.queueSubtitle(key, voice, 3);
      return false;
    }
    if (this.settings.muted || !this.ready() || !this.ctx || !this.sfxGain) return false;
    const buffer = this.voiceBuffers.get(key);
    if (!buffer) return false;

    const now = performance.now() / 1000;
    const minGap = priority >= 3 ? 2.2 : priority === 2 ? 5.5 : 8.5;
    if (now - this.lastVoiceTime < minGap && priority <= this.lastVoicePriority) return false;
    this.lastVoiceTime = now;
    this.lastVoicePriority = priority;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    if (voice === 'infected') {
      src.playbackRate.value = 0.88;
    }

    const gain = this.ctx.createGain();
    gain.gain.value = voice === 'infected' ? 0.82 : voice === 'radio' ? 0.92 : 0.96;

    if (voice === 'radio') {
      this.playRadioChirp(false);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1450;
      bp.Q.value = 0.9;
      src.connect(bp);
      bp.connect(gain);
      src.onended = () => {
        this.playRadioChirp(true);
        this.lastVoicePriority = 0;
      };
    } else {
      src.connect(gain);
      src.onended = () => {
        this.lastVoicePriority = 0;
      };
    }

    gain.connect(this.sfxGain);
    src.start();
    this.queueSubtitle(key, voice, buffer ? buffer.duration : 3);
    return true;
  }

  /**
   * Queue a subtitle line for on-screen display during voice playback.
   */
  private queueSubtitle(textOrKey: string, voice: 'survivor' | 'infected' | 'radio', duration: number): void {
    const speaker = voice === 'radio' ? 'RADIO' : voice === 'infected' ? 'INFECTED' : 'SURVIVOR';
    this.subtitleQueue.push({ text: textOrKey, speaker, duration });
  }

  /**
   * Advance subtitle timers and return the currently active subtitle for HUD rendering.
   */
  updateSubtitles(dt: number): { text: string; speaker: string } | null {
    if (this.currentSubtitle) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) {
        this.currentSubtitle = null;
      }
    }
    if (!this.currentSubtitle && this.subtitleQueue.length > 0) {
      const next = this.subtitleQueue.shift()!;
      this.currentSubtitle = { text: next.text, speaker: next.speaker };
      this.subtitleTimer = next.duration;
    }
    return this.currentSubtitle;
  }

  getSubtitle(): { text: string; speaker: string } | null {
    return this.currentSubtitle;
  }

  /**
   * Trigger vibration on connected gamepads (impact rumble).
   */
  vibrateGamepad(durationMs = 120, strength = 0.6): void {
    if (typeof navigator === 'undefined' || !('getGamepads' in navigator)) return;
    try {
      const gamepads = (navigator as Navigator & { getGamepads?: () => Gamepad[] }).getGamepads?.();
      if (!gamepads) return;
      for (const gp of gamepads) {
        if (!gp) continue;
        const act = (gp as Gamepad & { vibrationActuator?: GamepadHapticActuator }).vibrationActuator;
        if (act?.playEffect) {
          act.playEffect('dual-rumble', { startDelay: 0, duration: durationMs, weakMagnitude: strength * 0.5, strongMagnitude: strength });
        }
      }
    } catch {
      // Gamepad vibration not supported
    }
  }

  private ensureVoicesLoaded(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !window.speechSynthesis) return [];
    const synth = window.speechSynthesis;
    if (!this.voicesListenerBound) {
      this.voicesListenerBound = true;
      const refresh = () => {
        try {
          this.cachedVoices = synth.getVoices();
        } catch {
          // ignore speech synthesis errors
        }
      };
      refresh();
      synth.addEventListener?.('voiceschanged', refresh);
    }
    if (this.cachedVoices.length === 0) {
      try {
        this.cachedVoices = synth.getVoices();
      } catch {
        // ignore
      }
    }
    return this.cachedVoices;
  }

  private pickFilipinoVoice(): SpeechSynthesisVoice | null {
    const voices = this.ensureVoicesLoaded();
    return (
      voices.find((v) => /^(fil|tl)-PH$/i.test(v.lang)) ??
      voices.find((v) => /^(fil|tl)(-|$)/i.test(v.lang)) ??
      voices.find((v) => /filipino|tagalog/i.test(v.name)) ??
      voices.find((v) => /^en-PH$/i.test(v.lang)) ??
      voices.find((v) => /^id-ID$/i.test(v.lang)) ??
      null
    );
  }

  private playRadioChirp(closing = false): void {
    if (!this.ready() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const dur = closing ? 0.14 : 0.1;
    // Brief bandpass static burst simulating handheld radio / megaphone squelch
    this.burstNoise(dur, closing ? 1850 : 2100, 'bandpass', 0.085, 2.2);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(closing ? 880 : 1240, t);
    osc.frequency.exponentialRampToValueAtTime(closing ? 520 : 1520, t + 0.055);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.045, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.085);
  }

  pickTagalogLine(group: string, lines: readonly string[]): string {
    if (lines.length === 0) return '';
    if (lines.length === 1) return lines[0];
    const prev = this.lastLineByGroup.get(group);
    const pool = prev ? lines.filter((line) => line !== prev) : lines;
    const picked = pool[Math.floor(Math.random() * pool.length)] ?? lines[0];
    this.lastLineByGroup.set(group, picked);
    return picked;
  }

  cancelVoice(): void {
    if (typeof window !== 'undefined') {
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // ignore
      }
    }
    this.lastVoicePriority = 0;
  }

  isMuted(): boolean {
    return this.settings.muted;
  }

  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  setSfxVolume(vol: number): void {
    this.settings.sfxVolume = Math.max(0, Math.min(1, vol));
    saveAudioSettings(this.settings.sfxVolume, this.settings.ambienceVolume);
    this.applyGains();
  }

  setAmbienceVolume(vol: number): void {
    this.settings.ambienceVolume = Math.max(0, Math.min(1, vol));
    saveAudioSettings(this.settings.sfxVolume, this.settings.ambienceVolume);
    this.applyGains();
  }

  toggleMute(): boolean {
    this.settings.muted = !this.settings.muted;
    saveMuted(this.settings.muted);
    if (this.settings.muted) this.cancelVoice();
    this.applyGains();
    return this.settings.muted;
  }

  private vocalFxGain: GainNode | null = null;
  private vocalFilter: BiquadFilterNode | null = null;
  private vocalVibrato: OscillatorNode | null = null;
  private vocalVibratoGain: GainNode | null = null;

  private setupVocalChain(): void {
    if (!this.ctx || !this.sfxGain || this.vocalFilter) return;
    const g = this.ctx.createGain();
    g.gain.value = 1;
    g.connect(this.sfxGain);
    this.vocalFxGain = g;

    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 900;
    f.Q.value = 1.1;
    g.connect(f);
    this.vocalFilter = f;

    const v = this.ctx.createOscillator();
    v.type = 'sine';
    v.frequency.value = 5.5;
    const vg = this.ctx.createGain();
    vg.gain.value = 70;
    v.connect(vg);
    vg.connect(f.frequency);
    v.start();
    this.vocalVibrato = v;
    this.vocalVibratoGain = vg;
  }

  private teardownVocalChain(): void {
    try {
      this.vocalVibrato?.stop();
      this.vocalVibrato?.disconnect();
      this.vocalFilter?.disconnect();
      this.vocalFxGain?.disconnect();
    } catch {
      // ignore
    }
    this.vocalVibrato = null;
    this.vocalVibratoGain = null;
    this.vocalFilter = null;
    this.vocalFxGain = null;
  }

  private playTtsWithFx(
    utterance: SpeechSynthesisUtterance,
    onEnd: () => void,
    onError: () => void
  ): void {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      onError();
      return;
    }
    this.setupVocalChain();
    window.speechSynthesis.speak(utterance);
    const check = () => {
      if (!window.speechSynthesis.speaking) {
        this.teardownVocalChain();
        onEnd();
      } else {
        requestAnimationFrame(check);
      }
    };
    requestAnimationFrame(check);
    utterance.onend = () => {
      onEnd();
    };
    utterance.onerror = () => {
      this.teardownVocalChain();
      onError();
    };
  }

  playTagalogLine(
    text: string,
    voice: 'survivor' | 'infected' | 'radio',
    language = 'fil-PH',
    priority: 1 | 2 | 3 = voice === 'radio' ? 3 : voice === 'survivor' ? 2 : 1
  ): boolean {
    if (!GameAudio.VOICE_DIALOGUE_ENABLED) {
      this.queueSubtitle(text, voice, Math.max(2, text.length * 0.06));
      return false;
    }
    if (this.settings.muted || this.settings.sfxVolume <= 0.01) {
      return false;
    }

    // Prefer recorded Filipino .ogg clip if present in public/audio/voice/
    const clipKey = GameAudio.VOICE_CLIP_BY_TEXT[text];
    if (clipKey && this.playVoiceClip(clipKey, voice, priority)) {
      return true;
    }

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      return false;
    }

    const now = performance.now() / 1000;
    const minGap = priority >= 3 ? 2.2 : priority === 2 ? 5.5 : 8.5;
    const isSpeaking = window.speechSynthesis.speaking;

    if (isSpeaking && priority <= this.lastVoicePriority) return false;
    if (!isSpeaking && now - this.lastVoiceTime < minGap && priority <= this.lastVoicePriority) {
      return false;
    }

    if (isSpeaking && priority > this.lastVoicePriority) {
      this.cancelVoice();
    }

    this.lastVoiceTime = now;
    this.lastVoicePriority = priority;

    const utterance = new SpeechSynthesisUtterance(text);
    const chosenVoice = this.pickFilipinoVoice();
    utterance.voice = chosenVoice;
    utterance.lang = chosenVoice?.lang ?? language;
    // Wider natural cadence jitter per speaker role to mask robotic TTS
    const jitter = (Math.random() - 0.5) * 0.14;
    utterance.rate =
      (voice === 'infected' ? 0.72 : voice === 'radio' ? 0.92 : 1.02) + jitter;
    utterance.pitch =
      (voice === 'infected' ? 0.55 : voice === 'radio' ? 0.88 : 0.98) + jitter * 0.9;
    utterance.volume = Math.min(
      1,
      this.settings.sfxVolume * (voice === 'infected' ? 0.75 : voice === 'radio' ? 0.88 : 0.92)
    );

    if (voice === 'radio') this.playRadioChirp(false);

    const onEnd = () => {
      if (voice === 'radio') this.playRadioChirp(true);
      this.lastVoicePriority = 0;
    };
    const onError = () => {
      this.lastVoicePriority = 0;
    };

    this.queueSubtitle(text, voice, Math.max(2, text.length * 0.06));
    this.playTtsWithFx(utterance, onEnd, onError);
    return true;
  }

  setMapAmbience(mapId: MapId): void {
    this.currentMap = mapId;
    if (!this.ambienceFilter || !this.ctx) return;
    const freq =
      mapId === 'subway' ? 145 : mapId === 'cemetery' ? 280 : mapId === 'rooftop' ? 420 : 320;
    this.ambienceFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.35);
  }

  setBossTension(active: boolean): void {
    if (this.bossActive === active) return;
    this.bossActive = active;
    if (!this.tensionGain || !this.ctx) return;
    const target = active && !this.settings.muted ? 0.14 * this.settings.ambienceVolume : 0.0001;
    this.tensionGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.45);
  }

  private applyGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.settings.muted ? 0 : 0.46, now, 0.04);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.04);
    }
    if (this.ambienceGain) {
      this.ambienceGain.gain.setTargetAtTime(this.settings.ambienceVolume * 0.12, now, 0.08);
    }
    if (this.tensionGain) {
      const target =
        this.bossActive && !this.settings.muted ? 0.14 * this.settings.ambienceVolume : 0.0001;
      this.tensionGain.gain.setTargetAtTime(target, now, 0.2);
    }
  }

  unlock(): void {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.settings.muted ? 0 : 0.46;
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.settings.sfxVolume;
        this.sfxGain.connect(this.masterGain);

        this.ambienceGain = this.ctx.createGain();
        this.ambienceGain.gain.value = this.settings.ambienceVolume * 0.12;
        this.ambienceGain.connect(this.masterGain);

        this.noiseBuffer = this.createNoiseBuffer(this.ctx, 1.5);
        this.startAmbienceLoop();
        this.setMapAmbience(this.currentMap);
        this.preloadKnownVoiceClips();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Audio unavailable
    }
  }

  private startAmbienceLoop(): void {
    if (!this.ctx || !this.ambienceGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 1.6;

    // Gentle wind swell LFO
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    src.connect(filter);
    filter.connect(this.ambienceGain);
    src.start();
    this.ambienceSource = src;
    this.ambienceFilter = filter;

    // Low pulsing boss tension drone
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 54;
    const tFilter = this.ctx.createBiquadFilter();
    tFilter.type = 'lowpass';
    tFilter.frequency.value = 135;

    const tLfo = this.ctx.createOscillator();
    const tLfoGain = this.ctx.createGain();
    tLfo.type = 'sine';
    tLfo.frequency.value = 1.4;
    tLfoGain.gain.value = 45;
    tLfo.connect(tLfoGain);
    tLfoGain.connect(tFilter.frequency);
    tLfo.start();

    const tGain = this.ctx.createGain();
    tGain.gain.value = 0.0001;

    osc.connect(tFilter);
    tFilter.connect(tGain);
    tGain.connect(this.masterGain!);
    osc.start();
    this.tensionOsc = osc;
    this.tensionGain = tGain;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 0.5): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private ready(): boolean {
    return !this.settings.muted && this.ctx !== null && this.sfxGain !== null && this.ctx.state === 'running';
  }

  private burstNoise(
    duration: number,
    filterFreq: number,
    filterType: BiquadFilterType,
    gainPeak: number,
    q = 1.0
  ): void {
    if (!this.ready() || !this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.Q.value = q;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  private tone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    gainPeak: number,
    delay = 0
  ): void {
    if (!this.ready() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(gainPeak, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  playShot(weapon: WeaponId): void {
    if (!this.ready()) return;
    const jitter = 0.94 + Math.random() * 0.12;
    switch (weapon) {
      case 'pistol':
        this.burstNoise(0.075, 1900 * jitter, 'bandpass', 0.42, 0.9);
        this.tone('triangle', 220 * jitter, 68, 0.08, 0.3);
        break;
      case 'shotgun':
        this.burstNoise(0.17, 940 * jitter, 'lowpass', 0.78);
        this.tone('sawtooth', 140 * jitter, 36, 0.16, 0.42);
        break;
      case 'smg':
        this.burstNoise(0.05, 2400 * jitter, 'bandpass', 0.28, 1.3);
        this.tone('square', 270 * jitter, 90, 0.045, 0.16);
        break;
      case 'scatter':
        this.burstNoise(0.21, 800 * jitter, 'lowpass', 0.84);
        this.tone('sawtooth', 120 * jitter, 30, 0.2, 0.48);
        break;
      case 'rail':
        this.tone('sawtooth', 760 * jitter, 140, 0.18, 0.32);
        this.tone('sine', 1240 * jitter, 320, 0.14, 0.22);
        this.burstNoise(0.09, 3200, 'highpass', 0.22);
        break;
      case 'crossbow':
        this.burstNoise(0.06, 1450 * jitter, 'bandpass', 0.3, 1.5);
        this.tone('triangle', 360 * jitter, 110, 0.085, 0.24);
        break;
      case 'tesla':
        this.burstNoise(0.09, 3600 * jitter, 'bandpass', 0.26, 2.4);
        this.tone('sawtooth', 620 * jitter, 240, 0.11, 0.22);
        break;
      case 'flamer':
        this.burstNoise(0.08, 520 * jitter, 'bandpass', 0.19, 0.7);
        break;
    }
  }

  playEmptyClick(): void {
    if (!this.ready()) return;
    this.tone('square', 880, 520, 0.03, 0.12);
  }

  playReload(done: boolean): void {
    if (!this.ready()) return;
    if (done) {
      this.tone('triangle', 420, 680, 0.06, 0.2);
      this.tone('triangle', 680, 920, 0.05, 0.16, 0.05);
    } else {
      this.tone('square', 340, 210, 0.05, 0.15);
    }
  }

  playHit(heavy = false): void {
    if (!this.ready() || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastHitTime < 0.04) return;
    this.lastHitTime = now;
    this.tone('triangle', heavy ? 160 : 210, 55, heavy ? 0.09 : 0.055, heavy ? 0.28 : 0.18);
  }

  playKill(isBig = false): void {
    if (!this.ready() || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (!isBig && now - this.lastKillTime < 0.05) return;
    this.lastKillTime = now;
    this.burstNoise(isBig ? 0.24 : 0.1, isBig ? 460 : 760, 'lowpass', isBig ? 0.48 : 0.26);
    this.tone('sawtooth', isBig ? 130 : 185, 42, isBig ? 0.22 : 0.11, isBig ? 0.36 : 0.2);
  }

  playExplosion(): void {
    if (!this.ready()) return;
    this.burstNoise(0.32, 340, 'lowpass', 0.72);
    this.tone('sawtooth', 105, 26, 0.28, 0.44);
  }

  playDash(): void {
    if (!this.ready()) return;
    this.burstNoise(0.14, 1400, 'bandpass', 0.26, 0.8);
    this.tone('sine', 280, 540, 0.09, 0.14);
  }

  playPlayerHurt(): void {
    if (!this.ready()) return;
    this.burstNoise(0.16, 420, 'lowpass', 0.45);
    this.tone('sawtooth', 165, 58, 0.18, 0.34);
  }

  playPickup(kind: 'medkit' | 'overdrive' | 'relic'): void {
    if (!this.ready()) return;
    if (kind === 'medkit') {
      this.tone('triangle', 440, 440, 0.08, 0.22);
      this.tone('triangle', 587, 587, 0.12, 0.24, 0.07);
    } else if (kind === 'overdrive') {
      this.tone('square', 330, 660, 0.09, 0.16);
      this.tone('square', 495, 990, 0.12, 0.16, 0.07);
    } else {
      this.tone('triangle', 587, 880, 0.1, 0.24);
      this.tone('triangle', 880, 1174, 0.16, 0.24, 0.08);
    }
  }

  playWaveClear(): void {
    if (!this.ready()) return;
    this.tone('triangle', 330, 330, 0.14, 0.22);
    this.tone('triangle', 440, 440, 0.14, 0.22, 0.1);
    this.tone('triangle', 554, 554, 0.14, 0.24, 0.2);
    this.tone('triangle', 659, 659, 0.34, 0.26, 0.31);
  }

  playUpgradePick(): void {
    if (!this.ready()) return;
    this.tone('triangle', 523, 523, 0.09, 0.22);
    this.tone('triangle', 659, 659, 0.09, 0.24, 0.07);
    this.tone('triangle', 784, 784, 0.2, 0.26, 0.14);
  }

  playBossWarn(): void {
    if (!this.ready()) return;
    this.tone('sawtooth', 98, 73, 0.45, 0.32);
    this.tone('sawtooth', 146, 110, 0.4, 0.22, 0.18);
  }

  playSpit(): void {
    if (!this.ready()) return;
    this.tone('sine', 240, 420, 0.11, 0.15);
    this.burstNoise(0.08, 1100, 'bandpass', 0.16, 1.4);
  }

  playGameOver(): void {
    if (!this.ready()) return;
    this.tone('sawtooth', 261, 220, 0.28, 0.22);
    this.tone('sawtooth', 207, 174, 0.32, 0.22, 0.22);
    this.tone('sawtooth', 164, 110, 0.55, 0.26, 0.46);
  }

  playWeaponSwap(): void {
    if (!this.ready()) return;
    this.tone('triangle', 320, 490, 0.05, 0.18);
    this.burstNoise(0.03, 2100, 'highpass', 0.1);
  }

  playActiveReload(success: boolean): void {
    if (!this.ready()) return;
    if (success) {
      this.tone('triangle', 660, 990, 0.08, 0.26);
      this.tone('triangle', 990, 1320, 0.13, 0.28, 0.06);
    } else {
      this.tone('sawtooth', 190, 110, 0.1, 0.22);
    }
  }

  playMolotovThrow(): void {
    if (!this.ready()) return;
    this.burstNoise(0.14, 980, 'bandpass', 0.24, 1.1);
    this.tone('sine', 420, 210, 0.14, 0.15);
  }

  playMolotovShatter(): void {
    if (!this.ready()) return;
    this.burstNoise(0.09, 4200, 'highpass', 0.36);
    this.burstNoise(0.32, 480, 'lowpass', 0.56);
    this.tone('sawtooth', 150, 42, 0.22, 0.28);
  }

  playCrateBreak(): void {
    if (!this.ready()) return;
    this.burstNoise(0.12, 920, 'bandpass', 0.38, 0.7);
    this.tone('square', 175, 65, 0.08, 0.22);
  }

  playSearchRustle(): void {
    if (!this.ready()) return;
    this.burstNoise(0.42, 760, 'bandpass', 0.12, 1.4);
    this.tone('triangle', 190, 125, 0.18, 0.055);
  }

  playPushImpact(): void {
    if (!this.ready()) return;
    this.tone('sine', 165, 58, 0.09, 0.36);
    this.burstNoise(0.06, 620, 'lowpass', 0.28);
    this.tone('triangle', 260, 120, 0.045, 0.16);
  }

  playCacheTick(step: number): void {
    if (!this.ready()) return;
    const base = 360 + Math.min(4, step) * 95;
    this.tone('triangle', base, base * 1.15, 0.055, 0.18);
    this.burstNoise(0.025, 2200, 'highpass', 0.09);
  }

  playCacheBurst(rare: boolean): void {
    if (!this.ready()) return;
    this.burstNoise(0.14, 1400, 'bandpass', 0.28, 0.85);
    this.tone('triangle', rare ? 523 : 392, rare ? 784 : 587, 0.14, 0.26);
    this.tone('triangle', rare ? 659 : 523, rare ? 1046 : 784, 0.2, 0.28, 0.07);
    if (rare) {
      this.tone('sine', 1318, 1568, 0.26, 0.22, 0.13);
    }
  }

  playJackpotChime(): void {
    if (!this.ready()) return;
    this.tone('triangle', 587, 587, 0.08, 0.2);
    this.tone('triangle', 784, 784, 0.09, 0.22, 0.06);
    this.tone('triangle', 1046, 1046, 0.18, 0.24, 0.12);
    this.tone('sine', 1568, 1568, 0.24, 0.18, 0.19);
  }

  playHeadshotPop(): void {
    if (!this.ready()) return;
    this.tone('triangle', 920, 1480, 0.045, 0.24);
    this.burstNoise(0.04, 2900, 'highpass', 0.2);
    this.tone('sine', 240, 82, 0.07, 0.22);
  }

  playOilIgnite(): void {
    if (!this.ready()) return;
    this.burstNoise(0.28, 680, 'bandpass', 0.48, 0.65);
    this.tone('sawtooth', 140, 48, 0.24, 0.26);
    this.tone('triangle', 420, 190, 0.14, 0.16, 0.04);
  }

  playHeartbeat(): void {
    if (!this.ready()) return;
    // Soft low double-thump ("lub-dub")
    this.tone('sine', 64, 34, 0.11, 0.22);
    this.tone('sine', 56, 30, 0.09, 0.16, 0.19);
  }

  playBreakerToggle(on: boolean): void {
    if (!this.ready()) return;
    this.tone('square', on ? 140 : 210, on ? 260 : 72, 0.075, 0.22);
    this.burstNoise(0.05, 1800, 'bandpass', 0.22, 1.4);
    if (on) {
      this.tone('sawtooth', 120, 240, 0.18, 0.12, 0.05);
    }
  }

  playBoardHit(broken: boolean): void {
    if (!this.ready()) return;
    this.burstNoise(broken ? 0.16 : 0.06, broken ? 640 : 980, 'bandpass', broken ? 0.4 : 0.22, 0.9);
    this.tone('square', broken ? 145 : 220, broken ? 48 : 110, broken ? 0.11 : 0.045, broken ? 0.24 : 0.14);
  }

  playWorkbenchCraft(): void {
    if (!this.ready()) return;
    this.tone('triangle', 520, 740, 0.06, 0.22);
    this.burstNoise(0.04, 3100, 'highpass', 0.16, 1.1);
    this.tone('triangle', 784, 1046, 0.14, 0.24, 0.07);
  }

  playGrateEscape(): void {
    if (!this.ready()) return;
    this.burstNoise(0.18, 1200, 'bandpass', 0.34, 0.8);
    this.tone('triangle', 220, 88, 0.12, 0.24);
    this.tone('sine', 420, 190, 0.16, 0.18, 0.05);
  }

  playScreamerScreech(): void {
    if (!this.ready()) return;
    this.tone('sawtooth', 520, 1120, 0.22, 0.18);
    this.tone('triangle', 780, 390, 0.32, 0.16, 0.18);
    this.burstNoise(0.28, 1900, 'bandpass', 0.2, 2.2);
  }

  playShardPickup(): void {
    if (!this.ready()) return;
    this.tone('sine', 880, 1320, 0.08, 0.16);
    this.tone('triangle', 1320, 1760, 0.1, 0.14, 0.04);
  }

  playArmoryBuy(): void {
    if (!this.ready()) return;
    this.tone('triangle', 523, 659, 0.08, 0.24);
    this.tone('triangle', 784, 1046, 0.15, 0.24, 0.07);
  }

  playEvolution(): void {
    if (!this.ready()) return;
    this.tone('triangle', 440, 554, 0.12, 0.28, 0);
    this.tone('triangle', 554, 659, 0.14, 0.3, 0.08);
    this.tone('triangle', 659, 880, 0.22, 0.34, 0.16);
    this.burstNoise(0.24, 2400, 'bandpass', 0.18, 1.4);
  }

  playAchievement(): void {
    if (!this.ready()) return;
    this.tone('sine', 659, 988, 0.11, 0.26, 0);
    this.tone('triangle', 988, 1318, 0.18, 0.28, 0.08);
  }

  playTrainHorn(): void {
    if (!this.ready()) return;
    this.tone('sawtooth', 146, 142, 0.65, 0.22, 0);
    this.tone('sawtooth', 185, 180, 0.65, 0.18, 0.02);
    this.burstNoise(0.55, 220, 'lowpass', 0.26);
  }

  playFountainPulse(): void {
    if (!this.ready()) return;
    this.tone('sine', 294, 587, 0.28, 0.22);
    this.tone('triangle', 440, 880, 0.22, 0.16, 0.06);
  }

  playSupplyDrop(): void {
    if (!this.ready()) return;
    this.tone('sine', 740, 520, 0.22, 0.18);
    this.tone('sine', 520, 880, 0.18, 0.2, 0.16);
  }

  playLightning(): void {
    if (!this.ready()) return;
    this.burstNoise(0.38, 320, 'lowpass', 0.42);
    this.burstNoise(0.16, 2200, 'highpass', 0.18, 0.6);
  }

  playBloodMoon(): void {
    if (!this.ready()) return;
    this.tone('sawtooth', 82, 55, 0.95, 0.28);
    this.tone('triangle', 123, 62, 0.85, 0.22, 0.12);
    this.burstNoise(0.75, 240, 'lowpass', 0.34);
  }

  playBossMerge(): void {
    if (!this.ready()) return;
    this.tone('sawtooth', 180, 92, 0.28, 0.28);
    this.burstNoise(0.24, 520, 'bandpass', 0.34, 0.8);
  }

  playLimbTear(): void {
    if (!this.ready()) return;
    this.burstNoise(0.1, 1450, 'bandpass', 0.34, 0.9);
    this.tone('square', 140, 58, 0.08, 0.18);
  }

  playCutsceneBoom(): void {
    if (!this.ready()) return;
    this.tone('sawtooth', 110, 48, 0.72, 0.3);
    this.tone('triangle', 220, 110, 0.6, 0.22, 0.04);
    this.burstNoise(0.42, 340, 'lowpass', 0.34);
  }

  playZombieGroan(kind: EnemyKind): void {
    if (!this.ready() || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastGroanTime < 1.35) return;
    this.lastGroanTime = now;
    const jitter = 0.88 + Math.random() * 0.24;
    if (kind === 'brute' || kind.startsWith('boss_')) {
      this.tone('sawtooth', 88 * jitter, 52 * jitter, 0.42, 0.2);
      this.burstNoise(0.32, 290, 'bandpass', 0.16, 1.8);
    } else if (kind === 'runner') {
      this.tone('sawtooth', 260 * jitter, 145 * jitter, 0.2, 0.11);
      this.burstNoise(0.18, 1300, 'bandpass', 0.11, 2.2);
    } else if (kind === 'spitter' || kind === 'boomer') {
      this.tone('sine', 135 * jitter, 82 * jitter, 0.28, 0.13);
      this.burstNoise(0.24, 640, 'bandpass', 0.14, 3.0);
    } else {
      this.tone('sawtooth', 118 * jitter, 72 * jitter, 0.32, 0.1);
      this.burstNoise(0.26, 460, 'bandpass', 0.09, 2.1);
    }
  }

  playMaterialHit(material: 'metal' | 'rubber' | 'flesh'): void {
    if (!this.ready() || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastMaterialTime < 0.055) return;
    this.lastMaterialTime = now;
    const jitter = 0.92 + Math.random() * 0.16;
    if (material === 'metal') {
      this.tone('square', 980 * jitter, 620 * jitter, 0.055, 0.11);
      this.tone('triangle', 1640 * jitter, 980 * jitter, 0.075, 0.09);
    } else if (material === 'rubber') {
      this.tone('sine', 340 * jitter, 180 * jitter, 0.065, 0.13);
      this.burstNoise(0.05, 860, 'bandpass', 0.08, 1.5);
    } else {
      this.burstNoise(0.045, 580 * jitter, 'lowpass', 0.11);
    }
  }

  playStashOpen(): void {
    if (!this.ready()) return;
    this.tone('triangle', 523, 659, 0.1, 0.24, 0);
    this.tone('triangle', 659, 784, 0.12, 0.26, 0.08);
    this.tone('triangle', 784, 1046, 0.18, 0.28, 0.16);
    this.tone('sine', 1318, 1568, 0.22, 0.18, 0.22);
  }

  playKillCamBoom(): void {
    if (!this.ready()) return;
    this.tone('sawtooth', 98, 28, 0.95, 0.44);
    this.tone('triangle', 196, 56, 0.72, 0.3, 0.04);
    this.burstNoise(0.65, 290, 'lowpass', 0.5);
  }

  playRailShock(): void {
    if (!this.ready()) return;
    this.tone('square', 620, 180, 0.12, 0.15);
    this.burstNoise(0.11, 2900, 'bandpass', 0.22, 2.2);
  }

  playGraveGrab(): void {
    if (!this.ready()) return;
    this.burstNoise(0.18, 520, 'bandpass', 0.26, 1.3);
    this.tone('sawtooth', 120, 62, 0.22, 0.2);
  }

  playLampBreak(): void {
    if (!this.ready()) return;
    this.burstNoise(0.12, 4600, 'highpass', 0.42);
    this.tone('square', 1480, 620, 0.08, 0.12);
    this.tone('triangle', 920, 260, 0.14, 0.14, 0.04);
  }

  playTurretDeploy(): void {
    if (!this.ready()) return;
    this.tone('triangle', 260, 420, 0.08, 0.22);
    this.tone('square', 520, 740, 0.07, 0.14, 0.07);
    this.burstNoise(0.06, 1800, 'bandpass', 0.18);
  }

  playTurretShot(): void {
    if (!this.ready()) return;
    const jitter = 0.94 + Math.random() * 0.12;
    this.burstNoise(0.045, 2200 * jitter, 'bandpass', 0.18, 1.4);
    this.tone('square', 340 * jitter, 110, 0.04, 0.09);
  }

  playMineDeploy(): void {
    if (!this.ready()) return;
    this.tone('sine', 480, 320, 0.08, 0.2);
    this.tone('triangle', 680, 680, 0.05, 0.14, 0.09);
  }

  playMineBeep(): void {
    if (!this.ready()) return;
    this.tone('sine', 1240, 1240, 0.05, 0.12);
  }

  playWindGust(): void {
    if (!this.ready()) return;
    this.burstNoise(0.7, 520, 'bandpass', 0.18, 0.65);
  }

  playAcidHiss(): void {
    if (!this.ready()) return;
    this.burstNoise(0.14, 3400, 'highpass', 0.11);
    this.burstNoise(0.1, 1950, 'bandpass', 0.08, 1.8);
  }

  playThunderRumble(): void {
    if (!this.ready()) return;
    this.burstNoise(1.35, 165, 'lowpass', 0.34);
    this.tone('sawtooth', 72, 34, 1.15, 0.16);
  }

  playShove(meleeId: MeleeWeaponId = 'knife'): void {
    if (!this.ready()) return;
    if (meleeId === 'chainsaw') {
      this.tone('sawtooth', 92, 168, 0.22, 0.34);
      this.tone('square', 142, 72, 0.28, 0.22, 0.06);
      this.burstNoise(0.28, 1280, 'bandpass', 0.44, 1.3);
    } else if (meleeId === 'fire_axe') {
      this.burstNoise(0.16, 760, 'lowpass', 0.54);
      this.tone('sawtooth', 175, 48, 0.19, 0.4);
      this.tone('triangle', 320, 90, 0.08, 0.22);
    } else if (meleeId === 'machete') {
      this.burstNoise(0.12, 1950, 'bandpass', 0.46, 1.1);
      this.tone('triangle', 460, 110, 0.11, 0.28);
    } else {
      this.burstNoise(0.11, 1400, 'bandpass', 0.42, 0.85);
      this.tone('triangle', 240, 75, 0.12, 0.32);
    }
  }

  playShieldClank(): void {
    if (!this.ready()) return;
    this.tone('square', 920, 460, 0.08, 0.2);
    this.burstNoise(0.05, 3200, 'highpass', 0.24);
  }

  playRescueChime(): void {
    if (!this.ready()) return;
    this.tone('triangle', 440, 440, 0.12, 0.22, 0);
    this.tone('triangle', 554, 554, 0.12, 0.22, 0.09);
    this.tone('triangle', 659, 659, 0.24, 0.24, 0.18);
  }

  playCritHit(): void {
    if (!this.ready()) return;
    this.tone('square', 980, 1480, 0.06, 0.16);
    this.tone('triangle', 540, 210, 0.09, 0.24, 0.01);
    this.burstNoise(0.05, 3100, 'highpass', 0.22);
  }

  playWallSplat(): void {
    if (!this.ready()) return;
    this.burstNoise(0.14, 480, 'lowpass', 0.42);
    this.tone('sine', 135, 38, 0.14, 0.36);
  }

  playCarAlarm(): void {
    if (!this.ready() || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastAlarmTime < 0.35) return;
    this.lastAlarmTime = now;
    this.tone('sawtooth', 620, 620, 0.16, 0.13);
    this.tone('sawtooth', 840, 840, 0.16, 0.12, 0.17);
  }

  playZap(): void {
    if (!this.ready()) return;
    this.burstNoise(0.09, 2900, 'bandpass', 0.22, 2.2);
    this.tone('sawtooth', 880, 240, 0.07, 0.12);
  }

  playFlareToss(): void {
    if (!this.ready()) return;
    this.burstNoise(0.18, 2200, 'bandpass', 0.28, 1.4);
    this.tone('triangle', 340, 690, 0.12, 0.2);
  }

  playHoldoutComplete(): void {
    if (!this.ready()) return;
    this.tone('triangle', 392, 392, 0.14, 0.24, 0);
    this.tone('triangle', 494, 494, 0.14, 0.24, 0.09);
    this.tone('triangle', 587, 587, 0.16, 0.25, 0.18);
    this.tone('triangle', 784, 784, 0.32, 0.28, 0.28);
  }

  playSquadOrder(): void {
    if (!this.ready()) return;
    this.tone('triangle', 680, 880, 0.07, 0.18);
    this.tone('triangle', 880, 1020, 0.07, 0.15, 0.06);
  }

  playReroll(): void {
    if (!this.ready()) return;
    this.burstNoise(0.1, 1300, 'bandpass', 0.24, 0.9);
    this.tone('triangle', 260, 420, 0.08, 0.16);
    this.tone('triangle', 360, 540, 0.08, 0.16, 0.06);
  }

  playBanish(): void {
    if (!this.ready()) return;
    this.burstNoise(0.16, 920, 'lowpass', 0.32);
    this.tone('sawtooth', 240, 86, 0.18, 0.22);
  }

  // Wave-adaptive procedural synth combat pulse (respects Ambience slider & Mute)
  updateCombatMusic(dt: number, active: boolean, wave: number, bossActive: boolean, bloodMoon: boolean): void {
    if (!active || this.settings.muted || this.settings.ambienceVolume <= 0.02 || !this.ctx || !this.masterGain || this.ctx.state !== 'running') {
      return;
    }
    const intensity = Math.min(1, (wave - 1) / 8 + (bossActive ? 0.35 : 0) + (bloodMoon ? 0.25 : 0));
    const bpm = bossActive || bloodMoon ? 128 : 96 + Math.min(26, (wave - 1) * 3.5);
    const stepDur = 60 / bpm / 2; // eighth notes
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = stepDur;

    const vol = this.settings.ambienceVolume * 0.11;
    const t = this.ctx.currentTime;
    const step = this.musicStep % 16;
    this.musicStep += 1;

    // Dark minor bassline (D minor / Blood Moon chromatic)
    const bassSeq = bloodMoon
      ? [73.42, 73.42, 77.78, 73.42, 87.31, 87.31, 82.41, 73.42]
      : [73.42, 73.42, 87.31, 73.42, 98.0, 98.0, 87.31, 82.41];
    const bassFreq = bassSeq[Math.floor(step / 2) % bassSeq.length];
    if (step % 2 === 0) {
      const osc = this.ctx.createOscillator();
      osc.type = bossActive ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(bassFreq, t);
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(bossActive || bloodMoon ? 380 : 230 + intensity * 120, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol * (bossActive ? 0.95 : 0.72), t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 1.65);
      osc.connect(filt);
      filt.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + stepDur * 1.7);
    }

    // Soft kick pulse on quarters once combat heats up
    if (step % 4 === 0 && (intensity > 0.12 || bossActive)) {
      const kick = this.ctx.createOscillator();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(118, t);
      kick.frequency.exponentialRampToValueAtTime(38, t + 0.11);
      const kGain = this.ctx.createGain();
      kGain.gain.setValueAtTime(vol * (bossActive ? 0.9 : 0.55), t);
      kGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      kick.connect(kGain);
      kGain.connect(this.masterGain);
      kick.start(t);
      kick.stop(t + 0.14);
    }

    // Driving dark arpeggio lead during Boss, Blood Moon, or Wave 4+
    if ((bossActive || bloodMoon || wave >= 4) && step % 2 === 1) {
      const arpNotes = bossActive
        ? [293.66, 349.23, 440, 415.3, 349.23, 293.66, 261.63, 329.63]
        : [293.66, 349.23, 392, 349.23, 329.63, 293.66, 261.63, 293.66];
      const lead = this.ctx.createOscillator();
      lead.type = 'square';
      lead.frequency.setValueAtTime(arpNotes[Math.floor(step / 2) % arpNotes.length], t);
      const lFilt = this.ctx.createBiquadFilter();
      lFilt.type = 'lowpass';
      lFilt.frequency.setValueAtTime(bossActive ? 980 : 620, t);
      const lGain = this.ctx.createGain();
      lGain.gain.setValueAtTime(0.0001, t);
      lGain.gain.linearRampToValueAtTime(vol * (bossActive || bloodMoon ? 0.28 : 0.16), t + 0.008);
      lGain.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 0.95);
      lead.connect(lFilt);
      lFilt.connect(lGain);
      lGain.connect(this.masterGain);
      lead.start(t);
      lead.stop(t + stepDur);
    }
  }

  // Keep reference to prevent GC warnings
  getAmbienceActive(): boolean {
    return this.ambienceSource !== null && this.tensionOsc !== null;
  }
}

export const gameAudio = new GameAudio();
