/* Tout le son est synthétisé : cloches, chocs, vent, et une musique générée en direct. */
const Sound = (() => {
  let ctx, out, music, noise, wind, windF, on = true, heat = 0, next = 0, beat = 0;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function start() {
    if (ctx) { ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
    out = ctx.createGain(); out.gain.value = on ? .8 : 0; out.connect(comp);
    music = ctx.createGain(); music.gain.value = .5; music.connect(out);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; windF = ctx.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = .7; wind = ctx.createGain(); wind.gain.value = 0;
    s.connect(windF).connect(wind).connect(out); s.start();
    next = ctx.currentTime + .2;
    setInterval(tick, 60);
  }
  const ready = () => ctx && on && ctx.state === 'running';
  function tone(type, f0, f1, t, dur, vol, dest = out) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .02);
  }
  function hiss(type, f0, f1, t, dur, vol, q = 1, dest = out) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + dur + .02);
  }
  const PART = [[.5, .5, 1.6], [1, 1, 1.2], [1.19, .55, .9], [1.5, .4, .7], [2, .5, .6], [2.74, .28, .35], [4.1, .14, .18]];
  const bellAt = (t, f, vol, len, dest) => PART.forEach(([r, a, d]) => tone('sine', f * r, f * r, t, d * len, vol * a * .4, dest));

  const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22];
  const fx = {
    hit: n => bellAt(ctx.currentTime, mtof(62 + SCALE[Math.min(n, 9)]), .5, 1),
    shatter: () => { const t = ctx.currentTime; [0, 3, 7, 12].forEach((s, i) => bellAt(t + i * .05, mtof(74 + s), .32, 1.4)); hiss('highpass', 3000, 7000, t, .5, .22); },
    carillon: () => { const t = ctx.currentTime; bellAt(t, 98, .9, 3.4); bellAt(t + .01, 147, .4, 2.6); },
    grapple: () => { const t = ctx.currentTime; hiss('bandpass', 900, 4200, t, .16, .35, 3); tone('square', 520, 1300, t, .07, .05); },
    bite: () => { const t = ctx.currentTime; tone('triangle', 900, 300, t, .06, .22); hiss('highpass', 2500, 2500, t, .05, .18); },
    gust: () => hiss('bandpass', 500, 1900, ctx.currentTime, .34, .5, 1.2),
    swing: () => hiss('bandpass', 1400, 500, ctx.currentTime, .2, .4, 1.6),
    clang: () => { const t = ctx.currentTime; tone('square', 210, 180, t, .1, .1); hiss('bandpass', 1800, 900, t, .1, .25, 2); },
    step: v => { const t = ctx.currentTime; tone('sine', 62, 27, t, .34, .75 * v); hiss('lowpass', 300, 80, t, .3, .5 * v); },
    slam: v => { const t = ctx.currentTime; tone('sine', 92, 24, t, .7, .95 * v); hiss('lowpass', 1300, 90, t, .75, .8 * v); },
    warn: v => { const t = ctx.currentTime; tone('sawtooth', 70, 128, t, .7, .13 * v); tone('sawtooth', 74, 122, t, .7, .11 * v); hiss('lowpass', 200, 700, t, .7, .25 * v); },
    crash: v => { const t = ctx.currentTime; hiss('lowpass', 2600, 120, t, 1.1, .7 * v); for (let i = 0; i < 5; i++) hiss('bandpass', 700 + Math.random() * 1500, 300, t + Math.random() * .6, .1, .35 * v, 3); },
    hurt: () => { const t = ctx.currentTime; tone('sawtooth', 300, 90, t, .25, .2); hiss('lowpass', 900, 200, t, .25, .5); },
    land: v => { const t = ctx.currentTime; tone('sine', 120, 55, t, .09, .25 * v); hiss('lowpass', 900, 250, t, .1, .25 * v); },
    horn: () => { const t = ctx.currentTime; for (const [m, a, d] of [[38, 0, 1.5], [45, .12, 1.4], [50, .9, 1.7]]) { tone('sawtooth', mtof(m), mtof(m), t + a, d, .1); tone('triangle', mtof(m), mtof(m) * 1.002, t + a, d, .2); } },
    win: () => { const t = ctx.currentTime;[0, 7, 12, 15, 19, 24].forEach((s, i) => bellAt(t + i * .16, mtof(62 + s), .36, 2)); }
  };

  /* Musique : ré mineur à cinq temps, qui s'étoffe quand le danger monte. */
  const ROOTS = [38, 38, 34, 41, 38, 36, 31, 33], ARP = [0, 7, 12, 15, 12, 19, 7, 12, 17, 15];
  const rnd = rng(311);
  function tick() {
    if (!ready()) return;
    if (next < ctx.currentTime - .5) next = ctx.currentTime + .1;
    while (next < ctx.currentTime + .25) {
      const spb = 60 / lerp(92, 132, heat) / 2, s = beat % 10, bar = Math.floor(beat / 10), root = ROOTS[bar % 8], t = next;
      if (s === 0) for (const k of [0, 7, 15]) { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = mtof(root + 12 + k); o.detune.value = (k - 7) * .9; f.type = 'lowpass'; f.frequency.value = 420 + heat * 900; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.055, t + spb * 2); g.gain.linearRampToValueAtTime(.0001, t + spb * 11); o.connect(f).connect(g).connect(music); o.start(t); o.stop(t + spb * 11.1); }
      if (s === 0 || s === 6) tone('triangle', mtof(root), mtof(root), t, spb * 3.4, .34, music);
      if (rnd() < .34 + heat * .55) tone('triangle', mtof(root + 24 + ARP[(s + bar) % 10]), mtof(root + 24 + ARP[(s + bar) % 10]), t, .34, .11, music);
      if (bar % 4 === 3 && s % 4 === 0 || (bar % 2 === 0 && s === 0)) bellAt(t, mtof(root + 36 + pick(rnd, [0, 3, 7, 10])), .09, 1.6, music);
      if (heat > .25) {
        if (s === 0 || s === 3 || s === 6) { tone('sine', 128, 44, t, .24, .5 * heat, music); hiss('lowpass', 500, 120, t, .1, .2 * heat, 1, music); }
        if (s === 2 || s === 5 || s === 8 || (heat > .7 && s === 9)) hiss('bandpass', 1900, 1300, t, .07, .22 * heat, 1.4, music);
      }
      if (heat > .6) tone('sawtooth', mtof(root + 12), mtof(root + 12), t, spb * .7, .05, music);
      next += spb; beat++;
    }
  }
  return {
    start, play: (n, v = 1) => { if (ready() && v > .03) fx[n](v); },
    wind: speed => { if (!ctx) return; const k = clamp((speed - 8) / 36, 0, 1); wind.gain.setTargetAtTime(k * .34, ctx.currentTime, .12); windF.frequency.setTargetAtTime(350 + k * 1100, ctx.currentTime, .12); },
    heat: v => { heat = v; }, set on(v) { on = v; if (out) out.gain.setTargetAtTime(v ? .8 : 0, ctx.currentTime, .03); }, get on() { return on; },
    pause: p => { if (ctx) p ? ctx.suspend() : ctx.resume(); }
  };
})();
