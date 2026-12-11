import type { Adapter, DepthListener, KeyCode } from '../analog.ts';

export interface DigitalOptions {
  /** ms from 0 to 1 while held. 0 = instant. Default 120. */
  riseMs?: number;
  /** ms from 1 to 0 after release. Default 80. */
  fallMs?: number;
  /** Where to listen for key events. Default window. */
  target?: EventTarget;
}

/**
 * Fallback for any ordinary keyboard: keydown/keyup turned into a smooth 0..1 ramp,
 * so code written for analog input still feels okay on a digital board.
 */
export class DigitalKeyboardAdapter implements Adapter {
  riseMs: number;
  fallMs: number;
  #target: EventTarget;
  #emit: DepthListener = () => {};
  #held = new Set<KeyCode>();
  #value = new Map<KeyCode, number>();
  #raf = 0;
  #last = 0;

  constructor(opts: DigitalOptions = {}) {
    this.riseMs = opts.riseMs ?? 120;
    this.fallMs = opts.fallMs ?? 80;
    this.#target = opts.target ?? window;
  }

  start(emit: DepthListener): void {
    this.#emit = emit;
    this.#target.addEventListener('keydown', this.#down);
    this.#target.addEventListener('keyup', this.#up);
    window.addEventListener('blur', this.#releaseAll);
  }

  stop(): void {
    this.#target.removeEventListener('keydown', this.#down);
    this.#target.removeEventListener('keyup', this.#up);
    window.removeEventListener('blur', this.#releaseAll);
    cancelAnimationFrame(this.#raf);
    this.#raf = 0;
    this.#held.clear();
    this.#value.clear();
  }

  #down = (e: Event) => {
    const { code, repeat } = e as KeyboardEvent;
    if (repeat) return;
    this.#held.add(code);
    if (!this.#value.has(code)) this.#value.set(code, 0);
    this.#kick();
  };

  #up = (e: Event) => {
    this.#held.delete((e as KeyboardEvent).code);
    this.#kick();
  };

  // Window lost focus: keyup will never arrive, so let everything fall.
  #releaseAll = () => {
    this.#held.clear();
    this.#kick();
  };

  #kick() {
    if (this.#raf) return;
    this.#last = performance.now();
    this.#raf = requestAnimationFrame(this.#tick);
  }

  #tick = (now: number) => {
    const dt = Math.max(0, now - this.#last);
    this.#last = now;
    let busy = false;
    for (const [code, v] of this.#value) {
      const target = this.#held.has(code) ? 1 : 0;
      const ms = target ? this.riseMs : this.fallMs;
      const step = ms > 0 ? dt / ms : 1;
      const next = target ? Math.min(1, v + step) : Math.max(0, v - step);
      if (next !== v) {
        this.#value.set(code, next);
        this.#emit(code, next);
      }
      if (next !== target) busy = true;
      else if (next === 0) this.#value.delete(code);
    }
    this.#raf = busy ? requestAnimationFrame(this.#tick) : 0;
  };
}
