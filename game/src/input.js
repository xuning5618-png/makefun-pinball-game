// 灯笼巷弹珠 · 输入：键盘、鼠标、触摸统一成“左挡板 / 右挡板 / 弹射 / 轻推”。

export class Input {
  constructor(canvas, hooks) {
    this.hooks = hooks; // {onLeft(down), onRight(down), onPlunger(down), onNudge(dir), onKey(code), onTap(x,y)}
    this.leftDown = false;
    this.rightDown = false;
    this.plungerDown = false;
    this._bindKeyboard();
    this._bindPointer(canvas);
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
      switch (e.code) {
        case 'KeyZ': case 'ArrowLeft':
          this.leftDown = true; this.hooks.onLeft(true); break;
        case 'Slash': case 'ArrowRight':
          this.rightDown = true; this.hooks.onRight(true); break;
        case 'Space':
          e.preventDefault(); this.plungerDown = true; this.hooks.onPlunger(true); break;
        case 'KeyA': this.hooks.onNudge(-1); break;
        case 'KeyD': this.hooks.onNudge(1); break;
        default: this.hooks.onKey(e.code);
      }
    });
    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'KeyZ': case 'ArrowLeft':
          this.leftDown = false; this.hooks.onLeft(false); break;
        case 'Slash': case 'ArrowRight':
          this.rightDown = false; this.hooks.onRight(false); break;
        case 'Space':
          this.plungerDown = false; this.hooks.onPlunger(false); break;
      }
    });
    window.addEventListener('blur', () => {
      if (this.leftDown) { this.leftDown = false; this.hooks.onLeft(false); }
      if (this.rightDown) { this.rightDown = false; this.hooks.onRight(false); }
      if (this.plungerDown) { this.plungerDown = false; this.hooks.onPlunger(false); }
    });
  }

  _bindPointer(canvas) {
    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
    };
    canvas.addEventListener('pointerdown', (e) => {
      const p = pos(e);
      // 点下半屏：左半拨左挡板，右半拨右挡板；点上半屏不做事
      if (p.y > 480) {
        if (p.x < 320) { this.leftDown = true; this.hooks.onLeft(true); }
        else { this.rightDown = true; this.hooks.onRight(true); }
      } else {
        this.hooks.onTap(p.x, p.y);
      }
    });
    const up = (e) => {
      const p = pos(e);
      if (p.x < 320 && this.leftDown) { this.leftDown = false; this.hooks.onLeft(false); }
      if (p.x >= 320 && this.rightDown) { this.rightDown = false; this.hooks.onRight(false); }
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', up);
  }
}
