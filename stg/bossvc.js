// YQI · Altron boss voice made on this device (no daily limit).
// Normal Urdu speech -> ContentVec features + pitch -> trained RVC voice (ONNX, run in the browser).
// Voice files come only from /api/voice for signed-in users and are kept in this browser's cache.
(function () {
  if (window.yqBossVc) return;
  var ORT = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/", CK = "yqi-boss-v1", LOAD = null;
  function script(u) { return new Promise(function (ok, no) { if (window.ort) return ok(); var s = document.createElement("script"); s.src = u; s.onload = ok; s.onerror = function () { no(new Error("ort")); }; document.head.appendChild(s); }); }
  function net(name) {
    return firebase.auth().currentUser.getIdToken().then(function (tk) {
      return fetch("/api/voice", { method: "POST", headers: { authorization: "Bearer " + tk, "content-type": "application/json" }, body: JSON.stringify({ model: name }) });
    }).then(function (r) { if (!r.ok) throw new Error("model " + r.status); return r.arrayBuffer(); });
  }
  function file(name) {
    if (!window.caches) return net(name);
    var key = "/__boss/" + name;
    return caches.open(CK).then(function (c) {
      return c.match(key).then(function (h) {
        if (h) return h.arrayBuffer();
        return net(name).then(function (b) { return c.put(key, new Response(b.slice(0))).then(function () { return b; }, function () { return b; }); });
      });
    }, function () { return net(name); });
  }
  function load() {
    if (LOAD) return LOAD;
    LOAD = script(ORT + "ort.min.js").then(function () {
      ort.env.wasm.wasmPaths = ORT;
      ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;
      return Promise.all([file("meta"), file("hubert"), file("rvc")]);
    }).then(function (a) {
      var meta = JSON.parse(new TextDecoder().decode(a[0])), o = { executionProviders: ["wasm"], graphOptimizationLevel: "all" };
      return ort.InferenceSession.create(new Uint8Array(a[1]), o).then(function (hb) {
        return ort.InferenceSession.create(new Uint8Array(a[2]), o).then(function (rv) { return { meta: meta, hb: hb, rv: rv }; });
      });
    });
    LOAD.catch(function () { LOAD = null; });
    return LOAD;
  }
  function to16k(x, rate) {
    if (rate === 16000) return Promise.resolve(x);
    var n = Math.ceil(x.length * 16000 / rate), C = window.OfflineAudioContext || window.webkitOfflineAudioContext, ctx = new C(1, n, 16000);
    var b = ctx.createBuffer(1, x.length, rate); b.getChannelData(0).set(x);
    var s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start();
    return ctx.startRendering().then(function (r) { return r.getChannelData(0).slice(0); });
  }
  // YIN pitch, one value per 10 ms (hop 160 at 16 kHz), 0 = unvoiced
  function yin(x) {
    var H = 160, W = 512, tmin = 14, tmax = 320, n = Math.floor(x.length / H), f = new Float32Array(n), d = new Float32Array(tmax + 2), i, k, t;
    for (i = 0; i < n; i++) {
      var s = Math.max(0, i * H - (W >> 1));
      if (s + W + tmax + 1 > x.length) continue;
      var e = 0; for (k = 0; k < W; k++) e += x[s + k] * x[s + k];
      if (e / W < 2e-5) continue;
      var run = 0, best = -1; d[0] = 1;
      for (t = 1; t <= tmax + 1; t++) { var sum = 0; for (k = 0; k < W; k++) { var q = x[s + k] - x[s + k + t]; sum += q * q; } run += sum; d[t] = run ? sum * t / run : 1; }
      for (t = tmin; t <= tmax; t++) if (d[t] < 0.15) { while (t < tmax && d[t + 1] < d[t]) t++; best = t; break; }
      if (best < 0) continue;
      var a0 = d[best - 1], b0 = d[best], c0 = d[best + 1], den = a0 - 2 * b0 + c0;
      f[i] = 16000 / (best + (den ? 0.5 * (a0 - c0) / den : 0));
    }
    var g = f.slice(0); // 3-point median against single-frame jumps
    for (i = 1; i < n - 1; i++) if (f[i - 1] && f[i] && f[i + 1]) { var m = [f[i - 1], f[i], f[i + 1]].sort(function (p, q) { return p - q; }); g[i] = m[1]; }
    return g;
  }
  function median(f) { var v = []; for (var i = 0; i < f.length; i++) if (f[i] > 0) v.push(f[i]); if (!v.length) return 0; v.sort(function (a, b) { return a - b; }); return v[v.length >> 1]; }
  function wav(y, rate) {
    var n = y.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), w = function (o, s) { for (var k = 0; k < s.length; k++) v.setUint8(o + k, s.charCodeAt(k)); }, pk = 0, i;
    for (i = 0; i < n; i++) pk = Math.max(pk, Math.abs(y[i]));
    var g = pk > 0.98 ? 0.98 / pk : 1;
    w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
    for (i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, Math.round(y[i] * g * 32767))), true);
    return new Blob([buf], { type: "audio/wav" });
  }
  // b64: 16-bit mono PCM (as the Gemini voice returns it); rate: its sample rate. Resolves to a WAV Blob in the boss's voice.
  window.yqBossVc = function (b64, rate) {
    return load().then(function (M) {
      var bin = atob(b64), u8 = new Uint8Array(bin.length), i; for (i = 0; i < u8.length; i++) u8[i] = bin.charCodeAt(i);
      var pcm = new Int16Array(u8.buffer, 0, u8.length >> 1), x0 = new Float32Array(pcm.length); for (i = 0; i < pcm.length; i++) x0[i] = pcm[i] / 32768;
      return to16k(x0, rate).then(function (x) {
        var t0 = performance.now();
        return M.hb.run({ source: new ort.Tensor("float32", x, [1, x.length]) }).then(function (o) {
          var fe = o[Object.keys(o)[0]], F = fe.dims[1], D = fe.dims[2], f0 = yin(x), p = Math.min(2 * F, f0.length), j;
          var ph = new Float32Array(p * D); for (j = 0; j < p; j++) ph.set(fe.data.subarray((j >> 1) * D, ((j >> 1) + 1) * D), j * D);
          var med = median(f0), sh = med ? Math.max(-12, Math.min(12, 12 * Math.log2((M.meta.boss_f0 || 120) / med))) : 0, mul = Math.pow(2, sh / 12);
          var lo = 1127 * Math.log(1 + 50 / 700), hi = 1127 * Math.log(1 + 1100 / 700), pf = new Float32Array(p), pi = new BigInt64Array(p);
          for (j = 0; j < p; j++) { var f = f0[j] * mul, m = 1127 * Math.log(1 + f / 700); if (m > 0) m = (m - lo) * 254 / (hi - lo) + 1; m = Math.max(1, Math.min(255, m)); pf[j] = f; pi[j] = BigInt(Math.round(m)); }
          return M.rv.run({
            phone: new ort.Tensor("float32", ph, [1, p, D]), phone_lengths: new ort.Tensor("int64", BigInt64Array.from([BigInt(p)]), [1]),
            pitch: new ort.Tensor("int64", pi, [1, p]), nsff0: new ort.Tensor("float32", pf, [1, p]),
            sid: new ort.Tensor("int64", BigInt64Array.from([0n]), [1]), rate: new ort.Tensor("float32", Float32Array.from([1]), [1])
          }).then(function (r) {
            var y = r[Object.keys(r)[0]].data; window.__bossVcMs = Math.round(performance.now() - t0);
            return wav(y, M.meta.sr || 40000);
          });
        });
      });
    });
  };
  window.yqBossVcLoad = load;
})();
