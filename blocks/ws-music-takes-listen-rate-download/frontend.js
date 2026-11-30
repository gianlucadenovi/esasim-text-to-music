// ── EsaSim block ──────────────────────────────────────────────────────
// Music takes · listen, rate, download (ws-music-takes-listen-rate-download) · version 2 · view, JavaScript: function render(ctx)
// A track list of music takes: one row each with play, a waveform with a moving playback cursor (click or drag to seek), 1–5 stars and MP3/WAV downloads; zip of all or best-rated takes, ratings CSV and
// Workspace: Gianluca De Novi's workspace · Author: Gianluca De Novi
// Saved: 2026-11-30
//
// Inputs   ctx.input("id") gives { files, stream }; ctx.rows("id"), ctx.json("id"), ctx.text("id")
//   music       Files (wav, flac, ogg)    Music (WAV) · several
//   mp3         Files (mp3)               MP3 copies · several · optional
//   table       Table (csv)               Takes table · several · optional · music.csv: model, seed, length, prompt of each take
//   live        Stream                    Live takes · several · optional · The Text to music block's live telemetry: each take, whole, as soon as it is made (channel music_clip)
// Settings ctx.params.key
//   autoplay    bool      Play the first take by itself = false
//   volume      number    Volume (%) = 80
// EsaSim rewrites these lines from the block's definition each time it is saved: change the definition, not them.
// ── end of EsaSim block header ────────────────────────────────────────

/* Music takes as a track list: one row per take with play, a waveform with a moving playback cursor (click or drag to
 * seek), the time, 1-5 stars and WAV / MP3 downloads. Takes arrive live (channel music_clip, while the next one is
 * composed) and then as the run's files. Ratings are kept with the view across runs: the leaderboard compares models
 * over everything you rated, and the best takes can be downloaded as one zip. */
function render(ctx) {
  var el = ctx.el, p = ctx.params;
  var STAR = '★', PLAY = '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
    PAUSE = '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>',
    DL = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
  var FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  el.innerHTML = '<style>'
    + '.tk{display:flex;flex-direction:column;height:100%;min-height:0;font:13px/1.4 ' + FONT + ';color:#1d1640;background:#fbf9ff;border-radius:14px;overflow:hidden}.tk *{box-sizing:border-box}'
    + '.tk-head{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 14px;color:#fff;'
    + 'background:radial-gradient(70% 140% at 100% 100%,#f8747d 0%,rgba(248,116,125,0) 70%),linear-gradient(120deg,#3a24b8 0%,#7a52c6 55%,#c58ad0 100%)}'
    + '.tk-title{font-weight:800;font-size:15px;letter-spacing:-.01em}.tk-sum{font-size:12px;opacity:.9;margin-right:auto}'
    + '.tk-head select{padding:5px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.18);color:#fff;font:12px ' + FONT + '}'
    + '.tk-head select option{color:#1d1640}'
    + '.tk-hb{border:1px solid rgba(255,255,255,.6);background:rgba(255,255,255,.18);color:#fff;border-radius:999px;padding:5px 12px;font:600 12px ' + FONT + ';cursor:pointer;display:inline-flex;gap:5px;align-items:center}'
    + '.tk-hb:hover{background:rgba(255,255,255,.32)}.tk-hb:disabled{opacity:.45;cursor:default}.tk-hb.solid{background:#fff;color:#3a24b8;border-color:#fff}'
    + '.tk-list{flex:1;overflow:auto;padding:8px 10px;display:flex;flex-direction:column;gap:6px}'
    + '.tk-row{display:grid;grid-template-columns:44px minmax(120px,190px) 1fr auto auto;gap:12px;align-items:center;padding:8px 12px;border-radius:12px;background:#fff;'
    + 'border:1px solid #ece4f8;box-shadow:0 1px 3px rgba(60,20,110,.06);outline:none;transition:border-color .15s,box-shadow .15s}'
    + '.tk-row:focus-visible,.tk-row.cur{border-color:#a98be6;box-shadow:0 4px 16px rgba(91,60,224,.14)}.tk-row.top{border-color:#f3c14b}'
    + '.tk-play{width:40px;height:40px;border-radius:50%;border:0;color:#fff;cursor:pointer;display:grid;place-items:center;padding:0;'
    + 'background:linear-gradient(135deg,#5b3ce0,#e0567a);box-shadow:0 3px 10px rgba(91,60,224,.3)}.tk-play:disabled{opacity:.35;cursor:default;box-shadow:none}'
    + '.tk-info{min-width:0}.tk-info b{display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.tk-info span{display:block;font-size:11.5px;color:#6a5a8c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.tk-wave{position:relative;height:52px;min-width:120px;cursor:pointer;border-radius:8px;background:#f6f1fd;overflow:hidden}'
    + '.tk-wave canvas{position:absolute;inset:0;width:100%;height:100%}'
    + '.tk-wave .wait{position:absolute;inset:0;display:grid;place-items:center;font-size:11px;color:#8a7bab}'
    + '.tk-wave .tip{position:absolute;top:2px;transform:translateX(-50%);font-size:10.5px;padding:1px 5px;border-radius:5px;background:#2a1b5c;color:#fff;pointer-events:none;display:none;white-space:nowrap}'
    + '.tk-side{display:flex;flex-direction:column;align-items:flex-end;gap:3px}'
    + '.tk-time{font-size:11.5px;color:#4d3f70;font-variant-numeric:tabular-nums;white-space:nowrap}'
    + '.tk-stars{display:flex}.tk-stars button{border:0;background:transparent;font-size:17px;line-height:1;padding:0 1px;cursor:pointer;color:#d9cdea}'
    + '.tk-stars button.on{color:#f0a500}.tk-stars button:hover{transform:scale(1.18)}'
    + '.tk-dl{display:flex;gap:5px}.tk-dl button{display:inline-flex;align-items:center;gap:4px;border:1px solid #d9cdea;background:#fff;color:#3a24b8;border-radius:8px;padding:6px 9px;'
    + 'font:700 11.5px ' + FONT + ';cursor:pointer}.tk-dl button:hover{background:#f3edfd}.tk-dl button:disabled{opacity:.35;cursor:default}'
    + '.tk-empty{padding:40px 20px;text-align:center;color:#6a5a8c}'
    + '.tk-lb{border-top:1px solid #ece4f8;background:#fff;padding:6px 14px}.tk-lb summary{cursor:pointer;font-weight:700;font-size:12.5px;padding:4px 0;color:#2a1b5c}'
    + '.tk-lb summary span{font-weight:400;color:#6a5a8c;margin-left:6px}'
    + '.tk-lb table{width:100%;border-collapse:collapse;font-size:12px;margin:4px 0 6px}.tk-lb td,.tk-lb th{padding:3px 6px;text-align:left;border-bottom:1px solid #f1eaf9}'
    + '.tk-lb th{font-weight:600;color:#6a5a8c}.tk-lb .bar{height:6px;border-radius:3px;background:linear-gradient(90deg,#f0a500,#e0567a)}'
    + '@media (max-width:640px){.tk-row{grid-template-columns:44px 1fr auto}.tk-wave{grid-column:1/-1;order:5}.tk-dl{grid-column:1/-1;order:6;justify-content:flex-end}}'
    + '</style><div class="tk"><div class="tk-head"><span class="tk-title">Your takes</span><span class="tk-sum"></span>'
    + '<select class="tk-sort" title="Order"><option value="made">Order made</option><option value="best">Best rated first</option><option value="unrated">Unrated first</option></select>'
    + '<select class="tk-filter" title="Show"><option value="all">All takes</option><option value="4">' + STAR + ' 4 and up</option><option value="0">Unrated</option></select>'
    + '<button class="tk-hb tk-zip" type="button" title="Every take of this run (WAV and MP3) with a table, as one zip">' + DL + 'All</button>'
    + '<button class="tk-hb solid tk-top" type="button" title="The takes rated 4 or 5 stars, as one zip">' + DL + 'Best rated</button>'
    + '<button class="tk-hb tk-csv" type="button" title="ratings.csv: every take you rated, in every run">Ratings CSV</button></div>'
    + '<div class="tk-list"></div><details class="tk-lb"></details></div>';
  var $ = function (s) { return el.querySelector(s); };
  var list = $('.tk-list'), lb = $('.tk-lb');
  var takes = {}, order = [], rows = {}, csvSeen = {}, liveSeen = { n: 0, id: null }, playing = null, actx = null, raf = 0;

  // ---------------------------------------------------------------- ratings, kept with the view across runs
  var saved = ctx.state || {};
  var ratings = saved.ratings || {};            // "run|file" -> [stars, model, seconds, prompt(80), time]
  var sortBy = saved.sort || 'made', filterBy = saved.filter || 'all', lbOpen = !!saved.lbOpen;
  $('.tk-sort').value = sortBy; $('.tk-filter').value = filterBy;
  function runKey() { return String((ctx.run && ctx.run.id) || 'files'); }
  function rkey(t) { return runKey() + '|' + t.file; }
  function keep() {
    var keys = Object.keys(ratings);
    if (keys.length > 600) { keys.sort(function (a, b) { return (ratings[a][4] || 0) - (ratings[b][4] || 0); }); keys.slice(0, keys.length - 600).forEach(function (k) { delete ratings[k]; }); }
    saved = { ratings: ratings, sort: sortBy, filter: filterBy, lbOpen: lbOpen };
    if (ctx.saveState) ctx.saveState(saved, true);
  }
  function stars(t) { var r = ratings[rkey(t)]; return r ? r[0] : 0; }
  function rate(t, n) {
    var k = rkey(t);
    if (!n || stars(t) === n) delete ratings[k];
    else ratings[k] = [n, t.model || '?', t.seconds || '', String(t.prompt || '').slice(0, 80), Date.now()];
    keep(); paint(t); summary(); leaderboard();
    if (sortBy !== 'made' || filterBy !== 'all') layout();
  }
  $('.tk-sort').onchange = function () { sortBy = this.value; keep(); layout(); };
  $('.tk-filter').onchange = function () { filterBy = this.value; keep(); layout(); };
  lb.addEventListener('toggle', function () { lbOpen = lb.open; keep(); });

  // ---------------------------------------------------------------- takes: live pieces, files, table
  function stem(n) { return String(n || '').split('/').pop().replace(/\.[^.]+$/, ''); }
  function take(file) {
    var k = stem(file);
    if (!takes[k]) { takes[k] = { key: k, file: k + '.wav', seq: order.length, wav: null, mp3: null, blob: null, pieces: null, got: 0, parts: 0 }; order.push(takes[k]); }
    return takes[k];
  }
  function meta(t, d) {
    ['model', 'seed', 'seconds', 'prompt', 'device', 'made_in_s', 'take', 'repo', 'rate', 'channels', 'bpm', 'key', 'quantization'].forEach(function (f) { if (d[f] != null && d[f] !== '') t[f] = d[f]; });
  }
  function readLive(stream) {
    var from = liveSeen.n && stream.length >= liveSeen.n && stream[liveSeen.n - 1] && stream[liveSeen.n - 1].id === liveSeen.id && liveSeen.id != null ? liveSeen.n : 0;
    for (var i = from; i < stream.length; i++) {
      var s = stream[i], d = s.data || {};
      if (s.channel !== 'music_clip' || !d.file || typeof d.b64 !== 'string') continue;
      var t = take(d.file);
      if (t.blob || t.wav) continue;
      if (d.part === 0) { meta(t, d); t.mime = d.mime || 'audio/mpeg'; }
      if (!t.pieces || t.parts !== d.parts) { t.pieces = new Array(d.parts); t.parts = d.parts; t.got = 0; }
      if (!t.pieces[d.part]) { t.pieces[d.part] = d.b64; t.got++; }
      if (t.got === t.parts) {
        try {
          var bins = t.pieces.map(function (b) { var x = atob(b), u = new Uint8Array(x.length); for (var j = 0; j < x.length; j++) u[j] = x.charCodeAt(j); return u; });
          t.blob = new Blob(bins, { type: t.mime }); t.pieces = null;
        } catch (e) { t.pieces = null; t.got = 0; }
      }
      paint(t);
    }
    liveSeen = { n: stream.length, id: stream.length ? stream[stream.length - 1].id : null };
  }
  function readFiles() {
    ((ctx.input('music') || {}).files || []).forEach(function (f) { if (/\.(wav|flac|ogg)$/i.test(f.name)) { var t = take(f.name); if (!t.wav || t.wav.id !== f.id) { t.wav = f; t.src = null; paint(t); } } });
    ((ctx.input('mp3') || {}).files || []).forEach(function (f) { if (/\.mp3$/i.test(f.name)) { var t = take(f.name); if (!t.mp3) { t.mp3 = f; paint(t); } } });
    ((ctx.input('table') || {}).files || []).forEach(function (f) {
      if (!/\.csv$/i.test(f.name) || csvSeen[f.id || f.name]) return;
      csvSeen[f.id || f.name] = 1;
      ctx.files.text(f).then(function (txt) {
        ctx.parseCsv(txt).forEach(function (r) { if (r.file) { rows[stem(r.file)] = r; var t = takes[stem(r.file)]; if (t) { meta(t, r); paint(t); } } });
        summary(); leaderboard();
      });
    });
    var tr = ctx.rows ? ctx.rows('table') : null;
    if (tr && tr.length) tr.forEach(function (r) { if (r.file && !rows[stem(r.file)]) rows[stem(r.file)] = r; });
    Object.keys(rows).forEach(function (k) { if (takes[k]) meta(takes[k], rows[k]); });
  }

  // ---------------------------------------------------------------- rows
  function fmt(s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function row(t) {
    if (t.el) return t.el;
    var r = document.createElement('div'); r.className = 'tk-row'; r.tabIndex = 0;
    r.innerHTML = '<button class="tk-play" type="button" aria-label="Play">' + PLAY + '</button>'
      + '<div class="tk-info"><b></b><span class="m"></span></div>'
      + '<div class="tk-wave"><canvas></canvas><div class="wait">waiting for the audio…</div><div class="tip"></div></div>'
      + '<div class="tk-side"><span class="tk-time">0:00</span><div class="tk-stars"></div></div>'
      + '<div class="tk-dl"><button type="button" data-d="mp3" title="Download the MP3">' + DL + 'MP3</button><button type="button" data-d="wav" title="Download the WAV (lossless)">' + DL + 'WAV</button></div>';
    var st = r.querySelector('.tk-stars');
    for (var i = 1; i <= 5; i++) (function (n) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = STAR; b.title = n + ' star' + (n > 1 ? 's' : '') + ' (key ' + n + ')';
      b.onclick = function () { rate(t, n); }; st.appendChild(b);
    })(i);
    var audio = new Audio(); audio.preload = 'none'; audio.volume = (p.volume == null ? 80 : +p.volume) / 100;
    t.audio = audio;
    var playBtn = r.querySelector('.tk-play'), wave = r.querySelector('.tk-wave'), tip = r.querySelector('.tip');
    playBtn.onclick = function () { toggle(t); };
    audio.addEventListener('timeupdate', function () { time(t); if (audio.paused) drawWave(t); });
    audio.addEventListener('play', function () { playBtn.innerHTML = PAUSE; r.classList.add('cur'); tick(); });
    audio.addEventListener('pause', function () { playBtn.innerHTML = PLAY; drawWave(t); });
    audio.addEventListener('ended', function () { playBtn.innerHTML = PLAY; audio.currentTime = 0; drawWave(t); time(t); });
    audio.addEventListener('loadedmetadata', function () { time(t); });
    function frac(e) { var b = wave.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)); }
    function seek(f, play) {
      ensureSrc(t).then(function () {
        var go = function () { audio.currentTime = f * (audio.duration || t.seconds || 0); drawWave(t); time(t); if (play && audio.paused) toggle(t); };
        if (audio.readyState >= 1) go(); else { audio.addEventListener('loadedmetadata', go, { once: true }); audio.load(); }
      });
    }
    var dragging = false;
    wave.addEventListener('pointerdown', function (e) { if (!has(t)) return; dragging = true; try { wave.setPointerCapture(e.pointerId); } catch (x) {} t.hover = frac(e); drawWave(t); });
    wave.addEventListener('pointermove', function (e) {
      var f = frac(e), dur = (audio.duration || t.seconds || 0); t.hover = f;
      tip.style.display = dur ? 'block' : 'none'; tip.style.left = (f * 100) + '%'; tip.textContent = fmt(f * dur);
      if (audio.paused) drawWave(t);
    });
    wave.addEventListener('pointerleave', function () { tip.style.display = 'none'; t.hover = null; if (audio.paused) drawWave(t); });
    wave.addEventListener('pointerup', function (e) { if (!dragging) return; dragging = false; seek(frac(e), true); });
    r.querySelector('[data-d="wav"]').onclick = function () { download(t, 'wav', this); };
    r.querySelector('[data-d="mp3"]').onclick = function () { download(t, 'mp3', this); };
    r.addEventListener('keydown', function (e) {
      if (e.target !== r) return;
      if (e.key >= '1' && e.key <= '5') { rate(t, +e.key); e.preventDefault(); }
      else if (e.key === '0') { rate(t, 0); e.preventDefault(); }
      else if (e.key === ' ') { toggle(t); e.preventDefault(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { if (audio.duration) { audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + (e.key === 'ArrowRight' ? 5 : -5))); drawWave(t); } e.preventDefault(); }
    });
    t.el = r;
    return r;
  }
  function has(t) { return !!(t.wav || t.blob || t.mp3); }
  function time(t) { if (t.el) t.el.querySelector('.tk-time').textContent = fmt(t.audio.currentTime) + ' / ' + fmt(t.audio.duration || t.seconds); }
  function paint(t) {
    var r = row(t), s = stars(t);
    r.querySelector('.tk-info b').textContent = 'Take ' + (t.take || t.seq + 1) + (t.seed != null ? ' · seed ' + t.seed : '');
    var m = r.querySelector('.tk-info .m');
    m.textContent = [String(t.model || '').split(' · ')[0], t.channels ? (+t.channels === 2 ? 'stereo' : 'mono') : ''].filter(Boolean).join(' · ');
    m.title = [t.prompt, t.made_in_s ? 'made in ' + fmt(t.made_in_s) : '', t.device, t.quantization && t.quantization !== 'none' ? t.quantization : ''].filter(Boolean).join('\n');
    Array.prototype.forEach.call(r.querySelectorAll('.tk-stars button'), function (b, i) { b.classList.toggle('on', i < s); });
    r.classList.toggle('top', s >= 5);
    r.querySelector('.tk-play').disabled = !has(t);
    r.querySelector('[data-d="wav"]').disabled = !(t.wav || (t.blob && /wav/.test(t.mime)));
    r.querySelector('[data-d="mp3"]').disabled = !(t.mp3 || (t.blob && /mpeg/.test(t.mime)));
    if (t.audio && !t.audio.duration) time(t);
    if (has(t) && !t.peaks && !t.decoding) decode(t);
    if (!r.parentNode && visible(t)) layout();
  }
  function srcFile(t) { return t.wav || t.mp3; }
  function ensureSrc(t) {
    if (t.src) return Promise.resolve(t.src);
    if (t.blob && !srcFile(t)) { t.src = URL.createObjectURL(t.blob); t.audio.src = t.src; return Promise.resolve(t.src); }
    return ctx.files.url(srcFile(t)).then(function (u) { t.src = u; t.audio.src = u; return u; });
  }
  function toggle(t) {
    if (!has(t)) return;
    if (playing && playing !== t) { playing.audio.pause(); if (playing.el) playing.el.classList.remove('cur'); }
    playing = t;
    if (!t.audio.paused) { t.audio.pause(); return; }
    ensureSrc(t).then(function () { return t.audio.play(); }).catch(function (e) { ctx.status('Cannot play: ' + (e && e.message ? e.message : e)); });
  }
  function tick() {                       // smooth cursor while playing
    cancelAnimationFrame(raf);
    var step = function () { if (playing && !playing.audio.paused) { drawWave(playing); raf = requestAnimationFrame(step); } };
    raf = requestAnimationFrame(step);
  }
  function bytes(t, kind) {
    var f = kind === 'wav' ? t.wav : t.mp3;
    if (f) return ctx.files.buffer(f);
    if (t.blob && ((kind === 'wav') === /wav/.test(t.mime))) return t.blob.arrayBuffer();
    return Promise.reject(new Error('no ' + kind.toUpperCase() + ' copy of this take'));
  }
  function download(t, kind, btn) {
    var label = btn.innerHTML; btn.disabled = true; btn.textContent = '…';
    bytes(t, kind).then(function (buf) { return ctx.save(t.key + '.' + kind, new Blob([buf], { type: kind === 'wav' ? 'audio/wav' : 'audio/mpeg' })); })
      .catch(function (e) { ctx.status('Download failed: ' + (e && e.message ? e.message : e)); })
      .then(function () { btn.innerHTML = label; btn.disabled = false; });
  }

  // ---------------------------------------------------------------- waveforms with the playback cursor
  function decode(t) {
    t.decoding = true;
    var src = t.mp3 ? ctx.files.buffer(t.mp3) : t.blob ? t.blob.arrayBuffer() : ctx.files.buffer(t.wav);
    src.then(function (buf) {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      return new Promise(function (ok, no) { actx.decodeAudioData(buf, ok, no); });
    }).then(function (ab) {
      var n = 800, ch = ab.numberOfChannels, len = ab.length, step = Math.max(1, Math.floor(len / n)), peaks = new Float32Array(n);
      for (var c = 0; c < ch; c++) { var d = ab.getChannelData(c); for (var i = 0; i < n; i++) { var m = 0, a = i * step, b = Math.min(len, a + step); for (var j = a; j < b; j += 4) { var v = Math.abs(d[j]); if (v > m) m = v; } if (m > peaks[i]) peaks[i] = m; } }
      var top = 0; for (var q = 0; q < n; q++) if (peaks[q] > top) top = peaks[q];
      if (top > 0) for (q = 0; q < n; q++) peaks[q] /= top;
      t.peaks = peaks; if (!t.seconds) t.seconds = ab.duration;
      t.el.querySelector('.wait').style.display = 'none'; drawWave(t); time(t);
    }).catch(function () { if (t.el) t.el.querySelector('.wait').textContent = 'waveform unavailable'; })
      .then(function () { t.decoding = false; });
  }
  function drawWave(t) {
    if (!t.peaks || !t.el || !t.el.isConnected) return;
    var cv = t.el.querySelector('canvas'), rc = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    var w = Math.max(10, Math.round(rc.width * dpr)), h = Math.max(10, Math.round(rc.height * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    var g = cv.getContext('2d'), a = t.audio, dur = a && a.duration ? a.duration : 0;
    var pos = dur ? a.currentTime / dur : 0, bars = Math.max(40, Math.floor(w / (3 * dpr))), bw = w / bars, n = t.peaks.length;
    var grad = g.createLinearGradient(0, 0, w, 0); grad.addColorStop(0, '#5b3ce0'); grad.addColorStop(1, '#e0567a');
    g.clearRect(0, 0, w, h);
    for (var i = 0; i < bars; i++) {
      var k0 = Math.floor(i * n / bars), k1 = Math.max(k0 + 1, Math.floor((i + 1) * n / bars)), v = 0;
      for (var k = k0; k < k1; k++) if (t.peaks[k] > v) v = t.peaks[k];
      var bh = Math.max(2 * dpr, v * h * 0.86), x = i * bw;
      g.fillStyle = (i + 0.5) / bars <= pos ? grad : 'rgba(122,100,170,.32)';
      g.fillRect(x + bw * 0.15, (h - bh) / 2, Math.max(1, bw * 0.7), bh);
    }
    if (t.hover != null) { g.fillStyle = 'rgba(42,27,92,.25)'; g.fillRect(Math.round(t.hover * w), 0, Math.max(1, dpr), h); }
    if (dur && (pos > 0 || !a.paused)) {     // the playback cursor
      var cx = Math.round(pos * w);
      g.fillStyle = '#2a1b5c'; g.fillRect(cx - dpr, 0, 2 * dpr, h);
      g.beginPath(); g.arc(cx, 3 * dpr, 3.5 * dpr, 0, Math.PI * 2); g.fill();
    }
  }

  // ---------------------------------------------------------------- layout, summary, leaderboard
  function visible(t) { var s = stars(t); return filterBy === 'all' || (filterBy === '4' ? s >= 4 : s === 0); }
  function sorted() {
    var a = order.slice();
    if (sortBy === 'best') a.sort(function (x, y) { return stars(y) - stars(x) || x.seq - y.seq; });
    else if (sortBy === 'unrated') a.sort(function (x, y) { return (stars(x) ? 1 : 0) - (stars(y) ? 1 : 0) || x.seq - y.seq; });
    else a.sort(function (x, y) { return (+x.take || x.seq + 1) - (+y.take || y.seq + 1); });
    return a;
  }
  function layout() {
    var vis = sorted().filter(visible);
    list.replaceChildren.apply(list, vis.map(row));
    if (!order.length) { var e = document.createElement('div'); e.className = 'tk-empty'; e.textContent = 'No takes yet: describe the music in the Music Studio and press Compose. Each take appears here as soon as it is made.'; list.appendChild(e); }
    else if (!vis.length) { var f = document.createElement('div'); f.className = 'tk-empty'; f.textContent = 'No take matches this filter.'; list.appendChild(f); }
    vis.forEach(drawWave);
    summary();
  }
  function summary() {
    var n = order.length, rated = order.filter(function (t) { return stars(t); }), avg = rated.length ? rated.reduce(function (s, t) { return s + stars(t); }, 0) / rated.length : 0;
    $('.tk-sum').textContent = n ? n + ' take' + (n > 1 ? 's' : '') + ' · ' + rated.length + ' rated' + (rated.length ? ' · average ' + avg.toFixed(1) + ' ' + STAR : '') : '';
    $('.tk-sum').title = 'Click a row, then: Space plays, 1-5 rate, 0 clears, arrows skip 5 s';
    $('.tk-top').disabled = !order.some(function (t) { return stars(t) >= 4; });
    $('.tk-zip').disabled = !order.some(has);
  }
  function leaderboard() {
    var by = {};
    Object.keys(ratings).forEach(function (k) { var r = ratings[k], m = String(r[1] || '?').split(' · ')[0]; (by[m] = by[m] || { n: 0, sum: 0, five: 0 }); by[m].n++; by[m].sum += r[0]; if (r[0] === 5) by[m].five++; });
    var ms = Object.keys(by).sort(function (a, b) { return by[b].sum / by[b].n - by[a].sum / by[a].n || by[b].n - by[a].n; });
    var head = '<summary>Model leaderboard<span>' + (ms.length ? Object.keys(ratings).length + ' rated takes over all runs' : 'rate takes to compare the models over all your runs') + '</span></summary>';
    lb.innerHTML = head + (ms.length ? '<table><tr><th>Model</th><th>Rated</th><th>Average</th><th style="width:35%"></th><th>' + STAR + STAR + STAR + STAR + STAR + '</th></tr>'
      + ms.map(function (m) { var a = by[m].sum / by[m].n; return '<tr><td>' + esc(m) + '</td><td>' + by[m].n + '</td><td>' + a.toFixed(2) + ' ' + STAR + '</td><td><div class="bar" style="width:' + (a / 5 * 100).toFixed(0) + '%"></div></td><td>' + by[m].five + '</td></tr>'; }).join('') + '</table>' : '');
    lb.open = lbOpen && ms.length > 0;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------------------------------------------------------------- saving
  function cell(v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function tableOf(arr) {
    var out = ['take,file,stars,model,seed,seconds,made_in_s,device,prompt'];
    arr.forEach(function (t) { out.push([t.take || t.seq + 1, t.file, stars(t) || '', t.model || '', t.seed, t.seconds, t.made_in_s, t.device, t.prompt].map(cell).join(',')); });
    return new Blob([out.join('\n') + '\n'], { type: 'text/csv' });
  }
  function zip(arr, title, btn) {
    var files = [];
    arr.forEach(function (t) {
      if (t.wav) files.push({ name: t.key + '.wav', file: t.wav }); else if (t.blob && /wav/.test(t.mime)) files.push({ name: t.key + '.wav', blob: t.blob });
      if (t.mp3) files.push({ name: t.key + '.mp3', file: t.mp3 }); else if (t.blob && /mpeg/.test(t.mime)) files.push({ name: t.key + '.mp3', blob: t.blob });
    });
    if (!files.length) { ctx.status('The takes have not arrived yet.'); return; }
    files.push({ name: 'takes.csv', blob: tableOf(arr) });
    var label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Gathering…';
    var done = function () { btn.innerHTML = label; btn.disabled = false; };
    (ctx.saveFiles ? ctx.saveFiles(files, title) : Promise.reject(new Error('this EsaSim version cannot save several files at once'))).then(done).catch(function (e) { done(); ctx.status('Could not gather the takes: ' + e.message); });
  }
  $('.tk-zip').onclick = function () { zip(sorted(), order.length + ' music takes', this); };
  $('.tk-top').onclick = function () { var best = sorted().filter(function (t) { return stars(t) >= 4; }).sort(function (a, b) { return stars(b) - stars(a); }); zip(best, best.length + ' best-rated music takes', this); };
  $('.tk-csv').onclick = function () {
    var out = ['run,file,stars,model,seconds,prompt,rated_at'];
    Object.keys(ratings).forEach(function (k) { var r = ratings[k], i = k.indexOf('|'); out.push([k.slice(0, i), k.slice(i + 1), r[0], r[1], r[2], r[3], r[4] ? new Date(r[4]).toISOString() : ''].map(cell).join(',')); });
    ctx.save('ratings.csv', new Blob([out.join('\n') + '\n'], { type: 'text/csv' }));
  };

  // ---------------------------------------------------------------- data in
  var lastRun = runKey();
  function load() {
    if (runKey() !== lastRun) {            // another run is shown: start from its takes
      lastRun = runKey(); order.forEach(function (t) { if (t.audio) t.audio.pause(); if (t.src && t.src.indexOf('blob:') === 0) URL.revokeObjectURL(t.src); });
      takes = {}; order = []; rows = {}; csvSeen = {}; liveSeen = { n: 0, id: null }; playing = null;
    }
    var stream = [];
    (ctx.ports ? ctx.ports() : []).forEach(function (pt) { var x = ctx.input(pt); if (x && x.stream) stream = stream.concat(x.stream); });
    readLive(stream);
    readFiles();
    var shown = list.querySelectorAll('.tk-row').length, want = order.filter(visible).length;
    if (shown !== want || !shown) layout(); else summary();
    leaderboard();
    if (p.autoplay && !playing && order.length && !ctx.sample) { var first = sorted()[0]; if (first && has(first)) toggle(first); }
    ctx.status('');
  }
  ctx.on('update', load);
  ctx.on('resize', function () { order.forEach(drawWave); });
  ctx.on('run', load);
  load();
}
