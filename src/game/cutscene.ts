/**
 * CutsceneManager — animated narrative sequence player.
 *
 * Drives a timed sequence of story "scenes" rendered with Canvas 2D:
 * background art, speaker avatar, typewriter text, sound cues, and skip support.
 * Designed for the Duskward intro narrative (text-based → animated) and reusable
 * for in-game boss/weapon vignettes.
 */

import { gameAudio } from './audio';

export interface CutsceneScene {
  /** Background image data URL or CSS color. */
  bg: string;
  /** Speaker name shown above the text box. */
  speaker: string;
  /** Dialogue text (typewriter-revealed). */
  text: string;
  /** How long the scene stays on screen after text finishes (seconds). */
  hold: number;
  /** Optional voice/sound key to play when the scene begins. */
  voiceKey?: string;
  /** Optional voice line text for TTS/subtitles. */
  voiceText?: string;
  /** Speaker voice role for audio. */
  voiceRole?: 'survivor' | 'infected' | 'radio';
}

export interface CutsceneConfig {
  scenes: CutsceneScene[];
  onComplete: () => void;
  skipHoldTime?: number; // seconds to hold skip key before skipping (default 0.5)
}

type CutsceneState = 'idle' | 'playing' | 'skipping' | 'done';

export class CutsceneManager {
  private state: CutsceneState = 'idle';
  private sceneIndex = 0;
  private typePos = 0; // characters revealed so far
  private typeTimer = 0;
  private sceneTimer = 0;
  private skipTimer = 0;
  private readonly config: CutsceneConfig;

  // Rendering
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private readonly typeSpeed = 0.035; // seconds per character
  private readonly skipHoldTime: number;

  constructor(canvas: HTMLCanvasElement, config: CutsceneConfig) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
    this.config = config;
    this.skipHoldTime = config.skipHoldTime ?? 0.5;
  }

  isPlaying(): boolean {
    return this.state === 'playing';
  }

  isDone(): boolean {
    return this.state === 'done';
  }

  start(): void {
    this.state = 'playing';
    this.sceneIndex = 0;
    this.typePos = 0;
    this.typeTimer = 0;
    this.sceneTimer = 0;
    this.skipTimer = 0;
    this.enterScene();
  }

  skip(): void {
    if (this.state !== 'playing') return;
    this.state = 'skipping';
    this.skipTimer = this.skipHoldTime;
  }

  update(dt: number): void {
    if (this.state !== 'playing' && this.state !== 'skipping') return;

    if (this.state === 'skipping') {
      this.skipTimer -= dt;
      if (this.skipTimer <= 0) {
        this.finish();
      }
      return;
    }

    const scene = this.config.scenes[this.sceneIndex];
    if (!scene) {
      this.finish();
      return;
    }

    // Typewriter advancement
    this.typeTimer += dt;
    while (this.typeTimer >= this.typeSpeed && this.typePos < scene.text.length) {
      this.typePos += 1;
      this.typeTimer -= this.typeSpeed;
    }

    // Scene hold timer (only after text fully revealed)
    const textFullyRevealed = this.typePos >= scene.text.length;
    if (textFullyRevealed) {
      this.sceneTimer += dt;
      if (this.sceneTimer >= scene.hold) {
        this.nextScene();
      }
    }
  }

  private enterScene(): void {
    const scene = this.config.scenes[this.sceneIndex];
    if (!scene) {
      this.finish();
      return;
    }
    this.typePos = 0;
    this.typeTimer = 0;
    this.sceneTimer = 0;

    // Play voice line if configured
    if (scene.voiceKey || scene.voiceText) {
      const key = scene.voiceKey;
      const text = scene.voiceText ?? scene.text;
      const role = scene.voiceRole ?? 'survivor';
      if (key) {
        gameAudio.playVoiceClip(key, role, 3);
      } else {
        gameAudio.playTagalogLine(text, role, 'fil-PH', 3);
      }
    }
  }

  private nextScene(): void {
    this.sceneIndex += 1;
    if (this.sceneIndex >= this.config.scenes.length) {
      this.finish();
    } else {
      this.enterScene();
    }
  }

  private finish(): void {
    this.state = 'done';
    this.config.onComplete();
  }

  /** Call each frame from the render loop. Returns false when the cutscene is done. */
  render(): boolean {
    if (this.state === 'idle' || this.state === 'done') return false;

    const scene = this.config.scenes[this.sceneIndex];
    if (!scene) return false;

    const w = this.canvas.width;
    const h = this.canvas.height;

    // Background
    this.ctx.save();
    if (scene.bg.startsWith('data:')) {
      const img = new Image();
      img.src = scene.bg;
      this.ctx.drawImage(img, 0, 0, w, h);
    } else {
      this.ctx.fillStyle = scene.bg;
      this.ctx.fillRect(0, 0, w, h);
    }

    // Vignette / film grain tint
    this.ctx.fillStyle = 'rgba(8, 10, 18, 0.35)';
    this.ctx.fillRect(0, 0, w, h);
    this.ctx.restore();

    // Speaker name chip
    const revealed = scene.text.slice(0, this.typePos);
    this.ctx.save();
    this.ctx.fillStyle = '#0e141b';
    this.ctx.fillRect(24, h - 140, w - 48, 100);
    this.ctx.strokeStyle = '#e0b25c';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(24, h - 140, w - 48, 100);

    this.ctx.fillStyle = '#e0b25c';
    this.ctx.font = 'bold 11px Silkscreen, monospace';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(scene.speaker.toUpperCase(), 40, h - 118);

    // Typewriter text
    this.ctx.fillStyle = '#f2efe4';
    this.ctx.font = '14px Silkscreen, monospace';
    this.ctx.fillText(revealed, 40, h - 82);

    // Subtle cursor blink
    if (this.typePos < scene.text.length && Math.floor(Date.now() / 400) % 2 === 0) {
      this.ctx.fillStyle = '#e0b25c';
      this.ctx.fillText('|', 40 + this.ctx.measureText(revealed).width, h - 82);
    }
    this.ctx.restore();

    // Skip hint
    if (this.typePos >= scene.text.length) {
      this.ctx.save();
      this.ctx.fillStyle = 'rgba(224, 224, 224, 0.5)';
      this.ctx.font = '10px Silkscreen, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('Hold any key to skip', w / 2, h - 20);
      this.ctx.restore();
    }

    // Skip progress ring
    if (this.state === 'skipping') {
      const progress = 1 - this.skipTimer / this.skipHoldTime;
      this.ctx.save();
      this.ctx.strokeStyle = '#ff4d5a';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.arc(w / 2, 60, 24, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      this.ctx.stroke();
      this.ctx.restore();
    }

    return true;
  }
}
