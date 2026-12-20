// Altron "My voices": the user records or uploads a short clip once; every device of the same account then speaks in that voice.
// Runs in the browser (VocoLoco engine, WebGPU): no server, no daily limit. The recording itself is never stored or sent,
// only the voice pattern, in assistant_sessions/{uid} (readable by that user alone).
import { prepareReference, defaultSelection } from './audio-postprocess.js?v=3';

const BASE = 'https://huggingface.co/Gigsu/vocoloco-onnx/resolve/main', SR = 24000, MAX_S = 12, MIN_S = 3;
const PHONE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const DEVKEY = 'altron_voice_here'; // this device has agreed to the download
export const READ = 'Assalam-o-Alaikum. Aaj ka kaam time par mukammal karna hai, aur quality par koi samjhota nahi hoga. Shukriya.';
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

let env = null, store = { voices: {}, on: '' }, loaded = null;
const doc = () => env.doc();
export function setup(e) { env = e; loaded ??= doc().get().then((d) => { const v = (d.exists && d.data()) || {}; store = { voices: v.voices || {}, on: v.voiceOn || '' }; }).catch(() => { loaded = null; }); return loaded; }
export const list = () => Object.entries(store.voices).filter(([, v]) => v && v.t).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.at - a.at);
export const current = () => (store.voices[store.on]?.t ? { id: store.on, ...store.voices[store.on] } : null);
export const here = () => ls.get(DEVKEY) === '1';
const save = (o) => doc().set(o, { merge: true });
export async function use(id) { store.on = id; await save({ voiceOn: id }); }
export async function remove(id) { store.voices[id] = null; if (store.on === id) store.on = ''; await save({ voices: { [id]: null }, voiceOn: store.on }); }

let can = null;
export function supported() { return can ??= (async () => { try { const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); return !!a?.features.has('shader-f16'); } catch { return false; } })(); }

// ---- engine: one worker, one job at a time
let W = null, ready = null, wait = new Map(), seq = 0, chain = Promise.resolve(), onState = () => {};
const state = (t, f) => onState(t, f);
function stopEngine(why) { W?.terminate(); W = null; ready = null; for (const p of wait.values()) p.no(new Error(why || 'stopped')); wait.clear(); }
function engine() {
  return ready ??= new Promise((ok, no) => {
    const w = W = new Worker(new URL('./workers/tts-worker.js?v=1', import.meta.url), { type: 'module' });
    const bad = (m) => { if (W === w) stopEngine(m); no(new Error(m)); };
    w.onerror = (e) => bad(e.message || 'The voice engine could not start');
    w.onmessage = ({ data: m }) => {
      if (m.type === 'ready') { if (m.backend !== 'engine') return bad('This device cannot run the voice engine'); navigator.storage?.persist?.().catch(() => {}); state(''); ok(w); }
      else if (m.type === 'memory-check' && m.state === 'start') w.postMessage({ type: 'memory-check-go' });
      else if (m.type === 'memory-check' && !m.ok) bad('Not enough free memory on this device. Close other apps and try again.');
      else if (m.type === 'progress') { if (/loading|encoder-download/.test(m.stage)) state(m.detail, m.totalBytes ? m.loadedBytes / m.totalBytes : undefined); }
      else if (m.type === 'audio' || m.type === 'cancelled') { const p = wait.get(m.jobId); wait.delete(m.jobId); if (p) m.type === 'audio' ? p.ok(m) : p.no(new Error('cancelled')); }
      else if (m.type === 'encoded' || m.type === 'encode-error') { const p = wait.get(m.requestId); wait.delete(m.requestId); if (p) m.type === 'encoded' ? p.ok(m) : p.no(new Error(m.message)); }
      else if (m.type === 'error') { const p = m.jobId && wait.get(m.jobId); if (p) { wait.delete(m.jobId); p.no(new Error(m.message.split('\n')[0])); if (m.code === 'gpu-lost') stopEngine(m.message); } else bad(m.message); }
    };
    w.postMessage({ type: 'init', modelBaseUrl: BASE, confirmDownload: false, lowMemory: PHONE, probeBytes: PHONE && !here() ? 1280 * 1048576 : 0 });
  });
}
const job = (w, id, msg, tr) => new Promise((ok, no) => { wait.set(id, { ok, no }); w.postMessage(msg, tr || []); });
const queue = (f) => { const p = chain.then(f); chain = p.catch(() => {}); return p; };

const b64 = (tok) => { const u = new Uint8Array(new Int16Array(tok).buffer); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const unb64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int32Array(new Int16Array(u.buffer)); };
function wav(pcm, sr) {
  const v = new DataView(new ArrayBuffer(44 + pcm.length * 2)), t = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  t(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true);
  return new Blob([v], { type: 'audio/wav' });
}

const kept = new Map(); // last sentences, so a repeat is instant
async function say(voice, text) {
  const key = voice.id + '|' + text; if (kept.has(key)) return kept.get(key);
  return queue(async () => {
    const w = await engine(), id = 's' + (++seq);
    const r = await job(w, id, { type: 'synthesize', jobId: id, text, lang: null, numStep: 16, refText: voice.text, refTokens: unb64(voice.t), normalize: true, denoise: false });
    const b = wav(r.pcm, r.sampleRate); kept.set(key, b); if (kept.size > 30) kept.delete(kept.keys().next().value); return b;
  });
}
// used by Altron: → wav Blob, or an error (Altron then uses its usual voice)
export async function speakText(text) {
  const v = current(); if (!v || !here()) throw new Error('off'); if (!await supported()) throw new Error('not supported');
  if (!ready) { engine().catch(() => {}); throw new Error('loading'); } // the first answer after opening is not held up
  return say(v, text);
}
export function warm() { if (current() && here()) supported().then((s) => { if (s) engine().catch(() => {}); }); }

async function encode(pcm) {
  if (!PHONE) { const w = await engine(), id = 'e' + (++seq); return job(w, id, { type: 'encode-reference', requestId: id, refAudio: pcm }, [pcm.buffer]); }
  stopEngine(); // phones hold one big model at a time
  const w = new Worker(new URL('./workers/encoder-worker.js?v=2', import.meta.url), { type: 'module' });
  try { return await new Promise((ok, no) => { w.onerror = (e) => no(new Error(e.message || 'could not start')); w.onmessage = ({ data: m }) => { if (m.type === 'progress') state(m.detail, m.totalBytes ? m.loadedBytes / m.totalBytes : undefined); else if (m.type === 'encoded') ok(m); else no(new Error(m.message)); }; w.postMessage({ type: 'encode', id: 1, pcm, base: BASE }, [pcm.buffer]); }); } finally { w.terminate(); }
}
async function decode(blob) {
  const C = window.AudioContext || window.webkitAudioContext, c = new C(); let b; try { b = await c.decodeAudioData(await blob.arrayBuffer()); } finally { c.close(); }
  const n = Math.round(Math.min(b.duration, 300) * SR), o = new OfflineAudioContext(1, Math.max(1, n), SR), s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start(); return (await o.startRendering()).getChannelData(0);
}

// ---- the screen, inside Altron's Settings
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const CSS = '.avB{border:0;border-radius:18px;min-height:40px;padding:0 16px;font:700 13px Manrope,sans-serif;cursor:pointer;background:var(--acc,#3D6B22);color:#fff}.avB.g{background:transparent;color:inherit;border:1px solid currentColor}.avB:disabled{opacity:.5}.avR{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}.avI{width:100%;box-sizing:border-box;min-height:42px;border-radius:12px;border:1px solid var(--line,#9aa);background:transparent;color:inherit;padding:8px 12px;font-size:16px;font-family:inherit;margin-top:8px}.avQ{font-size:16px;line-height:1.5;border-left:4px solid var(--acc,#3D6B22);padding:4px 12px;margin:10px 0}.avBar{height:8px;border-radius:4px;background:rgba(128,128,128,.3);overflow:hidden;margin-top:8px}.avBar i{display:block;height:100%;background:#4fb06c;width:0}.avE{color:#c0392b;font-weight:700}';
export async function mount(el) {
  if (!document.getElementById('avCss')) { const s = document.createElement('style'); s.id = 'avCss'; s.textContent = CSS; document.head.appendChild(s); }
  await setup(env); const ok = await supported(); if (!el.isConnected) return; let player = null, busy = false, rec = null;
  const play = (b) => { player?.pause(); player = new Audio(URL.createObjectURL(b)); return player.play().catch(() => {}); };
  const bar = (t, f) => { const x = el.querySelector('[data-st]'); if (x) x.innerHTML = t ? esc(t) + (f != null ? '<div class="avBar"><i style="width:' + Math.round(f * 100) + '%"></i></div>' : '') : ''; };
  const err = (m) => { const x = el.querySelector('[data-st]'); if (x) x.innerHTML = '<span class="avE">' + esc(m) + '</span>'; };
  const work = async (f) => { if (busy) return; busy = true; onState = bar; el.querySelectorAll('button').forEach((b) => { b.disabled = true; }); try { await f(); } catch (e) { err(e.message || 'Something went wrong'); } finally { busy = false; onState = () => {}; el.querySelectorAll('button').forEach((b) => { b.disabled = false; }); } };
  const home = () => {
    const L = list(), on = store.on;
    el.innerHTML = (ok ? '' : '<p class="avE">This browser cannot make voices. Use Chrome or Edge on a PC with a graphics chip, or a newer phone.</p>') +
      '<div class="jvVoiceRow"><label style="flex:1"><input type="radio" name="av"' + (current() ? '' : ' checked') + ' data-use=""> Altron\'s usual voice</label></div>' +
      L.map((v) => '<div class="jvVoiceRow"><label style="flex:1;min-width:0;overflow-wrap:anywhere"><input type="radio" name="av" data-use="' + v.id + '"' + (on === v.id ? ' checked' : '') + '> ' + esc(v.name) + '</label><button data-try="' + v.id + '">▶ Listen</button><button data-del="' + v.id + '">Remove</button></div>').join('') +
      (current() && !here() && ok ? '<div class="avR"><button class="avB" data-get>Use it on this device too (one download, about 1.2 GB)</button></div>' : '') +
      '<div class="avR"><button class="avB" data-new' + (ok ? '' : ' disabled') + '>＋ New voice</button></div><div data-st style="margin-top:8px"></div>';
    const get = () => work(async () => { bar('Getting the voice ready…'); await engine(); ls.set(DEVKEY, '1'); home(); });
    el.querySelectorAll('[data-use]').forEach((r) => { r.onchange = () => use(r.dataset.use).then(() => { home(); if (current() && here()) warm(); }).catch(() => err('Could not save. Check the internet.')); });
    el.querySelectorAll('[data-try]').forEach((b) => { b.onclick = () => work(async () => { bar('Getting the voice ready…'); const v = { id: b.dataset.try, ...store.voices[b.dataset.try] }; await engine(); ls.set(DEVKEY, '1'); bar('Speaking…'); const w = await say(v, 'Assalam-o-Alaikum. Main Altron hoon, aur yeh meri nayi awaaz hai.'); bar(''); play(w); }); });
    el.querySelectorAll('[data-del]').forEach((b) => { b.onclick = () => { if (b.textContent !== 'Sure?') { b.textContent = 'Sure?'; return; } remove(b.dataset.del).then(home).catch(() => err('Could not remove. Check the internet.')); }; });
    el.querySelector('[data-new]').onclick = make; const g = el.querySelector('[data-get]'); if (g) g.onclick = get;
  };
  const make = () => {
    let clip = null;
    el.innerHTML = '<b>New voice</b><input class="avI" data-name maxlength="40" placeholder="Name, for example: My voice"><div class="avR"><button class="avB" data-rec>🎙 Record</button><label class="avB g" style="display:inline-flex;align-items:center">Choose a file<input type="file" accept="audio/*,video/mp4,.opus,.ogg,.oga,.m4a,.mp3,.wav,.aac,.amr" data-file style="position:absolute;opacity:0;width:1px;height:1px"></label></div><div data-step></div><div data-st style="margin-top:8px"></div><div class="avR"><button class="avB g" data-back>Back</button></div>';
    const step = el.querySelector('[data-step]'), q = (s) => el.querySelector(s);
    const got = (pcm, text) => {
      const cut = (from) => { const x = pcm.subarray(from), sel = defaultSelection(x, SR, { minS: MIN_S, maxS: MAX_S }); return x.slice(sel.start, sel.end); };
      clip = cut(0); if (clip.length < MIN_S * SR) { clip = null; return err('Too short. 5 to 12 seconds of clear speech is best.'); }
      const total = pcm.length / SR, long = total > MAX_S + 1, label = () => '▶ Hear the clip (' + Math.round(clip.length / SR) + ' s)'; bar('');
      step.innerHTML = (long ? '<label style="display:block;margin-top:10px">Long recording: slide to the clearest part, starting at <b data-at>0:00</b><input type="range" data-from min="0" max="' + Math.floor(total - MIN_S - 1) + '" value="0" step="1" style="width:100%"></label>' : '') + '<div class="avR"><button class="avB g" data-play>' + label() + '</button></div><label style="display:block;margin-top:10px">Words spoken in this clip, exactly<textarea class="avI" rows="3" data-words>' + esc(text) + '</textarea></label><label style="display:flex;gap:8px;margin-top:10px"><input type="checkbox" data-ok> This is my own voice, or I have permission to use it</label><div class="avR"><button class="avB" data-make>Make the voice</button></div>';
      q('[data-play]').onclick = () => play(wav(clip, SR));
      if (long) q('[data-from]').oninput = (e) => { const f = +e.target.value, c = cut(f * SR); q('[data-at]').textContent = Math.floor(f / 60) + ':' + String(f % 60).padStart(2, '0'); if (c.length < MIN_S * SR) { err('No clear speech here, slide to another part.'); return; } bar(''); clip = c; player?.pause(); q('[data-play]').textContent = label(); };
      q('[data-make]').onclick = () => {
        const name = q('[data-name]').value.trim(), words = q('[data-words]').value.replace(/\s+/g, ' ').trim();
        if (!name) return err('Give the voice a name.'); if (words.split(' ').length < 3) return err('Write the words spoken in the clip.'); if (!q('[data-ok]').checked) return err('Tick the box about permission.');
        work(async () => {
          bar('Making the voice. The first time downloads about 1.9 GB, keep this page open…');
          const r = await encode(prepareReference(clip, SR)); if (r.numCodebooks !== 8) throw new Error('The voice could not be read');
          const id = 'v' + Date.now().toString(36), v = { name, text: words, t: b64(r.tokens), at: Date.now() };
          await save({ voices: { [id]: v }, voiceOn: id }); store.voices[id] = v; store.on = id;
          bar('Speaking…'); const w = await say({ id, ...v }, 'Assalam-o-Alaikum. Main Altron hoon, aur yeh meri nayi awaaz hai.'); ls.set(DEVKEY, '1'); home(); play(w);
        });
      };
    };
    const load = (b, text) => decode(b).then((p) => got(p, text)).catch(() => err('This file could not be read. Try another voice note, or an MP3 or WAV.'));
    q('[data-file]').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) { bar('Reading…'); load(f, ''); } };
    const drop = () => { if (rec) { const r = rec; rec = null; r.quiet = true; try { r.m.stop(); } catch { /* already stopped */ } r.s.getTracks().forEach((t) => t.stop()); } };
    q('[data-back]').onclick = () => { drop(); player?.pause(); home(); };
    q('[data-rec]').onclick = async () => {
      if (rec) { rec.m.stop(); return; }
      let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); } catch { return err('Allow the microphone first.'); }
      if (!el.isConnected) return s.getTracks().forEach((t) => t.stop());
      const m = new MediaRecorder(s), parts = [], me = rec = { m, s }; clip = null; bar(''); step.innerHTML = '<div>Read this aloud, calmly:</div><div class="avQ">' + esc(READ) + '</div>';
      m.ondataavailable = (e) => parts.push(e.data); m.onstop = () => { s.getTracks().forEach((t) => t.stop()); if (me.quiet) return; rec = null; const b = q('[data-rec]'); if (b) b.textContent = '🎙 Record again'; load(new Blob(parts, { type: m.mimeType }), READ); };
      m.start(); q('[data-rec]').textContent = '■ Stop'; setTimeout(() => { if (rec === me) m.stop(); }, 20000);
    };
  };
  home();
}
