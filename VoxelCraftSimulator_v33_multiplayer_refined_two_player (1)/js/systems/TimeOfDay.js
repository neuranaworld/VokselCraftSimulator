/**
 * Simple Minecraft-like time-of-day.
 * time: 0..24000 (loop)
 * Minecraft mapping: 0 = sunrise, 6000 = noon, 12000 = sunset, 18000 = midnight
 */
export class TimeOfDay {
  constructor({ start=0, dayLengthSeconds=900 } = {}){
    this.time = start; // 0..24000
    this.dayLengthSeconds = Math.max(60, dayLengthSeconds); // safety
    this.speed = 24000 / this.dayLengthSeconds; // ticks per second
  }

  update(dt){
    this.time = (this.time + dt * this.speed) % 24000;
  }

  // -1..1 (sun height)
  sunHeight(){
    const tn = (this.time % 24000) / 24000; // 0..1
    return Math.sin(tn * Math.PI * 2); // 0 sunrise, +1 noon, 0 sunset, -1 midnight
  }

  // 0..1
  daylight(){
    const h = this.sunHeight();
    // keep some light at horizon, clamp at night
    const d = (h + 0.20) / 1.20;
    return Math.max(0, Math.min(1, d));
  }

  duskFactor(){
    const h = this.sunHeight();
    const a = Math.abs(h);
    const d = 1 - Math.min(1, a / 0.35);
    return Math.max(0, d);
  }

  // Returns { sky:{r,g,b}, fog:{r,g,b} } in 0..1
  colors(){
    const day = this.daylight();
    const dusk = this.duskFactor();

    const night = { r: 0.03, g: 0.06, b: 0.12 };
    const noon  = { r: 0.47, g: 0.69, b: 1.00 }; // ~0x78b0ff
    const duskC = { r: 1.00, g: 0.56, b: 0.22 };

    // base blend
    let r = night.r + (noon.r - night.r) * day;
    let g = night.g + (noon.g - night.g) * day;
    let b = night.b + (noon.b - night.b) * day;

    // warm tint around sunrise/sunset (stronger when not full day)
    const warm = dusk * (1 - day) * 0.55;
    r = Math.min(1, r + (duskC.r - r) * warm);
    g = Math.min(1, g + (duskC.g - g) * warm);
    b = Math.min(1, b + (duskC.b - b) * warm);

    // fog is a bit darker
    const fog = {
      r: r*0.92,
      g: g*0.92,
      b: b*0.98
    };

    return { sky:{r,g,b}, fog };
  }

  // Format like 06:00 etc (Minecraft-like)
  clockText(){
    const t = (this.time % 24000);
    const hours = Math.floor((t / 1000 + 6) % 24);
    const minutes = Math.floor(((t % 1000) / 1000) * 60);
    const hh = String(hours).padStart(2,'0');
    const mm = String(minutes).padStart(2,'0');
    return `${hh}:${mm}`;
  }
}
