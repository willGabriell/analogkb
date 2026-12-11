/** KeyboardEvent.code, e.g. 'KeyW'. Every adapter maps its keys to these. */
export type KeyCode = string;
export type DepthListener = (code: KeyCode, depth: number) => void;

/** A source of raw depth values (0..1). Pushes every change through `emit`. */
export interface Adapter {
  start(emit: DepthListener): void | Promise<void>;
  stop(): void;
}

export interface AnalogOptions {
  /** Raw depth at or below this reads as 0. Kills sensor noise at rest. Default 0.05. */
  deadzone?: number;
  /** Raw depth at or above this reads as 1. Real sensors rarely hit 1.0 exactly. Default 0.95. */
  saturation?: number;
  /** Response curve on the normalized 0..1 value. A number is an exponent (2 = soft start). Default linear. */
  curve?: number | ((x: number) => number);
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export class Analog {
  deadzone: number;
  saturation: number;
  curve: (x: number) => number;

  #adapter: Adapter | null = null;
  #raw = new Map<KeyCode, number>();
  #listeners = new Set<DepthListener>();

  constructor(opts: AnalogOptions = {}) {
    this.deadzone = opts.deadzone ?? 0.05;
    this.saturation = opts.saturation ?? 0.95;
    const c = opts.curve ?? 1;
    this.curve = typeof c === 'number' ? (x) => x ** c : c;
  }

  /** Swap the active source (e.g. digital fallback -> WebHID after the user connects). */
  async use(adapter: Adapter): Promise<void> {
    this.#adapter?.stop();
    for (const code of [...this.#raw.keys()]) this.#set(code, 0);
    this.#raw.clear();
    this.#adapter = adapter;
    await adapter.start(this.#set);
  }

  stop(): void {
    this.#adapter?.stop();
    this.#adapter = null;
  }

  /** Shaped depth 0..1 (deadzone, saturation, curve applied). */
  depth(code: KeyCode): number {
    return this.shape(this.#raw.get(code) ?? 0);
  }

  /** Unshaped value straight from the adapter. Useful for calibration. */
  rawDepth(code: KeyCode): number {
    return this.#raw.get(code) ?? 0;
  }

  /** Called with the shaped depth whenever it changes. Returns an unsubscribe fn. */
  onChange(fn: DepthListener): () => void {
    this.#listeners.add(fn);
    return () => this.#listeners.delete(fn);
  }

  shape(raw: number): number {
    if (raw <= this.deadzone) return 0;
    if (raw >= this.saturation) return 1;
    return clamp01(this.curve((raw - this.deadzone) / (this.saturation - this.deadzone)));
  }

  #set = (code: KeyCode, value: number) => {
    const before = this.depth(code);
    this.#raw.set(code, clamp01(value));
    const after = this.depth(code);
    if (after !== before) for (const fn of this.#listeners) fn(code, after);
  };
}
