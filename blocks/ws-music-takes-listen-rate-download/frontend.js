// ── EsaSim block ──────────────────────────────────────────────────────
// Music takes · listen, rate, download (ws-music-takes-listen-rate-download) · version 15 · view, JavaScript: function render(ctx)
// Every take of every run as a track list (newest first): play with waveform and cursor, details, rename, 1-5 stars, MP3/WAV download, delete or clear
// Workspace: Gianluca De Novi's workspace · Author: Gianluca De Novi
// Saved: 2026-11-30
//
// Inputs   ctx.input("id") gives { files, stream }; ctx.rows("id"), ctx.json("id"), ctx.text("id")
//   music       Files (wav, flac, ogg)    Music · several
//   mp3         Files (mp3)               MP3 · several · optional
//   table       Table (csv)               Takes table · several · optional
//   live        Stream                    Live takes · several · optional
// Settings ctx.params.key
//   autoplay    bool      Autoplay = false
//   volume      number    Volume = 80
// EsaSim rewrites these lines from the block's definition each time it is saved: change the definition, not them.
// ── end of EsaSim block header ────────────────────────────────────────

/* Music takes as a track list that keeps growing: every take of every run stays in the list (newest first) until you
 * delete it (x on its row) or clear the list. One row per take with play, a waveform with a moving playback cursor
 * (click or drag to seek), the time, 1-5 stars and WAV / MP3 downloads. Takes arrive live (channel music_clip, while the
 * next one is composed) and then as the run's files; the files of past runs are remembered with the view. */
function render(ctx) {
  var el = ctx.el, p = ctx.params;
  var STAR = String.fromCharCode(9733), PLAY = '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
    PAUSE = '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>',
    DEL = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
    PEN = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>',
    INFO = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".6" fill="currentColor"/></svg>',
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
    + '.tk-row{display:grid;grid-template-columns:44px minmax(140px,250px) 1fr auto auto 30px;gap:12px;align-items:center;padding:8px 12px;border-radius:12px;background:#fff;'
    + 'border:1px solid #ece4f8;box-shadow:0 1px 3px rgba(60,20,110,.06);outline:none;transition:border-color .15s,box-shadow .15s}'
    + '.tk-row:focus-visible,.tk-row.cur{border-color:#a98be6;box-shadow:0 4px 16px rgba(91,60,224,.14)}.tk-row.top{border-color:#f3c14b}'
    + '.tk-play{width:40px;height:40px;border-radius:50%;border:0;color:#fff;cursor:pointer;display:grid;place-items:center;padding:0;'
    + 'background:linear-gradient(135deg,#5b3ce0,#e0567a);box-shadow:0 3px 10px rgba(91,60,224,.3)}.tk-play:disabled{opacity:.35;cursor:default;box-shadow:none}'
    + '.tk-play.busy{position:relative;opacity:.75;cursor:progress}.tk-play.busy svg{opacity:0}'
    + '.tk-play.busy::after{content:"";position:absolute;inset:11px;border-radius:50%;border:2.5px solid rgba(255,255,255,.35);border-top-color:#fff;animation:tkspin .8s linear infinite}'
    + '@keyframes tkspin{to{transform:rotate(360deg)}}'
    + '.tk-info{min-width:0}.tk-info b{display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.tk-name{display:flex;align-items:center;gap:2px;min-width:0}.tk-name b{min-width:0}'
    + '.tk-ic{flex:none;width:22px;height:22px;border:0;border-radius:6px;background:transparent;color:#9b8cc0;cursor:pointer;display:grid;place-items:center;padding:0}'
    + '.tk-ic:hover,.tk-ic.on{background:#f1eaf9;color:#3a24b8}'
    + '.tk-name input{min-width:0;width:100%;font:700 13px ' + FONT + ';color:#1d1640;border:1px solid #a98be6;border-radius:6px;padding:2px 6px;outline:none;box-shadow:0 0 0 3px rgba(169,139,230,.25)}'
    + '.tk-det{grid-column:1/-1;display:none;border-top:1px dashed #e4d9f5;padding:10px 4px 4px;font-size:12px}.tk-row.open .tk-det{display:block}'
    + '.tk-det .pr{white-space:pre-wrap;background:#f8f4fe;border-radius:8px;padding:8px 10px;margin-bottom:8px;color:#2a1b5c;line-height:1.45;max-height:160px;overflow:auto}'
    + '.tk-det dl{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px 14px;margin:0}'
    + '.tk-det dt{font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:#8a7bab;font-weight:700}.tk-det dd{margin:0;color:#1d1640;word-break:break-word}'
    + '.tk-det .cp{margin-top:8px;border:1px solid #d9cdea;background:#fff;color:#3a24b8;border-radius:8px;padding:4px 10px;font:700 11.5px ' + FONT + ';cursor:pointer}'
    + '.tk-info span.m{display:block;font-size:11.5px;color:#6a5a8c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.tk-wave{position:relative;height:52px;min-width:120px;cursor:pointer;border-radius:8px;background:#f6f1fd;overflow:hidden}'
    + '.tk-wave canvas{position:absolute;inset:0;width:100%;height:100%}'
    + '.tk-wave .wait{position:absolute;inset:0;display:grid;place-items:center;font-size:11px;color:#8a7bab}'
    + '.tk-wave .prog{position:absolute;left:0;bottom:0;height:3px;width:0;background:linear-gradient(90deg,#5b3ce0,#e0567a);transition:width .25s;border-radius:2px}'
    + '.tk-wave .wait.mini{inset:auto 6px 5px auto;display:block;font-size:10px;padding:1px 7px;border-radius:7px;background:rgba(42,27,92,.55);color:#fff}'
    + '.tk-wave .tip{position:absolute;top:2px;transform:translateX(-50%);font-size:10.5px;padding:1px 5px;border-radius:5px;background:#2a1b5c;color:#fff;pointer-events:none;display:none;white-space:nowrap}'
    + '.tk-side{display:flex;flex-direction:column;align-items:flex-end;gap:3px}'
    + '.tk-time{font-size:11.5px;color:#4d3f70;font-variant-numeric:tabular-nums;white-space:nowrap}'
    + '.tk-stars{display:flex}.tk-stars button{border:0;background:transparent;font-size:17px;line-height:1;padding:0 1px;cursor:pointer;color:#d9cdea}'
    + '.tk-stars button.on{color:#f0a500}.tk-stars button:hover{transform:scale(1.18)}'
    + '.tk-dl{display:flex;gap:5px}.tk-dl button{display:inline-flex;align-items:center;gap:4px;border:1px solid #d9cdea;background:#fff;color:#3a24b8;border-radius:8px;padding:6px 9px;'
    + 'font:700 11.5px ' + FONT + ';cursor:pointer}.tk-dl button:hover{background:#f3edfd}.tk-dl button:disabled{opacity:.35;cursor:default}'
    + '.tk-x{width:30px;height:30px;border:0;border-radius:8px;background:transparent;color:#b3a6cf;cursor:pointer;display:grid;place-items:center;padding:0}.tk-x:hover{background:#fdecef;color:#c2410c}'
    + '.tk-info .tk-run{display:inline-block;font-size:10.5px;font-weight:700;color:#6a44d8;background:#f1eaf9;border-radius:6px;padding:0 6px;margin-left:6px;vertical-align:1px}'
    + '.tk-gone{opacity:.55}'
    + '.tk-empty{padding:40px 20px;text-align:center;color:#6a5a8c}'
    + '.tk-lb{border-top:1px solid #ece4f8;background:#fff;padding:6px 14px}.tk-lb summary{cursor:pointer;font-weight:700;font-size:12.5px;padding:4px 0;color:#2a1b5c}'
    + '.tk-lb summary span{font-weight:400;color:#6a5a8c;margin-left:6px}'
    + '.tk-lb table{width:100%;border-collapse:collapse;font-size:12px;margin:4px 0 6px}.tk-lb td,.tk-lb th{padding:3px 6px;text-align:left;border-bottom:1px solid #f1eaf9}'
    + '.tk-lb th{font-weight:600;color:#6a5a8c}.tk-lb .bar{height:6px;border-radius:3px;background:linear-gradient(90deg,#f0a500,#e0567a)}'
    // dark mode: the EsaSim dark tones instead of white (the gradient header keeps its white text)
    + '.tk.dk{background:var(--bg,var(--panel,#15161c));color:var(--ink,#e7e5ef)}'
    + '.tk.dk .tk-row{background:var(--panel,#1d1e26);border-color:var(--line,#2e2f3a);box-shadow:none}'
    + '.tk.dk .tk-row:focus-visible,.tk.dk .tk-row.cur{border-color:#7d5fe0;box-shadow:0 4px 16px rgba(0,0,0,.35)}.tk.dk .tk-row.top{border-color:#b98a1e}'
    + '.tk.dk .tk-info b{color:var(--ink,#e7e5ef)}.tk.dk .tk-info span.m,.tk.dk .tk-empty,.tk.dk .tk-wave .wait{color:var(--ink-3,#8d8a9e)}'
    + '.tk.dk .tk-wave{background:var(--panel-2,#252632)}.tk.dk .tk-time{color:var(--ink-2,#b9b6c8)}'
    + '.tk.dk .tk-stars button{color:rgba(255,255,255,.18)}.tk.dk .tk-stars button.on{color:#f0a500}'
    + '.tk.dk .tk-dl button,.tk.dk .tk-det .cp{background:var(--panel-2,#252632);border-color:var(--line,#2e2f3a);color:#c4b3ff}.tk.dk .tk-dl button:hover,.tk.dk .tk-det .cp:hover{background:var(--line,#2e2f3a)}'
    + '.tk.dk .tk-x,.tk.dk .tk-ic{color:var(--ink-3,#8d8a9e)}.tk.dk .tk-x:hover{background:rgba(224,86,122,.16);color:#ff8fa6}.tk.dk .tk-ic:hover,.tk.dk .tk-ic.on{background:var(--panel-2,#252632);color:#c4b3ff}'
    + '.tk.dk .tk-info .tk-run{background:rgba(140,110,240,.2);color:#c9b8ff}'
    + '.tk.dk .tk-name input{background:var(--panel-2,#252632);color:var(--ink,#e7e5ef);border-color:#7d5fe0}'
    + '.tk.dk .tk-det{border-top-color:var(--line,#2e2f3a)}.tk.dk .tk-det .pr{background:var(--panel-2,#252632);color:var(--ink,#e7e5ef)}'
    + '.tk.dk .tk-det dt{color:var(--ink-3,#8d8a9e)}.tk.dk .tk-det dd{color:var(--ink,#e7e5ef)}'
    + '.tk.dk .tk-lb{background:var(--panel,#1d1e26);border-top-color:var(--line,#2e2f3a)}.tk.dk .tk-lb summary{color:var(--ink,#e7e5ef)}'
    + '.tk.dk .tk-lb summary span,.tk.dk .tk-lb th{color:var(--ink-3,#8d8a9e)}.tk.dk .tk-lb td,.tk.dk .tk-lb th{border-bottom-color:var(--line,#2e2f3a)}'
    + '@media (max-width:640px){.tk-row{grid-template-columns:44px 1fr auto 30px}.tk-wave{grid-column:1/-1;order:5}.tk-dl{grid-column:1/-1;order:6;justify-content:flex-end}}'
    + '</style><div class="tk"><div class="tk-head"><span class="tk-title">Your takes</span><span class="tk-sum"></span>'
    + '<select class="tk-sort" title="Order"><option value="made">Newest first</option><option value="best">Best rated first</option><option value="unrated">Unrated first</option></select>'
    + '<select class="tk-filter" title="Show"><option value="all">All takes</option><option value="4">' + STAR + ' 4 and up</option><option value="0">Unrated</option></select>'
    + '<button class="tk-hb tk-zip" type="button" title="Every take of this run (WAV and MP3) with a table, as one zip">' + DL + 'All</button>'
    + '<button class="tk-hb solid tk-top" type="button" title="The takes rated 4 or 5 stars, as one zip">' + DL + 'Best rated</button>'
    + '<button class="tk-hb tk-csv" type="button" title="ratings.csv: every take you rated, in every run">Ratings CSV</button>'
    + '<button class="tk-hb tk-clear" type="button" title="Remove every take from this list (the files stay in the runs\' results)">' + DEL + 'Clear</button></div>'
    + '<div class="tk-list"></div><details class="tk-lb"></details></div>';
  var $ = function (s) { return el.querySelector(s); };
  var list = $('.tk-list'), lb = $('.tk-lb'), dark = false;
  function theme() {                           // follow EsaSim's light / dark mode
    var d = ctx.theme === 'dark';
    if (d === dark && $('.tk').classList.contains('dk') === d) return;
    dark = d; $('.tk').classList.toggle('dk', d); order.forEach(drawWave);
  }
  var takes = {}, order = [], rows = {}, csvSeen = {}, liveSeen = { n: 0, id: null }, playing = null, actx = null, raf = 0;

  // ---------------------------------------------------------------- ratings, kept with the view across runs
  var saved = ctx.state || {};
  var ratings = saved.ratings || {};            // "run|file" -> [stars, model, seconds, prompt(80), time]
  var sortBy = saved.sort || 'made', filterBy = saved.filter || 'all', lbOpen = !!saved.lbOpen;
  var lib = saved.lib || {};                   // "run|stem" -> {run, stem, wav, mp3, meta, added}: the takes of past runs
  var hidden = saved.hidden || {};             // "run|stem" -> 1: deleted from the list by hand
  var names = saved.names || {};               // "run|stem" -> the name given to the take
  $('.tk-sort').value = sortBy; $('.tk-filter').value = filterBy;
  function runKey() { return String((ctx.run && ctx.run.id) || 'files'); }
  function rkey(t) { return t.run + '|' + t.file; }
  function keep() {
    var keys = Object.keys(ratings);
    if (keys.length > 600) { keys.sort(function (a, b) { return (ratings[a][4] || 0) - (ratings[b][4] || 0); }); keys.slice(0, keys.length - 600).forEach(function (k) { delete ratings[k]; }); }
    var lk = Object.keys(lib);
    if (lk.length > 400) { lk.sort(function (a, b) { return (lib[a].added || 0) - (lib[b].added || 0); }); lk.slice(0, lk.length - 400).forEach(function (k) { delete lib[k]; }); }
    var hk = Object.keys(hidden); if (hk.length > 800) hk.slice(0, hk.length - 800).forEach(function (k) { delete hidden[k]; });
    saved = { ratings: ratings, sort: sortBy, filter: filterBy, lbOpen: lbOpen, lib: lib, hidden: hidden, names: names, forget: typeof pendingForget !== 'undefined' ? pendingForget.slice(-500) : (saved.forget || []) };
    if (ctx.saveState) ctx.saveState(saved, true);
  }
  function stars(t) { var r = ratings[rkey(t)]; return r ? r[0] : 0; }
  function rate(t, n) {
    var k = rkey(t);
    if (!n || stars(t) === n) delete ratings[k];
    else ratings[k] = [n, t.model || '?', t.seconds || '', String(t.prompt || '').slice(0, 80), Date.now()];
    keep(); storeMeta(t); paint(t); summary(); leaderboard();
    if (sortBy !== 'made' || filterBy !== 'all') layout();
  }
  $('.tk-sort').onchange = function () { sortBy = this.value; keep(); layout(); };
  $('.tk-filter').onchange = function () { filterBy = this.value; keep(); layout(); };
  lb.addEventListener('toggle', function () { lbOpen = lb.open; keep(); });

  // ---------------------------------------------------------------- takes: live pieces, files, table
  function stem(n) { return String(n || '').split('/').pop().replace(/\.[^.]+$/, ''); }
  function take(file, run) {
    var st0 = stem(file), id = (run || runKey()) + '|' + st0;
    if (!takes[id]) { takes[id] = { id: id, run: run || runKey(), key: st0, file: st0 + '.wav', seq: order.length, wav: null, mp3: null, blob: null, pieces: null, got: 0, parts: 0 }; order.push(takes[id]); }
    return takes[id];
  }
  function plain(f) { try { return JSON.parse(JSON.stringify(f)); } catch (e) { return null; } }
  var dirty = false;
  function remember(t) {                       // the files of this take, so it stays in the list after the next run
    if (!t.wav && !t.mp3) return;
    var e = lib[t.id] || { run: t.run, stem: t.key, added: Date.now() };
    if (t.wav && (!e.wav || e.wav.id !== t.wav.id)) { e.wav = plain(t.wav); dirty = true; }
    if (t.mp3 && (!e.mp3 || e.mp3.id !== t.mp3.id)) { e.mp3 = plain(t.mp3); dirty = true; }
    var m = {};
    ['track', 'model', 'seed', 'seconds', 'prompt', 'device', 'made_in_s', 'take', 'channels', 'quantization', 'bpm', 'mkey', 'repo', 'rate'].forEach(function (f) { if (t[f] != null && t[f] !== '') m[f] = typeof t[f] === 'string' ? t[f].slice(0, 1500) : t[f]; });
    if (JSON.stringify(m) !== JSON.stringify(e.meta || {})) { e.meta = m; dirty = true; }
    lib[t.id] = e;
  }
  function fromLib() {
    Object.keys(lib).forEach(function (id) {
      if (hidden[id] || takes[id]) return;
      var e = lib[id]; if (!e || (!e.wav && !e.mp3)) return;
      var t = take(e.stem + '.wav', e.run); t.wav = e.wav || null; t.mp3 = e.mp3 || null; t.added = e.added;
      meta(t, e.meta || {}); paint(t);
    });
  }
  // ---------------------------------------------------------------- this browser's own store: each take's audio and details
  var idbP = null, MF = ['track', 'model', 'seed', 'seconds', 'prompt', 'device', 'made_in_s', 'take', 'channels', 'quantization', 'bpm', 'mkey', 'repo', 'rate'];
  function db() {
    if (idbP) return idbP;
    idbP = new Promise(function (ok) {
      try {
        var rq = indexedDB.open('esasim-music-takes', 1);
        rq.onupgradeneeded = function () { rq.result.createObjectStore('takes'); rq.result.createObjectStore('audio'); };
        rq.onsuccess = function () { ok(rq.result); };
        rq.onerror = rq.onblocked = function () { ok(null); };
      } catch (e) { ok(null); }
    });
    return idbP;
  }
  function recOf(t) {
    var m = {}; MF.forEach(function (f) { if (t[f] != null && t[f] !== '') m[f] = t[f]; });
    return { id: t.id, run: t.run, key: t.key, mime: t.smime || 'audio/mpeg', meta: m, name: names[t.id] || '', stars: ratings[rkey(t)] || null, at: t.storedAt || Date.now() };
  }
  function store(t, buf, mime) {               // keep the take in this browser until it is deleted
    if (t.inStore || !buf || buf.byteLength > 40e6) return;
    t.inStore = true; t.smime = mime; t.storedAt = Date.now();
    db().then(function (d) {
      if (!d) { t.inStore = false; return; }
      try { var tx = d.transaction(['takes', 'audio'], 'readwrite'); tx.objectStore('audio').put(buf, t.id); tx.objectStore('takes').put(recOf(t), t.id); tx.onerror = function () { t.inStore = false; }; }
      catch (e) { t.inStore = false; }
    });
  }
  function storeMeta(t) { if (t.inStore) db().then(function (d) { if (d) try { d.transaction('takes', 'readwrite').objectStore('takes').put(recOf(t), t.id); } catch (e) {} }); }
  function unstore(ids) { db().then(function (d) { if (!d) return; try { var tx = d.transaction(['takes', 'audio'], 'readwrite'); ids.forEach(function (id) { tx.objectStore('takes').delete(id); tx.objectStore('audio').delete(id); }); } catch (e) {} }); }
  function audioOf(id) {
    return db().then(function (d) {
      if (!d) throw new Error('no store');
      return new Promise(function (ok, no) {
        try { var r = d.transaction('audio').objectStore('audio').get(id); r.onsuccess = function () { if (r.result) ok(r.result); else no(new Error('not stored')); }; r.onerror = function () { no(r.error); }; }
        catch (e) { no(e); }
      });
    });
  }
  function fromStore() {                       // the list comes back at once from this browser, ready to play
    return db().then(function (d) {
      if (!d) return;
      return new Promise(function (ok) {
        try {
          var rq = d.transaction('takes').objectStore('takes').openCursor();
          rq.onsuccess = function () {
            var c = rq.result; if (!c) { ok(); return; }
            var v = c.value;
            if (v && v.id && !hidden[v.id]) {
              var t = takes[v.id] || take(v.key + '.wav', v.run);
              if (!t.inStore) { t.inStore = true; t.smime = v.mime; t.storedAt = v.at; if (t.gone) revive(t); }
              meta(t, v.meta || {});
              if (v.name && !names[t.id]) names[t.id] = v.name;
              if (v.stars && !ratings[rkey(t)]) ratings[rkey(t)] = v.stars;
              paint(t);
            }
            c.continue();
          };
          rq.onerror = function () { ok(); };
        } catch (e) { ok(); }
      });
    }).then(function () { layout(); leaderboard(); }, function () {});
  }
  function vanish(t) {                         // a take whose audio is nowhere any more leaves the list
    delete lib[t.id];
    if (playing === t) playing = null;
    delete takes[t.id]; order = order.filter(function (x) { return x !== t; });
    if (t.el && t.el.parentNode) t.el.parentNode.removeChild(t.el);
    keep(); layout();
  }
  function gotAudio(d) {                       // an earlier take sent by the running block, in pieces
    var t = d && takes[d.id]; if (!t || t.blob || typeof d.b64 !== 'string') return;
    if (!t.apieces || t.aparts !== d.parts) { t.apieces = new Array(d.parts); t.aparts = d.parts; t.agot = 0; }
    if (!t.apieces[d.part]) { t.apieces[d.part] = d.b64; t.agot++; }
    if (t.agot !== t.aparts) { fetchProgress(t); return; }
    var pg = t.el && t.el.querySelector('.tk-wave .prog'); if (pg) pg.remove();
    if (t.el) t.el.querySelector('.wait').classList.remove('mini');
    try {
      var bins = t.apieces.map(function (b) { var x = atob(b), u = new Uint8Array(x.length); for (var j = 0; j < x.length; j++) u[j] = x.charCodeAt(j); return u; });
      t.mime = d.mime || 'audio/mpeg'; t.blob = new Blob(bins, { type: t.mime });
    } catch (e) {}
    t.apieces = null; t.fetching = false; t.gone = false; t.decodeAsked = false;
    paint(t);
    if (!t.decoding && !t.src) decode(t);
  }
  function b64bytes(b) { var x = atob(b), u = new Uint8Array(x.length); for (var j = 0; j < x.length; j++) u[j] = x.charCodeAt(j); return u; }
  function fetchProgress(t) {                  // while an earlier take arrives: a progress line, and its waveform drawn as far as it came
    if (!t.el) return;
    var pct = t.agot / t.aparts, wave = t.el.querySelector('.tk-wave'), w = wave.querySelector('.wait');
    var pg = wave.querySelector('.prog'); if (!pg) { pg = document.createElement('div'); pg.className = 'prog'; wave.appendChild(pg); }
    pg.style.width = Math.round(pct * 100) + '%';
    w.style.display = ''; w.textContent = 'fetching' + String.fromCharCode(8230) + ' ' + Math.round(pct * 100) + '%';
    if (t.peaks) w.classList.add('mini');
    if (t.decodingPart || pct - (t.partAt || 0) < 0.15) return;
    var n = 0; while (n < t.aparts && t.apieces[n]) n++;
    if (n < 2) return;
    t.partAt = pct; t.decodingPart = true;
    var parts = t.apieces.slice(0, n).map(b64bytes), size = parts.reduce(function (s, u) { return s + u.length; }, 0), all = new Uint8Array(size), o = 0;
    parts.forEach(function (u) { all.set(u, o); o += u.length; });
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    actx.decodeAudioData(all.buffer, function (ab) {
      t.decodingPart = false;
      if (t.src || (t.peaks && !t.partial)) return;          // the whole take is already here
      var bins = 800, full = (+t.seconds > ab.duration ? +t.seconds : ab.duration / Math.max(0.05, n / t.aparts)) * ab.sampleRate;
      var per = Math.max(1, Math.floor(full / bins)), peaks = new Float32Array(bins), d = ab.getChannelData(0), top = 0;
      for (var i = 0; i < bins; i++) { var a = i * per, b = Math.min(d.length, a + per), m = 0; for (var j = a; j < b; j += 4) { var v = Math.abs(d[j]); if (v > m) m = v; } peaks[i] = m; if (m > top) top = m; }
      if (top > 0) for (i = 0; i < bins; i++) peaks[i] /= top;
      t.peaks = peaks; t.partial = true;
      wave.querySelector('.wait').classList.add('mini'); drawWave(t);
    }, function () { t.decodingPart = false; });
  }
  function libList(d) {                        // the worker's list of earlier takes, at the start of a run
    (d.takes || []).forEach(function (e) {
      if (!e || !e.file || e.run == null) return;
      var st0 = stem(e.file), id = e.run + '|' + st0;
      if (hidden[id]) return;
      var t = takes[id] || take(st0 + '.wav', String(e.run));
      t.pendingLib = true; meta(t, e.meta || {}); paint(t);
    });
  }
  function drop(t) {                           // delete from the list (the files stay in the run's results)
    hidden[t.id] = 1; delete lib[t.id]; delete names[t.id];
    forget([t.id]); unstore([t.id]);
    if (t.audio) t.audio.pause();
    if (playing === t) playing = null;
    if (t.src && t.src.indexOf('blob:') === 0) URL.revokeObjectURL(t.src);
    delete takes[t.id]; order = order.filter(function (x) { return x !== t; });
    if (t.el && t.el.parentNode) t.el.parentNode.removeChild(t.el);
    keep(); layout(); leaderboard();
  }
  function meta(t, d) {
    ['track', 'model', 'seed', 'seconds', 'prompt', 'device', 'made_in_s', 'take', 'repo', 'rate', 'channels', 'bpm', 'quantization', 'mkey'].forEach(function (f) { if (d[f] != null && d[f] !== '') t[f] = d[f]; });
    var mk = d.music_key != null && d.music_key !== '' ? d.music_key : d.key;   // the musical key (t.key is the file stem)
    if (mk != null && mk !== '' && typeof mk === 'string' && mk.indexOf('music_') !== 0) t.mkey = mk;
  }
  function readLive(stream) {
    var from = liveSeen.n && stream.length >= liveSeen.n && stream[liveSeen.n - 1] && stream[liveSeen.n - 1].id === liveSeen.id && liveSeen.id != null ? liveSeen.n : 0;
    for (var i = from; i < stream.length; i++) {
      var s = stream[i], d = s.data || {};
      if (s.channel === 'ttm_library') { libList(d); continue; }
      if (s.channel === 'ttm_audio') { gotAudio(d); continue; }
      if (s.channel !== 'music_clip' || !d.file || typeof d.b64 !== 'string') continue;
      var t = take(d.file, runKey());
      if (hidden[t.id] || t.blob || t.wav) continue;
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
  // ---------------------------------------------------------------- takes of earlier runs handed back by the worker
  var LIBRE = /^r([0-9A-Za-z-]+)__(.+)$/;
  function hiddenStem(st0) { for (var k in hidden) if (k.slice(k.indexOf('|') + 1) === st0) return true; return false; }
  function revive(t) {                       // a take whose old file could not be read gets the file handed back
    if (!t.gone && t.src) return;
    t.gone = false; t.src = null; t.loading = false; t.decoding = false; t.decodeAsked = false; t.wantPlay = false;
    if (t.el) { t.el.classList.remove('tk-gone'); var w = t.el.querySelector('.wait'); w.textContent = 'loading the audio…'; if (!t.peaks) w.style.display = ''; }
  }
  function libFile(f, kind) {
    var m = LIBRE.exec(f.name); if (!m) return false;
    var st0 = stem(m[2]), id = m[1] + '|' + st0; if (hidden[id]) return true;
    var t = takes[id] || take(st0 + '.wav', m[1]);
    var cur = kind === 'mp3' ? t.mp3 : t.wav;
    if (!cur || cur.id !== f.id || t.gone) {
      if (kind === 'mp3') t.mp3 = f; else t.wav = f;
      if (t.gone || (cur && cur.id !== f.id && !t.src)) revive(t);
      t.fromLibrary = true; paint(t);
    }
    return true;
  }
  var pendingForget = saved.forget || [];
  function forget(stems) { stems.forEach(function (s) { if (pendingForget.indexOf(s) < 0) pendingForget.push(s); }); flushForget(); }
  function flushForget() {                   // the running Text to music block removes them from the worker
    if (!pendingForget.length || !ctx.send || !(ctx.run && ctx.run.active)) return;
    var sent = pendingForget.slice();
    try {
      Promise.resolve(ctx.send('ttm_forget', { stems: sent })).then(function () {
        pendingForget = pendingForget.filter(function (s) { return sent.indexOf(s) < 0; }); keep();
      }, function () {});
    } catch (e) {}
  }
  function readFiles() {
    var run = runKey();
    ((ctx.input('music') || {}).files || []).forEach(function (f) { if (/\.(wav|flac|ogg)$/i.test(f.name)) { if (libFile(f, 'wav')) return; if (hidden[run + '|' + stem(f.name)]) return; var t = take(f.name, run); if (!t.wav || t.wav.id !== f.id) { t.wav = f; t.gone = false; paint(t); } } });
    ((ctx.input('mp3') || {}).files || []).forEach(function (f) { if (/\.mp3$/i.test(f.name)) { if (libFile(f, 'mp3')) return; if (hidden[run + '|' + stem(f.name)]) return; var t = take(f.name, run); if (!t.mp3) { t.mp3 = f; paint(t); } } });
    ((ctx.input('table') || {}).files || []).forEach(function (f) {
      if (!/\.csv$/i.test(f.name) || csvSeen[f.id || f.name]) return;
      csvSeen[f.id || f.name] = 1;
      if (/^library\.csv$/i.test(f.name)) {         // settings of the takes handed back
        ctx.files.text(f).then(function (txt) {
          ctx.parseCsv(txt).forEach(function (r) {
            var m = LIBRE.exec(r.file || ''); if (!m) return;
            var t = takes[m[1] + '|' + stem(m[2])];
            if (t) { meta(t, r); paint(t); storeMeta(t); }
          });
          summary();
        });
        return;
      }
      ctx.files.text(f).then(function (txt) {
        ctx.parseCsv(txt).forEach(function (r) { if (r.file) { rows[stem(r.file)] = r; var t = takes[run + '|' + stem(r.file)]; if (t) { meta(t, r); paint(t); remember(t); storeMeta(t); } } });
        if (dirty) { dirty = false; keep(); }
        summary(); leaderboard();
      });
    });
    var tr = ctx.rows ? ctx.rows('table') : null;
    if (tr && tr.length) tr.forEach(function (r) { if (r.file && !rows[stem(r.file)]) rows[stem(r.file)] = r; });
    Object.keys(rows).forEach(function (k) { var t = takes[run + '|' + k]; if (t) meta(t, rows[k]); });
    order.forEach(function (t) { if (t.run === run) remember(t); });
  }

  // ---------------------------------------------------------------- rows
  function fmt(s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function row(t) {
    if (t.el) return t.el;
    var r = document.createElement('div'); r.className = 'tk-row'; r.tabIndex = 0;
    r.innerHTML = '<button class="tk-play" type="button" aria-label="Play">' + PLAY + '</button>'
      + '<div class="tk-info"><div class="tk-name"><b></b><button class="tk-ic tk-ed" type="button" title="Rename">' + PEN + '</button>'
      + '<button class="tk-ic tk-in" type="button" title="Prompt and settings of this take">' + INFO + '</button></div><span class="m"></span></div>'
      + '<div class="tk-wave"><canvas></canvas><div class="wait">loading the audio…</div><div class="tip"></div></div>'
      + '<div class="tk-side"><span class="tk-time">0:00</span><div class="tk-stars"></div></div>'
      + '<div class="tk-dl"><button type="button" data-d="mp3" title="Download the MP3">' + DL + 'MP3</button><button type="button" data-d="wav" title="Download the WAV (lossless)">' + DL + 'WAV</button></div>'
      + '<button class="tk-x" type="button" title="Delete from the list">' + DEL + '</button>'
      + '<div class="tk-det"></div>';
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
    audio.addEventListener('play', function () { playBtn.innerHTML = PAUSE; r.classList.add('cur'); tick(); meter(t); });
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
    r.querySelector('.tk-x').onclick = function () { drop(t); };
    r.querySelector('.tk-in').onclick = function () { var o = r.classList.toggle('open'); this.classList.toggle('on', o); if (o) details(t); };
    r.querySelector('.tk-ed').onclick = function () { rename(t); };
    r.querySelector('.tk-name b').ondblclick = function () { rename(t); };
    r.addEventListener('keydown', function (e) {
      if (e.target !== r) return;
      if (e.key >= '1' && e.key <= '5') { rate(t, +e.key); e.preventDefault(); }
      else if (e.key === '0') { rate(t, 0); e.preventDefault(); }
      else if (e.key === ' ') { toggle(t); e.preventDefault(); }
      else if (e.key === 'Delete') { drop(t); e.preventDefault(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { if (audio.duration) { audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + (e.key === 'ArrowRight' ? 5 : -5))); drawWave(t); } e.preventDefault(); }
    });
    t.el = r;
    return r;
  }
  function has(t) { return !!(t.inStore || t.wav || t.blob || t.mp3); }
  function keyTag(k) { return String(k || '').split(String.fromCharCode(9837)).join('b').split(String.fromCharCode(9839)).join('#').trim().replace(/\s+/g, '-'); }
  function defTitle(t) {                       // Track_<n>_<bpm>BPM_<key>: the number comes from the worker's track counter
    if (t.track) return 'Track_' + t.track + (+t.bpm ? '_' + (+t.bpm) + 'BPM' : '') + (t.mkey && !/^auto/i.test(t.mkey) ? '_' + keyTag(t.mkey) : '');
    var nth = (/_(\d+)_/.exec(t.key) || [])[1]; return 'Take ' + (t.take || (nth ? +nth : t.seq + 1)) + (t.seed != null ? ' ' + String.fromCharCode(183) + ' seed ' + t.seed : '');
  }
  function title(t) { return names[t.id] || defTitle(t); }
  function base(t) {                           // file name for downloads: the name given, else the take's own
    var raw = names[t.id] || (t.track ? defTitle(t) : '');
    var n = raw ? raw.replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) : '';
    return n || t.key;
  }
  function rename(t) {
    var box = t.el && t.el.querySelector('.tk-name'); if (!box || box.querySelector('input')) return;
    var b = box.querySelector('b'), inp = document.createElement('input'), done = false;
    inp.value = names[t.id] || ''; inp.placeholder = defTitle(t); inp.maxLength = 80;
    b.style.display = 'none'; box.insertBefore(inp, b); inp.focus(); inp.select();
    function finish(ok) {
      if (done) return; done = true;
      if (ok) { var v = inp.value.trim(); if (v) names[t.id] = v; else delete names[t.id]; keep(); storeMeta(t); }
      inp.remove(); b.style.display = ''; paint(t); if (t.el.classList.contains('open')) details(t); t.el.focus();
    }
    inp.onkeydown = function (e) { e.stopPropagation(); if (e.key === 'Enter') finish(true); else if (e.key === 'Escape') finish(false); };
    inp.onblur = function () { finish(true); };
  }
  function details(t) {
    var d = t.el.querySelector('.tk-det'), sec = +t.seconds, made = +t.made_in_s;
    var q = String(t.quantization || ''), qs = !q || q === 'none' || q === '0' ? 'none (full precision)' : /bit/.test(q) ? q : q + '-bit';
    var rowsD = [
      ['Track', t.track], ['Model', t.model], ['Length', sec ? fmt(sec) + (sec < 60 ? ' (' + Math.round(sec) + ' s)' : '') : (t.audio && t.audio.duration ? fmt(t.audio.duration) : '')],
      ['Tempo', t.bpm ? t.bpm + ' BPM' : ''], ['Key', t.mkey], ['Seed', t.seed], ['Take', t.take],
      ['Ran on', t.device], ['Quantization', t.quantization != null ? qs : ''], ['Made in', made ? fmt(made) : ''],
      ['Audio', [t.channels ? (+t.channels === 2 ? 'stereo' : 'mono') : '', t.rate ? (+t.rate / 1000) + ' kHz' : ''].filter(Boolean).join(', ')],
      ['Run', /^\d+$/.test(String(t.run)) ? '#' + t.run : t.run], ['File', t.key + '.wav']
    ].filter(function (x) { return x[1] != null && x[1] !== ''; });
    d.innerHTML = '<div class="pr"></div><dl>' + rowsD.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>'
      + (t.prompt ? '<button class="cp" type="button">Copy prompt</button>' : '');
    d.querySelector('.pr').textContent = t.prompt ? t.prompt : 'The prompt of this take has not arrived yet.';
    var cp = d.querySelector('.cp');
    if (cp) cp.onclick = function () {
      var btn = this, ok = function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy prompt'; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(String(t.prompt)).then(ok, function () { ctx.status('Could not copy'); });
    };
  }
  function time(t) { if (t.el) t.el.querySelector('.tk-time').textContent = fmt(t.audio.currentTime) + ' / ' + fmt(t.audio.duration || t.seconds); }
  function paint(t) {
    var r = row(t), s = stars(t);
    var b = r.querySelector('.tk-info b');
    b.textContent = title(t); b.title = names[t.id] ? defTitle(t) : 'Double-click or use the pencil to rename';
    if (/^\d+$/.test(String(t.run))) { var rt = document.createElement('span'); rt.className = 'tk-run'; rt.textContent = '#' + t.run; rt.title = 'Run ' + t.run; b.appendChild(rt); }
    var m = r.querySelector('.tk-info .m');
    m.textContent = [String(t.model || '').split(' · ')[0], t.channels ? (+t.channels === 2 ? 'stereo' : 'mono') : ''].filter(Boolean).join(' · ');
    m.title = [t.prompt, t.made_in_s ? 'made in ' + fmt(t.made_in_s) : '', t.device, t.quantization && t.quantization !== 'none' ? t.quantization : ''].filter(Boolean).join('\n');
    Array.prototype.forEach.call(r.querySelectorAll('.tk-stars button'), function (b, i) { b.classList.toggle('on', i < s); });
    r.classList.toggle('top', s >= 5);
    var pb = r.querySelector('.tk-play'), busy = has(t) && !t.src && !t.gone;
    pb.disabled = !has(t) || !!t.gone; pb.classList.toggle('busy', busy);
    pb.title = t.gone ? 'This take is no longer available' : busy ? 'Loading the audio… (click to play as soon as it is ready)' : 'Play';
    if (!has(t) && t.pendingLib) {
      var wt = r.querySelector('.wait'), live = !!(ctx.run && ctx.run.active && ctx.send);
      wt.style.display = ''; wt.textContent = t.fetching ? 'fetching it from the worker…' : live ? 'press play to fetch it from the worker' : 'plays when this run ends';
      pb.disabled = !live; pb.classList.toggle('busy', !!t.fetching);
      pb.title = live ? 'Fetch this take from the worker and play it' : 'Its file comes back from the worker when this run ends';
    }
    r.querySelector('[data-d="wav"]').disabled = !(t.wav || (t.blob && /wav/.test(t.mime)));
    r.querySelector('[data-d="mp3"]').disabled = !(t.mp3 || (t.blob && /mpeg/.test(t.mime)) || (t.inStore && /mpeg/.test(t.smime || 'audio/mpeg')));
    if (t.inStore && /wav/.test(t.smime || '') && !t.wav) r.querySelector('[data-d="wav"]').disabled = false;
    if (t.audio && !t.audio.duration) time(t);
    if (r.classList.contains('open') && !r.querySelector('.tk-det input')) details(t);
    if (has(t) && !t.peaks && !t.decoding && !t.decodeAsked) watch(t);
    if (!r.parentNode && visible(t)) layout();
  }
  function srcFile(t) { return t.wav || t.mp3; }
  function ensureSrc(t) {
    if (t.src) return Promise.resolve(t.src);
    if (t.blob && !srcFile(t)) { t.src = URL.createObjectURL(t.blob); t.audio.src = t.src; return Promise.resolve(t.src); }
    return ctx.files.url(srcFile(t)).then(function (u) { t.src = u; t.audio.src = u; return u; });
  }
  function toggle(t) {
    try { if (actx && actx.state === 'suspended') actx.resume(); } catch (e) {}
    if (!has(t) && t.pendingLib && ctx.run && ctx.run.active && ctx.send) {   // an earlier take: the running block sends it
      if (!t.fetching) {
        t.fetching = true;
        try { Promise.resolve(ctx.send('ttm_need', { ids: [t.id] })).catch(function () { t.fetching = false; paint(t); }); } catch (e) { t.fetching = false; }
      }
      t.wantPlay = true; paint(t); return;
    }
    if (!has(t) || t.gone) return;
    if (!t.src) {                          // still loading: play as soon as it is ready
      t.wantPlay = !t.wantPlay; if (!t.loading) decode(t);
      if (t.el) t.el.querySelector('.wait').textContent = t.wantPlay ? 'loading the audio… it will play when ready' : 'loading the audio…';
      return;
    }
    if (playing && playing !== t) { playing.audio.pause(); if (playing.el) playing.el.classList.remove('cur'); }
    playing = t;
    if (!t.audio.paused) { t.audio.pause(); return; }
    ensureSrc(t).then(function () { return t.audio.play(); }).catch(function (e) { ctx.status('Cannot play: ' + (e && e.message ? e.message : e)); });
  }
  var an = null, fbuf = null, meterT = 0;
  function meter(t) {                     // levels of the playing take for the Music Studio's rings
    if (!ctx.peer || !t.src || t.src.indexOf('blob:') !== 0) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (!an) { an = actx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0.55; an.connect(actx.destination); fbuf = new Uint8Array(an.frequencyBinCount); }
      if (!t.mnode) { t.mnode = actx.createMediaElementSource(t.audio); t.mnode.connect(an); }
      if (actx.state === 'suspended') actx.resume();
    } catch (e) { return; }
    if (meterT) return;
    meterT = setInterval(function () {
      if (!playing || playing.audio.paused || !playing.mnode) {
        clearInterval(meterT); meterT = 0;
        try { ctx.peer('ttm-level', { stop: true }); } catch (e) {}
        return;
      }
      an.getByteFrequencyData(fbuf);
      var n = fbuf.length, hz = actx.sampleRate / 2 / n;
      var band = function (lo, hi) { var a = Math.max(1, Math.floor(lo / hz)), b = Math.min(n - 1, Math.ceil(hi / hz)), s = 0; for (var i = a; i <= b; i++) s += fbuf[i]; return s / Math.max(1, b - a + 1) / 255; };
      var bs = [band(30, 180), band(180, 2000), band(2000, 9000)];
      try { ctx.peer('ttm-level', { b: bs, l: bs[0] * 0.5 + bs[1] * 0.35 + bs[2] * 0.15 }); } catch (e) {}
    }, 50);
  }
  function tick() {                       // smooth cursor while playing
    cancelAnimationFrame(raf);
    var step = function () { if (playing && !playing.audio.paused) { drawWave(playing); raf = requestAnimationFrame(step); } };
    raf = requestAnimationFrame(step);
  }
  function bytes(t, kind) {
    var f = kind === 'wav' ? t.wav : t.mp3;
    var mine = t.inStore && ((kind === 'mp3') === /mpeg/.test(t.smime || 'audio/mpeg'));
    if (f) return mine ? ctx.files.buffer(f).catch(function () { return audioOf(t.id); }) : ctx.files.buffer(f);
    if (mine) return audioOf(t.id);
    if (t.blob && ((kind === 'wav') === /wav/.test(t.mime))) return t.blob.arrayBuffer();
    return Promise.reject(new Error('no ' + kind.toUpperCase() + ' copy of this take'));
  }
  function download(t, kind, btn) {
    var label = btn.innerHTML; btn.disabled = true; btn.textContent = '…';
    bytes(t, kind).then(function (buf) { return ctx.save(base(t) + '.' + kind, new Blob([buf], { type: kind === 'wav' ? 'audio/wav' : 'audio/mpeg' })); })
      .catch(function (e) { ctx.status('Download failed: ' + (e && e.message ? e.message : e)); })
      .then(function () { btn.innerHTML = label; btn.disabled = false; });
  }

  // ---------------------------------------------------------------- waveforms with the playback cursor
  var io = window.IntersectionObserver ? new IntersectionObserver(function (ents) {
    ents.forEach(function (en) { if (en.isIntersecting) { var t = en.target._take; io.unobserve(en.target); if (t && !t.peaks && !t.decoding) decode(t); } });
  }, { root: null, rootMargin: '200px' }) : null;
  function watch(t) {                          // decode a waveform when its row comes into view (the list can be long)
    t.decodeAsked = true;
    if (!io) { decode(t); return; }
    t.el._take = t; io.observe(t.el);
  }
  function decode(t) {                         // fetch the audio once: it becomes the playback source and the waveform
    t.decoding = true; t.loading = true; t.decodeAsked = true;
    var fromS = !!t.inStore;
    var kind = function () { return t.mp3 ? 'audio/mpeg' : t.blob ? (t.mime || 'audio/mpeg') : 'audio/wav'; };
    var fetchFile = function () { return t.mp3 ? ctx.files.buffer(t.mp3) : t.blob ? t.blob.arrayBuffer() : ctx.files.buffer(t.wav); };
    var mime = fromS ? (t.smime || 'audio/mpeg') : kind();
    var src = fromS ? audioOf(t.id).catch(function (e) {   // the browser copy is missing: the worker's file
      if (!(t.wav || t.mp3 || t.blob)) throw e;
      t.inStore = false; fromS = false; mime = kind(); return fetchFile();
    }) : fetchFile();
    src.then(function (buf) {
      if (!t.src) {
        t.src = URL.createObjectURL(new Blob([buf], { type: mime }));
        t.audio.src = t.src; t.audio.preload = 'auto';
      }
      if (!fromS) store(t, buf.slice(0), mime);
      t.loading = false; paint(t);
      if (t.wantPlay) { t.wantPlay = false; toggle(t); }
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      return new Promise(function (ok, no) { actx.decodeAudioData(buf.slice(0), ok, no); }).catch(function () { t.noWave = true; throw 0; });
    }).then(function (ab) {
      var n = 800, ch = ab.numberOfChannels, len = ab.length, step = Math.max(1, Math.floor(len / n)), peaks = new Float32Array(n);
      for (var c = 0; c < ch; c++) { var d = ab.getChannelData(c); for (var i = 0; i < n; i++) { var m = 0, a = i * step, b = Math.min(len, a + step); for (var j = a; j < b; j += 4) { var v = Math.abs(d[j]); if (v > m) m = v; } if (m > peaks[i]) peaks[i] = m; } }
      var top = 0; for (var q = 0; q < n; q++) if (peaks[q] > top) top = peaks[q];
      if (top > 0) for (q = 0; q < n; q++) peaks[q] /= top;
      t.peaks = peaks; t.partial = false; if (!t.seconds) t.seconds = ab.duration;
      t.el.querySelector('.wait').classList.remove('mini');
      t.el.querySelector('.wait').style.display = 'none'; drawWave(t); time(t);
    }).catch(function () {
      t.loading = false;
      if (t.noWave) { if (t.el) t.el.querySelector('.wait').textContent = 'waveform unavailable'; }
      else if (t.run !== runKey() && !t.src) {
        if (t.pendingLib) { t.wav = null; t.mp3 = null; t.inStore = false; t.decodeAsked = false; paint(t); }
        else vanish(t);
      }
      else { t.gone = true; t.wantPlay = false; if (t.el) { t.el.querySelector('.wait').textContent = 'no longer available on the worker'; t.el.classList.add('tk-gone'); paint(t); } }
    }).then(function () { t.decoding = false; });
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
      g.fillStyle = (i + 0.5) / bars <= pos ? grad : (dark ? 'rgba(200,190,240,.24)' : 'rgba(122,100,170,.32)');
      g.fillRect(x + bw * 0.15, (h - bh) / 2, Math.max(1, bw * 0.7), bh);
    }
    if (t.hover != null) { g.fillStyle = dark ? 'rgba(255,255,255,.35)' : 'rgba(42,27,92,.25)'; g.fillRect(Math.round(t.hover * w), 0, Math.max(1, dpr), h); }
    if (dur && (pos > 0 || !a.paused)) {     // the playback cursor
      var cx = Math.round(pos * w);
      g.fillStyle = dark ? '#f1ecff' : '#2a1b5c'; g.fillRect(cx - dpr, 0, 2 * dpr, h);
      g.beginPath(); g.arc(cx, 3 * dpr, 3.5 * dpr, 0, Math.PI * 2); g.fill();
    }
  }

  // ---------------------------------------------------------------- layout, summary, leaderboard
  function visible(t) { var s = stars(t); return filterBy === 'all' || (filterBy === '4' ? s >= 4 : s === 0); }
  function runNum(t) { var n = parseInt(t.run, 10); return isNaN(n) ? 1e12 : n; }
  function sorted() {
    var a = order.slice();
    if (sortBy === 'best') a.sort(function (x, y) { return stars(y) - stars(x) || x.seq - y.seq; });
    else if (sortBy === 'unrated') a.sort(function (x, y) { return (stars(x) ? 1 : 0) - (stars(y) ? 1 : 0) || x.seq - y.seq; });
    else a.sort(function (x, y) { return (+y.track || 0) - (+x.track || 0) || runNum(y) - runNum(x) || (+x.take || x.seq + 1) - (+y.take || y.seq + 1); });
    return a;
  }
  function layout() {
    var vis = sorted().filter(visible);
    list.replaceChildren.apply(list, vis.map(row));
    if (!order.length) { var e = document.createElement('div'); e.className = 'tk-empty'; e.textContent = 'No takes yet: describe the music in the Music Studio and press Compose. Each take appears here as soon as it is made, and stays until you delete it.'; list.appendChild(e); }
    else if (!vis.length) { var f = document.createElement('div'); f.className = 'tk-empty'; f.textContent = 'No take matches this filter.'; list.appendChild(f); }
    vis.forEach(drawWave);
    summary();
  }
  function summary() {
    var n = order.length, rated = order.filter(function (t) { return stars(t); }), avg = rated.length ? rated.reduce(function (s, t) { return s + stars(t); }, 0) / rated.length : 0;
    var runs = {}; order.forEach(function (t) { runs[t.run] = 1; });
    $('.tk-sum').textContent = n ? n + ' take' + (n > 1 ? 's' : '') + (Object.keys(runs).length > 1 ? ' from ' + Object.keys(runs).length + ' runs' : '') + ' · ' + rated.length + ' rated' + (rated.length ? ' · average ' + avg.toFixed(1) + ' ' + STAR : '') : '';
    $('.tk-sum').title = 'Click a row, then: Space plays, 1-5 rate, 0 clears, arrows skip 5 s';
    $('.tk-top').disabled = !order.some(function (t) { return stars(t) >= 4; });
    $('.tk-zip').disabled = !order.some(has);
    $('.tk-clear').disabled = !order.length;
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
    var out = ['take,name,file,stars,model,seed,seconds,bpm,key,made_in_s,device,prompt'];
    arr.forEach(function (t) { out.push([t.take || t.seq + 1, names[t.id] || '', t.file, stars(t) || '', t.model || '', t.seed, t.seconds, t.bpm, t.mkey, t.made_in_s, t.device, t.prompt].map(cell).join(',')); });
    return new Blob([out.join('\n') + '\n'], { type: 'text/csv' });
  }
  function zip(arr, title, btn) {
    var files = [];
    arr.forEach(function (t) {
      var nm = (/^\d+$/.test(String(t.run)) ? 'run' + t.run + '_' : '') + base(t);
      if (t.wav) files.push({ name: nm + '.wav', file: t.wav }); else if (t.blob && /wav/.test(t.mime)) files.push({ name: nm + '.wav', blob: t.blob });
      if (t.mp3) files.push({ name: nm + '.mp3', file: t.mp3 }); else if (t.blob && /mpeg/.test(t.mime)) files.push({ name: nm + '.mp3', blob: t.blob });
    });
    if (!files.length) { ctx.status('The takes have not arrived yet.'); return; }
    files.push({ name: 'takes.csv', blob: tableOf(arr) });
    var label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Gathering…';
    var done = function () { btn.innerHTML = label; btn.disabled = false; };
    (ctx.saveFiles ? ctx.saveFiles(files, title) : Promise.reject(new Error('this EsaSim version cannot save several files at once'))).then(done).catch(function (e) { done(); ctx.status('Could not gather the takes: ' + e.message); });
  }
  $('.tk-zip').onclick = function () { var vis = sorted().filter(visible); zip(vis, vis.length + ' music takes', this); };
  var clearArm = 0;
  $('.tk-clear').onclick = function () {
    var btn = this;
    if (!clearArm) { clearArm = setTimeout(function () { clearArm = 0; btn.innerHTML = DEL + 'Clear'; }, 3000); btn.textContent = 'Click again to clear all'; return; }
    clearTimeout(clearArm); clearArm = 0; btn.innerHTML = DEL + 'Clear';
    var ids = order.map(function (t) { return t.id; }); forget(ids); unstore(ids);
    order.slice().forEach(function (t) { hidden[t.id] = 1; delete lib[t.id]; delete names[t.id]; if (t.audio) t.audio.pause(); });
    takes = {}; order = []; playing = null; keep(); layout(); leaderboard();
  };
  $('.tk-top').onclick = function () { var best = sorted().filter(function (t) { return stars(t) >= 4; }).sort(function (a, b) { return stars(b) - stars(a); }); zip(best, best.length + ' best-rated music takes', this); };
  $('.tk-csv').onclick = function () {
    var out = ['run,file,stars,model,seconds,prompt,rated_at'];
    Object.keys(ratings).forEach(function (k) { var r = ratings[k], i = k.indexOf('|'); out.push([k.slice(0, i), k.slice(i + 1), r[0], r[1], r[2], r[3], r[4] ? new Date(r[4]).toISOString() : ''].map(cell).join(',')); });
    ctx.save('ratings.csv', new Blob([out.join('\n') + '\n'], { type: 'text/csv' }));
  };

  // ---------------------------------------------------------------- data in
  var lastRun = runKey();
  function load() {
    theme();
    if (runKey() !== lastRun) {            // another run is shown: its takes join the list, the others stay
      lastRun = runKey(); rows = {}; csvSeen = {}; liveSeen = { n: 0, id: null };
    }
    fromLib();
    var stream = [];
    (ctx.ports ? ctx.ports() : []).forEach(function (pt) { var x = ctx.input(pt); if (x && x.stream) stream = stream.concat(x.stream); });
    readLive(stream);
    readFiles();
    flushForget();
    if (dirty) { dirty = false; keep(); }
    var shown = list.querySelectorAll('.tk-row').length, want = order.filter(visible).length;
    if (shown !== want || !shown) layout(); else summary();
    leaderboard();
    if (p.autoplay && !playing && order.length && !ctx.sample) { var first = sorted()[0]; if (first && has(first)) toggle(first); }
    ctx.status('');
  }
  ctx.on('update', load);
  ctx.on('resize', function () { order.forEach(drawWave); });
  ctx.on('run', load);
  try { ctx.on('theme', theme); } catch (e) {}
  setInterval(theme, 1500);                    // the mode can change while the view is open
  load();
  fromStore();
}
