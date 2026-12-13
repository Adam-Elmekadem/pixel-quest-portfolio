import { getSettings, onSettingsChange } from '../state/settings';

/**
 * Music and sound effects. Off by default (settings.sound); browsers also block audio
 * until the first click or key press, so nothing plays before that.
 *
 * Music streams through one <audio> element (no big download up front, loops natively).
 * Effects are small buffers played through Web Audio so they can overlap.
 * Every file exists as .ogg and .m4a; the browser picks the one it can play.
 */

export type TrackId = 'title' | 'hub' | 'home' | 'experience' | 'skills' | 'boss' | 'interior';
export type SfxId =
  | 'hit1' | 'hit2' | 'hit3' | 'stomp' | 'boss-hit' | 'defeat'
  | 'jump' | 'doublejump' | 'hurt' | 'checkpoint' | 'respawn'
  | 'ui-move' | 'ui-open' | 'ui-close' | 'ui-toggle'
  | 'treasure' | 'chest' | 'warn' | 'phase' | 'sign';

const SFX_IDS: SfxId[] = [
  'hit1', 'hit2', 'hit3', 'stomp', 'boss-hit', 'defeat',
  'jump', 'doublejump', 'hurt', 'checkpoint', 'respawn',
  'ui-move', 'ui-open', 'ui-close', 'ui-toggle',
  'treasure', 'chest', 'warn', 'phase', 'sign',
];

const MUSIC_VOLUME = 0.45;
const SFX_VOLUME = 0.6;
const FADE_MS = 700;

const probe = typeof Audio !== 'undefined' ? new Audio() : null;
const EXT = probe && probe.canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'm4a';
const url = (path: string) => `audio/${path}.${EXT}`;

class AudioManager {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private buffers = new Map<SfxId, AudioBuffer>();
  private loading: Promise<void> | null = null;
  private music: HTMLAudioElement | null = null;
  private wanted: TrackId | null = null;
  private playing: TrackId | null = null;
  private fadeTimer = 0;
  private unlocked = false;

  constructor() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      this.unlocked = true;
      void this.ctx?.resume();
      if (getSettings().sound) this.start();
    };
    window.addEventListener('pointerdown', unlock, { capture: true });
    window.addEventListener('keydown', unlock, { capture: true });

    onSettingsChange((s) => {
      if (s.sound) this.start();
      else this.stopAll();
    });
  }

  get enabled(): boolean {
    return getSettings().sound && this.unlocked;
  }

  /** Called on a user gesture once sound is allowed: builds the context and starts music. */
  private start(): void {
    if (!this.unlocked) return;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = SFX_VOLUME;
      this.sfxGain.connect(this.ctx.destination);
    }
    void this.ctx.resume();
    this.loadSfx();
    if (this.wanted && this.playing !== this.wanted) this.playTrack(this.wanted);
    else if (this.music?.paused) void this.music.play().catch(() => undefined);
  }

  private loadSfx(): void {
    if (this.loading || !this.ctx) return;
    const ctx = this.ctx;
    this.loading = Promise.all(
      SFX_IDS.map(async (id) => {
        try {
          const res = await fetch(url(`sfx/${id}`));
          const data = await res.arrayBuffer();
          this.buffers.set(id, await ctx.decodeAudioData(data));
        } catch {
          /* a missing effect just stays silent */
        }
      }),
    ).then(() => undefined);
  }

  /** Short sound effect; `vary` randomises pitch slightly so repeats don't sound robotic. */
  sfx(id: SfxId, { volume = 1, vary = 0.06 }: { volume?: number; vary?: number } = {}): void {
    if (!this.enabled || !this.ctx || !this.sfxGain) return;
    const buffer = this.buffers.get(id);
    if (!buffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = 1 + (Math.random() * 2 - 1) * vary;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain).connect(this.sfxGain);
    src.start();
  }

  /** Background music for the current scene; crossfades if another track is playing. */
  play(track: TrackId): void {
    this.wanted = track;
    if (!this.enabled || this.playing === track) return;
    this.playTrack(track);
  }

  private playTrack(track: TrackId): void {
    const old = this.music;
    const next = new Audio(url(`music/${track}`));
    next.loop = true;
    next.volume = 0;
    this.music = next;
    this.playing = track;
    void next.play().catch(() => undefined);

    window.clearInterval(this.fadeTimer);
    const started = performance.now();
    const oldVolume = old?.volume ?? 0;
    this.fadeTimer = window.setInterval(() => {
      const k = Math.min(1, (performance.now() - started) / FADE_MS);
      next.volume = MUSIC_VOLUME * k;
      if (old) old.volume = oldVolume * (1 - k);
      if (k >= 1) {
        window.clearInterval(this.fadeTimer);
        old?.pause();
      }
    }, 40);
  }

  private stopAll(): void {
    window.clearInterval(this.fadeTimer);
    this.music?.pause();
    this.music = null;
    this.playing = null;
  }
}

export const audio = new AudioManager();
