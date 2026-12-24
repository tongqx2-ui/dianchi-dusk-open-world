// Heads-up display: task card, compass, minimap, prompts and ambience.
import { WORLD, LANTERN_SPOTS, roadXAt } from './world.js';

const $ = (id) => document.getElementById(id);

export class Interface {
  constructor() {
    this.dots = $('lantern-dots');
    this.count = $('task-count');
    this.prompt = $('prompt');
    this.toast = $('toast');
    this.speedo = $('speedo');
    this.speedValue = $('speed-value');
    this.heading = $('heading');
    this.marks = [...document.querySelectorAll('#compass span')];
    this.map = $('minimap').getContext('2d');
    this.toastTimer = 0;
    for (let i = 0; i < LANTERN_SPOTS.length; i++) {
      this.dots.appendChild(document.createElement('i'));
    }
  }

  setLanterns(litCount, litFlags) {
    [...this.dots.children].forEach((dot, i) => dot.classList.toggle('lit', !!litFlags[i]));
    this.count.textContent = `${litCount} / ${LANTERN_SPOTS.length} lit`;
  }

  showPrompt(text) {
    if (!text) { this.prompt.hidden = true; return; }
    this.prompt.textContent = text;
    this.prompt.hidden = false;
  }

  showToast(text, seconds = 2.6) {
    this.toast.textContent = text;
    this.toast.hidden = false;
    this.toast.style.opacity = '1';
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toast.style.opacity = '0'; }, seconds * 1000);
  }

  showFinale() { $('finale').hidden = false; }

  setSpeed(kmh, driving) {
    this.speedo.hidden = !driving;
    if (driving) this.speedValue.textContent = String(Math.round(Math.abs(kmh)));
  }

  setHeading(yaw) {
    const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const deg = ((Math.atan2(Math.sin(yaw), -Math.cos(yaw)) * 180 / Math.PI) + 360) % 360;
    const name = names[Math.round(deg / 45) % 8];
    this.heading.textContent = name;
    for (const mark of this.marks) {
      mark.classList.toggle('near', name.startsWith(mark.dataset.mark));
    }
  }

  // The minimap mirrors the world: lake west, road ribbon, village, pagoda.
  drawMinimap(player, yaw, litFlags, truckPos) {
    const g = this.map, S = 180, half = WORLD.size / 2;
    const px = (x) => (x + half) / WORLD.size * S;
    const pz = (z) => (z + half) / WORLD.size * S;
    g.clearRect(0, 0, S, S);
    g.fillStyle = '#54603a'; g.fillRect(0, 0, S, S);
    const lakeGrad = g.createLinearGradient(0, 0, px(WORLD.lakeEdgeX), 0);
    lakeGrad.addColorStop(0, '#27455f'); lakeGrad.addColorStop(1, '#7a4a56');
    g.fillStyle = lakeGrad;
    g.fillRect(0, 0, px(WORLD.lakeEdgeX), S);
    g.strokeStyle = '#c9a877'; g.lineWidth = 2.4; g.beginPath();
    for (let z = -half; z <= half; z += 8) {
      const x = px(roadXAt(z)), y = pz(z);
      z === -half ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
    g.fillStyle = '#e8dcc8';
    for (let i = 0; i < 26; i++) {
      const z = -165 + i * 13.4;
      g.fillRect(px(roadXAt(z) + (i % 3 === 2 ? -20 : 22)) - 1.6, pz(z) - 1.6, 3.2, 3.2);
    }
    // Pagoda landmark and shop.
    g.fillStyle = '#ffb35c';
    g.beginPath();
    const gx = px(WORLD.pagoda.x), gz = pz(WORLD.pagoda.z);
    g.moveTo(gx, gz - 6); g.lineTo(gx + 5, gz + 4); g.lineTo(gx - 5, gz + 4);
    g.closePath(); g.fill();
    g.fillStyle = '#c83a2e';
    g.fillRect(px(WORLD.shop.x) - 2.4, pz(WORLD.shop.z) - 2.4, 4.8, 4.8);
    // Lantern route.
    LANTERN_SPOTS.forEach(([x, z], i) => {
      g.beginPath(); g.arc(px(x), pz(z), litFlags[i] ? 3.4 : 2.6, 0, Math.PI * 2);
      g.fillStyle = litFlags[i] ? '#ffd9a0' : 'rgba(246,232,216,.55)';
      g.fill();
      if (litFlags[i]) { g.strokeStyle = '#ffb35c'; g.lineWidth = 1.2; g.stroke(); }
    });
    if (truckPos) {
      g.fillStyle = '#e0483c';
      g.fillRect(px(truckPos.x) - 2.6, pz(truckPos.z) - 2.6, 5.2, 5.2);
    }
    // Player arrow.
    g.save();
    g.translate(px(player.x), pz(player.z));
    g.rotate(Math.atan2(Math.sin(yaw), -Math.cos(yaw)) + Math.PI);
    g.fillStyle = '#fff3cf';
    g.beginPath(); g.moveTo(0, -6.5); g.lineTo(4.2, 5); g.lineTo(-4.2, 5);
    g.closePath(); g.fill();
    g.restore();
    g.fillStyle = 'rgba(246,232,216,.85)';
    g.font = '10px Georgia, serif'; g.fillText('N', S / 2 - 3, 12);
  }
}

// Synthesised ambience: lake wind, distant gulls, a chime for each lantern.
export class Ambience {
  constructor() { this.ctx = null; this.on = false; }

  toggle() {
    if (!this.ctx) this.build();
    this.on = !this.on;
    if (this.on) this.ctx.resume(); else this.ctx.suspend();
    return this.on;
  }

  build() {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.ctx = ctx;
    const master = ctx.createGain(); master.gain.value = 0.5;
    master.connect(ctx.destination); this.master = master;
    // Wind over water: filtered noise, slowly breathing.
    const len = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = last * 0.97 + (Math.random() * 2 - 1) * 0.05;
      data[i] = last * 2.4;
    }
    const noise = ctx.createBufferSource(); noise.buffer = buffer; noise.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    const windGain = ctx.createGain(); windGain.gain.value = 0.16;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain); lfoGain.connect(windGain.gain);
    noise.connect(filter); filter.connect(windGain); windGain.connect(master);
    noise.start(); lfo.start();
    this.gullTimer = setInterval(() => { if (this.on && Math.random() > 0.45) this.gull(); }, 5200);
  }

  gull() {
    const ctx = this.ctx, t = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1450, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.34);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.045, t + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + 0.45);
  }

  chime(step) {
    if (!this.ctx || !this.on) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5];
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = scale[Math.min(step, scale.length - 1)];
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + 1.55);
  }
}
