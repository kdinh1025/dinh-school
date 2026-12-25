import { GAMES as CGAMES, TOPICS as CTOPICS, gameById as cgameByIdM, courseOfC } from './chlomath.js';
import { GAMES as CEGAMES, TOPICS as CETOPICS, gameById as cegameById, courseOfC as courseOfCE } from './chloeng.js';
const cgameById = id => cgameByIdM(id) || cegameById(id);   // Chloe's math and English games share one game page
import { EN, EN_TOPICS, enById, enCourse, enCheck } from './english.js';
import { ART } from './art.js';
import { CART } from './cart.js';
import { SKILLS, PLACEMENT, CATEGORIES, byId, check, courseOf, levelFor as baseLevel, targetFor, LEVELS } from './mathgen.js';

const SUPABASE_URL = 'https://bwkmdrxypsizbmscdlta.supabase.co';
const SUPABASE_KEY = 'sb_publishable_1P7n0sB-Ak1B0jlApU7HjA_NMpdRhOX';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = id => document.getElementById(id);
Object.assign(byId, enById);  // English activities use the same practice page, levels and scoreboard
const PICV = 'e4c5d004';  // picture version: changes whenever a picture changes, so browsers fetch the new one
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dayOf = iso => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const device = () => (/iPad|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) ? 'iPad' : 'computer';

async function sha(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/* ---------- voice: pick the smoothest voice this device has ---------- */
const VOICE_KEY = 'dsVoice', RATE_KEY = 'dsVoiceRate';
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
let voiceList = [];
function voiceScore(v) {
  const n = v.name.toLowerCase(); let sc = 0;
  if (!/^en/i.test(v.lang)) return -100;
  if (/natural|neural|online/.test(n)) sc += 60;        // Microsoft Edge "Natural" voices (Aria, Jenny, Ana...)
  if (/premium/.test(n)) sc += 55; if (/enhanced/.test(n)) sc += 45;  // Apple downloaded voices
  if (/google/.test(n)) sc += 35;                        // Chrome's Google voices
  if (/\b(ava|zoe|samantha|allison|susan|nicky|evan|joelle|aria|jenny|ana|emma|michelle|sonia|libby)\b/.test(n)) sc += 20;
  if (/en[-_]us/i.test(v.lang)) sc += 8;
  if (/compact|espeak|albert|bad news|bells|boing|bubbles|cellos|jester|organ|trinoids|whisper|zarvox|wobble|superstar|grandma|grandpa|junior|ralph|fred|kathy/.test(n)) sc -= 80;
  return sc;
}
function loadVoices() { try { voiceList = (speechSynthesis.getVoices() || []).filter(v => /^en/i.test(v.lang)).sort((a, b) => voiceScore(b) - voiceScore(a)); } catch (e) { voiceList = []; } }
if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = () => { loadVoices(); if (document.getElementById('voicesel')) fillVoices(); }; }
const pickVoice = () => { const want = store.get(VOICE_KEY); return voiceList.find(v => v.name === want) || voiceList[0] || null; };
const isSmooth = v => v && voiceScore(v) >= 35;
const VOICE_ON_KEY = 'dsVoiceOn';
const voiceOn = () => store.get(VOICE_ON_KEY) === 'on';   // off unless a parent turns it on in Settings
// Natural voice (Josh, ElevenLabs via /api/tts): each sentence is made once, saved privately, then reused.
// Falls back to the device voice if it's off, unavailable, over the monthly limit, or slow.
const NV_KEY = 'dsNatVoice', nvOn = () => store.get(NV_KEY) !== 'off';
let nvDown = false, nvReq = 0, nvSrc = null, nvGain = null, nvPend = 0;
const nvCache = new Map();
const killNat = () => { if (nvSrc) { try { nvSrc.onended = null; nvSrc.stop(); } catch (e) {} nvSrc = null; } };
function stopNat() { nvReq++; killNat(); }
async function natSay(t) {
  const my = ++nvReq; nvPend = my;
  killNat();   // a new sentence always stops the one still playing, so voices never overlap
  try {
    audioReady();
    let buf = nvCache.get(t);
    if (!buf) {
      const { data: { session } } = await sb.auth.getSession(); if (!session) throw new Error('no session');
      const r = await fetch('/api/tts?t=' + encodeURIComponent(t), { headers: { Authorization: 'Bearer ' + session.access_token } });
      if (r.status === 503 || r.status === 429) nvDown = true;   // no key yet / limit reached: use the device voice for the rest of this visit
      if (!r.ok) throw new Error('tts ' + r.status);
      buf = await actx.decodeAudioData(await r.arrayBuffer());
      nvCache.set(t, buf); if (nvCache.size > 300) nvCache.delete(nvCache.keys().next().value);
    }
    if (nvPend === my) nvPend = 0;
    if (my !== nvReq) return true;   // something newer was said meanwhile
    if (!nvGain) { nvGain = actx.createGain(); nvGain.gain.value = 1.0; nvGain.connect(actx.destination); }
    if (actx.state !== 'running') actx.resume();
    killNat(); try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    const src = actx.createBufferSource(); src.buffer = buf; src.connect(nvGain); src.onended = () => { if (nvSrc === src) nvSrc = null; }; src.start(); nvSrc = src;
    return true;
  } catch (e) { if (nvPend === my) nvPend = 0; return my === nvReq ? false : true; }
}
// run fn once the voice has finished (at least minMs from now, at most 7 s), so the next line never cuts the last one off
function whenQuiet(fn, minMs) {
  const t0 = performance.now();
  const tick = () => { const el = performance.now() - t0; let busy = !!nvSrc || !!nvPend; try { busy = busy || (window.speechSynthesis && speechSynthesis.speaking); } catch (e) {} if (!busy || el > 7000) fn(); else setTimeout(tick, 120); };
  setTimeout(tick, minMs);
}
const say = (t, lang, force) => {
  if (!t || (!voiceOn() && !force)) return;
  if (!lang && nvOn() && !nvDown) {
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    natSay(t).then(ok => { if (!ok) deviceSay(t, lang, force); });
    return;
  }
  deviceSay(t, lang, force);
};
const deviceSay = (t, lang, force) => {
  try {
    stopNat();
    if (!t || !window.speechSynthesis || (!voiceOn() && !force)) return;
    const busy = speechSynthesis.speaking || speechSynthesis.pending;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    if (lang) { u.lang = lang; u.rate = 0.85; }
    else {
      const v = pickVoice(); if (v) { u.voice = v; u.lang = v.lang; }
      u.rate = parseFloat(store.get(RATE_KEY)) || 0.92;
      u.pitch = isSmooth(v) ? 1.05 : 1.15;  // natural voices sound best near their own pitch
    }
    // iPhone drops a sentence started right after cancel(), so wait a moment when something was still talking
    const go = () => { try { speechSynthesis.resume(); speechSynthesis.speak(u); } catch (e) {} };
    if (busy) setTimeout(go, 90); else go();
  } catch (e) { /* speech not available */ }
};
/* ---------- sound effects (made by the browser, no files) ---------- */
const SFX_KEY = 'dsSfx';
let actx = null;
const sfxOn = () => store.get(SFX_KEY) !== 'off';
let sfxOut = null;
function audioReady() {
  actx = actx || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 0 }); if (actx.state !== 'running') actx.resume();
  if (!sfxOut) {  // a gentle limiter so big celebrations never get harsh or too loud
    const comp = actx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
    const echo = actx.createDelay(); echo.delayTime.value = 0.13; const fb = actx.createGain(); fb.gain.value = 0.22; const wet = actx.createGain(); wet.gain.value = 0.25;
    sfxOut = actx.createGain(); sfxOut.connect(comp); sfxOut.connect(echo); echo.connect(fb).connect(echo); echo.connect(wet).connect(comp); comp.connect(actx.destination);
    // Keep the speakers awake: many computers power the audio down after a moment of silence,
    // which delays the start of the next sound. A far-too-quiet-to-hear tone prevents that.
    const keep = actx.createOscillator(), kg = actx.createGain(); keep.frequency.value = 30; kg.gain.value = 0.00006;
    keep.connect(kg).connect(actx.destination); keep.start();
    document.addEventListener('visibilitychange', () => { if (document.hidden) actx.suspend(); else if (sfxOn()) actx.resume(); });
  }
}
function tone(freq, start, dur, type = 'sine', vol = 0.18, slideTo = null, attack = 0.015) {
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + start;
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxOut); o.start(t); o.stop(t + dur + 0.05);
}
// brass-like note: two slightly detuned saws through a soft filter
function horn(freq, start, dur, vol = 0.09) {
  const t = actx.currentTime + start, f = actx.createBiquadFilter(), g = actx.createGain();
  f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2600, t + 0.08);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.04); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  [0, 6].forEach(cents => { const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = cents; o.connect(f); o.start(t); o.stop(t + dur + 0.05); });
  f.connect(g).connect(sfxOut);
}
function drumroll(start, dur, vol = 0.12) {
  const len = Math.floor(actx.sampleRate * dur), buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
  for (let k = 0; k < len; k++) { const ph = (k / actx.sampleRate) * 28 % 1; d[k] = (Math.random() * 2 - 1) * Math.exp(-ph * 9) * (0.35 + 0.65 * k / len); }
  const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), t = actx.currentTime + start;
  f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.7; g.gain.value = vol;
  src.buffer = buf; src.connect(f).connect(g).connect(sfxOut); src.start(t);
}
// wooden xylophone note
function marimba(freq, start, dur, vol = 0.3) {
  const t = actx.currentTime + start;
  [[1, 1], [4, 0.25], [10, 0.06]].forEach(([m, v]) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = freq * m;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / m ** 0.3);
    o.connect(g).connect(sfxOut); o.start(t); o.stop(t + dur + 0.05); });
}
// shiny bell / glockenspiel note (bell-like overtones)
function bell(freq, start, dur, vol = 0.12) {
  const t = actx.currentTime + start;
  [[1, 1], [2.76, 0.4], [5.4, 0.18], [8.93, 0.08]].forEach(([m, v]) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = freq * m;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / m ** 0.5);
    o.connect(g).connect(sfxOut); o.start(t); o.stop(t + dur + 0.05); });
}
// cartoon slide whistle
function slide(start, dur, from, to, vol = 0.1) {
  const o = actx.createOscillator(), g = actx.createGain(), lfo = actx.createOscillator(), lg = actx.createGain(), t = actx.currentTime + start;
  o.type = 'sine'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  lfo.frequency.value = 9; lg.gain.value = 18; lfo.connect(lg).connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.05); g.gain.setValueAtTime(vol, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxOut); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
}
// snare drum hit
function snare(start, vol = 0.2) {
  const t = actx.currentTime + start, len = Math.floor(actx.sampleRate * 0.18), buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
  for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * Math.exp(-9 * k / len);
  const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(); f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.6; g.gain.value = vol * 1.6;
  src.buffer = buf; src.connect(f).connect(g).connect(sfxOut); src.start(t);
  tone(190, start, 0.1, 'triangle', vol * 0.6, 140, 0.002);
}
// crowd applause: lots of little claps, swelling then fading
function applause(start, dur, vol = 0.1) {
  const len = Math.floor(actx.sampleRate * dur), buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0), sr = actx.sampleRate;
  for (let c = 0; c < dur * 70; c++) {
    const at = Math.floor(Math.random() * (len - sr * 0.03)), env = Math.sin(Math.PI * at / len) ** 0.7, cl = Math.floor(sr * 0.02);
    for (let k = 0; k < cl; k++) d[at + k] += (Math.random() * 2 - 1) * Math.exp(-k / (cl * 0.25)) * env * 0.6;
  }
  const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.5; g.gain.value = vol * 2;
  src.buffer = buf; src.connect(f).connect(g).connect(sfxOut); src.start(actx.currentTime + start);
}
// choir "aah": soft voices that swell in, with a little vibrato
function choir(freqs, start, dur, vol = 0.05) {
  const t = actx.currentTime + start, f1 = actx.createBiquadFilter(), f2 = actx.createBiquadFilter(), g = actx.createGain();
  f1.type = 'bandpass'; f1.frequency.value = 750; f1.Q.value = 2.5; f2.type = 'bandpass'; f2.frequency.value = 1150; f2.Q.value = 3;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 4, t + 0.35); g.gain.setValueAtTime(vol * 4, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const lfo = actx.createOscillator(), lg = actx.createGain(); lfo.frequency.value = 5.2; lg.gain.value = 7; lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + 0.1);
  freqs.forEach(fr => [-9, 9].forEach(c => { const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = c; lg.connect(o.detune); o.connect(f1); o.connect(f2); o.start(t); o.stop(t + dur + 0.1); }));
  f1.connect(g); f2.connect(g); g.connect(sfxOut);
}
// rising whoosh of air
function whoosh(start, dur, vol = 0.12) {
  const len = Math.floor(actx.sampleRate * dur), buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
  for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * (k / len) ** 1.5;
  const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), t = actx.currentTime + start;
  f.type = 'bandpass'; f.Q.value = 1.5; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(5000, t + dur); g.gain.value = vol * 2;
  src.buffer = buf; src.connect(f).connect(g).connect(sfxOut); src.start(t);
}
// a cheering whistle from the crowd
function whistle(start, vol = 0.07) {
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + start;
  o.type = 'sine'; o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(2600, t + 0.18); o.frequency.setValueAtTime(2600, t + 0.3); o.frequency.exponentialRampToValueAtTime(1900, t + 0.55);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.04); g.gain.setValueAtTime(vol, t + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  o.connect(g).connect(sfxOut); o.start(t); o.stop(t + 0.65);
}
// cymbal crash: bright noise that rings out
function crash(start, dur, vol = 0.18) {
  const len = Math.floor(actx.sampleRate * dur), buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
  for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * Math.exp(-4.2 * k / len);
  const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), t = actx.currentTime + start;
  f.type = 'highpass'; f.frequency.value = 4500; g.gain.value = vol; src.buffer = buf; src.connect(f).connect(g).connect(sfxOut); src.start(t);
}
// deep timpani boom
function boom(start, vol = 0.4) {
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + start;
  o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.5);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  o.connect(g).connect(sfxOut); o.start(t); o.stop(t + 1);
}
// firework: a whistle shooting up, a pop, then crackles
function firework(start, vol = 0.07) {
  tone(700 + Math.random() * 200, start, 0.42, 'sine', vol * 0.8, 2600 + Math.random() * 600, 0.05);
  const len = Math.floor(actx.sampleRate * 0.25), buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
  for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * Math.exp(-12 * k / len);
  const src = actx.createBufferSource(), g = actx.createGain(); g.gain.value = vol * 2.2; src.buffer = buf; src.connect(g).connect(sfxOut); src.start(actx.currentTime + start + 0.42);
  for (let k = 0; k < 7; k++) tone(2200 + Math.random() * 2500, start + 0.5 + k * 0.05 + Math.random() * 0.05, 0.08, 'square', vol * 0.25);
}
const sparkle = (start, n, vol = 0.07) => { for (let k = 0; k < n; k++) tone(1800 + Math.random() * 2200, start + k * 0.07 + Math.random() * 0.04, 0.25, 'sine', vol); };
// Returns how long the sound lasts (seconds), so speech can wait for it.
function sfx(kind, count) {
  if (!sfxOn()) return 0;
  try {
    audioReady();
    if (kind === 'yes') { tone(1046.5, 0, 0.16, 'triangle'); tone(1318.5, 0.09, 0.18, 'triangle'); tone(1568, 0.18, 0.32, 'triangle', 0.16); return 0.4; }
    if (kind === 'no') { tone(330, 0, 0.18, 'sine', 0.16, 262); tone(247, 0.17, 0.26, 'sine', 0.14, 196); return 0.4; }
    if (kind === 'hover') { tone(1568, 0, 0.1, 'triangle', 0.14, null, 0.003); tone(2093, 0.04, 0.16, 'triangle', 0.12, null, 0.003); return 0.2; }   // tiny sparkle
    if (kind === 'open') {   // magic door: soft whoosh + rising chime
      const len = Math.floor(actx.sampleRate * 0.6), buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
      for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * Math.sin(Math.PI * k / len);
      const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), t = actx.currentTime;
      f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.55); g.gain.value = 0.16;
      src.buffer = buf; src.connect(f).connect(g).connect(sfxOut); src.start(t);
      [784, 988, 1175, 1568].forEach((fr, k) => tone(fr, 0.12 + k * 0.07, 0.35, 'triangle', 0.12)); sparkle(0.4, 5, 0.05);
      return 0.9;
    }
    // Each level has its own instrument so the kids can tell which level they got from the very first note:
    // Starter = xylophone + slide whistle, Challenger = bells, Master = trumpets + snare, Genius = drumroll + orchestra + fireworks + applause.
    if (kind === 'party') {   // all missions done: one bell per star climbing up, then a happy chord, whistle and applause
      const n = count || 7, notes = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5, 1568, 1760];
      for (let k = 0; k < n; k++) bell(notes[Math.min(k, notes.length - 1)], 0.35 + k * 0.22, 0.6, 0.12);
      const t = 0.35 + n * 0.22 + 0.1;
      [1046.5, 1318.5, 1568, 2093].forEach(f => bell(f, t, 2.2, 0.1)); [523.3, 659.3, 784].forEach(f => horn(f, t, 1.2, 0.045)); tone(261.6, t, 1.2, 'triangle', 0.15);
      slide(t + 0.1, 0.5, 600, 1800, 0.09); applause(t + 0.2, 2.6, 0.22); sparkle(t, 18, 0.06); firework(t + 0.5, 0.07); firework(t + 1.0, 0.06);
      return t + 2.8;
    }
    if (kind === 'lvl0') {   // Starter (about 2 s): bouncy xylophone tune and a silly slide whistle
      [[523.3, 0], [659.3, 0.16], [784, 0.32], [659.3, 0.48], [784, 0.64]].forEach(([f, t]) => marimba(f, t, 0.35, 0.32));
      slide(0.82, 0.45, 500, 1500, 0.11);
      marimba(1046.5, 1.3, 0.7, 0.36); marimba(523.3, 1.3, 0.7, 0.2); return 2.1;
    }
    if (kind === 'lvl1') {   // Challenger (about 2.8 s): sparkling bells run up and ring out
      [[784, 0], [988, 0.13], [1174.7, 0.26], [1568, 0.39], [1174.7, 0.6], [1568, 0.73], [1975.5, 0.86]].forEach(([f, t]) => bell(f, t, 0.9, 0.13));
      bell(2349.3, 1.15, 1.6, 0.15); bell(1174.7, 1.15, 1.6, 0.1); bell(784, 1.15, 1.6, 0.09);
      sparkle(1.2, 10, 0.06); return 2.8;
    }
    if (kind === 'lvl2') {   // Master (about 3.8 s): trumpet fanfare with snare drum, ending on a big happy chord
      snare(0, 0.2); snare(0.15, 0.2); snare(0.3, 0.26);
      horn(784, 0.3, 0.14, 0.09); horn(784, 0.46, 0.14, 0.09); horn(784, 0.62, 0.14, 0.09); horn(1046.5, 0.8, 0.5, 0.095);
      horn(880, 1.35, 0.14, 0.09); horn(988, 1.52, 0.14, 0.09); snare(1.52, 0.2);
      snare(1.7, 0.3); crash(1.7, 1.2, 0.09);
      horn(1174.7, 1.7, 1.6, 0.095); [587.3, 740, 880].forEach(f => horn(f, 1.7, 1.6, 0.04)); tone(293.7, 1.7, 1.6, 'triangle', 0.14);
      sparkle(1.8, 12, 0.06); return 3.8;
    }
    if (kind === 'lvl3') {   // Genius (about 11 s): GRAND FINALE
      const now = actx.currentTime; sfxOut.gain.setValueAtTime(0.7, now); sfxOut.gain.setValueAtTime(1, now + 11.4);   // big but never crackly
      // 1) suspense: long drumroll that builds, with a rising whoosh
      drumroll(0, 1.9, 0.2); whoosh(0.6, 1.3, 0.12);
      // 2) BIG ARRIVAL in C: crash + boom, climbing trumpets, choir
      const C1 = 1.9; crash(C1, 2.2, 0.2); boom(C1, 0.55);
      [[523.3, 0], [659.3, 0.13], [784, 0.26], [1046.5, 0.39]].forEach(([f, t]) => horn(f, C1 + t, 0.17, 0.09));
      [261.6, 523.3, 659.3, 784, 1046.5].forEach(f => horn(f, C1 + 0.55, 0.85, 0.05)); choir([261.6, 392, 523.3, 659.3], C1 + 0.5, 1.1, 0.05);
      tone(130.8, C1 + 0.55, 0.9, 'triangle', 0.16);
      // 3) up a step to D: bigger
      const D1 = 3.8; [[587.3, -0.36], [740, -0.24], [880, -0.12]].forEach(([f, t]) => horn(f, D1 + t, 0.13, 0.095)); snare(D1 - 0.36, 0.18); snare(D1 - 0.24, 0.2); snare(D1 - 0.12, 0.22);
      boom(D1, 0.5); crash(D1, 2.0, 0.18);
      [293.7, 587.3, 740, 880, 1174.7].forEach(f => horn(f, D1, 1.0, 0.055)); choir([293.7, 440, 587.3, 740], D1, 1.2, 0.055); tone(146.8, D1, 1.1, 'triangle', 0.17);
      firework(D1 + 0.3, 0.07);
      // 4) up again to E: the biggest, highest moment
      const E1 = 5.4; [[659.3, -0.36], [830.6, -0.24], [988, -0.12]].forEach(([f, t]) => horn(f, E1 + t, 0.13, 0.1)); snare(E1 - 0.36, 0.2); snare(E1 - 0.24, 0.22); snare(E1 - 0.12, 0.25);
      boom(E1, 0.6); crash(E1, 3.0, 0.2);
      [164.8, 329.6, 659.3, 830.6, 988, 1318.5].forEach(f => horn(f, E1, 1.9, 0.05)); choir([329.6, 493.9, 659.3, 830.6, 988], E1, 2.6, 0.06);
      tone(82.4, E1, 2.2, 'triangle', 0.2); tone(2637, E1 + 0.1, 1.6, 'sine', 0.05);
      // 5) fireworks show + cheering crowd with whistles
      [5.7, 6.05, 6.35, 6.7, 7.0, 7.4, 7.75].forEach((t, k) => firework(t, k % 2 ? 0.065 : 0.08));
      sparkle(5.6, 30, 0.055);
      applause(6.2, 4.4, 0.28); whistle(6.6, 0.07); whistle(7.3, 0.06); whistle(8.1, 0.07);
      // 6) final "ta-DA!" hit and twinkling bells
      const F = 8.6; horn(988, F - 0.18, 0.14, 0.1); snare(F - 0.18, 0.25);
      boom(F, 0.6); crash(F, 2.0, 0.2); [329.6, 659.3, 830.6, 988, 1318.5].forEach(f => horn(f, F, 1.3, 0.06)); tone(82.4, F, 1.4, 'triangle', 0.2);
      bell(1318.5, F + 0.6, 1.8, 0.11); bell(1975.5, F + 0.8, 1.9, 0.1); bell(2637, F + 1.0, 2.0, 0.09);
      return 11.2;
    }
  } catch (e) { /* audio not available */ }
  return 0;
}

// wake the audio on the first click/tap/key so later sounds (like hover) play instantly
// iPhone/iPad: sound only unlocks on a finished tap (touchend/click), the Silent switch mutes web sound unless the page
// plays like a media app, and speech must be started once inside a tap. Do all three on the first taps.
let iosUnlocked = false;
const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
const warmAudio = () => {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // play even with the Silent switch on
  try { if (sfxOn()) { audioReady(); if (actx && actx.state !== 'running') actx.resume(); } } catch (e) {}
  if (iosUnlocked) return; iosUnlocked = true;
  try { const a = new Audio(SILENT_WAV); a.setAttribute('playsinline', ''); a.play().catch(() => { iosUnlocked = false; }); } catch (e) {}
  try { if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (e) {}
};
['pointerdown', 'keydown', 'touchstart', 'touchend', 'click'].forEach(ev => document.addEventListener(ev, warmAudio, { capture: true, passive: true }));
// entrance screen: sparkle on hover, magic "open" on click
let entryHover = null;
$('entry').addEventListener('mouseover', e => { const h = e.target.closest('.hot'); const key = h ? h.dataset.go : null; if (key && key !== entryHover) sfx('hover'); entryHover = key; });
$('entry').addEventListener('mouseleave', () => { entryHover = null; });
$('entry').addEventListener('click', e => { if (e.target.closest('.hot')) sfx('open'); }, true);
document.querySelectorAll('.sbox').forEach(box => {
  let hv = null;
  box.addEventListener('mouseover', e => { const h = e.target.closest('.ahot,.cat,.topic,.cm-topic,.cm-step'); if (h && h !== hv) sfx('hover'); hv = h; });
  box.addEventListener('mouseleave', () => { hv = null; });
  box.addEventListener('click', e => { if (e.target.closest('.ahot,.cat,.topic,.cm-topic,.cm-step')) sfx('open'); }, true);
});
let aHover = null;
$('abox').addEventListener('mouseover', e => { const h = e.target.closest('.ahot,.tpi'); if (h && h !== aHover) sfx('hover'); aHover = h; });
$('abox').addEventListener('mouseleave', () => { aHover = null; });
$('abox').addEventListener('click', e => { if (e.target.closest('.ahot[data-go],.tpi')) sfx('open'); }, true);

function fillVoices() {
  const sel = document.getElementById('voicesel'); if (!sel) return;
  if (!voiceList.length) loadVoices();
  const cur = pickVoice();
  sel.innerHTML = voiceList.length ? voiceList.map(v => `<option value="${esc(v.name)}"${cur && v.name === cur.name ? ' selected' : ''}>${esc(v.name)}${isSmooth(v) ? ' ★ smooth' : ''}</option>`).join('') : '<option>No voices found yet</option>';
  document.getElementById('sfxon').checked = sfxOn();
  const lat = document.getElementById('sfxlat');
  if (lat) { if (actx) { const ms = Math.round(((actx.baseLatency || 0) + (actx.outputLatency || 0)) * 1000); lat.textContent = `Sound delay on this device: about ${ms} ms${ms > 120 ? ' (high: Bluetooth speakers or headphones often add this. Wired or built-in speakers are faster.)' : ' (good)'}`; } else lat.textContent = 'Click anywhere once, then reopen Settings to see the sound delay on this device.'; }
  document.getElementById('voiceon').checked = voiceOn(); document.getElementById('micon').checked = store.get('dsMic') !== 'off';
  document.getElementById('nvon').checked = nvOn(); nvMeter();
  document.getElementById('voicerate').value = parseFloat(store.get(RATE_KEY)) || 0.92;
  const smooth = voiceList.some(isSmooth), ios = /iPad|iPhone|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document;
  document.getElementById('voicetip').textContent = smooth ? 'Voices marked ★ smooth sound the most natural.'
    : ios ? 'For a smoother voice on iPad: Settings → Accessibility → Spoken Content → Voices → English → download an "Enhanced" or "Premium" voice (Ava or Zoe sound great), then come back here.'
    : 'For a smoother voice, open the school in Microsoft Edge (it has "Natural" voices) or Chrome (Google voices).';
}

/* ---------- state ---------- */
const S = { session: null, family: null, kids: {}, parentOK: false, kidOK: {}, pendingView: 'aden', targets: {}, badges: {}, cbadges: {} };

/* ---------- routing ---------- */
const names = { eng: 'English & Reading', home: 'Home', aden: "Aden's Academy", math: 'Mathematics', lesson: 'Borrowing from the tens', progress: 'My skills', explore: 'Daily Exploration',
  chloe: "Chloe's Academy", cact: 'Letters', cmath: 'Math', ceng: 'English & Reading', cgame: 'Math game', viet: 'Tiếng Việt', family: 'Family Lab', pin: 'Grown-ups', parent: 'Parent Center',
  report: 'Tutor summaries', settings: 'Settings', scores: 'Scores', kpin: 'Secret number', login: 'Sign in', setup: 'Setup' };
const parentOf = { eng: 'aden', aden: 'home', math: 'aden', lesson: 'math', progress: 'aden', explore: 'aden', chloe: 'home', cact: 'chloe', cmath: 'chloe', ceng: 'chloe', cgame: 'cmath', ccount: 'chloe', viet: 'chloe',
  family: 'home', pin: 'home', parent: 'home', report: 'parent', settings: 'parent', scores: 'parent', kpin: 'home' };
const kidOf = { eng: 'aden', aden: 'aden', math: 'aden', lesson: 'aden', progress: 'aden', explore: 'aden', chloe: 'chloe', cact: 'chloe', cmath: 'chloe', ceng: 'chloe', cgame: 'chloe', ccount: 'chloe', viet: 'chloe' };
const parentViews = ['parent', 'report', 'settings', 'scores'];

function show(v) {
  if (!names[v]) v = 'home';
  if (!S.session) v = 'login';
  else if (!S.family) v = 'setup';
  else {
    if (v === 'login' || v === 'setup') v = 'home';
    if (parentViews.includes(v) && !S.parentOK) v = 'pin';
    if (v === 'kpin') v = 'home';
  }
  if (v === 'lesson') parentOf.lesson = String(S.lessonSkill || '').startsWith('A.EN') && S.lessonMode !== 'placement' ? 'eng' : 'math';
  if (v === 'cgame') parentOf.cgame = String(S.cGame || '').startsWith('C.EN') ? 'ceng' : 'cmath';
  const el = v === 'ceng' ? 'cmath' : v;   // Chloe's English uses the same subject page as her math
  document.querySelectorAll('.view').forEach(e => e.classList.toggle('on', e.id === el));
  const chain = []; let c = v; while (c) { chain.unshift(c); c = parentOf[c]; }
  $('crumbs').innerHTML = (v === 'login' || v === 'setup') ? '' : chain.map((k, i) => i < chain.length - 1 ? `<button data-go="${k}">${names[k]}</button> ›` : `<span>${names[k]}</span>`).join(' ');
  const start = { kpin: startKpin, pin: resetPin, lesson: startLesson, viet: startViet, cact: startLetters, ccount: () => go('cmath'), cmath: () => openCSubject('math'), ceng: () => openCSubject('eng'), cgame: startCGame, aden: loadAden, chloe: loadChloe, progress: loadProgress,
    eng: loadEng, math: loadMath, parent: loadParent, scores: loadScores, report: loadReport, settings: loadSettings, explore: startExplore };
  if (start[v]) start[v]();
  window.scrollTo(0, 0);
}
function go(v) { if (location.hash === '#' + v) show(v); else location.hash = v; }

function soon(t) { $('soonp').textContent = t + ' is coming in a later update.'; $('soon').classList.add('on'); $('soonx').focus(); }
$('soonx').onclick = () => $('soon').classList.remove('on');

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.say) say(b.dataset.say);
  if (b.dataset.go) go(b.dataset.go);
  else if (b.dataset.soon) soon(b.dataset.soon);
});
let lastHover = null;
document.addEventListener('mouseover', e => { const b = e.target.closest('#chloe button,#cact button,#cmath button,#cgame button'); if (b && b.dataset.say && b !== lastHover) { lastHover = b; say(b.dataset.say); } });

/* ---------- auth ---------- */
$('lform').addEventListener('submit', async e => {
  e.preventDefault(); $('lerr').textContent = '';
  const { error } = await sb.auth.signInWithPassword({ email: $('lemail').value.trim(), password: $('lpass').value });
  if (error) $('lerr').textContent = error.message === 'Email not confirmed' ? 'Please click the confirmation link we emailed you, then sign in.' : 'That email or password did not work.';
});
$('lcreate').onclick = async () => {
  $('lerr').textContent = '';
  const email = $('lemail').value.trim(), password = $('lpass').value;
  if (!email || password.length < 8) { $('lerr').textContent = 'Enter your email and a password of at least 8 characters.'; return; }
  const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin } });
  if (error) $('lerr').textContent = error.message;
  else if (!data.session) $('lerr').textContent = 'Check your email and click the confirmation link, then come back and sign in.';
};
$('signout').onclick = async () => { await sb.auth.signOut(); S.parentOK = false; S.kidOK = {}; go('login'); };

async function loadFamily() {
  const { data: fam } = await sb.from('families').select('*').maybeSingle();
  S.family = fam || null; S.kids = {};
  if (fam) {
    const { data: kids } = await sb.from('children').select('*').order('created_at');
    (kids || []).forEach(k => { S.kids[k.interface === 'explorer' ? 'aden' : 'chloe'] = k; });
    loadBadges();
    const { data: tg } = await sb.from('skill_targets').select('skill_id,genius_target');
    S.targets = Object.fromEntries((tg || []).map(t => [t.skill_id, t.genius_target]));
  }
}

$('sform').addEventListener('submit', async e => {
  e.preventDefault(); $('serr').textContent = '';
  const pp = $('spp').value, cap = Number($('scap').value);
  if (!/^\d{4}$/.test(pp)) { $('serr').textContent = 'Use 4 digits for the parent PIN.'; return; }
  const { data: fam, error } = await sb.from('families').insert({ name: 'Dinh family', monthly_ai_cap_usd: cap }).select().single();
  if (error) { $('serr').textContent = 'Could not save. ' + error.message; return; }
  await sb.from('families').update({ parent_pin_hash: await sha(fam.id + ':parent:' + pp) }).eq('id', fam.id);
  const { error: e2 } = await sb.from('children').insert([
    { family_id: fam.id, first_name: 'Aden', avatar: 'astronaut', interface: 'explorer' },
    { family_id: fam.id, first_name: 'Chloe', avatar: 'bunny', interface: 'meadow' }]);
  if (e2) { $('serr').textContent = 'Could not save the children. ' + e2.message; return; }
  await loadFamily(); go('home');
});

/* ---------- parent PIN ---------- */
let pin = '';
function resetPin() { pin = ''; drawPin(); $('pmsg').textContent = ''; }
function drawPin() { [...$('pdots').children].forEach((d, i) => d.classList.toggle('f', i < pin.length)); }
$('keys').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map(k => `<button data-k="${k}" aria-label="${k === '⌫' ? 'Delete' : k === '✓' ? 'Enter' : k}">${k}</button>`).join('');
$('keys').addEventListener('click', async e => {
  const k = e.target.closest('button')?.dataset.k; if (k === undefined) return;
  if (k === '⌫') { pin = pin.slice(0, -1); drawPin(); return; }
  if (k !== '✓' && pin.length < 4) { pin += k; drawPin(); }
  if (pin.length === 4) {
    const ok = (await sha(S.family.id + ':parent:' + pin)) === S.family.parent_pin_hash;
    if (ok) { S.parentOK = true; parentTimer(); go('parent'); return; }
    $('pmsg').textContent = 'That PIN is not right.'; pin = ''; setTimeout(drawPin, 250);
  }
});
let ptimer;
function parentTimer() { clearTimeout(ptimer); ptimer = setTimeout(() => { S.parentOK = false; if (parentViews.some(v => $(v).classList.contains('on'))) go('home'); }, 10 * 60 * 1000); }
document.addEventListener('pointerdown', () => { if (S.parentOK) parentTimer(); });

/* ---------- child PIN ---------- */
let kp = '';
function startKpin() {
  const k = kidOf[S.pendingView] || 'aden'; kp = '';
  $('kpin').className = 'view on k-' + k; $('khi').textContent = k === 'aden' ? 'Hi Aden!' : 'Hi Chloe!'; $('ksub').textContent = 'Type your secret number'; drawK();
  if (k === 'chloe') setTimeout(() => say('Hi Chloe! Type your secret number'), 200);
}
function drawK() { [...$('kdots').children].forEach((d, i) => d.classList.toggle('f', i < kp.length)); }
$('kkeys').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '↩'].map(k => `<button data-kk="${k}" aria-label="${k === '⌫' ? 'Delete' : k === '↩' ? 'Back home' : k}">${k}</button>`).join('');
$('kkeys').addEventListener('click', async e => {
  const k = e.target.closest('button')?.dataset.kk; if (k === undefined) return;
  const who = kidOf[S.pendingView] || 'aden';
  if (k === '↩') { go('home'); return; }
  if (k === '⌫') { kp = kp.slice(0, -1); drawK(); return; }
  if (who === 'chloe') say(String(k));
  kp += k; drawK();
  if (kp.length === 3) {
    const ok = S.kids[who] && (await sha(S.family.id + ':kid:' + kp)) === S.kids[who].pin_hash;
    if (ok) { S.kidOK = { [who]: true }; const t = S.pendingView; setTimeout(() => go(t), 200); }
    else { $('ksub').textContent = 'Oops, try again'; if (who === 'chloe') say("Oops! That's okay. Try again."); kp = ''; setTimeout(drawK, 300); }
  }
});

/* ---------- progress engine ---------- */
async function recordAttempt(kid, skillId, lessonId, question, answer, correct, hints, mistake) {
  const child = S.kids[kid]; if (!child) return;
  const { error } = await sb.from('attempts').insert({ child_id: child.id, skill_id: skillId, lesson_id: lessonId, question, answer: String(answer), correct, hints_used: hints || 0, mistake_tag: mistake || null, device: device() });
  if (error) { netNote('Progress could not be saved. Check the internet connection.'); return; }
  await updateProgress(child.id, skillId);
}
async function updateProgress(childId, skillId) {
  const { data } = await sb.from('attempts').select('correct,hints_used,created_at').eq('child_id', childId).eq('skill_id', skillId).order('created_at', { ascending: false }).limit(300);
  const rows = data || [];
  const days = {};
  rows.forEach(r => { const d = dayOf(r.created_at); (days[d] ||= { n: 0, c: 0, h: 0 }); days[d].n++; if (r.correct) days[d].c++; days[d].h += r.hints_used; });
  const list = Object.values(days);
  const good70 = list.filter(d => d.n >= 3 && d.c / d.n >= 0.7).length;
  const good85 = list.filter(d => d.n >= 3 && d.c / d.n >= 0.85 && d.h / d.n <= 1).length;
  let stage = rows.length ? 2 : 1;
  if (rows.some(r => r.correct)) stage = 3;
  if (good70 >= 2) stage = 4;
  if (good85 >= 3) stage = 5;
  const next = new Date(); next.setDate(next.getDate() + (stage === 5 ? 7 : 1));
  await sb.from('skill_progress').upsert({ child_id: childId, skill_id: skillId, stage, correct_days: good85, last_practiced: today(),
    next_review: `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`, updated_at: new Date().toISOString() });
}
async function giveStar(kid, label, reason) {
  const child = S.kids[kid]; if (!child) return;
  await sb.from('rewards').insert({ child_id: child.id, kind: 'star', label, reason });
}
function netNote(t) { const n = $('netnote'); n.textContent = t; n.hidden = false; setTimeout(() => { n.hidden = true; }, 6000); }
const STAGES = ['', 'Not started', 'Introduced', 'Learning', 'Practicing', 'Mastered'];

/* ---------- tutor ---------- */
async function askTutor(kid, subject, messages, convo) {
  const child = S.kids[kid];
  const { data: { session } } = await sb.auth.getSession();
  try {
    const r = await fetch('/api/tutor', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      body: JSON.stringify({ mode: 'chat', childId: child.id, subject, messages, conversationId: convo.id || null }) });
    const j = await r.json().catch(() => ({}));
    if (j.conversationId) convo.id = j.conversationId;
    if (!r.ok) return j.reply || 'Your tutor is resting right now. Let\'s keep practicing, and try again later!';
    return j.reply;
  } catch (e) { return 'I can\'t reach the internet right now. Let\'s try again in a moment.'; }
}
function bubble(box, who, text) { const d = document.createElement('div'); d.className = 'msg ' + (who === 'user' ? 'k' : 't'); d.textContent = text; box.append(d); box.scrollTop = box.scrollHeight; return d; }

/* ---------- Aden dashboard ---------- */
const subs = [['', 'Mathematics', 'math', '#ff7b54'], ['', 'English & Reading', 0, '#4ea8ff'], ['', 'Science', 0, '#2ec4b6'], ['', 'World', 0, '#43aa8b'], ['', 'Coding & Tech', 0, '#7b61ff'], ['', 'Logic & Puzzles', 0, '#f15bb5'], ['', 'Life Skills', 0, '#80b918'], ['', 'Daily Exploration', 'explore', '#3a86ff']];
$('asubs').innerHTML = subs.map(s => `<button class="sub" style="background:${s[3]}" ${s[2] ? `data-go="${s[2]}"` : `data-soon="${s[1]}"`}><svg class="art" viewBox="0 0 100 100" aria-hidden="true" font-family="Figtree,sans-serif">${ART[s[1]]}</svg><span>${s[1]}</span><div class="p"><b style="width:0%"></b></div></button>`).join('');
async function loadAden() {
  const child = S.kids.aden; if (!child) return;
  const week = new Date(); week.setDate(week.getDate() - 7);
  const { data } = await sb.from('rewards').select('label,created_at').eq('child_id', child.id).gte('created_at', week.toISOString()).order('created_at', { ascending: false });
  const n = (data || []).length;
  $('astars').textContent = `⭐ ${n} star${n === 1 ? '' : 's'} this week`; $('astarn').textContent = n;
  if (n && $('anewest')) $('anewest').textContent = '⭐ ' + data[0].label;
  const [pm, plan] = await Promise.all([mathProgress(), todayPlan()]);
  loadToday(plan);

}

/* ---------- Today's 5: a fixed daily plan of different activities ---------- */
const PLAN_MATH = 5, PLAN_EN = 2, PLAN_N = PLAN_MATH + PLAN_EN;   // daily missions: 5 math + 2 English & Reading
// spread the English missions out between the math ones: M M E M M E M
const spreadPlan = (math, en) => { const out = [], gap = Math.ceil((math.length + 1) / (en.length + 1)); let m = 0;
  while (m < math.length || en.length) { for (let k = 0; k < gap && m < math.length; k++) out.push(math[m++]); if (en.length) out.push(en.shift()); } return out; };
// a plan saved earlier with fewer missions (before the daily count changed) gets topped up, keeping what's already there
const topUp = (steps, fresh, isEn) => { const out = [...steps];
  const need = [[false, PLAN_MATH], [true, PLAN_EN]];
  need.forEach(([en, n]) => { let have = out.filter(id => isEn(id) === en).length; fresh.filter(id => isEn(id) === en && !out.includes(id)).forEach(id => { if (have < n) { out.push(id); have++; } }); });
  return out; };
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function buildPlan(pr, start, n = PLAN_N) {
  const P = Object.fromEntries(pr.map(p => [p.skill_id, p])), pick = [];
  const stage = id => (P[id] ? P[id].stage : 1), earlier = id => P[id] && new Date(P[id].updated_at) < start;
  const add = id => { if (pick.length < n && !pick.includes(id)) pick.push(id); };
  // 1. Review: started on an earlier day but not yet Practicing, so a 2nd day moves it up (max 2)
  SKILLS.filter(sk => P[sk.id] && stage(sk.id) < 4 && earlier(sk.id)).slice(0, 2).forEach(sk => add(sk.id));
  // 2. New: the next unfinished activity in each category, easiest grade first, one per category for variety
  const usedCat = new Set(pick.map(id => byId[id].cat));
  const nextIn = c => courseOf(c.id).find(sk => stage(sk.id) < 4 && !pick.includes(sk.id));
  CATEGORIES.map(nextIn).filter(Boolean).sort((a, b) => a.grade - b.grade || SKILLS.indexOf(a) - SKILLS.indexOf(b))
    .forEach(sk => { if (!usedCat.has(sk.cat)) { add(sk.id); usedCat.add(sk.cat); } });
  // 3. Still short: more unfinished ones, then Practicing ones that need a 3rd day to be Mastered
  SKILLS.filter(sk => stage(sk.id) < 4).forEach(sk => add(sk.id));
  SKILLS.filter(sk => stage(sk.id) === 4 && earlier(sk.id)).forEach(sk => add(sk.id));
  SKILLS.forEach(sk => add(sk.id));
  return pick;
}
// English part of the daily missions: second-day reviews first, then the next ready activity in each topic
function buildEnPlan(pr, start, n) {
  const P = Object.fromEntries(pr.map(p => [p.skill_id, p])), pick = [], ready = EN.filter(a => a.built);
  const stage = id => (P[id] ? P[id].stage : 1), earlier = id => P[id] && new Date(P[id].updated_at) < start;
  const add = id => { if (pick.length < n && !pick.includes(id)) pick.push(id); };
  ready.filter(a => P[a.id] && stage(a.id) < 4 && earlier(a.id)).forEach(a => add(a.id));
  const next = ready.filter(a => stage(a.id) < 4).sort((a, b) => a.grade - b.grade || EN.indexOf(a) - EN.indexOf(b)), cats = () => pick.map(id => enById[id].cat);
  next.forEach(a => { if (!cats().includes(a.cat)) add(a.id); });  // different topics first, so the two English missions aren't both vocabulary
  next.forEach(a => add(a.id));
  ready.forEach(a => add(a.id));
  return pick;
}
// Daily missions mix subjects: 5 math + 2 English, spread out
function buildMixedPlan(pr, start) {
  const en = EN.some(a => a.built) ? buildEnPlan(pr, start, PLAN_EN) : [], math = buildPlan(pr, start, PLAN_N - en.length);
  return spreadPlan(math, en);
}
async function todayPlan() {
  const child = S.kids.aden; if (!child) return [];
  const key = dayKey(), start = new Date(); start.setHours(0, 0, 0, 0);
  const read = async () => (await sb.from('daily_plans').select('steps').eq('child_id', child.id).eq('plan_date', key).maybeSingle()).data;
  let steps = (await read())?.steps;
  if (!Array.isArray(steps) || !steps.length) {
    const { data: pr } = await sb.from('skill_progress').select('skill_id,stage,updated_at').eq('child_id', child.id).like('skill_id', 'A.%');
    steps = buildMixedPlan(pr || [], start);
    await sb.from('daily_plans').upsert({ child_id: child.id, plan_date: key, steps }, { onConflict: 'child_id,plan_date', ignoreDuplicates: true });
    const again = (await read())?.steps; if (Array.isArray(again) && again.length) steps = again;  // another device may have made it first
  } else if (steps.length < PLAN_N) {
    const { data: pr } = await sb.from('skill_progress').select('skill_id,stage,updated_at').eq('child_id', child.id).like('skill_id', 'A.%');
    steps = topUp(steps, buildMixedPlan(pr || [], start), id => id.startsWith('A.EN'));
    await sb.from('daily_plans').update({ steps }).eq('child_id', child.id).eq('plan_date', key);
  }
  const { data: sc } = await sb.from('session_scores').select('skill_id').eq('child_id', child.id).gte('created_at', start.toISOString());
  const done = new Set((sc || []).map(r => r.skill_id));
  return steps.filter(id => byId[id]).map(id => ({ sk: byId[id], done: done.has(id) }));
}
const planNext = plan => plan.find(p => !p.done);

/* ---------- All missions done: celebration ---------- */
// Days in a row (ending today) on which every mission in that day's plan was finished
async function missionStreak(child) {
  const since = new Date(); since.setDate(since.getDate() - 60);
  const [{ data: plans }, { data: sc }] = await Promise.all([
    sb.from('daily_plans').select('plan_date,steps').eq('child_id', child.id).gte('plan_date', dayKey(since)),
    sb.from('session_scores').select('skill_id,created_at').eq('child_id', child.id).gte('created_at', since.toISOString()).limit(5000)]);
  const doneBy = {}; (sc || []).forEach(r => { const k = dayKey(new Date(r.created_at)); (doneBy[k] = doneBy[k] || new Set()).add(r.skill_id); });
  const planBy = Object.fromEntries((plans || []).map(p => [p.plan_date, p.steps || []]));
  let n = 0; const d = new Date();
  for (let i = 0; i < 60; i++) { const k = dayKey(d), st = planBy[k];
    if (!st || !st.length || !st.every(id => doneBy[k] && doneBy[k].has(id))) break; n++; d.setDate(d.getDate() - 1); }
  return n;
}
let partyRaf = 0;
async function missionParty(kid, total, force) {
  const key = `dsParty-${kid}-${dayKey()}`;
  if (!force && store.get(key)) return; store.set(key, '1');
  const child = S.kids[kid]; if (!child || document.getElementById('party')) return;
  const streak = await missionStreak(child).catch(() => 0);
  const chloe = kid === 'chloe', el = document.createElement('div'); el.id = 'party'; el.className = chloe ? 'chloe' : '';
  el.innerHTML = `<canvas></canvas><div class="pcard"><div class="ptro">🏆</div><h1>Mission Complete!</h1>
    <p class="psub">All ${total} missions done today!</p><div class="pstars">${'<i>⭐</i>'.repeat(total)}</div>
    ${streak >= 2 ? `<p class="pstreak">🔥 ${streak} days in a row!</p>` : streak === 1 ? '<p class="pstreak">🔥 Day 1 of your streak!</p>' : ''}
    <button type="button" class="go pyay">${chloe ? 'Yay! 🎉' : 'Awesome! 🎉'}</button></div>`;
  document.body.appendChild(el);
  el.querySelectorAll('.pstars i').forEach((s, k) => s.style.animationDelay = (0.35 + k * 0.22) + 's');
  const dur = sfx('party', total) || 3;
  if (chloe) setTimeout(() => say(`Hooray, ${child.first_name}! You did all your missions today!${streak >= 2 ? ` That's ${streak} days in a row!` : ''}`, null, true), dur * 1000 - 1500);
  // confetti
  const cv = el.querySelector('canvas'), cx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
  const fit = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }; fit(); addEventListener('resize', fit);
  const cols = ['#ffd23f', '#ff5d8f', '#4ea8ff', '#2ec4b6', '#a06bff', '#ff9f1c', '#ffffff'];
  const few = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const P = Array.from({ length: few ? 40 : 170 }, () => ({ x: Math.random() * cv.width, y: -Math.random() * cv.height, w: (6 + Math.random() * 8) * dpr, h: (8 + Math.random() * 10) * dpr,
    vy: (1.5 + Math.random() * 3) * dpr, vx: (Math.random() - 0.5) * 1.5 * dpr, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.25, c: cols[Math.floor(Math.random() * cols.length)] }));
  cancelAnimationFrame(partyRaf);
  const step = () => { cx.clearRect(0, 0, cv.width, cv.height);
    P.forEach(p => { p.y += p.vy; p.x += p.vx + Math.sin(p.y / (40 * dpr)) * 0.6 * dpr; p.r += p.vr; if (p.y > cv.height + 20) { p.y = -20; p.x = Math.random() * cv.width; }
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r))); cx.restore(); });
    partyRaf = requestAnimationFrame(step); };
  step();
  const close = () => { cancelAnimationFrame(partyRaf); removeEventListener('resize', fit); el.classList.add('out'); setTimeout(() => el.remove(), 350); };
  el.querySelector('.pyay').onclick = close;
}
// classroom progress bar: rainbow trophy bar once every mission is done; tap it to replay the party
function markAllDone(barId, boxId, kid, plan) {
  const all = plan.length > 0 && plan.every(p => p.done), bar = $(barId).parentElement;
  bar.classList.toggle('alldone', all); $(boxId).classList.toggle('alldone', all);
  bar.onclick = all ? () => missionParty(kid, plan.length, true) : null;
  if (all) missionParty(kid, plan.length);
}

/* ---------- Today dashboard (what Aden finished today) ---------- */
async function loadToday(plan = []) {
  const child = S.kids.aden; if (!child) return;
  const start = new Date(); start.setHours(0, 0, 0, 0);
  $('tdate').textContent = start.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  const [{ data: sc }, { data: rw }, { count: qn }] = await Promise.all([
    sb.from('session_scores').select('id,skill_id,correct,answered,created_at').eq('child_id', child.id).order('created_at', { ascending: true }).limit(1000),
    sb.from('rewards').select('id').eq('child_id', child.id).gte('created_at', start.toISOString()),
    sb.from('attempts').select('id', { count: 'exact', head: true }).eq('child_id', child.id).gte('created_at', start.toISOString())]);
  const all = sc || [], today = all.filter(r => new Date(r.created_at) >= start);
  // walk every round in order to know which ones today were a new best or a level up
  const bestSoFar = {}, rows = [];
  for (const r of all) {
    const sk = byId[r.skill_id]; if (!sk) continue;
    const prev = bestSoFar[r.skill_id], lv = levelFor(sk, r.correct, r.answered);
    const prevLv = prev ? levelFor(sk, prev.correct, prev.answered) : null;
    if (new Date(r.created_at) >= start) rows.push({ r, sk, lv, best: !prev || r.correct > prev.correct, up: prevLv && lv.idx > prevLv.idx, first: !prev });
    if (!prev || r.correct > prev.correct || (r.correct === prev.correct && r.answered < prev.answered)) bestSoFar[r.skill_id] = r;
  }
  const correct = today.reduce((a, r) => a + r.correct, 0);

  const nDone = plan.filter(p => p.done).length;
  const cards = plan.map((p, i) => `<button class="tpi${p.done ? ' done' : ''}${p === planNext(plan) ? ' next' : ''}" data-skill="${p.sk.id}"><span class="ck">${p.done ? '✓' : i + 1}</span><span><b>${esc(p.sk.name)}</b></span></button>`).join('');
  $('amissions').innerHTML = cards;
  $('aprogfill').style.width = plan.length ? (nDone / plan.length * 100) + '%' : '0%';
  $('aprogtxt').textContent = plan.length ? (nDone === plan.length ? `🏆 All ${plan.length} missions done!` : `${nDone} of ${plan.length} missions done`) : '';
  if ($('aden').classList.contains('on')) markAllDone('aprogfill', 'amissions', 'aden', plan);
  const planHTML = plan.length ? `<h2 style="margin:0 0 10px">Today's Missions <small style="font-size:15px;font-weight:600;opacity:.6;margin-left:6px">${esc($('tdate').textContent)} · ${nDone} of ${plan.length} done${nDone === plan.length ? ' 🎉' : ''}</small></h2>
    <div class="tplan">${plan.map((p, i) => `<button class="tpi${p.done ? ' done' : ''}${p === planNext(plan) ? ' next' : ''}" data-skill="${p.sk.id}"><span class="ck">${p.done ? '✓' : i + 1}</span><span><b>${esc(p.sk.name)}</b></span></button>`).join('')}</div>` : '';
  const rowHTML = rows.slice().reverse().map(x => `<div class="trow"><span class="tm">${new Date(x.r.created_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
      <span class="nm"><b>${esc(x.sk.name)}${x.up ? '<span class="ttag up">⬆ Level up!</span>' : ''}${x.best && !x.first ? '<span class="ttag best">🏆 New best</span>' : ''}</b></span>
      <span class="sc">${x.r.correct}<small style="font-size:.6em;font-weight:600;opacity:.6"> / ${x.r.answered}</small></span>${lvlBadge(x.lv)}</div>`).join('');
  $('adone').innerHTML = rows.length ? rowHTML : '<div class="aempty">Nothing finished yet today.<br>Start Mission 1! 🚀</div>';
  if (!rows.length) {
    $('tbody').innerHTML = planHTML + `<div class="tempty"><b>No rounds yet today.</b><br>${qn ? `You answered ${qn} questions so far. ` : ''}Start with number 1 above to earn your first badge of the day!</div>`;
    return;
  }
  // highest badge per activity today
  const top = {}; rows.forEach(x => { if (!top[x.sk.id] || x.lv.idx > top[x.sk.id].lv.idx) top[x.sk.id] = x; });
  const badges = Object.values(top).sort((a, b) => b.lv.idx - a.lv.idx);
  $('tbody').innerHTML = planHTML + `<h3 style="margin:14px 0 8px">Completed today</h3>
    <div class="tlist">${rows.slice().reverse().map(x => `<div class="trow"><span class="tm">${new Date(x.r.created_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
      <span class="nm"><b>${esc(x.sk.name)}${x.up ? '<span class="ttag up">⬆ Level up!</span>' : ''}${x.best && !x.first ? '<span class="ttag best">🏆 New best</span>' : ''}</b></span>
      <span class="sc">${x.r.correct}<small style="font-size:12px;font-weight:600;opacity:.6"> / ${x.r.answered}</small></span>${lvlBadge(x.lv)}</div>`).join('')}</div>`;
}

$('amissions').addEventListener('click', e => { const b = e.target.closest('[data-skill]'); if (b) { S.lessonMode = 'lesson'; S.lessonSkill = b.dataset.skill; go('lesson'); } });
$('tbody').addEventListener('click', e => { const b = e.target.closest('[data-skill]'); if (b) { S.lessonMode = 'lesson'; S.lessonSkill = b.dataset.skill; go('lesson'); } });

/* ---------- subject template wiring ---------- */
function stageMoved(view) {
  if (view === 'math') { $('mboard').appendChild($('mtopics')); setMathTitle(); }
  if (view === 'eng') { $('eboard').appendChild($('etopics')); setEngTitle(); }
  if (view === 'cmath' || view === 'ceng') { $('cmsboard').appendChild($('cmbody')); setCMathTitle(); }
}
function setMathTitle() {
  const t = mathCat ? CATEGORIES.find(c => c.id === mathCat)?.name || 'Mathematics' : 'Mathematics', el = $('mtitle');
  el.textContent = t; el.classList.toggle('long', t.length > 13 && t.length <= 19); el.classList.toggle('xlong', t.length > 19);
}
function setCMathTitle() {
  const C = CSUB(), t = cmTopic ? C.topics.find(x => x.id === cmTopic)?.name || C.title : C.title, el = $('cmstitle');
  el.textContent = t; el.classList.toggle('long', t.length > 13 && t.length <= 19); el.classList.toggle('xlong', t.length > 19);
}
$('cmsback').onclick = () => { if (cmTopic) { cmTopic = null; drawCMath(); $('cmsboard').scrollTop = 0; } else go('chloe'); };
$('mback').onclick = () => { if (mathCat) { mathCat = null; loadMath(); } else go('aden'); };

/* ---------- English & Reading page (Aden) ---------- */
let engTopic = null;
function setEngTitle() {
  const t = engTopic ? EN_TOPICS.find(x => x.id === engTopic)?.name || 'English & Reading' : 'English & Reading', el = $('etitle');
  el.textContent = t; el.classList.toggle('long', t.length > 13 && t.length <= 19); el.classList.toggle('xlong', t.length > 19);
}
async function loadEng() {
  setEngTitle();
  const [{ data: pr }, { data: sc }] = await Promise.all([
    sb.from('skill_progress').select('skill_id,stage').eq('child_id', S.kids.aden.id).like('skill_id', 'A.EN.%'),
    sb.from('session_scores').select('skill_id,correct,answered').eq('child_id', S.kids.aden.id).like('skill_id', 'A.EN.%')]);
  const pm = Object.fromEntries((pr || []).map(p => [p.skill_id, p.stage]));
  const rowsBy = {}; (sc || []).forEach(r => (rowsBy[r.skill_id] ||= []).push(r));
  if (!engTopic) {
    $('etopics').innerHTML = `<div class="cats four">${EN_TOPICS.map(t => { const list = enCourse(t.id), built = list.filter(a => a.built), done = list.filter(a => (pm[a.id] || 1) >= 5).length, started = list.filter(a => (pm[a.id] || 1) >= 3).length;
      return `<button class="cat" data-etopic="${t.id}" style="background:${t.color}"><span class="sym">${t.icon}</span><b>${esc(t.name)}</b><small>${esc(t.sub)} · ${list.length} activities${built.length < list.length ? ` · ${built.length} ready` : ''}</small><small>${started} started · ${done} mastered</small><span class="cbar"><i style="width:${list.length ? done / list.length * 100 : 0}%"></i></span></button>`; }).join('')}</div>`;
  } else {
    $('etopics').innerHTML = enCourse(engTopic).map((a, i) => {
      if (!a.built) return `<button class="topic soon" data-soon="${esc(a.name)}"><span style="display:flex;align-items:center"><span class="step-n">${i + 1}</span><span><b>${esc(a.name)}</b><br><small>Grade ${a.grade}</small></span></span><span class="stage">Coming soon</span></button>`;
      const st = pm[a.id] || 1, b = rowsBy[a.id] ? bestRow(rowsBy[a.id]) : null, lv = b ? levelFor(a, b.correct, b.answered) : null;
      return `<button class="topic" data-eskill="${a.id}"><span style="display:flex;align-items:center"><span class="step-n">${i + 1}</span><span><b>${esc(a.name)}</b><span class="meth-s">${esc(a.trick.method)}</span><br><small>Grade ${a.grade}${b ? ` · best ${b.correct} 🏆` : ''}</small></span></span><span style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">${lv ? lvlBadge(lv) : ''}<span class="stage" style="background:${st === 5 ? '#80ed99' : st >= 3 ? '#ffd166' : '#e9ecf3'};color:#14213d">${STAGES[st]}</span></span></button>`;
    }).join('');
  }
  if ($('eboard')) $('eboard').scrollTop = 0;
}
$('etopics').addEventListener('click', e => {
  const t = e.target.closest('[data-etopic]'); if (t) { engTopic = t.dataset.etopic; loadEng(); return; }
  const k = e.target.closest('[data-eskill]'); if (k) { S.lessonMode = 'lesson'; S.lessonSkill = k.dataset.eskill; go('lesson'); }
});
$('eback').onclick = () => { if (engTopic) { engTopic = null; loadEng(); } else go('aden'); };

/* ---------- Math page ---------- */
async function mathProgress() {
  const { data } = await sb.from('skill_progress').select('skill_id,stage').eq('child_id', S.kids.aden.id).like('skill_id', 'A.MA.%');
  return Object.fromEntries((data || []).map(p => [p.skill_id, p.stage]));
}
function nextSkill(pm) { return SKILLS.find(s => (pm[s.id] || 1) < 4) || SKILLS.find(s => (pm[s.id] || 1) < 5) || SKILLS[SKILLS.length - 1]; }
let mathCat = null;
async function loadMath() {
  const [pm, { data: sc }, plan] = await Promise.all([mathProgress(), sb.from('session_scores').select('skill_id,correct,answered').eq('child_id', S.kids.aden.id), todayPlan()]);
  const rowsBy = {}; (sc || []).forEach(r => (rowsBy[r.skill_id] ||= []).push(r));
  const best = {}, lvl = {}; Object.entries(rowsBy).forEach(([k, rs]) => { const b = bestRow(rs); best[k] = b.correct; lvl[k] = levelFor(byId[k], b.correct, b.answered); });
  const pn = planNext(plan), next = pn ? pn.sk : nextSkill(pm), placed = Object.keys(pm).length > 0;
  const head = '';
  setMathTitle(); $('mboard').scrollTop = 0;
  if (!mathCat) {
    $('mtopics').innerHTML = head + `<div class="cats">${CATEGORIES.map(c => {
      const list = courseOf(c.id), done = list.filter(s => (pm[s.id] || 1) >= 5).length, prac = list.filter(s => (pm[s.id] || 1) >= 3).length;
      return `<button class="cat" data-cat="${c.id}" style="background:${c.color}"><span class="sym">${esc(c.symbol)}</span><b>${esc(c.name)}</b><small>${list.length} skill${list.length === 1 ? "" : "s"} · ${prac} started · ${done} mastered</small><span class="cbar"><i style="width:${list.length ? prac / list.length * 100 : 0}%"></i></span></button>`;
    }).join('')}</div>`;
  } else {
    const c = CATEGORIES.find(x => x.id === mathCat);
    $('mtopics').innerHTML = `<button class="topic" data-back="1"><span><b>← All categories</b></span><span></span></button>
      <h2 style="margin:14px 0 6px;font-size:24px;display:flex;align-items:center;gap:10px"><span class="sym small" style="background:${c.color}">${esc(c.symbol)}</span>${esc(c.name)}</h2>` +
      courseOf(mathCat).map((s, i) => {
        const st = pm[s.id] || 1, isNext = s.id === next.id;
        return `<button class="topic" data-skill="${s.id}" style="${isNext ? 'border-color:#ff8a3d' : ''}"><span style="display:flex;align-items:center"><span class="step-n">${i + 1}</span><span><b>${esc(s.name)}</b><span class="meth-s">${esc(s.trick.method)}</span><br><small>Grade ${s.grade}${best[s.id] ? ` · best ${best[s.id]} 🏆` : ''}${isNext ? ' · next up' : ''}</small></span></span><span style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">${lvl[s.id] ? lvlBadge(lvl[s.id]) : ''}<span class="stage" style="background:${st === 5 ? '#80ed99' : st >= 3 ? '#ffd166' : '#e8eef8'};color:#14213d">${STAGES[st]}</span></span></button>`;
      }).join('');
  }
}
$('mtopics').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.placement) { S.lessonMode = 'placement'; go('lesson'); }
  else if (b.dataset.skill) { S.lessonMode = 'lesson'; S.lessonSkill = b.dataset.skill; go('lesson'); }
  else if (b.dataset.cat) { mathCat = b.dataset.cat; loadMath(); window.scrollTo(0, 0); }
  else if (b.dataset.back) { mathCat = null; loadMath(); }
});
if ($('contgo')) $('contgo').onclick = async () => {
  const pm = await mathProgress();
  if (!Object.keys(pm).length) { S.lessonMode = 'placement'; go('lesson'); return; }
  const nx = planNext(await todayPlan());
  if (!nx) { go('math'); return; }
  S.lessonMode = 'lesson'; S.lessonSkill = nx.sk.id; go('lesson');
};

/* ---------- Aden lesson (5-minute round) and placement ---------- */
const ROUND = 300;
const RS = () => (lq[0] && lq[0].skill.secs) || ROUND;   // writing and speaking rounds are longer
let lq = [], li = 0, hints = 0, lres = [], lconvo = {}, lmsgs = [], plc = null, score = 0, firstTry = true, tEnd = 0, tTick = null, roundOver = false;
function startLesson() {
  li = 0; lres = []; lconvo = {}; lmsgs = []; checking = false; score = 0; roundOver = false; clearInterval(tTick);
  $('lagain').hidden = true;
  const isEn = String(S.lessonSkill || '').startsWith('A.EN') && S.lessonMode !== 'placement';
  parentOf.lesson = isEn ? 'eng' : 'math';
  $('ltutorh').textContent = isEn ? 'English tutor' : 'Math tutor'; $('tin').placeholder = `Ask the ${isEn ? 'English' : 'math'} tutor…`;
  $('chat').innerHTML = ''; bubble($('chat'), 'assistant', `Hi Aden! I'm your ${isEn ? 'English' : 'math'} tutor, and I'm an AI. Stuck? Ask me, and I'll give you a clue, not the answer.`);
  if (S.lessonMode === 'placement') {
    plc = { idx: 0, fails: 0, passed: [], firstGap: null };
    names.lesson = 'Placement check';
    lq = placementSet();
    $('ltimer').hidden = true; $('lboard').hidden = true; $('lpanel').classList.remove('showtrick');
  } else {
    plc = null;
    const sk = byId[S.lessonSkill] || SKILLS[0];
    names.lesson = sk.name;
    lq = [{ skill: sk, q: sk.make() }];
    loadBoard(sk.id);
    showTrick(sk, true);
  }
  const cr = document.querySelector('#crumbs span'); if (cr) cr.textContent = names.lesson;
  drawL();
}
const levelFor = (sk, c, a) => baseLevel(sk, c, a, sk && (S.targets[sk.id] || sk.target));
const lvlBadge = (l, big) => S.badges[l.name]
  ? `<span class="lvlpic${big ? ' big' : ''}" title="${l.name} level"><img src="${S.badges[l.name]}" alt="${l.name} level"><b style="color:${l.color}">${l.name}</b></span>`
  : `<span class="lvlb${big ? ' big' : ''}" style="background:${l.color}">${l.icon} ${l.name}</span>`;
async function loadBadges() {
  try {
    const { data: { session } } = await sb.auth.getSession(); if (!session) return;
    const hd = Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1) > 2200;
    ['aden', 'chloe'].forEach(kid => fetch(`/api/badge?v=${PICV}&kid=${kid}&level=${hd ? 'subjecthd' : 'subject'}`, { headers: { Authorization: 'Bearer ' + session.access_token } }).then(async e => {
      if (!e.ok) return; const url = URL.createObjectURL(await e.blob());
      document.documentElement.style.setProperty(`--${kid}-bg`, `url("${url}")`); document.body.classList.add(`${kid}-themed`);
      document.querySelectorAll(`.sstage[data-template="subject"][data-kid="${kid}"]`).forEach(st => {
        const img = st.querySelector('.simg'); img.onload = () => { st.querySelector('.sstagebg').src = url; st.hidden = false; st.parentElement.classList.add('staged'); stageMoved(st.parentElement.id); }; img.src = url;
      });
    }).catch(() => {}));
    fetch(`/api/badge?v=${PICV}&kid=chloe&level=${hd ? 'classroomhd' : 'classroom'}`, { headers: { Authorization: 'Bearer ' + session.access_token } }).then(async e => {
      if (!e.ok) return; const url = URL.createObjectURL(await e.blob()), img = $('cstageimg');
      img.onload = () => { $('cstagebg').src = url; $('cstage').hidden = false; $('chloe').classList.add('staged'); }; img.src = url;
    }).catch(() => {});
    fetch(`/api/badge?v=${PICV}&kid=aden&level=${hd ? 'classroomhd' : 'classroom'}`, { headers: { Authorization: 'Bearer ' + session.access_token } }).then(async e => {
      if (!e.ok) return; const url = URL.createObjectURL(await e.blob()), img = $('astageimg');
      img.onload = () => { $('astagebg').src = url; $('astage').hidden = false; $('aden').classList.add('staged'); }; img.src = url;
    }).catch(() => {});
    fetch(`/api/badge?v=${PICV}&kid=home&level=${Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1) > 2200 ? 'entrancehd' : 'entrance'}`, { headers: { Authorization: 'Bearer ' + session.access_token } }).then(async e => {
      if (!e.ok) return; const img = $('entryimg'); const url = URL.createObjectURL(await e.blob()); img.onload = () => { img.hidden = false; $('entry').classList.remove('noimg'); $('entrybg').src = url; $('entrybg').hidden = false; }; img.src = url;
    }).catch(() => {});
    await Promise.all(['aden', 'chloe'].flatMap(kid => LEVELS.map(async l => {
      const r = await fetch(`/api/badge?v=${PICV}&kid=${kid}&level=${l.name.toLowerCase()}`, { headers: { Authorization: 'Bearer ' + session.access_token } });
      if (r.ok) (kid === 'chloe' ? S.cbadges : S.badges)[l.name] = URL.createObjectURL(await r.blob());
    })));
  } catch (e) { /* fall back to emoji badges */ }
}
const nextText = l => l.next ? `Next: ${l.next.icon} ${l.next.name} at ${l.next.correct} correct${l.next.accuracy ? ` with ${Math.round(l.next.accuracy * 100)}% right` : ''}` : 'Top level reached! Keep your Genius speed.';
const bestRow = rows => rows.reduce((m, r) => (!m || r.correct > m.correct || (r.correct === m.correct && r.answered < m.answered)) ? r : m, null);
const fmtDate = iso => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
function boardHTML(rows, lv, badge, justId) {
  if (!rows.length) return `<h3>Scoreboard</h3><div class="lvlrow">${badge(LEVELS[0])}<span class="tag">${esc(nextText(lv))}</span></div><p class="tag">First round on this skill. Set the score to beat!</p>`;
  const best = bestRow(rows);
  return `<h3>Scoreboard</h3><div class="lvlrow">${badge(lv)}<span class="tag">${esc(nextText(lv))}</span></div>
    <div class="beat"><div><b>${best.correct}</b><small>Score to beat 🏆</small></div><div><b>${rows.length}</b><small>Rounds played</small></div><div><b>${rows[0].correct}</b><small>Last round</small></div></div>
    <table class="btable"><thead><tr><th>When</th><th>Correct</th><th>Answered</th></tr></thead><tbody>
    ${rows.slice(0, 5).map(r => `<tr class="${r.id === best.id ? 'best' : ''}${r.id === justId ? ' now' : ''}"><td>${esc(fmtDate(r.created_at))}${r.id === justId ? ' (now)' : ''}</td><td>${r.correct}${r.id === best.id ? ' 🏆' : ''}</td><td>${r.answered}</td></tr>`).join('')}
    </tbody></table>`;
}
async function scoreRows(kid, skillId) {
  const { data } = await sb.from('session_scores').select('id,correct,answered,created_at').eq('child_id', S.kids[kid].id).eq('skill_id', skillId).order('created_at', { ascending: false }).limit(100);
  return data || [];
}
async function loadBoard(skillId, justId) {
  const rows = await scoreRows('aden', skillId), best = bestRow(rows);
  const lv = levelFor(byId[skillId], best ? best.correct : 0, best ? best.answered : 0);
  $('lboard').hidden = false; $('lboard').innerHTML = boardHTML(rows, lv, l => lvlBadge(l, true), justId);
}
function tickTimer() {
  const left = Math.max(0, Math.ceil((tEnd - Date.now()) / 1000));
  $('ltimer').textContent = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}   ⭐ ${score}`;
  $('ltimer').classList.toggle('low', left <= 30);
  $('lbar').innerHTML = `<i class="d" style="flex:${RS() - left}"></i><i style="flex:${left || 0.001}"></i>`;
  if (!$('lesson').classList.contains('on')) { clearInterval(tTick); return; }
  if (left === 0 && !roundOver) endRound();
}
function trickHTML(sk, before) {
  const t = sk.trick;
  return `<span class="meth">${esc(t.method)}</span><h3>⚡ ${esc(t.title)}</h3><ol>${t.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol><div class="ex">Example: ${esc(t.example)}</div>
    <div class="row">${before ? '<button class="go" id="ltcgo" type="button">Start 5-minute round ▶</button>' : '<button class="go" id="ltcback" type="button">Back to my round</button>'}</div>
    ${before ? '<p class="tag" style="margin-top:10px">Play on 3 different days to master it.</p>' : ''}`;
}
function showTrick(sk, before) {
  $('lpanel').classList.add('showtrick'); $('ltc').innerHTML = trickHTML(sk, before);
  if (before) { $('ltimer').hidden = true; $('lcount').textContent = 'Trick of the day'; }
}
$('ltc').addEventListener('click', e => {
  if (e.target.id === 'ltcgo') {
    $('lpanel').classList.remove('showtrick');
    tEnd = Date.now() + RS() * 1000; $('ltimer').hidden = false; clearInterval(tTick); tickTimer(); tTick = setInterval(tickTimer, 250);
    drawL();
  } else if (e.target.id === 'ltcback') { $('lpanel').classList.remove('showtrick'); $('lin').focus(); }
});
$('ltrickb').onclick = () => { if (!plc && lq[li]) showTrick(lq[li].skill, false); };
function placementSet() { const sk = PLACEMENT[plc.idx]; return [{ skill: sk, q: sk.make() }, { skill: sk, q: sk.make() }]; }
function drawL() {
  const { skill, q } = lq[li]; hints = 0; firstTry = true;
  $('ltag').textContent = `${plc ? 'Placement · ' : ''}Grade ${skill.grade} · ${skill.name}`;
  $('lcount').textContent = plc ? `Question ${li + 1} of ${lq.length}` : `${score} correct`;
  $('lprob').textContent = q.text; $('lprob').classList.toggle('long', q.text.length > 18); $('lpic').innerHTML = q.svg || '';
  $('lsent').hidden = !q.sentence; $('lsent').textContent = q.sentence || '';
  $('lstory').hidden = !q.story; $('lstory').innerHTML = q.story ? `<b>${esc(q.story.title)}</b>${esc(q.story.text)}` : '';
  $('lch').hidden = !q.kind || q.kind === 'type'; $('lch').className = 'ech'; $('lch').innerHTML = '';
  stopRec();
  if (q.kind && q.kind !== 'type') drawKind(q);
  if (q.audio) { $('lsent').hidden = false; $('lsent').innerHTML = (q.sentence ? esc(q.sentence) + '<br>' : '') + '<button type="button" class="go elisten" id="elisten">🔊 Listen again</button>'; $('elisten').onclick = () => say(q.audio, null, true); setTimeout(() => say(q.audio, null, true), 350); }
  document.querySelector('#lpanel .ans').style.display = q.kind && q.kind !== 'type' ? 'none' : ''; $('lin').value = ''; $('lin').disabled = false; $('lcheck').disabled = false; $('lin').classList.remove('wrong', 'right'); $('lfb').className = 'lfb'; $('lmark').className = 'badge';
  $('lin').setAttribute('inputmode', q.kind === 'type' || q.fraction || q.time || skill.signed ? 'text' : /\./.test(q.text) ? 'decimal' : 'numeric');
  $('lin').placeholder = q.time ? '3:45' : q.fraction ? '7/6' : '';
  $('lfb').textContent = q.fraction ? 'Type your answer like 7/6.' : ''; $('lhb').style.display = 'none'; $('lhb').innerHTML = '';
  if (plc) $('lbar').innerHTML = lq.map((_, i) => `<i class="${i < li ? 'd' : i === li ? 'c' : ''}"></i>`).join('');
  $('lhint').hidden = !!plc; $('lskip').hidden = !!plc; $('ltrickb').hidden = !!plc; $('lskip2').hidden = !!plc || !q.kind || q.kind === 'type';
  if (!q.kind || q.kind === 'type') $('lin').focus();
}
$('lhint').onclick = () => {
  if (roundOver) return;
  const { q } = lq[li]; if (hints < 3) hints++;
  $('lhb').style.display = 'block'; $('lhb').innerHTML = `<b>Hint ${hints} of 3:</b> ${esc(q.hints[hints - 1])}`;
  if (q.blocks && hints === 2) $('lhb').insertAdjacentHTML('beforeend', `<div class="blocks"><div>${'<span class="ten"></span>'.repeat(q.blocks.tens)}</div><div>${'<span class="one"></span>'.repeat(q.blocks.ones)}</div></div>`);
};
function drawKind(q) {
  const box = $('lch'), b = (v, html, cls = 'eopt') => `<button class="${cls}" data-v="${esc(v)}" type="button">${html}</button>`;
  box.onclick = null;
  if (q.kind === 'write') return drawWrite(q, box);
  if (q.kind === 'say') return drawSay(q, box);
  if (q.kind === 'choose') box.innerHTML = q.options.map(o => b(o, esc(o))).join('');
  else if (q.kind === 'tap') { box.classList.add('words'); box.innerHTML = q.words.map((w, i) => b(i, esc(w))).join(''); }
  else if (q.kind === 'sort') {
    box.innerHTML = `<div class="esort"><button class="chip" draggable="true" type="button" aria-label="${esc(q.item)}">${esc(q.item)}</button><div class="bins">${q.bins.map(x => b(x, esc(x), 'bin')).join('')}</div></div>`;
    const chip = box.querySelector('.chip');
    chip.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', q.item); });
    box.querySelectorAll('.bin').forEach(bin => {
      bin.addEventListener('dragover', e => { e.preventDefault(); bin.classList.add('over'); });
      bin.addEventListener('dragleave', () => bin.classList.remove('over'));
      bin.addEventListener('drop', e => { e.preventDefault(); bin.classList.remove('over'); answerKind(bin.dataset.v, bin); });
    });
    // touch: drag the chip with a finger and drop it on a box
    let ghost = null;
    chip.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; ghost = chip.cloneNode(true); Object.assign(ghost.style, { position: 'fixed', pointerEvents: 'none', zIndex: 50, left: e.clientX - 40 + 'px', top: e.clientY - 30 + 'px', opacity: .9 }); document.body.append(ghost); chip.setPointerCapture(e.pointerId); });
    chip.addEventListener('pointermove', e => { if (!ghost) return; ghost.style.left = e.clientX - 40 + 'px'; ghost.style.top = e.clientY - 30 + 'px'; });
    chip.addEventListener('pointerup', e => { if (!ghost) return; ghost.remove(); ghost = null; const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('.bin'); if (t) answerKind(t.dataset.v, t); });
  } else if (q.kind === 'order') {
    const placed = [];
    const draw = () => { box.innerHTML = `<div class="eorder"><div class="line">${placed.map((w, i) => b('p' + i, esc(w.split(':').slice(1).join(':')))).join('')}</div><div class="ech words">${q.pieces.map((w, i) => placed.includes(i + ':' + w) ? '' : b('o' + i, esc(w))).join('')}</div>${placed.length === q.pieces.length ? b('check', '✓ Check') : ''}</div>`; };
    box.onclick = e => { const t = e.target.closest('button'); if (!t || checking || roundOver) return; const v = t.dataset.v;
      if (v === 'check') return answerKind(placed.map(x => x.split(':').slice(1).join(':')).join(' '), t);
      if (v[0] === 'o') { const i = +v.slice(1); placed.push(i + ':' + q.pieces[i]); } else placed.splice(+v.slice(1), 1); draw(); };
    draw(); return;
  }
  box.onclick = e => { const t = e.target.closest('.eopt,.bin'); if (t) answerKind(t.dataset.v, t); };
}
/* ---------- writing (checked by the AI tutor) and speaking (microphone) ---------- */
const MIC_KEY = 'dsMic', micOn = () => store.get(MIC_KEY) !== 'off';
const SRec = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function stopRec() { const r = rec; rec = null; if (r) { r.onend = null; r.onresult = null; r.onerror = null; try { r.abort(); } catch (e) {} } }
const wcount = t => (t.trim().match(/[A-Za-z0-9']+/g) || []).length;
function showNext() {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'go enext'; b.textContent = 'Next ➜';
  b.onclick = () => { if (!roundOver) nextQ(); }; $('lch').append(b); b.focus();
}
async function gradeAI(q, answer, spoken) {
  const sk = lq[li].skill;
  try {
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch('/api/tutor', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      body: JSON.stringify({ mode: 'grade', childId: S.kids.aden.id, task: sk.name, prompt: q.prompt || q.text, rubric: q.rubric || '', answer, spoken }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && typeof j.score === 'number') return { ok: j.ok, msg: j.feedback };
  } catch (e) { /* offline or tutor resting */ }
  return null;
}
async function checkOpen(q, text, spoken, el) {
  // Open answers: the AI checks them; if the tutor is off or resting, a simple length check is used and a grown-up can read it later.
  if (wcount(text) < (q.min || 1)) { $('lfb').className = 'lfb bad'; $('lfb').textContent = `Try to ${spoken ? 'say' : 'write'} at least ${q.min} words. You have ${wcount(text)}.`; return false; }
  checking = true; $('lfb').className = 'lfb'; $('lfb').textContent = spoken ? 'Listening to your answer… 👂' : 'Reading your writing… ✏️';
  const res = await gradeAI(q, text, spoken) || { ok: true, msg: `Great ${spoken ? 'speaking' : 'writing'}! (The checker is resting, so a grown-up can look at it later.)` };
  if (roundOver) { checking = false; return false; }
  await answerKind(text, el, res); checking = false; return res.ok;
}
function drawWrite(q, box) {
  box.innerHTML = `<div class="ewrite"><textarea id="ewtext" rows="6" spellcheck="${q.spell === false ? 'false' : 'true'}" placeholder="Write here…">${esc(q.starter || '')}</textarea>
    <div class="ewrow"><span id="ewcount" class="ewc"></span><button type="button" class="go" id="ewcheck">✓ Check my writing</button></div></div>`;
  const ta = $('ewtext'), upd = () => { $('ewcount').textContent = `${wcount(ta.value)} words${q.min ? ` · goal: ${q.min}+` : ''}`; };
  ta.oninput = upd; upd(); setTimeout(() => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 50);
  $('ewcheck').onclick = async () => { if (checking || roundOver) return; const btn = $('ewcheck'); btn.disabled = true; const ok = await checkOpen(q, ta.value, false, btn); if (!ok && $('ewcheck')) $('ewcheck').disabled = false; };
}
const normW = w => w.toLowerCase().replace(/[^a-z0-9']/g, '').replace(/'/g, '');
function alignWords(target, heard) {   // longest common subsequence: which target words were read
  const n = target.length, m = heard.length, d = Array.from({ length: n + 1 }, () => new Int16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) d[i][j] = target[i] === heard[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  const hit = new Set(); let i = 0, j = 0;
  while (i < n && j < m) { if (target[i] === heard[j]) { hit.add(i); i++; j++; } else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++; }
  return hit;
}
function drawSay(q, box) {
  const words = q.passage ? q.passage.split(/\s+/) : [];
  box.innerHTML = `<div class="esay">${q.passage ? `<div class="epass${words.length < 3 ? ' big' : ''}" id="epass">${words.map((w, i) => `<span data-i="${i}">${esc(w)}</span>`).join(' ')}</div>` : ''}
    <div class="ewrow"><button type="button" class="go emic" id="emic">🎤 ${q.passage ? 'Start reading' : 'Start talking'}</button></div>
    <div class="eheard" id="eheard" aria-live="polite"></div><div id="etypeb"></div></div>`;
  const heardEl = $('eheard'), btn = $('emic');
  const fallback = why => {
    heardEl.textContent = why;
    if (q.check === 'ai' || q.check === 'rule') {   // open answers can be typed instead
      $('etypeb').innerHTML = `<div class="ewrite"><textarea id="ewtext" rows="3" placeholder="Type your answer instead…"></textarea><div class="ewrow"><button type="button" class="go" id="ewcheck">✓ Check</button></div></div>`;
      $('ewcheck').onclick = async () => { if (checking || roundOver) return; const t = $('ewtext').value; if (q.check === 'ai') await checkOpen(q, t, true, $('ewcheck')); else judge(t, 0); };
    }
  };
  if (!micOn()) return fallback('Microphone activities are turned off in Settings. A grown-up can turn them on, or you can skip.');
  if (!SRec) return fallback('The microphone works in Chrome on the computer or Safari on iPad. You can skip this one.');
  let finalText = '', tFirst = 0, tLast = 0, listening = false;
  const judge = async (text, secs) => {
    const heard = text.split(/\s+/).map(normW).filter(Boolean);
    if (!heard.length) { heardEl.textContent = 'I didn\'t hear anything. Tap the microphone and try again.'; return; }
    if (q.check === 'read') {
      const target = words.map(normW), hit = alignWords(target, heard), acc = hit.size / target.length;
      document.querySelectorAll('#epass span').forEach(sp => sp.className = hit.has(+sp.dataset.i) ? 'hit' : 'miss');
      const wpm = secs > 1 ? Math.round(heard.length / (secs / 60)) : 0, need = q.acc || 0.85;
      const fast = !q.wpm || wpm >= q.wpm;
      const ok = acc >= need && fast;
      const msg = `You read ${hit.size} of ${target.length} words right (${Math.round(acc * 100)}%)${q.wpm ? ` at ${wpm} words a minute (goal: ${q.wpm}+)` : ''}.` +
        (ok ? (acc === 1 ? ' Perfect reading!' : ' Great reading!') : acc < need ? ' The orange words were missed. Read them carefully and try again.' : ' Try reading a little more smoothly, without stopping.');
      return answerKind(text, btn, { ok, msg });
    }
    if (q.check === 'words') {
      const ok = heard.some(w => q.need.map(normW).includes(w));
      return answerKind(text, btn, { ok, msg: ok ? `Yes! You said "${q.need[0]}" clearly.` : `I heard "${text}". Look at the word again and say it slowly.` });
    }
    if (q.check === 'rule') {
      const n = heard.length, hasKey = !q.keys || q.keys.some(k => heard.includes(normW(k)));
      const ok = n >= (q.min || 4) && hasKey;
      return answerKind(text, btn, { ok, msg: ok ? `"${text}" That's a complete sentence!` : n < (q.min || 4) ? `I heard "${text}". Answer with a whole sentence, like: ${q.example || 'My favorite … is …'}` : `I heard "${text}". Use words from the question in your answer.` });
    }
    return checkOpen(q, text, true, btn);   // 'ai'
  };
  const start = () => {
    stopRec(); finalText = ''; tFirst = 0; heardEl.textContent = 'Listening… 👂'; document.querySelectorAll('#epass span').forEach(sp => sp.className = '');
    const r = new SRec(); rec = r; r.lang = 'en-US'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = e => { let interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) finalText += ' ' + t; else interim += t; }
      if (!tFirst) tFirst = Date.now(); tLast = Date.now(); heardEl.textContent = (finalText + ' ' + interim).trim(); };
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { listening = false; btn.textContent = '🎤 Start'; fallback('The microphone is blocked. A grown-up can allow it in the browser\'s address bar (the 🔒 or 🎤 icon), or you can skip.'); } };
    r.onend = () => { if (rec !== r) return; rec = null; listening = false; btn.textContent = '🎤 Try again'; btn.classList.remove('on');
      const text = (finalText || heardEl.textContent.replace(/^Listening… 👂$/, '')).trim(); judge(text, tFirst ? (tLast - tFirst) / 1000 + 1 : 0); };
    try { r.start(); listening = true; btn.textContent = '■ Done'; btn.classList.add('on'); } catch (e) { fallback('The microphone could not start. You can skip this one.'); }
  };
  btn.onclick = () => { if (checking || roundOver) return; if (listening && rec) { try { rec.stop(); } catch (e) {} } else start(); };
}
function markKind(el, ok) { el.querySelectorAll('.cm-mk').forEach(x => x.remove()); const m = document.createElement('span'); m.className = 'cm-mk ' + (ok ? 'yes' : 'no'); m.textContent = ok ? '✓' : '✗'; el.append(m); el.classList.remove('yes', 'no'); void el.offsetWidth; el.classList.add(ok ? 'yes' : 'no'); }
async function answerKind(v, el, forced) {
  if ((checking && !forced) || roundOver || li >= lq.length) return;
  const { skill, q } = lq[li], res = forced || enCheck(q, v), shown = q.kind === 'tap' ? q.words[v] : v;
  checking = true; sfx(res.ok ? 'yes' : 'no'); if (el) markKind(el, res.ok);
  if (plc) { checking = false; return; }
  if (firstTry) recordAttempt('aden', skill.id, null, { text: q.text, sentence: q.sentence || (q.words || []).join(' ') || q.item }, String(shown).slice(0, 600), res.ok, hints, res.ok ? null : 'wrong');
  firstTry = false;
  $('lfb').className = 'lfb ' + (res.ok ? 'good' : 'bad');
  if (res.ok) {
    score++; lres.push(hints); $('lcount').textContent = `${score} correct`;
    $('lfb').textContent = res.msg ? '⭐ ' + res.msg : hints ? 'Correct! Nice persistence.' : 'Correct! ⭐';
    if (res.msg) { checking = false; showNext(); } else setTimeout(() => { checking = false; if (!roundOver) nextQ(); }, 700);
  } else {
    checking = false; try { navigator.vibrate && navigator.vibrate(120); } catch (e) {}
    $('lfb').textContent = res.msg ? '✗ ' + res.msg + ' Try again, or skip.' : '✗ Not quite. Try again, use a hint, ask the tutor, or skip.';
  }
}
function nextQ() { const sk = lq[li].skill; lq.push({ skill: sk, q: sk.make() }); li++; drawL(); }
$('lskip2').onclick = () => $('lskip').onclick();
$('lskip').onclick = () => {
  if (roundOver || plc || checking) return;
  const { skill, q } = lq[li];
  if (firstTry) recordAttempt('aden', skill.id, null, { text: q.text }, '', false, hints, 'skipped');
  lres.push(null); nextQ();
};
let checking = false;
async function checkL() {
  if (checking || roundOver || li >= lq.length) return;
  const { skill, q } = lq[li]; const v = $('lin').value.trim(); if (!v) return;
  const res = q.kind === 'type' ? enCheck(q, v) : check(q, v);
  if (res.unreadable) { $('lfb').textContent = q.fraction ? 'Type a fraction like 7/6.' : 'Type a number.'; return; }
  checking = true;
  if (plc) { flash(res.ok); await recordAttempt('aden', skill.id, null, { text: q.text }, v, res.ok, hints, res.ok ? null : 'wrong'); return placementStep(res.ok); }
  if (firstTry) recordAttempt('aden', skill.id, null, { text: q.text }, v, res.ok, hints, res.ok ? null : 'wrong');
  firstTry = false;
  flash(res.ok);
  if (res.ok) {
    score++; lres.push(hints);
    $('lcount').textContent = `${score} correct`;
    $('lfb').textContent = hints ? 'Correct! Nice persistence.' : 'Correct! ⭐';
    setTimeout(() => { checking = false; if (!roundOver) nextQ(); }, 600);
  } else {
    checking = false;
    $('lfb').textContent = '✗ Not quite. Try again, use a hint, ask the tutor, or skip.';
  }
}
function flash(ok) {
  sfx(ok ? 'yes' : 'no');
  const m = $('lmark'), inp = $('lin');
  m.className = 'badge'; void m.offsetWidth; m.textContent = ok ? '✓' : '✗'; m.classList.add(ok ? 'yes' : 'no'); m.setAttribute('aria-label', ok ? 'Correct' : 'Wrong');
  inp.classList.remove('wrong', 'right'); void inp.offsetWidth; inp.classList.add(ok ? 'right' : 'wrong');
  $('lfb').className = 'lfb ' + (ok ? 'good' : 'bad');
  if (!ok) { inp.select(); try { navigator.vibrate && navigator.vibrate(120); } catch (e) {} }
}
async function endRound() {
  roundOver = true; clearInterval(tTick); stopRec();
  const sk = lq[li].skill;
  $('lin').disabled = true; $('lcheck').disabled = true; document.querySelector('#lpanel .ans').style.display = 'none'; $('lskip').hidden = true; $('lskip2').hidden = true; $('lhint').hidden = true; $('ltrickb').hidden = true; $('lhb').style.display = 'none'; $('lpic').innerHTML = '';
  $('lch').hidden = true; $('lsent').hidden = true; $('lstory').hidden = true;
  $('ltimer').textContent = "⏱ Time's up!"; $('ltimer').classList.remove('low');
  $('lprob').textContent = `${score} correct!`;
  const answered = lres.length;
  const { data: prev } = await sb.from('session_scores').select('correct,answered').eq('child_id', S.kids.aden.id).eq('skill_id', sk.id);
  const pb = bestRow(prev || []), best = pb ? pb.correct : 0;
  const oldLv = pb ? levelFor(sk, pb.correct, pb.answered) : null, nowLv = levelFor(sk, score, answered);
  const topLv = !oldLv || nowLv.idx > oldLv.idx ? nowLv : oldLv;
  const { data: ins } = await sb.from('session_scores').insert({ child_id: S.kids.aden.id, skill_id: sk.id, correct: score, answered, seconds: RS() }).select('id').single();
  loadBoard(sk.id, ins && ins.id);
  $('lfb').textContent = score > best ? `New personal best! (Before: ${best}) 🏆` : `Your best for this skill: ${best}. Keep going!`;
  $('lhb').style.display = 'block';
  const lvWait = sfx('lvl' + nowLv.idx) || 1;   // the sound and badge show what THIS round earned
  $('lhb').innerHTML = `<div class="lvlend">${oldLv && nowLv.idx > oldLv.idx ? '<div class="lvlup">⬆️ Level up!</div>' : ''}${lvlBadge(nowLv, true)}<div><small>This round: ${nowLv.icon} ${nowLv.name}${topLv !== nowLv ? ` · Your best level: ${topLv.icon} ${topLv.name}` : ''}</small><br><small>${esc(nextText(nowLv))}</small></div></div>`;
  $('lagain').hidden = false; $('lnextb').hidden = true;
  todayPlan().then(plan => { const nx = planNext(plan), n = plan.filter(p => p.done).length;
    const b = $('lnextb'); b.hidden = false;
    if (nx) { b.textContent = `Next mission (${n} of ${plan.length} done): ${nx.sk.name} →`; b.dataset.skill = nx.sk.id; }
    else { b.textContent = `All missions done today! 🎉 Back to my classroom`; b.dataset.skill = '';
      if (plan.some(p => p.sk.id === sk.id)) setTimeout(() => { if ($('lesson').classList.contains('on')) missionParty('aden', plan.length); }, lvWait * 1000 + 500); }
  }).catch(() => {});
  if (score > 0) await giveStar('aden', `${sk.name}: ${score} correct in 5 minutes`, score > best ? 'improvement' : 'effort');
}
$('lnextb').onclick = () => { const id = $('lnextb').dataset.skill; if (!id) { go('aden'); return; } S.lessonMode = 'lesson'; S.lessonSkill = id; startLesson(); window.scrollTo(0, 0); };
$('lagainb').onclick = () => { S.lessonMode = 'lesson'; startLesson(); const g = $('ltcgo'); if (g) g.click(); };
async function placementStep(ok) {
  lres.push(ok);
  $('lfb').textContent = ok ? 'Got it!' : 'OK, noted.';
  setTimeout(async () => {
    li++; checking = false;
    if (li < lq.length) { drawL(); return; }
    const sk = PLACEMENT[plc.idx], passed = lres.every(Boolean);
    if (passed) {
      plc.passed.push(sk.name); plc.fails = 0;
      await sb.from('skill_progress').upsert({ child_id: S.kids.aden.id, skill_id: sk.id, stage: 4, last_practiced: today(), updated_at: new Date().toISOString() });
    } else { plc.fails++; if (!plc.firstGap) plc.firstGap = sk; }
    plc.idx++; lres = []; li = 0;
    if (plc.idx >= PLACEMENT.length || plc.fails >= 2) return finishPlacement();
    lq = placementSet(); drawL();
  }, 700);
}
async function finishPlacement() {
  const start = plc.firstGap || PLACEMENT[PLACEMENT.length - 1];
  // Skills below the starting grade that weren't tested count as already practicing.
  const pm = await mathProgress();
  const fill = SKILLS.filter(x => Number(x.grade) < Number(start.grade) && !pm[x.id]).map(x => ({ child_id: S.kids.aden.id, skill_id: x.id, stage: 4, last_practiced: today(), updated_at: new Date().toISOString() }));
  if (fill.length) await sb.from('skill_progress').upsert(fill);
  $('lbar').innerHTML = ''; $('lprob').textContent = 'Placement done!';
  $('ltag').textContent = 'Placement check';
  $('lfb').textContent = `You passed ${plc.passed.length} of the ${plc.idx} skills checked. Your starting point: ${start.name} (Grade ${start.grade}). Open Math to see all the categories.`;
  await giveStar('aden', 'Finished the placement check', 'effort');
  S.lessonMode = 'lesson'; S.lessonSkill = start.id; plc = null;
}
$('lin').addEventListener('input', () => { $('lin').classList.remove('wrong'); if ($('lmark').classList.contains('no')) $('lmark').className = 'badge'; });
$('lcheck').onclick = checkL; $('lin').addEventListener('keydown', e => { if (e.key === 'Enter') checkL(); });
const quick = ['Can you give me a clue?', 'Why does this work?', 'Is there another way?'];
$('chips').innerHTML = quick.map(q => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('');
$('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) sendLessonQ(b.dataset.q); });
$('tform').addEventListener('submit', e => { e.preventDefault(); const q = $('tin').value.trim(); if (q) { $('tin').value = ''; sendLessonQ(q); } });
async function sendLessonQ(q) {
  const cur = lq[Math.min(li, lq.length - 1)];
  bubble($('chat'), 'user', q);
  const ctx = cur ? `(Current problem: ${cur.q.text}${cur.q.sentence ? ' — ' + cur.q.sentence : ''}${cur.q.words ? ' — ' + cur.q.words.join(' ') : ''}${cur.q.item ? ' — word: ' + cur.q.item : ''}${cur.q.options ? ' — choices: ' + cur.q.options.join(' | ') : ''}${cur.q.story ? ' — the story Aden is reading: "' + cur.q.story.title + '. ' + cur.q.story.text + '"' : ''}. Skill: ${cur.skill.name}, grade ${cur.skill.grade}. Hints shown so far: ${hints}.${plc ? ' This is a placement check: do not help solve it, just encourage.' : ''})` : '';
  lmsgs.push({ role: 'user', content: `${ctx} ${q}` });
  const wait = bubble($('chat'), 'assistant', '…');
  const reply = await askTutor('aden', cur && cur.skill.id.startsWith('A.EN') ? 'english' : 'math', lmsgs, lconvo);
  wait.textContent = reply; lmsgs.push({ role: 'assistant', content: reply });
}

/* ---------- Daily Exploration ---------- */
let xconvo = {}, xmsgs = [];
function startExplore() {
  if (xmsgs.length) return;
  $('xchat').innerHTML = ''; bubble($('xchat'), 'assistant', "Hi Aden! I'm your explorer guide, and I'm an AI. What are you curious about today?");
}
$('xform').addEventListener('submit', async e => {
  e.preventDefault(); const q = $('xin').value.trim(); if (!q) return; $('xin').value = '';
  bubble($('xchat'), 'user', q); xmsgs.push({ role: 'user', content: q });
  const wait = bubble($('xchat'), 'assistant', '…');
  const reply = await askTutor('aden', 'exploration', xmsgs, xconvo);
  wait.textContent = reply; xmsgs.push({ role: 'assistant', content: reply });
});

/* ---------- Aden skills page ---------- */
async function loadProgress() {
  const child = S.kids.aden;
  const [{ data: skills }, { data: prog }] = await Promise.all([
    sb.from('skills').select('id,subject,name,grade_level').in('subject', ['Math', 'Vietnamese']),
    sb.from('skill_progress').select('skill_id,stage,correct_days').eq('child_id', child.id)]);
  const pm = Object.fromEntries((prog || []).map(p => [p.skill_id, p]));
  const groups = {};
  (skills || []).forEach(s => (groups[s.subject] ||= []).push(s));
  $('strands').innerHTML = Object.entries(groups).map(([g, list]) => `<section class="panel"><h2>${esc(g)}</h2>${list.map(s => {
    const p = pm[s.id] || { stage: 1, correct_days: 0 };
    return `<div class="srow"><span>${esc(s.name)}<br><small class="tag">Grade ${esc(s.grade_level)}</small></span><span class="gb ${p.stage < 5 ? 'lo' : ''}">${STAGES[p.stage]}</span><div class="sbar"><b style="width:${p.stage * 20}%"></b></div></div>`;
  }).join('')}</section>`).join('') || '<p>No skills yet.</p>';
}

/* ---------- Chloe ---------- */
const cd = [['Letters', '#ff8fab', 'ceng'], ['Numbers', '#7cc6ff', 'cmath'], ['Shapes & Colors', '#ffc94d'], ['Words & Feelings', '#c9a7ff'], ['World & Animals', '#6fd6a0'], ['Stories & Songs', '#ff9f80']];
$('cdoors').innerHTML = cd.map(d => `<button class="cdoor" style="background:${d[1]}" data-say="${d[0]}" ${d[2] ? `data-go="${d[2]}"` : `data-soon="${d[0]}"`}><svg class="cart" viewBox="0 0 100 100" aria-hidden="true" font-family="Fredoka,sans-serif">${CART[d[0] === 'Tiếng Việt' ? 'Languages' : d[0]]}</svg>${d[0]}</button>`).join('');

const LETTERS = 'ABCDEFGHIJKLMNOPRSTW'.split('');
const pick = (arr, n, not) => { const out = []; while (out.length < n) { const x = arr[Math.floor(Math.random() * arr.length)]; if (x !== not && !out.includes(x)) out.push(x); } return out; };
let qs = [], qi = 0, locked = false, tries = 0;
function startLetters() { qs = pick(LETTERS, 4).map(t => [t, [t, ...pick(LETTERS, 2, t)].sort(() => Math.random() - 0.5)]); qi = 0; drawQ(); }
function drawQ() {
  locked = false; tries = 0; const [t, opts] = qs[qi];
  $('qtext').textContent = `Find the letter ${t}`; $('again').dataset.say = `Find the letter ${t}`;
  $('opts').innerHTML = opts.map(o => `<button class="opt" data-l="${o}" aria-label="Letter ${o}">${o}</button>`).join('');
  $('fb').textContent = ''; $('dots').innerHTML = qs.map((_, i) => `<i class="${i < qi ? 'd' : ''}"></i>`).join('');
  setTimeout(() => say(`Find the letter ${t}`), 250);
}
$('opts').addEventListener('click', e => {
  const b = e.target.closest('.opt'); if (!b || locked) return;
  const want = qs[qi][0], ok = b.dataset.l === want;
  if (tries === 0) recordAttempt('chloe', 'C.LE.PK.01', null, { find: want }, b.dataset.l, ok, 0, ok ? null : 'chose-' + b.dataset.l);
  tries++;
  if (ok) {
    locked = true; b.classList.add('yes'); $('fb').textContent = 'Yay! 🌟'; say(`Yes! That's ${want}!`);
    setTimeout(() => { qi++; if (qi < qs.length) drawQ(); else { $('qtext').textContent = 'All done!'; $('opts').innerHTML = ''; $('fb').textContent = 'You earned a sticker ⭐'; $('dots').innerHTML = qs.map(() => '<i class="d"></i>').join(''); say('All done! You earned a sticker!'); giveStar('chloe', 'Letter hunt', 'effort'); } }, 1300);
  } else { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); $('fb').textContent = 'Try again 💛'; say(`That's ${b.dataset.l}. Let's find ${want}.`); }
});

/* ---------- Chloe's classroom: missions, completed today, progress, stars ---------- */
// Chloe's missions mix subjects: 3 math + 2 English, alternating
function cBuildPlan(pr, start) {
  const m = cBuildFor(pr, start, CGAMES, CTOPICS, courseOfC, PLAN_MATH), e = cBuildFor(pr, start, CEGAMES, CETOPICS, courseOfCE, PLAN_EN);
  return spreadPlan(m, e);
}
function cBuildFor(pr, start, CGAMES, CTOPICS, courseOfC, N) {
  const P = Object.fromEntries(pr.map(p => [p.skill_id, p])), pick = [];
  const stage = id => (P[id] ? P[id].stage : 1), earlier = id => P[id] && new Date(P[id].updated_at) < start;
  const add = id => { if (pick.length < N && !pick.includes(id)) pick.push(id); };
  CGAMES.filter(g => P[g.id] && stage(g.id) < 4 && earlier(g.id)).slice(0, 2).forEach(g => add(g.id));
  const used = new Set(pick.map(id => cgameById(id).cat));
  const open = CGAMES.filter(g => stage(g.id) < 4), near = open.length ? open[0].seq + 8 : 99;  // stay close to where she is
  CTOPICS.map(t => courseOfC(t.id).find(g => stage(g.id) < 4 && !pick.includes(g.id))).filter(g => g && g.seq <= near)
    .sort((a, b) => a.seq - b.seq).forEach(g => { if (!used.has(g.cat)) { add(g.id); used.add(g.cat); } });
  CGAMES.filter(g => stage(g.id) < 4).forEach(g => add(g.id));
  CGAMES.filter(g => stage(g.id) === 4 && earlier(g.id)).forEach(g => add(g.id));
  CGAMES.forEach(g => add(g.id));
  return pick;
}
async function cTodayPlan() {
  const child = S.kids.chloe; if (!child) return [];
  const key = dayKey(), start = new Date(); start.setHours(0, 0, 0, 0);
  const read = async () => (await sb.from('daily_plans').select('steps').eq('child_id', child.id).eq('plan_date', key).maybeSingle()).data;
  let steps = (await read())?.steps;
  if (!Array.isArray(steps) || !steps.length) {
    const { data: pr } = await sb.from('skill_progress').select('skill_id,stage,updated_at').eq('child_id', child.id).like('skill_id', 'C.%');
    steps = cBuildPlan(pr || [], start);
    await sb.from('daily_plans').upsert({ child_id: child.id, plan_date: key, steps }, { onConflict: 'child_id,plan_date', ignoreDuplicates: true });
    const again = (await read())?.steps; if (Array.isArray(again) && again.length) steps = again;
  } else if (steps.length < PLAN_N) {
    const { data: pr } = await sb.from('skill_progress').select('skill_id,stage,updated_at').eq('child_id', child.id).like('skill_id', 'C.%');
    steps = topUp(steps, cBuildPlan(pr || [], start), id => id.startsWith('C.EN'));
    await sb.from('daily_plans').update({ steps }).eq('child_id', child.id).eq('plan_date', key);
  }
  const { data: sc } = await sb.from('session_scores').select('skill_id').eq('child_id', child.id).gte('created_at', start.toISOString());
  const done = new Set((sc || []).map(r => r.skill_id));
  return steps.filter(id => cgameById(id)).map(id => ({ g: cgameById(id), done: done.has(id) }));
}
async function loadChloe() {
  const child = S.kids.chloe; if (!child) return;
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const week = new Date(); week.setDate(week.getDate() - 7);
  const [{ data: rw }, plan, { data: sc }] = await Promise.all([
    sb.from('rewards').select('id').eq('child_id', child.id).gte('created_at', week.toISOString()),
    cTodayPlan(),
    sb.from('session_scores').select('id,skill_id,correct,answered,created_at').eq('child_id', child.id).like('skill_id', 'C.%').order('created_at', { ascending: true }).limit(2000)]);   // math and English
  $('cstarn').textContent = (rw || []).length;
  const n = plan.filter(p => p.done).length, nx = plan.find(p => !p.done);
  $('cprogfill').style.width = plan.length ? (n / plan.length * 100) + '%' : '0%';
  $('cprogtxt').textContent = plan.length ? (n === plan.length ? `🏆 All ${plan.length} missions done!` : `${n} of ${plan.length} missions done`) : '';
  if ($('chloe').classList.contains('on')) markAllDone('cprogfill', 'cmissions', 'chloe', plan);
  $('cmissions').innerHTML = plan.map((p, i) => `<button class="tpi${p.done ? ' done' : ''}${p === nx ? ' next' : ''}" data-game="${p.g.id}" data-say="${esc(p.g.name)}"><span class="ck">${p.done ? '✓' : i + 1}</span><span><b>${p.g.icon} ${esc(p.g.name)}</b></span></button>`).join('');
  const bestSoFar = {}, rows = [];
  for (const r of sc || []) {
    const g = cgameById(r.skill_id); if (!g) continue;
    const prev = bestSoFar[r.skill_id], lv = cLevel(g, r.correct, r.answered), prevLv = prev ? cLevel(g, prev.correct, prev.answered) : null;
    if (new Date(r.created_at) >= start) rows.push({ r, g, lv, best: !prev || r.correct > prev.correct, up: prevLv && lv.idx > prevLv.idx, first: !prev });
    if (!prev || r.correct > prev.correct || (r.correct === prev.correct && r.answered < prev.answered)) bestSoFar[r.skill_id] = r;
  }
  // Chloe can't read yet, so today's work is a grid of picture tiles (game picture, level badge, score) that all fit without scrolling
  $('cdone').classList.toggle('ctiles', rows.length > 0);
  $('cdone').innerHTML = rows.length ? rows.reverse().map(x => `<button type="button" class="ctile${x.up ? ' up' : ''}" data-say="${esc(x.g.name)}. ${x.lv.name}! ${x.r.correct} right."><span class="ci">${x.g.icon}</span>${emojiBadge(x.lv)}<span class="cs">${x.r.correct}</span>${x.up ? '<span class="cup">⬆</span>' : x.best && !x.first ? '<span class="cup">🏆</span>' : ''}</button>`).join('')
    : '<div class="aempty">Nothing finished yet today.<br>Start Mission 1! 🦋</div>';
}
$('cmissions').addEventListener('click', e => { const b = e.target.closest('[data-game]'); if (b) { S.cGame = b.dataset.game; go('cgame'); } });
$('cgnext').onclick = () => { const id = $('cgnext').dataset.game; if (!id) { go('chloe'); return; } S.cGame = id; startCGame(); };
{ let hv = null; const box = $('cbox');
  box.addEventListener('mouseover', e => { const h = e.target.closest('.ahot,.tpi'); if (h && h !== hv) sfx('hover'); hv = h; });
  box.addEventListener('mouseleave', () => { hv = null; });
  box.addEventListener('click', e => { if (e.target.closest('.ahot[data-go],.tpi')) sfx('open'); }, true); }

/* ---------- Chloe math (same idea as Aden: topics, steps, tip card, 5-minute round, levels) ---------- */
const cTarget = g => S.targets[g.id] || g.target;
const cLevel = (g, c, a) => baseLevel(g, c, a, cTarget(g));
const emojiBadge = (l, big) => S.cbadges[l.name]
  ? `<span class="lvlpic${big ? ' big' : ''}" title="${l.name} level"><img src="${S.cbadges[l.name]}" alt="${l.name} level"><b style="color:${l.color}">${l.name}</b></span>`
  : `<span class="lvlb${big ? ' big' : ''}" style="background:${l.color}">${l.icon} ${l.name}</span>`;
const cmStars = st => st >= 5 ? '⭐⭐⭐' : st >= 4 ? '⭐⭐' : st >= 3 ? '⭐' : '';
let cmProg = {}, cmBest = {}, cmTopic = null, cmSubj = 'math';
const CSUB = () => cmSubj === 'eng'
  ? { topics: CETOPICS, course: courseOfCE, games: CEGAMES, title: 'English & Reading', short: 'Reading', like: 'C.EN.%', hello: "Let's play with letters and words!", view: 'ceng' }
  : { topics: CTOPICS, course: courseOfC, games: CGAMES, title: 'Mathematics', short: 'Math', like: 'C.NU.%', hello: "Let's do math!", view: 'cmath' };
const cSpeak = t => say(t, null, cmSubj === 'eng');   // Chloe can't read: her English always talks, even with voice-over off
function openCSubject(sub) { if (cmSubj !== sub) { cmSubj = sub; cmTopic = null; cmProg = {}; cmBest = {}; } loadCMath(); }
const cmNext = () => { const G = CSUB().games; return G.find(g => (cmProg[g.id] || 1) < 4) || G.find(g => (cmProg[g.id] || 1) < 5) || G[0]; };
async function loadCMath() {
  if (S.kids.chloe) {
    const [{ data: pr }, { data: sc }] = await Promise.all([
      sb.from('skill_progress').select('skill_id,stage').eq('child_id', S.kids.chloe.id).like('skill_id', CSUB().like),
      sb.from('session_scores').select('skill_id,correct,answered').eq('child_id', S.kids.chloe.id).like('skill_id', CSUB().like)]);
    cmProg = Object.fromEntries((pr || []).map(p => [p.skill_id, p.stage]));
    cmBest = {}; (sc || []).forEach(r => { cmBest[r.skill_id] = bestRow([cmBest[r.skill_id], r].filter(Boolean)); });
  }
  const nx = cmNext();
  $('cmnext').innerHTML = `▶ ${nx.icon} ${esc(nx.name)}`; $('cmnext').dataset.say = `Play next: ${nx.name}`; $('cmnext').dataset.game = nx.id;
  drawCMath(true);
}
function drawCMath(greet) {
  if (typeof setCMathTitle === 'function') setCMathTitle();
  const nx = cmNext(), C = CSUB();
  if (!cmTopic) {
    $('cmtitle').textContent = C.short;
    $('cmback').dataset.say = 'Back'; $('cmhelp').dataset.say = `Pick a picture to play a ${C.short.toLowerCase()} game. Or tap the yellow button to play the next game!`;
    $('cmbody').innerHTML = `<div class="cm-topics">${C.topics.map(t => { const list = C.course(t.id), done = list.filter(g => (cmProg[g.id] || 1) >= 5).length;
      return `<button class="cm-topic" style="background:${t.color}" data-topic="${t.id}" data-say="${esc(t.name)}"><span class="ic">${t.icon}</span>${esc(t.name)}<small>${list.length} games · ${done} mastered</small></button>`; }).join('')}</div>`;
    if (greet) setTimeout(() => { if ($('cmath').classList.contains('on')) cSpeak(`${C.hello} Tap the yellow button to play ${nx.name}.`); }, 300);
  } else {
    const t = C.topics.find(x => x.id === cmTopic), list = C.course(cmTopic);
    $('cmtitle').textContent = `${t.icon} ${t.name}`;
    $('cmback').dataset.say = `Back to all ${C.short.toLowerCase()}`; $('cmhelp').dataset.say = `${t.name}. Tap a game to play. Start at number one!`;
    $('cmbody').innerHTML = `<div class="cm-steps">${list.map((g, i) => { const st = cmProg[g.id] || 1, b = cmBest[g.id], lv = b ? cLevel(g, b.correct, b.answered) : null;
      return `<button class="cm-step${g === nx ? ' next' : ''}" data-game="${g.id}" data-say="${esc(g.name)}"><span class="num">${i + 1}</span><span class="ic">${g.icon}</span><span class="nm">${esc(g.name)}<small>${g.grade === 'G1' ? 'Grade 1' : g.grade === 'K' ? 'Kindergarten' : 'Pre-K'}${b ? ` · best ${b.correct} 🏆` : ''}</small></span><span class="rt">${lv ? emojiBadge(lv) : ''}<span class="st">${cmStars(st)}</span></span></button>`; }).join('')}</div>`;
  }
}
$('cmback').onclick = () => { if (cmTopic) { cmTopic = null; drawCMath(); } else go('chloe'); };
$('cmhelp').onclick = () => cSpeak($('cmhelp').dataset.say);
$('cmbody').addEventListener('click', e => { const t = e.target.closest('[data-topic]'); if (t) { cmTopic = t.dataset.topic; drawCMath(); window.scrollTo(0, 0); $('cmsboard').scrollTop = 0; } });
document.addEventListener('click', e => { const b = e.target.closest('#cmath [data-game]'); if (b) { S.cGame = b.dataset.game; go('cgame'); } });

let cgG = null, cgQ = null, cgScore = 0, cgAnswered = 0, cgTries = 0, cgLock = false, cgEnd = 0, cgTick = null, cgOver = true, cgLast = '';
function startCGame() {
  cgG = cgameById(S.cGame) || cmNext(); clearInterval(cgTick); cgOver = true;
  if (cgG.id.startsWith('C.EN') !== (cmSubj === 'eng')) { cmSubj = cgG.id.startsWith('C.EN') ? 'eng' : 'math'; cmTopic = null; }
  document.querySelectorAll('#cgame [data-go="cmath"], #cgame [data-go="ceng"]').forEach(b => { b.dataset.go = CSUB().view; });
  names.cgame = cgG.name; const cr = document.querySelector('#crumbs span'); if (cr) cr.textContent = cgG.name;
  $('cgtimer').hidden = true; $('cgplayarea').hidden = true; $('cgend').hidden = true; $('cgtip').hidden = false; $('cgnext').hidden = true;
  $('cgtiptag').textContent = `${cgG.icon} ${cgG.name} · Trick of the day`;
  $('cgtiptitle').textContent = cgG.trick.title; $('cgtippic').innerHTML = cgG.trick.pic; $('cgtipsay').textContent = cgG.trick.say;
  loadCBoard();
  setTimeout(() => { if ($('cgame').classList.contains('on') && cgOver) cSpeak(cgG.trick.title + '. ' + cgG.trick.say); }, 300);
}
async function loadCBoard(justId) {
  if (!S.kids.chloe) return;
  const rows = await scoreRows('chloe', cgG.id), best = bestRow(rows);
  $('cgboard').hidden = false; $('cgboard').innerHTML = boardHTML(rows, cLevel(cgG, best ? best.correct : 0, best ? best.answered : 0), l => emojiBadge(l, true), justId);
}
$('cggo').onclick = () => {
  cgScore = 0; cgAnswered = 0; cgOver = false; cgLast = '';
  $('cgtip').hidden = true; $('cgend').hidden = true; $('cgplayarea').hidden = false; $('cgtimer').hidden = false;
  cgEnd = Date.now() + ROUND * 1000; cgTickFn(); cgTick = setInterval(cgTickFn, 250);
  drawCQ();
};
function cgTickFn() {
  const left = Math.max(0, Math.ceil((cgEnd - Date.now()) / 1000));
  $('cgclock').textContent = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}   ⭐ ${cgScore}`;
  $('cgtbar').style.width = (left / ROUND * 100) + '%'; $('cgtimer').classList.toggle('low', left <= 30);
  if (!$('cgame').classList.contains('on')) { clearInterval(cgTick); cgOver = true; return; }
  if (left === 0 && !cgOver) endCGame();
}
function drawCQ() {
  let q; for (let k = 0; k < 8; k++) { q = cgG.make(); if (q.say + q.answer !== cgLast) break; }
  cgQ = q; cgLast = q.say + q.answer; cgTries = 0; cgLock = false;
  $('cgsay').textContent = q.say; $('cgshow').innerHTML = q.show; $('cgfb').textContent = '';
  $('cgopts').className = q.line ? 'cm-nlbtns' : 'opts';
  $('cgopts').innerHTML = q.opts.map(o => `<button class="opt${o.wide ? ' wide' : ''}${!q.line && !/^\d+$/.test(o.v) && !o.wide ? ' pic' : ''}" data-v="${esc(o.v)}" aria-label="${esc(o.say)}">${o.html}</button>`).join('');
  if (q.countHint) { let c = 0; $('cgshow').querySelectorAll('.cm-row.count span').forEach(sp => sp.onclick = () => { if (sp.classList.contains('tap')) return; c++; sp.dataset.n = c; sp.classList.add('tap'); cSpeak(String(c)); }); }
  setTimeout(() => { if (!cgOver) cSpeak(q.say); }, 200);
}
$('cgagain').onclick = () => { if (!cgOver && cgQ) cSpeak(cgQ.say); else if (cgG) cSpeak(cgG.trick.say); };
function cgMark(ok, b) { b.querySelectorAll('.cm-mk').forEach(x => x.remove()); const m = document.createElement('span'); m.className = 'cm-mk ' + (ok ? 'yes' : 'no'); m.textContent = ok ? '✓' : '✗'; b.appendChild(m); }
$('cgopts').addEventListener('click', e => {
  const b = e.target.closest('.opt'); if (!b || cgLock || cgOver) return;
  const q = cgQ, ok = b.dataset.v === q.answer;
  if (cgTries === 0) recordAttempt('chloe', cgG.id, null, { say: q.say }, b.dataset.v, ok, 0, ok ? null : 'chose-' + b.dataset.v);
  cgTries++; cgMark(ok, b); sfx(ok ? 'yes' : 'no');
  if (ok) {
    cgLock = true; b.classList.add('yes'); cgAnswered++; if (cgTries === 1) cgScore++;
    $('cgfb').textContent = cgTries === 1 ? 'Yay! ⭐' : 'You got it! 💛'; setTimeout(() => !cgOver && cSpeak(q.yes), 350); cgTickFn();
    whenQuiet(() => { if (!cgOver) drawCQ(); }, 1500);
  } else {
    b.classList.add('wrongpick'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
    try { navigator.vibrate && navigator.vibrate(120); } catch (er) {}
    if (cgTries >= 2) { const r = [...$('cgopts').children].find(x => x.dataset.v === q.answer); r && r.classList.add('glow'); $('cgfb').textContent = '✗ Look at the glowing one 💛'; cSpeak(q.countHint ? "Oops! Tap each one to count. Then pick the glowing one." : 'Oops! Look at the glowing one.'); }
    else { $('cgfb').textContent = '✗ Oops! Try again 💛'; cSpeak(q.countHint ? "Oops! Tap each one and count again." : "Oops! That's okay. Try again."); }
  }
});
async function endCGame() {
  cgOver = true; clearInterval(cgTick);
  $('cgplayarea').hidden = true; $('cgclock').textContent = "⏰ Time's up!"; $('cgtbar').style.width = '0%';
  $('cgend').hidden = false; $('cgscore').textContent = cgScore;
  const prev = await scoreRows('chloe', cgG.id), pb = bestRow(prev), best = pb ? pb.correct : 0;
  const oldLv = pb ? cLevel(cgG, pb.correct, pb.answered) : null, nowLv = cLevel(cgG, cgScore, cgAnswered);
  const topLv = !oldLv || nowLv.idx > oldLv.idx ? nowLv : oldLv, up = oldLv && nowLv.idx > oldLv.idx;
  const { data: ins } = await sb.from('session_scores').insert({ child_id: S.kids.chloe.id, skill_id: cgG.id, correct: cgScore, answered: cgAnswered, seconds: ROUND }).select('id').single();
  loadCBoard(ins && ins.id);
  $('cgnext').hidden = true;
  const cWait = (nowLv.idx === 3 ? 11.2 : [2.1, 2.8, 3.8][nowLv.idx] || 2);
  cTodayPlan().then(plan => { const nx = plan.find(p => !p.done), b = $('cgnext'); b.hidden = false;
    if (nx) { b.textContent = `▶ Next mission: ${nx.g.icon} ${nx.g.name}`; b.dataset.game = nx.g.id; b.dataset.say = `Next mission: ${nx.g.name}`; }
    else { b.textContent = '🎉 All missions done!'; b.dataset.game = ''; b.dataset.say = 'All missions done!';
      if (plan.some(p => p.g.id === cgG.id)) setTimeout(() => { if ($('cgame').classList.contains('on')) missionParty('chloe', plan.length); }, (cWait || 1) * 1000 + 4500); }
  }).catch(() => {});
  $('cglevel').innerHTML = `<div class="lvlend">${up ? '<div class="lvlup">⬆️ Level up!</div>' : ''}${S.cbadges[nowLv.name] ? emojiBadge(nowLv, true) : `<span class="lvlb huge" style="background:${nowLv.color}">${nowLv.icon} ${nowLv.name}</span>`}${topLv !== nowLv ? `<small class="bestlv">Your best level: ${topLv.icon} ${topLv.name}</small>` : ''}<small>${esc(nextText(nowLv))}</small></div>`;
  $('cgbest').textContent = cgScore > best ? (prev.length ? `New best! Before it was ${best} 🏆` : 'Your first score! 🏆') : `Your best is ${best}. Keep going!`;
  const wait = sfx('lvl' + nowLv.idx);
  setTimeout(() => cSpeak(`Time's up! You got ${cgScore} right! ${up ? `Level up! You are ${nowLv.name}!` : topLv !== nowLv ? `That's ${nowLv.name}. You can get back to ${topLv.name}!` : `You are ${nowLv.name}!`} ${cgScore > best && prev.length ? 'New best score!' : ''}`), wait * 1000 + 200);
  if (cgScore > 0) giveStar('chloe', `${cgG.name}: ${cgScore} right in 5 minutes`, cgScore > best ? 'improvement' : 'effort');
}
$('cgplay').onclick = () => $('cggo').click();

/* ---------- Vietnamese speaking ---------- */
const vp = [['🐱', 'Con mèo đang làm gì?', 'What is the cat doing?'], ['🐘', 'Con voi trông như thế nào?', 'What does the elephant look like?'], ['🍜', 'Con thích ăn gì?', 'What do you like to eat?'], ['🌧️', 'Hôm nay trời thế nào?', 'What is the weather like today?'], ['🐶', 'Con chó đang chơi với cái gì?', 'What is the dog playing with?'], ['🏠', 'Ở nhà con có những ai?', 'Who lives in your home?']];
let vi = 0, vconvo = {}, vmsgs = [];
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
function startViet() { vi = 0; vconvo = {}; vmsgs = []; drawV(); if (!Rec) $('vnote').textContent = 'This browser cannot listen. Try Chrome or Safari, or a grown-up can type Chloe\'s answer.'; }
function drawV() {
  const p = vp[vi]; $('vpic').textContent = p[0]; $('vq').textContent = p[1];
  const s = document.createElement('small'); s.textContent = p[2]; $('vq').append(s);
  $('vfb').textContent = ''; $('mic').classList.remove('on'); setTimeout(() => say(p[1], 'vi-VN'), 250);
}
$('vagain').onclick = () => say(vp[vi][1], 'vi-VN');
$('vnext').onclick = () => { vi = (vi + 1) % vp.length; drawV(); };
async function vAnswer(text) {
  $('vfb').textContent = '“' + text + '” …';
  vmsgs.push({ role: 'user', content: `(Câu hỏi: ${vp[vi][1]}) ${text}` });
  const reply = await askTutor('chloe', 'vietnamese', vmsgs, vconvo);
  vmsgs.push({ role: 'assistant', content: reply });
  $('vfb').textContent = reply; say(reply, 'vi-VN');
  recordAttempt('chloe', 'V.S1.01', null, { prompt: vp[vi][1] }, text, text.trim().split(/\s+/).length >= 3, 0, null);
}
$('mic').onclick = () => {
  if (!Rec) { $('vfb').textContent = 'Listening is not available in this browser.'; return; }
  const r = new Rec(); r.lang = 'vi-VN'; r.interimResults = false; r.maxAlternatives = 1;
  $('mic').classList.add('on'); $('vfb').textContent = 'Đang nghe… (listening)';
  r.onresult = e => { $('mic').classList.remove('on'); vAnswer(e.results[0][0].transcript); };
  r.onerror = () => { $('mic').classList.remove('on'); $('vfb').textContent = 'I didn\'t hear that. Tap the microphone and try again!'; };
  r.onend = () => $('mic').classList.remove('on');
  try { r.start(); } catch (e) { $('mic').classList.remove('on'); }
};

/* ---------- Family lab ---------- */
const fam = [['Family quiz night', 'Questions for both levels, Chloe answers with pictures'], ['Kitchen science', 'Baking soda volcano, with grown-up steps'], ['Weekly challenge', 'Build the tallest paper tower'], ['Culture corner', 'Tết: foods, words, stories'], ['Outdoor mission', 'Nature scavenger hunt'], ['Co-op game', 'Aden reads clues, Chloe finds the pictures']];
$('fgrid').innerHTML = fam.map(f => `<button class="fcard" data-soon="${f[0]}"><b>${f[0]}</b><span class="note">${f[1]}</span></button>`).join('');

/* ---------- Parent ---------- */
const pn = [['Overview', 'parent'], ['Scores', 'scores'], ['Tutor summaries', 'report'], ['Settings', 'settings']];
$('pnav').innerHTML = pn.map(p => `<button data-go="${p[1]}">${p[0]}</button>`).join('') + '<button data-go="home">Lock & exit</button>';
async function kidSummary(kid) {
  const child = S.kids[kid]; const week = new Date(); week.setDate(week.getDate() - 7);
  const [{ data: att }, { data: prog }, { data: rew }] = await Promise.all([
    sb.from('attempts').select('correct,hints_used,skill_id,created_at').eq('child_id', child.id).gte('created_at', week.toISOString()),
    sb.from('skill_progress').select('stage,skill_id,skills(name)').eq('child_id', child.id),
    sb.from('rewards').select('id').eq('child_id', child.id).gte('created_at', week.toISOString())]);
  const a = att || [], c = a.filter(x => x.correct).length;
  return `<section class="kid"><h2>${esc(child.first_name)}</h2>
    <p><span class="big">${a.length}</span> <span class="note">answers this week · ${a.length ? Math.round(c / a.length * 100) : 0}% correct · ${(rew || []).length} stars</span></p>
    <b>Skills</b><ul>${(prog || []).map(p => `<li>${esc(p.skills?.name || p.skill_id)} → ${STAGES[p.stage]}</li>`).join('') || '<li>No practice yet.</li>'}</ul>
    <p class="note">AI tutor: ${child.ai_enabled ? 'on' : 'off'}</p></section>`;
}
async function loadParent() { $('pkids').innerHTML = '<p class="note">Loading…</p>'; $('pkids').innerHTML = (await Promise.all(['aden', 'chloe'].filter(k => S.kids[k]).map(kidSummary))).join(''); }

async function loadReport() {
  const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const [{ data: usage }, { data: sums }] = await Promise.all([
    sb.from('ai_usage').select('cost_usd,child_id').gte('created_at', month.toISOString()),
    sb.from('tutor_summaries').select('child_id,summary_date,summary,flags').order('summary_date', { ascending: false }).limit(20)]);
  const total = (usage || []).reduce((t, u) => t + Number(u.cost_usd), 0);
  const per = k => (usage || []).filter(u => u.child_id === S.kids[k]?.id).reduce((t, u) => t + Number(u.cost_usd), 0);
  const cap = Number(S.family.monthly_ai_cap_usd);
  const cards = ['aden', 'chloe'].filter(k => S.kids[k]).map(k => {
    const mine = (sums || []).filter(s => s.child_id === S.kids[k].id);
    return `<section class="kid"><h2>${esc(S.kids[k].first_name)}</h2>
      <div class="row"><button class="btn" data-sum="${k}">Write today's summary</button></div>
      <div id="sum-${k}">${mine.map(s => `<h3 style="margin:14px 0 4px">${esc(s.summary_date)}</h3><p>${esc(s.summary)}</p>${(s.flags || []).map(f => `<div class="flag">Flagged: ${esc(f)}</div>`).join('')}`).join('') || '<p class="note">No summaries yet.</p>'}</div></section>`;
  });
  cards.push(`<section class="kid"><h2>AI cost this month</h2><p><span class="big">$${total.toFixed(2)}</span> <span class="note">of your $${cap.toFixed(0)} cap</span></p>
    <div class="bars">${['aden', 'chloe'].filter(k => S.kids[k]).map(k => `<div>${esc(S.kids[k].first_name)}<span><b style="width:${Math.min(100, per(k) / cap * 100)}%"></b></span>$${per(k).toFixed(2)}</div>`).join('')}</div></section>`);
  $('rgrid').innerHTML = cards.join('');
}
$('rgrid').addEventListener('click', async e => {
  const b = e.target.closest('[data-sum]'); if (!b) return;
  b.disabled = true; b.textContent = 'Writing…';
  const { data: { session } } = await sb.auth.getSession();
  const r = await fetch('/api/tutor', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
    body: JSON.stringify({ mode: 'summary', childId: S.kids[b.dataset.sum].id, date: today(), tzOffset: new Date().getTimezoneOffset() }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { b.disabled = false; b.textContent = 'Try again'; netNote(j.error || 'Could not write the summary.'); return; }
  loadReport();
});

const skillLevel = (id, c, a) => id.startsWith('C.') ? (cgameById(id) ? cLevel(cgameById(id), c, a) : null) : levelFor(byId[id], c, a);
async function loadScores() {
  $('scoregrid').innerHTML = '<p class="note">Loading…</p>';
  const parts = await Promise.all(['aden', 'chloe'].filter(k => S.kids[k]).map(async k => {
    const child = S.kids[k], nmK = esc(child.first_name);
    const { data } = await sb.from('session_scores').select('correct,answered,created_at,skill_id,skills(name,grade_level)').eq('child_id', child.id).order('created_at', { ascending: false }).limit(200);
    const rows = data || [];
    if (!rows.length) return `<section class="kid" style="grid-column:1/-1"><h2>${nmK}</h2><p class="note">No 5-minute rounds played yet.</p></section>`;
    const by = {};
    rows.forEach(r => { const id = r.skill_id; (by[id] ||= { id, name: r.skills?.name || id, grade: r.skills?.grade_level || '', n: 0, best: 0, bestAns: 0, last: null, first: null }); const b = by[id]; b.n++; if (r.correct > b.best || (r.correct === b.best && r.answered < b.bestAns)) { b.best = r.correct; b.bestAns = r.answered; } if (b.last === null) b.last = r.correct; b.first = r.correct; });
    const summary = `<section class="kid" style="grid-column:1/-1"><h2>${nmK} · best by skill</h2><table><thead><tr><th>Skill</th><th>Grade</th><th>Level</th><th>Rounds</th><th>Best</th><th>First → last</th></tr></thead><tbody>${Object.values(by).map(b => { const l = skillLevel(b.id, b.best, b.bestAns); return `<tr><td>${esc(b.name)}</td><td>${esc(b.grade)}</td><td>${l ? `${l.icon} ${l.name}` : ''}</td><td>${b.n}</td><td>${b.best}</td><td>${b.first} → ${b.last}</td></tr>`; }).join('')}</tbody></table></section>`;
    const all = `<section class="kid" style="grid-column:1/-1"><h2>${nmK} · every round</h2><table><thead><tr><th>When</th><th>Skill</th><th>Correct</th><th>Answered</th><th>Accuracy</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(fmtDate(r.created_at))}</td><td>${esc(r.skills?.name || r.skill_id)}</td><td>${r.correct}</td><td>${r.answered}</td><td>${r.answered ? Math.round(r.correct / r.answered * 100) : 0}%</td></tr>`).join('')}</tbody></table></section>`;
    return summary + all;
  }));
  $('scoregrid').innerHTML = parts.join('');
}
const tgtSkill = id => id.startsWith('C.') ? cgameById(id) : byId[id];
const tgtDefault = id => id.startsWith('C.') ? cgameById(id).target : targetFor(byId[id]);
const tgtRows = (list, gradeOf) => `<table class="tgt"><thead><tr><th>Activity</th><th>Genius target<br><small>correct in 5 min</small></th><th></th></tr></thead><tbody>${list.map(sk => {
  const def = tgtDefault(sk.id), cur = S.targets[sk.id];
  return `<tr><td>${esc(sk.name)}<br><small class="note">${esc(gradeOf(sk))} · default ${def}</small></td><td><input type="number" min="1" max="200" step="1" value="${cur || def}" data-tgt="${sk.id}" aria-label="Genius target for ${esc(sk.name)}"${cur ? ' class="changed"' : ''}></td><td>${cur ? `<button type="button" class="btn alt" data-reset="${sk.id}">Reset</button>` : ''}</td></tr>`;
}).join('')}</tbody></table>`;
function renderTargets() {
  const aden = CATEGORIES.map(c => { const list = courseOf(c.id); if (!list.length) return '';
    return `<details><summary><b>${esc(c.symbol)} ${esc(c.name)}</b> <small class="note">${list.length} ${list.length === 1 ? 'activity' : 'activities'}</small></summary>${tgtRows(list, sk => 'Grade ' + sk.grade)}</details>`; }).join('');
  const chloe = [...CTOPICS.map(t => [t, courseOfC(t.id)]), ...CETOPICS.map(t => [t, courseOfCE(t.id)])].map(([t, list]) => {
    return `<details><summary><b>${t.icon} ${esc(t.name)}</b> <small class="note">${list.length} games</small></summary>${tgtRows(list, g => g.grade === 'G1' ? 'Grade 1' : g.grade === 'K' ? 'Kindergarten' : 'Pre-K')}</details>`; }).join('');
  $('tgtbox').innerHTML = `${S.kids.aden ? `<h3>${esc(S.kids.aden.first_name)}</h3>${aden}` : ''}${S.kids.chloe ? `<h3 style="margin-top:16px">${esc(S.kids.chloe.first_name)}</h3>${chloe}` : ''}`;
}
async function saveTarget(id, v) {
  const sk = tgtSkill(id), def = tgtDefault(id);
  if (!(v >= 1 && v <= 200)) { netNote('Choose a target between 1 and 200.'); return; }
  if (v === def) { await sb.from('skill_targets').delete().eq('family_id', S.family.id).eq('skill_id', id); delete S.targets[id]; }
  else { const { error } = await sb.from('skill_targets').upsert({ family_id: S.family.id, skill_id: id, genius_target: v, updated_at: new Date().toISOString() }); if (error) { netNote('Could not save that target.'); return; } S.targets[id] = v; }
  renderTargets(); const open = document.querySelector(`[data-tgt="${id}"]`)?.closest('details'); if (open) open.open = true;
  $('tgtmsg').textContent = `Saved: ${sk.name} → Genius at ${v}, Master at ${Math.ceil(v * 0.7)}, Challenger at ${Math.ceil(v * 0.4)}.`;
}
$('tgtbox').addEventListener('change', e => { const id = e.target.dataset.tgt; if (id) saveTarget(id, Number(e.target.value)); });
$('voicesel').onchange = e => { store.set(VOICE_KEY, e.target.value); say("Hi Chloe! Let's do math together. 3 plus 2 is 5!"); };
$('voicerate').oninput = e => store.set(RATE_KEY, e.target.value);
$('sfxon').onchange = e => { store.set(SFX_KEY, e.target.checked ? 'on' : 'off'); if (e.target.checked) sfx('yes'); };
$('sfxtry').onclick = () => { sfx('yes'); setTimeout(() => sfx('no'), 800); };
document.querySelectorAll('[data-lvlsfx]').forEach(b => b.onclick = () => sfx('lvl' + b.dataset.lvlsfx));
$('nvon').onchange = e => { store.set(NV_KEY, e.target.checked ? 'on' : 'off'); nvDown = false; };
$('nvtest').onclick = () => { nvDown = false; say("Hi Chloe! Tap the letter B. Great job!", null, true); setTimeout(nvMeter, 3000); };
async function nvMeter() {
  const el = document.getElementById('nvuse'); if (!el) return;
  try { const { data: { session } } = await sb.auth.getSession();
    const r = await fetch('/api/tts?usage=1', { headers: { Authorization: 'Bearer ' + session.access_token } }); const j = await r.json();
    el.textContent = !j.enabled ? 'Not connected yet: the ElevenLabs key still needs to be added in Vercel.'
      : `This month: ${j.chars.toLocaleString()} of ${j.cap.toLocaleString()} letters used (${j.clips} new sentences).`;
  } catch (e) { el.textContent = ''; }
}
/* ---------- stay up to date (the Home Screen app has no refresh button) ---------- */
// Checks whether a newer version of the site is out (when the app is opened again and every 10 minutes).
// Reloads by itself, but never in the middle of an activity: then it waits until they're back on a menu page.
let siteVer = null, updateReady = false;
const busyNow = () => ['lesson', 'cgame'].some(v => document.getElementById(v)?.classList.contains('on'));
async function checkUpdate() {
  try {
    const r = await fetch('/app.js', { method: 'HEAD', cache: 'no-store' }), v = r.headers.get('etag') || r.headers.get('last-modified');
    if (!v) return; if (siteVer === null) { siteVer = v; return; }
    if (v !== siteVer) { updateReady = true; if (!busyNow()) location.reload(); }
  } catch (e) { /* offline */ }
}
checkUpdate(); setInterval(checkUpdate, 10 * 60 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
addEventListener('hashchange', () => { if (updateReady && !busyNow()) location.reload(); });
$('reloadapp').onclick = () => location.reload();
$('micon').onchange = e => store.set(MIC_KEY, e.target.checked ? 'on' : 'off');
$('voiceon').onchange = e => { store.set(VOICE_ON_KEY, e.target.checked ? 'on' : 'off'); if (!e.target.checked) { stopNat(); try { speechSynthesis.cancel(); } catch (er) {} } else say("Hi Chloe! Let's do math together."); };
$('voicetry').onclick = () => { const was = store.get(VOICE_ON_KEY); store.set(VOICE_ON_KEY, 'on'); say("Hi Chloe! Let's do math together. 3 plus 2 is 5!"); store.set(VOICE_ON_KEY, was || 'off'); };
$('tgtbox').addEventListener('click', e => { const id = e.target.dataset.reset; if (id) saveTarget(id, tgtDefault(id)); });
async function loadSettings() {
  renderTargets(); fillVoices(); $('tgtmsg').textContent = '';
  $('capin').value = Number(S.family.monthly_ai_cap_usd);
  $('acctmail').textContent = 'Signed in as ' + (S.session.user.email || '');
  $('kidset').innerHTML = '<h2>AI tutor</h2>' + ['aden', 'chloe'].filter(k => S.kids[k]).map(k => `<label style="display:flex;gap:10px;align-items:center;margin:10px 0"><input type="checkbox" data-ai="${k}" ${S.kids[k].ai_enabled ? 'checked' : ''} style="width:22px;height:22px"> ${esc(S.kids[k].first_name)}'s tutor is on</label>`).join('');
  $('pinwho').innerHTML = '<option value="parent">Parent (4 digits)</option>';
}
$('kidset').addEventListener('change', async e => {
  const k = e.target.dataset.ai; if (!k) return;
  const { error } = await sb.from('children').update({ ai_enabled: e.target.checked }).eq('id', S.kids[k].id);
  if (!error) S.kids[k].ai_enabled = e.target.checked; else e.target.checked = !e.target.checked;
});
$('capform').addEventListener('submit', async e => {
  e.preventDefault(); const v = Number($('capin').value);
  if (!(v >= 1 && v <= 100)) { $('caperr').textContent = 'Choose between $1 and $100.'; return; }
  const { error } = await sb.from('families').update({ monthly_ai_cap_usd: v }).eq('id', S.family.id);
  $('caperr').textContent = error ? 'Could not save.' : 'Saved.'; if (!error) S.family.monthly_ai_cap_usd = v;
});
$('pinform').addEventListener('submit', async e => {
  e.preventDefault(); const who = $('pinwho').value, v = $('pinnew').value.trim();
  const need = who === 'parent' ? 4 : 3;
  if (!new RegExp(`^\\d{${need}}$`).test(v)) { $('pinerr').textContent = `Use exactly ${need} digits.`; return; }
  let error;
  if (who === 'parent') { const h = await sha(S.family.id + ':parent:' + v); ({ error } = await sb.from('families').update({ parent_pin_hash: h }).eq('id', S.family.id)); if (!error) S.family.parent_pin_hash = h; }
  else { const h = await sha(S.family.id + ':kid:' + v); ({ error } = await sb.from('children').update({ pin_hash: h }).eq('id', S.kids[who].id)); if (!error) S.kids[who].pin_hash = h; }
  $('pinerr').textContent = error ? 'Could not save.' : 'Saved.'; $('pinnew').value = '';
});

/* ---------- boot ---------- */
async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  S.session = session;
  if (session) await loadFamily();
  show(location.hash.slice(1) || 'home');
}
sb.auth.onAuthStateChange(async (evt, session) => {
  const had = !!S.session; S.session = session;
  if (session && !had) { await loadFamily(); show(location.hash.slice(1) || 'home'); }
  if (!session && had) { S.family = null; S.kids = {}; show('login'); }
});
addEventListener('hashchange', () => show(location.hash.slice(1)));
boot();
