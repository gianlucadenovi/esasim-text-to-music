// ── EsaSim block ──────────────────────────────────────────────────────
// Music takes · listen, rate, download (ws-music-takes-listen-rate-download) · version 1 · view, JavaScript: function render(ctx)
// One card per music take: waveform (click to seek), play, 1–5 star rating, WAV/MP3 downloads; zip of all or best-rated takes, ratings CSV and a model leaderboard over all runs.
// Workspace: Gianluca De Novi's workspace · Author: Gianluca De Novi
// Saved: 2026-11-29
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

/* Music takes: one card per take with its waveform (click to seek), play, a 1–5 star rating and WAV / MP3 downloads.
 * Takes arrive live (whole, on channel music_clip, while the next one is composed) and then as the run's files.
 * Ratings are kept with the view across runs, so the leaderboard compares models over everything you rated; they can
 * be saved as a CSV, and the best takes downloaded as one zip. */
function render(ctx) {
  var el = ctx.el, p = ctx.params;
  el.innerHTML = '<style>'
    + '.mt{display:flex;flex-direction:column;height:100%;min-height:0;font-size:13px}.mt *{box-sizing:border-box}'
    + '.mt-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 10px;border-bottom:1px solid var(--line,#8894a033)}'
    + '.mt-sum{font-size:12px;color:var(--muted,#8894a0);margin-right:auto}'
    + '.mt-bar select{padding:5px 8px;border-radius:7px;border:1px solid var(--line,#8894a055);background:var(--bg,transparent);color:inherit;font:12px inherit}'
    + '.mt-g{flex:1;overflow:auto;padding:10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px;align-content:start}'
    + '.mt-c{border:1px solid var(--line,#8894a033);border-radius:11px;padding:10px 12px;display:flex;flex-direction:column;gap:7px;background:var(--panel,transparent);outline:none}'
    + '.mt-c:focus-visible{box-shadow:0 0 0 2px var(--accent,#2f4ae0)}.mt-c.top{border-color:#e3a008;box-shadow:inset 0 0 0 1px #e3a00888}'
    + '.mt-t{display:flex;align-items:baseline;gap:8px}.mt-t b{font-size:13.5px}.mt-t span{font-size:11.5px;color:var(--muted,#8894a0);margin-left:auto;white-space:nowrap}'
    + '.mt-m{font-size:11.5px;color:var(--muted,#8894a0);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.mt-w{position:relative;height:58px;border-radius:7px;background:var(--panel-2,#90909014);cursor:pointer;overflow:hidden}.mt-w canvas{position:absolute;inset:0;width:100%;height:100%}'
    + '.mt-w .wait{position:absolute;inset:0;display:grid;place-items:center;font-size:11px;color:var(--muted,#8894a0)}'
    + '.mt-r{display:flex;align-items:center;gap:8px}'
    + '.mt-p{width:34px;height:34px;border-radius:50%;border:0;background:var(--accent,#2f4ae0);color:#fff;font-size:14px;cursor:pointer;flex-shrink:0;display:grid;place-items:center;padding:0}'
    + '.mt-p:disabled{opacity:.4;cursor:default}.mt-time{font-size:11.5px;color:var(--muted,#8894a0);font-variant-numeric:tabular-nums;min-width:74px}'
    + '.mt-st{display:flex;gap:1px;margin-left:auto}.mt-st button{border:0;background:transparent;font-size:21px;line-height:1;padding:0 1px;cursor:pointer;color:var(--line,#8894a066)}'
    + '.mt-st button.on{color:#e3a008}.mt-st button:hover{transform:scale(1.15)}'
    + '.mt-d{display:flex;gap:6px}.mt-d button{flex:1;padding:5px 0!important;font-size:12px!important}'
    + '.mt-lb{border-top:1px solid var(--line,#8894a033);padding:8px 12px 10px;max-height:40%;overflow:auto}'
    + '.mt-lb h4{margin:0 0 6px;font-size:12.5px;display:flex;gap:8px;align-items:baseline}.mt-lb h4 span{font-weight:400;color:var(--muted,#8894a0);font-size:11.5px}'
    + '.mt-lb table{width:100%;border-collapse:collapse;font-size:12px}.mt-lb td,.mt-lb th{padding:3px 6px;text-align:left;border-bottom:1px solid var(--line,#8894a01f)}'
    + '.mt-lb th{font-weight:600;color:var(--muted,#8894a0)}.mt-lb .bar{height:6px;border-radius:3px;background:#e3a008}'
    + '.mt-empty{grid-column:1/-1;padding:30px;text-align:center;color:var(--muted,#8894a0)}'
    + '</style><div class="mt"><div class="mt-bar"><span class="mt-sum"></span>'
    + '<select class="mt-sort" title="Order"><option value="made">Order made</option><option value="best">Best rated first</option><option value="unrated">Unrated first</option></select>'
    + '<select class="mt-filter" title="Show"><option value="all">All takes</option><option value="4">★ 4 and up</option><option value="0">Unrated</option></select>'
    + '<button class="viz-btn mt-zip" type="button" title="Every take of this run (WAV, MP3) with a ratings table, as one zip">↓ All takes</button>'
    + '<button class="viz-btn primary mt-top" type="button" title="The takes rated 4 or 5 stars, as one zip">↓ Best rated</button>'
    + '<button class="viz-btn mt-csv" type="button" title="ratings.csv: every take you rated, in every run">Ratings CSV</button></div>'
    + '<div class="mt-g"></div><div class="mt-lb"></div></div>';
  var $ = function (s) { return el.querySelector(s); };
  var grid = $('.mt-g'), lb = $('.mt-lb');
  var takes = {}, order = [], rows = {}, csvSeen = {}, liveSeen = { n: 0, id: null }, playing = null, actx = null;

  // ---------------------------------------------------------------- ratings, kept with the view across runs
  var saved = ctx.state || {};
  var ratings = saved.ratings || {};            // "run|file" -> [stars, model, seconds, prompt(80), time]
  var sortBy = saved.sort || 'made', filterBy = saved.filter || 'all';
  $('.mt-sort').value = sortBy; $('.mt-filter').value = filterBy;
  function runKey() { return String((ctx.run && ctx.run.id) || 'files'); }
  function rkey(t) { return runKey() + '|' + t.file; }
  function keep() {
    var keys = Object.keys(ratings);
    if (keys.length > 600) { keys.sort(function (a, b) { return (ratings[a][4] || 0) - (ratings[b][4] || 0); }); keys.slice(0, keys.length - 600).forEach(function (k) { delete ratings[k]; }); }
    saved = { ratings: ratings, sort: sortBy, filter: filterBy };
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
  $('.mt-sort').onchange = function () { sortBy = this.value; keep(); layout(); };
  $('.mt-filter').onchange = function () { filterBy = this.value; keep(); layout(); };

  // ---------------------------------------------------------------- takes: live pieces, files, table
  function stem(n) { return String(n || '').split('/').pop().replace(/\.[^.]+$/, ''); }
  function take(file) {
    var k = stem(file);
    if (!takes[k]) { takes[k] = { key: k, file: k + '.wav', seq: order.length, wav: null, mp3: null, blob: null, pieces: null, got: 0, parts: 0 }; order.push(takes[k]); }
    return takes[k];
  }
  function meta(t, d) {
    ['model', 'seed', 'seconds', 'prompt', 'device', 'made_in_s', 'take', 'repo', 'rate', 'channels', 'bpm', 'key'].forEach(function (f) { if (d[f] != null && d[f] !== '') t[f] = d[f]; });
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
    ((ctx.input('mp3') || {}).files || []).forEach(function (f) { if (/\.mp3$/i.test(f.name)) { var t = take(f.name); t.mp3 = f; paint(t); } });
    ((ctx.input('table') || {}).files || []).forEach(function (f) {
      if (!/\.csv$/i.test(f.name) || csvSeen[f.id || f.name]) return;
      csvSeen[f.id || f.name] = 1;
      ctx.files.text(f).then(function (txt) {
        ctx.parseCsv(txt).forEach(function (r) { if (r.file) { rows[stem(r.file)] = r; var t = takes[stem(r.file)]; if (t) { meta(t, r); paint(t); } } });
        summary(); leaderboard();
      });
    });
    var tr = ctx.rows ? ctx.rows('table') : null;
    if (tr && tr.length) tr.forEach(function (r) { if (r.file && !rows[stem(r.file)]) { rows[stem(r.file)] = r; } });
    Object.keys(rows).forEach(function (k) { if (takes[k]) meta(takes[k], rows[k]); });
  }

  // ---------------------------------------------------------------- cards
  function fmt(s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function card(t) {
    if (t.el) return t.el;
    var c = document.createElement('div'); c.className = 'mt-c'; c.tabIndex = 0;
    c.innerHTML = '<div class="mt-t"><b></b><span></span></div><div class="mt-m"></div><div class="mt-w"><canvas></canvas><div class="wait">waiting for the audio…</div></div>'
      + '<div class="mt-r"><button class="mt-p" type="button" aria-label="Play">▶</button><span class="mt-time">0:00</span><div class="mt-st"></div></div>'
      + '<div class="mt-d"><button class="viz-btn primary" type="button" data-d="wav">↓ WAV</button><button class="viz-btn" type="button" data-d="mp3">↓ MP3</button></div>';
    var st = c.querySelector('.mt-st');
    for (var i = 1; i <= 5; i++) (function (n) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = '★'; b.title = n + ' star' + (n > 1 ? 's' : '') + ' (key ' + n + ')';
      b.onclick = function () { rate(t, n); }; st.appendChild(b);
    })(i);
    var audio = new Audio(); audio.preload = 'none'; audio.volume = (p.volume == null ? 80 : +p.volume) / 100;
    t.audio = audio;
    var playBtn = c.querySelector('.mt-p'), time = c.querySelector('.mt-time'), wave = c.querySelector('.mt-w');
    playBtn.onclick = function () { toggle(t); };
    audio.addEventListener('timeupdate', function () { time.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration || t.seconds); drawWave(t); });
    audio.addEventListener('play', function () { playBtn.textContent = '❚❚'; });
    audio.addEventListener('pause', function () { playBtn.textContent = '▶'; });
    audio.addEventListener('ended', function () { playBtn.textContent = '▶'; audio.currentTime = 0; drawWave(t); });
    wave.addEventListener('click', function (e) {
      if (!t.peaks) return;
      var r = wave.getBoundingClientRect(), f = (e.clientX - r.left) / r.width;
      ensureSrc(t).then(function () { var go = function () { audio.currentTime = f * (audio.duration || t.seconds || 0); if (audio.paused) toggle(t); }; if (audio.readyState >= 1) go(); else audio.addEventListener('loadedmetadata', go, { once: true }); });
    });
    c.querySelector('[data-d="wav"]').onclick = function () { download(t, 'wav', this); };
    c.querySelector('[data-d="mp3"]').onclick = function () { download(t, 'mp3', this); };
    c.addEventListener('keydown', function (e) {
      if (e.key >= '1' && e.key <= '5') { rate(t, +e.key); e.preventDefault(); }
      else if (e.key === '0') { rate(t, 0); e.preventDefault(); }
      else if (e.key === ' ') { toggle(t); e.preventDefault(); }
    });
    t.el = c;
    return c;
  }
  function paint(t) {
    var c = card(t), s = stars(t);
    c.querySelector('.mt-t b').textContent = 'Take ' + (t.take || t.seq + 1) + (t.seed != null ? ' · seed ' + t.seed : '');
    c.querySelector('.mt-t span').textContent = [t.seconds ? fmt(t.seconds) : '', t.made_in_s ? 'made in ' + Math.round(t.made_in_s) + ' s' : ''].filter(Boolean).join(' · ');
    c.querySelector('.mt-m').textContent = [t.model, t.channels ? (+t.channels === 2 ? 'stereo' : 'mono') : '', t.device].filter(Boolean).join(' · ');
    c.querySelector('.mt-m').title = t.prompt || '';
    Array.prototype.forEach.call(c.querySelectorAll('.mt-st button'), function (b, i) { b.classList.toggle('on', i < s); });
    c.classList.toggle('top', s >= 5);
    var has = !!(t.wav || t.blob || t.mp3);
    c.querySelector('.mt-p').disabled = !has;
    c.querySelector('[data-d="wav"]').disabled = !(t.wav || (t.blob && /wav/.test(t.mime)));
    c.querySelector('[data-d="mp3"]').disabled = !(t.mp3 || (t.blob && /mpeg/.test(t.mime)));
    if (has && !t.peaks && !t.decoding) decode(t);
    if (!c.parentNode && visible(t)) layout();
  }
  function srcFile(t) { return t.wav || t.mp3; }
  function ensureSrc(t) {
    if (t.src) return Promise.resolve(t.src);
    if (t.blob && !srcFile(t)) { t.src = URL.createObjectURL(t.blob); t.audio.src = t.src; return Promise.resolve(t.src); }
    return ctx.files.url(srcFile(t)).then(function (u) { t.src = u; t.audio.src = u; return u; });
  }
  function toggle(t) {
    if (!(t.wav || t.blob || t.mp3)) return;
    if (playing && playing !== t) playing.audio.pause();
    playing = t;
    if (!t.audio.paused) { t.audio.pause(); return; }
    ensureSrc(t).then(function () { return t.audio.play(); }).catch(function (e) { ctx.status('Cannot play: ' + (e && e.message ? e.message : e)); });
  }
  function bytes(t, kind) {
    var f = kind === 'wav' ? t.wav : t.mp3;
    if (f) return ctx.files.buffer(f);
    if (t.blob && ((kind === 'wav') === /wav/.test(t.mime))) return t.blob.arrayBuffer();
    return Promise.reject(new Error('no ' + kind.toUpperCase() + ' copy of this take'));
  }
  function download(t, kind, btn) {
    var label = btn.textContent; btn.disabled = true; btn.textContent = '…';
    bytes(t, kind).then(function (buf) { return ctx.save(t.key + '.' + kind, new Blob([buf], { type: kind === 'wav' ? 'audio/wav' : 'audio/mpeg' })); })
      .catch(function (e) { ctx.status('Download failed: ' + (e && e.message ? e.message : e)); })
      .then(function () { btn.textContent = label; btn.disabled = false; });
  }

  // ---------------------------------------------------------------- waveforms
  function decode(t) {
    t.decoding = true;
    var src = t.mp3 ? ctx.files.buffer(t.mp3) : t.blob ? t.blob.arrayBuffer() : ctx.files.buffer(t.wav);
    src.then(function (buf) {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      return new Promise(function (ok, no) { actx.decodeAudioData(buf, ok, no); });
    }).then(function (ab) {
      var n = 600, ch = ab.numberOfChannels, len = ab.length, step = Math.max(1, Math.floor(len / n)), peaks = new Float32Array(n);
      for (var c = 0; c < ch; c++) { var d = ab.getChannelData(c); for (var i = 0; i < n; i++) { var m = 0, a = i * step, b = Math.min(len, a + step); for (var j = a; j < b; j += 4) { var v = Math.abs(d[j]); if (v > m) m = v; } if (m > peaks[i]) peaks[i] = m; } }
      t.peaks = peaks; if (!t.seconds) t.seconds = ab.duration;
      t.el.querySelector('.wait').style.display = 'none'; drawWave(t); paint(t);
    }).catch(function () { t.el.querySelector('.wait').textContent = 'waveform unavailable'; })
      .then(function () { t.decoding = false; });
  }
  function drawWave(t) {
    if (!t.peaks || !t.el) return;
    var cv = t.el.querySelector('canvas'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    var w = Math.max(10, Math.round(r.width * dpr)), h = Math.max(10, Math.round(r.height * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    var g = cv.getContext('2d'), colors = ctx.colors ? ctx.colors() : null, acc = (colors && colors[0]) || '#2f4ae0';
    var pos = t.audio && t.audio.duration ? t.audio.currentTime / t.audio.duration : 0, n = t.peaks.length, bw = w / n;
    g.clearRect(0, 0, w, h);
    for (var i = 0; i < n; i++) {
      var v = Math.max(0.02, t.peaks[i]) * (h * 0.46);
      g.fillStyle = i / n <= pos ? acc : 'rgba(136,148,160,.55)';
      g.fillRect(i * bw, h / 2 - v, Math.max(1, bw - 0.6), v * 2);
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
    var list = sorted().filter(visible);
    grid.replaceChildren.apply(grid, list.map(card));
    if (!order.length) { var e = document.createElement('div'); e.className = 'mt-empty'; e.textContent = 'No takes yet: describe the music in the Music Studio and press Compose.'; grid.appendChild(e); }
    else if (!list.length) { var f = document.createElement('div'); f.className = 'mt-empty'; f.textContent = 'No take matches this filter.'; grid.appendChild(f); }
    list.forEach(drawWave);
    summary();
  }
  function summary() {
    var n = order.length, rated = order.filter(function (t) { return stars(t); }), avg = rated.length ? rated.reduce(function (s, t) { return s + stars(t); }, 0) / rated.length : 0;
    $('.mt-sum').textContent = n ? n + ' take' + (n > 1 ? 's' : '') + ' · ' + rated.length + ' rated' + (rated.length ? ' · average ' + avg.toFixed(1) + ' ★' : '') + ' · keys 1–5 rate, Space plays' : '';
    $('.mt-top').disabled = !order.some(function (t) { return stars(t) >= 4; });
    $('.mt-zip').disabled = !order.some(function (t) { return t.wav || t.mp3 || t.blob; });
  }
  function leaderboard() {
    var by = {};
    Object.keys(ratings).forEach(function (k) { var r = ratings[k], m = r[1] || '?'; (by[m] = by[m] || { n: 0, sum: 0, five: 0 }); by[m].n++; by[m].sum += r[0]; if (r[0] === 5) by[m].five++; });
    var ms = Object.keys(by).sort(function (a, b) { return by[b].sum / by[b].n - by[a].sum / by[a].n || by[b].n - by[a].n; });
    if (!ms.length) { lb.innerHTML = '<h4>Model leaderboard <span>rate takes with the stars to compare the models over all your runs</span></h4>'; return; }
    lb.innerHTML = '<h4>Model leaderboard <span>' + Object.keys(ratings).length + ' rated takes over all runs</span></h4><table><tr><th>Model</th><th>Rated</th><th>Average</th><th style="width:35%"></th><th>★★★★★</th></tr>'
      + ms.map(function (m) { var a = by[m].sum / by[m].n; return '<tr><td>' + esc(m) + '</td><td>' + by[m].n + '</td><td>' + a.toFixed(2) + ' ★</td><td><div class="bar" style="width:' + (a / 5 * 100).toFixed(0) + '%"></div></td><td>' + by[m].five + '</td></tr>'; }).join('') + '</table>';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------------------------------------------------------------- saving
  function cell(v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function tableOf(list) {
    var out = ['take,file,stars,model,seed,seconds,made_in_s,device,prompt'];
    list.forEach(function (t) { out.push([t.take || t.seq + 1, t.file, stars(t) || '', t.model || '', t.seed, t.seconds, t.made_in_s, t.device, t.prompt].map(cell).join(',')); });
    return new Blob([out.join('\n') + '\n'], { type: 'text/csv' });
  }
  function zip(list, title, btn) {
    var files = [];
    list.forEach(function (t) {
      if (t.wav) files.push({ name: t.key + '.wav', file: t.wav }); else if (t.blob && /wav/.test(t.mime)) files.push({ name: t.key + '.wav', blob: t.blob });
      if (t.mp3) files.push({ name: t.key + '.mp3', file: t.mp3 }); else if (t.blob && /mpeg/.test(t.mime)) files.push({ name: t.key + '.mp3', blob: t.blob });
    });
    if (!files.length) { ctx.status('The takes have not arrived yet.'); return; }
    files.push({ name: 'takes.csv', blob: tableOf(list) });
    var label = btn.textContent; btn.disabled = true; btn.textContent = 'Gathering…';
    var done = function () { btn.textContent = label; btn.disabled = false; };
    (ctx.saveFiles ? ctx.saveFiles(files, title) : Promise.reject(new Error('this EsaSim version cannot save several files at once'))).then(done).catch(function (e) { done(); ctx.status('Could not gather the takes: ' + e.message); });
  }
  $('.mt-zip').onclick = function () { zip(sorted(), order.length + ' music takes', this); };
  $('.mt-top').onclick = function () { var best = sorted().filter(function (t) { return stars(t) >= 4; }).sort(function (a, b) { return stars(b) - stars(a); }); zip(best, best.length + ' best-rated music takes', this); };
  $('.mt-csv').onclick = function () {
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
    ctx.ports().forEach(function (pt) { var x = ctx.input(pt); if (x && x.stream) stream = stream.concat(x.stream); });
    readLive(stream);
    readFiles();
    var shown = grid.querySelectorAll('.mt-c').length, want = order.filter(visible).length;
    if (shown !== want || !shown) layout(); else summary();
    leaderboard();
    if (p.autoplay && !playing && order.length && !ctx.sample) { var first = sorted()[0]; if (first && (first.wav || first.blob)) toggle(first); }
    ctx.status('');
  }
  ctx.on('update', load);
  ctx.on('resize', function () { order.forEach(drawWave); });
  ctx.on('run', load);
  load();
}
