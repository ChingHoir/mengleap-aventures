export type Action = "left" | "right" | "up" | "down" | "jump" | "throw" | "pause";

const KEYMAP: Record<string, Action> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  Space: "jump",
  KeyZ: "jump",
  KeyK: "jump",
  KeyX: "throw",
  KeyJ: "throw",
  KeyF: "throw",
  KeyP: "pause",
  Escape: "pause",
};

/**
 * Keyboard + on-screen (touch) input. "pressed"/"released" are edge flags that
 * survive until the next physics step consumes them via endFrame().
 */
export class Input {
  private keys = new Set<Action>();
  private virt = new Set<Action>();
  private pressedSet = new Set<Action>();
  private releasedSet = new Set<Action>();

  private onKeyDown = (e: KeyboardEvent) => {
    const a = KEYMAP[e.code];
    if (!a) return;
    e.preventDefault();
    if (e.repeat) return;
    if (!this.isDown(a)) this.pressedSet.add(a);
    this.keys.add(a);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const a = KEYMAP[e.code];
    if (!a) return;
    e.preventDefault();
    if (!this.keys.has(a)) return;
    this.keys.delete(a);
    if (!this.isDown(a)) this.releasedSet.add(a);
  };

  private onBlur = () => {
    this.keys.clear();
    this.virt.clear();
  };

  attach(): void {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
  }

  detach(): void {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    this.keys.clear();
    this.virt.clear();
  }

  setVirtual(a: Action, on: boolean): void {
    if (on) {
      if (!this.isDown(a)) this.pressedSet.add(a);
      this.virt.add(a);
    } else {
      if (!this.virt.has(a)) return;
      this.virt.delete(a);
      if (!this.isDown(a)) this.releasedSet.add(a);
    }
  }

  isDown(a: Action): boolean {
    return this.keys.has(a) || this.virt.has(a);
  }

  pressed(a: Action): boolean {
    return this.pressedSet.has(a);
  }

  released(a: Action): boolean {
    return this.releasedSet.has(a);
  }

  endFrame(): void {
    this.pressedSet.clear();
    this.releasedSet.clear();
  }
}
