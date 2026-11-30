// ── EsaSim block ──────────────────────────────────────────────────────
// Music Studio (ws-music-studio) · version 9 · view, JavaScript: function render(ctx)
// Describe a soundtrack, pick a model from a dropdown (small to large, MiniMax Music 3 included), type the length and the number of variations, and press Compose: starts a run of the Text to music block
// Workspace: Gianluca De Novi's workspace · Author: Gianluca De Novi
// Saved: 2026-11-30
//
// Inputs   ctx.input("id") gives { files, stream }; ctx.rows("id"), ctx.json("id"), ctx.text("id")
//   status      Stream                    Live progress · several · optional · The Text to music block's live telemetry (channel studio_status)
// Settings ctx.params.key
//   music_node  text      Text to music block = "music"
// EsaSim rewrites these lines from the block's definition each time it is saved: change the definition, not them.
// ── end of EsaSim block header ────────────────────────────────────────

/* Music Studio: describe the soundtrack, pick a model (small to large), the number of variations and the length,
 * then Compose: the view starts a run of the flow with these settings for the Text to music block. */
function render(ctx) {
  var NODE = ctx.params.music_node || 'music';

  // ---------- models, small to large (labels match the Text to music block's Model options)
  var MODELS = [
    { id: 'MusicGen Small · 300M · mono · fast, CPU OK', name: 'MusicGen Small', tier: 'Small', size: '300M', ch: 'mono', rate: '32 kHz', max: 30, hw: 'CPU OK · GPU 3 GB', lic: 'CC-BY-NC', fam: 'musicgen', note: 'Fast sketches; runs well on any CPU.' },
    { id: 'MusicGen Stereo Small · 300M · stereo · CPU OK', name: 'MusicGen Stereo Small', tier: 'Small', size: '300M', ch: 'stereo', rate: '32 kHz', max: 30, hw: 'CPU OK · GPU 3 GB', lic: 'CC-BY-NC', fam: 'musicgen', note: 'The same, with a stereo image.' },
    { id: 'MusicGen Medium · 1.5B · mono', name: 'MusicGen Medium', tier: 'Medium', size: '1.5B', ch: 'mono', rate: '32 kHz', max: 30, hw: 'GPU 6 GB · CPU slow', lic: 'CC-BY-NC', fam: 'musicgen', note: 'Richer arrangements, better prompt following.' },
    { id: 'MusicGen Stereo Medium · 1.5B · stereo', name: 'MusicGen Stereo Medium', tier: 'Medium', size: '1.5B', ch: 'stereo', rate: '32 kHz', max: 30, hw: 'GPU 6 GB · CPU slow', lic: 'CC-BY-NC', fam: 'musicgen', note: 'Medium, in stereo.' },
    { id: 'MusicGen Melody · 1.5B · mono', name: 'MusicGen Melody', tier: 'Medium', size: '1.5B', ch: 'mono', rate: '32 kHz', max: 30, hw: 'GPU 6 GB · CPU slow', lic: 'CC-BY-NC', fam: 'melody', note: 'Trained with melody conditioning; a different flavour from text alone.' },
    { id: 'MusicGen Large · 3.3B · mono (GPU 10 GB)', name: 'MusicGen Large', tier: 'Large', size: '3.3B', ch: 'mono', rate: '32 kHz', max: 30, hw: 'GPU 10 GB', lic: 'CC-BY-NC', fam: 'musicgen', note: 'The best MusicGen.' },
    { id: 'MusicGen Stereo Large · 3.3B · stereo (GPU 10 GB)', name: 'MusicGen Stereo Large', tier: 'Large', size: '3.3B', ch: 'stereo', rate: '32 kHz', max: 30, hw: 'GPU 10 GB', lic: 'CC-BY-NC', fam: 'musicgen', note: 'The best MusicGen, in stereo.' },
    { id: 'Stable Audio Open 1.0 · 1.1B · stereo 44 kHz, 47 s (token)', name: 'Stable Audio Open 1.0', tier: 'Large', size: '1.1B', ch: 'stereo', rate: '44.1 kHz', max: 47, hw: 'GPU 8 GB · token', lic: 'Stability Community', fam: 'stable', note: 'Diffusion: hi-fi loops, beats and textures. Gated: needs a Hugging Face token.' },
    { id: 'ACE-Step 1.5 XL Turbo · 4B · songs with lyrics, 8 steps (GPU)', name: 'ACE-Step 1.5 XL Turbo', tier: 'Songs', size: '4B', ch: 'stereo', rate: '48 kHz', max: 600, hw: 'GPU 8 GB+ (offload)', lic: 'MIT', fam: 'acestep', note: 'Whole songs with vocals and your lyrics, up to 10 min, in 8 steps. Commercial use allowed.' },
    { id: 'ACE-Step 1.5 XL SFT · 4B · best quality, 50 steps (GPU)', name: 'ACE-Step 1.5 XL SFT', tier: 'Songs', size: '4B', ch: 'stereo', rate: '48 kHz', max: 600, hw: 'GPU 8 GB+ (offload)', lic: 'MIT', fam: 'acestep', note: 'The finest ACE-Step: 50 steps, follows guidance.' },
    { id: 'MiniMax Music 3 · 11B · songs with lyrics, 5 min (GPU 24 GB)', name: 'MiniMax Music 3', tier: 'Songs', size: '11B', ch: 'stereo', rate: '44.1 kHz', max: 300, hw: 'GPU 24 GB best · CPU works, slow (8-bit: ~11 GB)', lic: 'MiniMax Community License', fam: 'minimax', note: 'Complete songs up to 5 min with expressive vocals and evolving arrangements; reads the language from the lyrics. The largest model here (~11B).' },
    { id: 'Other Hugging Face model (below)', name: 'Other model', tier: 'Other', size: '?', ch: '', rate: '', max: 600, hw: 'see its card', lic: 'see its card', fam: 'other', note: 'Any MusicGen, Stable Audio, ACE-Step 1.5 or MiniMax Music 3 repository on Hugging Face (set it in Advanced).' }
  ];
  var BY = {}; MODELS.forEach(function (m) { BY[m.id] = m; });
  var IDEAS = [
    ['Cinematic', 'Epic cinematic orchestral soundtrack, soaring strings and French horns, steady timpani pulse, choir swelling into a triumphant climax, heroic and hopeful'],
    ['Lo-fi', 'Lo-fi hip hop beat, dusty vinyl crackle, mellow Rhodes piano chords, soft boom-bap drums, warm bass, relaxed late-night study mood, 80 BPM'],
    ['Synthwave', '80s synthwave, driving analog bass arpeggio, gated reverb drums, shimmering pads and a bright lead synth, neon night drive'],
    ['Ambient', 'Slow evolving ambient soundscape, airy pads, distant piano notes, gentle field-recording textures, calm and spacious, no drums'],
    ['Jazz', 'Smoky jazz trio, brushed drums, walking upright bass, expressive piano solo, intimate late-night club'],
    ['Rock', 'Anthemic rock, overdriven electric guitars, powerful drums, big chorus energy, stadium feel, 128 BPM'],
    ['Trailer', 'Dark tension trailer music, pulsing low brass hits, ticking percussion, rising risers and a massive final impact'],
    ['Piano', 'Emotional solo piano ballad, gentle melody over warm sustained chords, reflective and tender'],
    ['Chiptune', 'Upbeat 8-bit chiptune video game theme, square-wave melody, fast arpeggios, retro arcade energy'],
    ['Afrobeat', 'Joyful Afrobeat groove, syncopated percussion, bright guitar riffs, punchy horns, warm bass, danceable']
  ];
  var KEYS = ['Auto', 'C major', 'G major', 'D major', 'A major', 'E major', 'F major', 'B♭ major', 'E♭ major', 'A minor', 'E minor', 'B minor', 'D minor', 'G minor', 'C minor', 'F♯ minor'];
  var LANGS = [['en', 'English'], ['it', 'Italian'], ['fr', 'French'], ['es', 'Spanish'], ['de', 'German'], ['pt', 'Portuguese'], ['ja', 'Japanese'], ['zh', 'Chinese'], ['ko', 'Korean'], ['ru', 'Russian']];

  // ---------- state, kept between runs
  var defaults = { prompt: IDEAS[0][1], model: MODELS[0].id, count: 4, seconds: 15, bpm: 0, key: 'Auto', lyrics: '', language: 'en',
    seed: 1, steps: 0, guidance: 0, negative: 'low quality, distorted, noise', device: 'Auto (GPU if present)', quant: 'None (full precision)', model_id: '', custom_family: 'MusicGen' };
  var QUANTS = ['None (full precision)', '8-bit (about half the memory)', '4-bit (about a third, experimental)'];
  var MEM = { '300M': 1.2, '1.5B': 3.5, '3.3B': 7, '1.1B': 3, '4B': 10, '11B': 23 };   // GB in 16-bit, roughly
  function qbits() { return /^8/.test(st.quant) ? 8 : /^4/.test(st.quant) ? 4 : 0; }
  var st = Object.assign({}, defaults, (ctx.state && ctx.state.settings) || {});
  if (!BY[st.model]) st.model = MODELS[0].id;
  var busy = false, msg = '';
  function persist(sync) { if (ctx.saveState) ctx.saveState({ settings: st }, !!sync); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cur() { return BY[st.model]; }
  function fam() { var m = cur(); return m.fam === 'other' ? ({ 'MusicGen': 'musicgen', 'MusicGen Melody': 'melody', 'Stable Audio': 'stable', 'ACE-Step 1.5': 'acestep', 'MiniMax Music 3': 'minimax' })[st.custom_family] || 'musicgen' : m.fam; }
  function maxLen() { return { musicgen: 30, melody: 30, stable: 47, acestep: 600, minimax: 300 }[fam()]; }
  function song() { return fam() === 'acestep' || fam() === 'minimax'; }
  function minLen() { return song() ? 10 : 1; }

  // ---------- layout
  var css = '<style>'
    + '.ms{display:flex;flex-direction:column;gap:14px;padding:16px;box-sizing:border-box;font-size:13px}.ms *{box-sizing:border-box}'
    + '.ms-card{border:1px solid var(--line,#8894a033);border-radius:12px;padding:14px 16px;background:var(--panel,transparent);display:flex;flex-direction:column;gap:12px}'
    + '.ms-h{display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px}'
    + '.ms-step{width:22px;height:22px;border-radius:50%;background:var(--accent,#2f4ae0);color:#fff;font-size:12px;display:inline-flex;align-items:center;justify-content:center}'
    + '.ms-sub{font-weight:400;color:var(--muted,#8894a0);font-size:12px;margin-left:auto}'
    + '.ms-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}'
    + '.ms-f{display:flex;flex-direction:column;gap:5px;min-width:0}.ms-f>span{font-size:12px;color:var(--muted,#8894a0);font-weight:600}'
    + '.ms select,.ms input[type=number],.ms input[type=text],.ms textarea{width:100%;padding:8px 10px;border-radius:8px;border:1px solid var(--line,#8894a055);background:var(--bg,transparent);color:inherit;font:inherit}'
    + '.ms textarea{line-height:1.5;resize:vertical}.ms-prompt{font-size:15px!important;min-height:84px}'
    + '.ms-hint{font-size:12px;color:var(--muted,#8894a0)}'
    + '.ms-ideas{display:flex;flex-wrap:wrap;gap:6px}.ms-idea{font:12px inherit;border:1px solid var(--line,#8894a044);background:transparent;color:inherit;border-radius:999px;padding:4px 11px;cursor:pointer}'
    + '.ms-idea:hover{border-color:var(--accent,#2f4ae0)}'
    + '.ms-mline{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12px}.ms-chip{padding:2px 9px;border-radius:999px;background:var(--panel-2,#90909022);font-size:11.5px}'
    + '.ms-desc{padding:9px 12px;border-radius:8px;background:var(--panel-2,#90909018);font-size:12.5px;border-left:3px solid var(--accent,#2f4ae0)}'
    + '.ms-n{display:flex;gap:6px;align-items:center}.ms-n button{font:600 12px inherit;border:1px solid var(--line,#8894a044);background:transparent;color:inherit;border-radius:7px;padding:6px 10px;cursor:pointer}'
    + '.ms-n button.on{background:var(--accent,#2f4ae0);border-color:var(--accent,#2f4ae0);color:#fff}.ms-n input{width:76px!important}'
    + '.ms-s{display:flex;flex-direction:column;gap:4px}.ms-s>div{display:flex;justify-content:space-between;font-size:12px;color:var(--muted,#8894a0);font-weight:600}.ms-s b{color:inherit;font-variant-numeric:tabular-nums}'
    + '.ms-s input{width:100%;accent-color:var(--accent,#2f4ae0)}'
    + '.ms details{border-top:1px solid var(--line,#8894a022);padding-top:10px}.ms summary{cursor:pointer;font-weight:600;font-size:12.5px}'
    + '.ms-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap}'
    + '.ms-go{padding:11px 26px!important;font-size:14px!important;font-weight:700!important;border-radius:10px!important}'
    + '.ms-prog{height:6px;background:var(--panel-2,#90909025);border-radius:6px;overflow:hidden}.ms-prog>div{height:100%;width:0;background:var(--accent,#2f4ae0);transition:width .3s}'
    + '.ms-spin{width:18px;height:18px;border:2.5px solid var(--line,#8894a045);border-top-color:var(--accent,#2f4ae0);border-radius:50%;animation:ms-spin 1s linear infinite;display:none;flex-shrink:0}'
    + '@keyframes ms-spin{to{transform:rotate(360deg)}}.ms-warn{color:var(--warn,#d97706)}'
    + '</style>';
  function field(label, inner, span) { return '<label class="ms-f"' + (span ? ' style="grid-column:span ' + span + '"' : '') + '><span>' + label + '</span>' + inner + '</label>'; }
  ctx.el.innerHTML = css + '<div class="ms">'
    + '<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px;flex-wrap:wrap"><div><div style="font-size:22px;font-weight:800;letter-spacing:-.03em">Music Studio</div>'
    + '<div class="ms-hint">Describe a soundtrack; open Hugging Face models compose it on your GPU or CPU.</div></div><span class="ms-hint" data-o="run"></span></div>'
    // 1 describe
    + '<div class="ms-card"><div class="ms-h"><span class="ms-step">1</span>Describe the music<span class="ms-sub">genre · mood · instruments · tempo · how it evolves</span></div>'
    + '<textarea class="ms-prompt" data-k="prompt" placeholder="e.g. Warm acoustic folk, fingerpicked guitar and soft cello, nostalgic and hopeful, 90 BPM"></textarea>'
    + '<div class="ms-ideas" data-o="ideas"></div></div>'
    // 2 model
    + '<div class="ms-card"><div class="ms-h"><span class="ms-step">2</span>Model<span class="ms-sub">small → sophisticated</span></div>'
    + '<select data-o="models" style="font-size:14px;font-weight:600"></select><div class="ms-mline" data-o="mline"></div><div class="ms-desc" data-o="mdesc"></div></div>'
    // 3 shape
    + '<div class="ms-card"><div class="ms-h"><span class="ms-step">3</span>Variations &amp; shape<span class="ms-sub" data-o="est"></span></div>'
    + '<div class="ms-row">'
    + field('Variations', '<div class="ms-n" data-o="counts"><button type="button" data-c="1">1</button><button type="button" data-c="2">2</button><button type="button" data-c="4">4</button><button type="button" data-c="8">8</button><input type="number" data-k="count" min="1" max="50" step="1"></div>', 2)
    + field('Length of the soundtrack', '<input type="text" data-o="lentext" inputmode="numeric" placeholder="e.g. 45 or 2:30" title="Seconds (90), minutes:seconds (1:30) or with units (2m 30s)">')
    + '<div class="ms-s"><div><span>&nbsp;</span><b data-o="lenv"></b></div><input type="range" data-k="seconds" step="1"></div>'
    + '</div><div class="ms-row">'
    + field('Tempo (BPM, 0 = free)', '<input type="number" data-k="bpm" min="0" max="300" step="1">')
    + field('Key', '<select data-k="key">' + KEYS.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select>')
    + field('Run on', '<select data-k="device"><option>Auto (GPU if present)</option><option>NVIDIA GPU</option><option>CPU</option></select>')
    + field('Quantization', '<select data-k="quant" title="Shrinks the large parts of the model to 8- or 4-bit weights when it loads, for machines with less memory">' + QUANTS.map(function (q) { return '<option>' + q + '</option>'; }).join('') + '</select>')
    + '</div></div>'
    // 4 lyrics (ACE-Step, MiniMax Music 3)
    + '<div class="ms-card" data-o="lyr"><div class="ms-h"><span class="ms-step">4</span>Lyrics<span class="ms-sub">the song models sing them · empty = instrumental</span></div>'
    + '<textarea data-k="lyrics" rows="7" placeholder="[verse]\nCity lights are fading slow\nOne more road and one more show\n[chorus]\nWe are the echo in the night\n…"></textarea>'
    + '<div class="ms-row" data-o="langrow">' + field('Vocal language', '<select data-k="language">' + LANGS.map(function (l) { return '<option value="' + l[0] + '">' + l[1] + '</option>'; }).join('') + '</select>')
    + '<div class="ms-hint" style="align-self:end">Tags: [intro] [verse] [pre-chorus] [chorus] [bridge] [outro]. One line per sung phrase.</div></div></div>'
    // advanced
    + '<div class="ms-card"><details data-o="adv"><summary>Advanced: seed, steps, guidance, negative prompt, other model</summary><div class="ms-row" style="padding-top:12px">'
    + field('First seed (0 = random)', '<input type="number" data-k="seed" min="0" max="2147483647" step="1">')
    + field('Steps (0 = model\'s own)', '<input type="number" data-k="steps" min="0" max="200" step="1">')
    + field('Guidance (0 = model\'s own)', '<input type="number" data-k="guidance" min="0" max="20" step="0.5">')
    + field('Negative prompt (Stable Audio)', '<input type="text" data-k="negative">', 2)
    + field('Other model (owner/name)', '<input type="text" data-k="model_id" placeholder="facebook/musicgen-small">')
    + field('Its family', '<select data-k="custom_family"><option>MusicGen</option><option>MusicGen Melody</option><option>Stable Audio</option><option>ACE-Step 1.5</option><option>MiniMax Music 3</option></select>')
    + '</div><div class="ms-hint" style="padding-top:8px">Take k uses seed First seed + k − 1: the same seed and settings give the same take again. MusicGen\'s length sets its steps; Turbo ignores guidance.</div></details></div>'
    // go
    + '<div class="ms-card"><div class="ms-bar"><button class="viz-btn primary ms-go" data-o="go">♪ Compose</button><span class="ms-hint" data-o="sum"></span><span class="ms-hint" style="margin-left:auto">Ctrl + Enter</span></div>'
    + '<div style="display:flex;gap:10px;align-items:center"><div class="ms-spin" data-o="spin"></div><div style="flex:1;min-width:0"><div data-o="phase" style="font-weight:650">Ready</div><div class="ms-hint" data-o="detail">Describe the music and press Compose.</div></div><b class="ms-hint" data-o="pct">0%</b></div>'
    + '<div class="ms-prog"><div data-o="bar"></div></div><div class="ms-hint" data-o="events" style="max-height:110px;overflow:auto;display:flex;flex-direction:column;gap:2px"></div></div>'
    + '</div>';
  function o(k) { return ctx.el.querySelector('[data-o="' + k + '"]'); }
  function k(key) { return ctx.el.querySelector('[data-k="' + key + '"]'); }

  // ---------- ideas
  IDEAS.forEach(function (it) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ms-idea'; b.textContent = it[0]; b.title = it[1];
    b.onclick = function () { st.prompt = it[1]; k('prompt').value = it[1]; persist(); };
    o('ideas').appendChild(b);
  });

  // ---------- model dropdown
  function drawModels() {
    var sel = o('models'), html = '';
    [['Small', 'Small · quick sketches'], ['Medium', 'Medium'], ['Large', 'Large'], ['Songs', 'Songs with vocals & lyrics'], ['Other', 'Other']].forEach(function (g) {
      var ms = MODELS.filter(function (m) { return m.tier === g[0]; });
      html += '<optgroup label="' + esc(g[1]) + '">' + ms.map(function (m) {
        return '<option value="' + esc(m.id) + '">' + esc(m.name + (m.size !== '?' ? '  ·  ' + m.size : '') + (m.fam !== 'other' ? '  ·  ' + m.ch + ', up to ' + (m.max >= 60 ? m.max / 60 + ' min' : m.max + ' s') : '')) + '</option>';
      }).join('') + '</optgroup>';
    });
    sel.innerHTML = html; sel.value = st.model;
    var m = cur();
    o('mline').innerHTML = [m.size !== '?' ? m.size + ' parameters' : '', m.ch, m.rate, m.fam === 'other' ? '' : 'up to ' + fmtLen(m.max), m.hw, m.lic].filter(Boolean).map(function (t) { return '<span class="ms-chip">' + esc(t) + '</span>'; }).join('');
    o('mdesc').innerHTML = '<b>' + esc(m.name) + '</b> — ' + esc(m.note);
    o('lyr').style.display = song() ? '' : 'none';
    o('langrow').style.display = fam() === 'acestep' ? '' : 'none';
  }
  o('models').addEventListener('change', function () {
    var m = BY[o('models').value]; if (!m) return;
    st.model = m.id;
    if ((m.fam === 'acestep' || m.fam === 'minimax') && st.seconds < 30) st.seconds = 60;
    persist(); drawModels(); syncShape(); if (m.fam === 'other') o('adv').open = true;
  });

  // ---------- plain fields
  ['prompt', 'count', 'bpm', 'key', 'device', 'quant', 'lyrics', 'language', 'seed', 'steps', 'guidance', 'negative', 'model_id', 'custom_family'].forEach(function (key) {
    var e = k(key); e.value = st[key];
    function upd() { st[key] = e.type === 'number' ? Number(e.value) : e.value; persist(); if (key === 'count') syncCounts(); if (key === 'custom_family') { drawModels(); syncShape(); } syncSummary(); }
    e.addEventListener('input', upd); e.addEventListener('change', upd);
  });
  Array.prototype.forEach.call(o('counts').querySelectorAll('button'), function (b) {
    b.onclick = function () { st.count = +b.getAttribute('data-c'); k('count').value = st.count; persist(); syncCounts(); syncSummary(); };
  });
  function syncCounts() { Array.prototype.forEach.call(o('counts').querySelectorAll('button'), function (b) { b.classList.toggle('on', +b.getAttribute('data-c') === +st.count); }); }
  var len = k('seconds');
  function fmtLen(s) { s = Math.round(s); return s >= 60 ? Math.floor(s / 60) + ' min ' + (s % 60 ? s % 60 + ' s' : '') : s + ' s'; }
  function parseLen(t) {            // 90 · 1:30 · 2m 30s · 2 min · 45s
    t = String(t || '').trim().toLowerCase().replace(',', '.');
    if (!t) return NaN;
    var m = t.match(/^(\d+):(\d{1,2})$/); if (m) return +m[1] * 60 + +m[2];
    m = t.match(/^(?:(\d+(?:\.\d+)?)\s*m(?:in(?:utes?)?)?)?\s*(?:(\d+(?:\.\d+)?)\s*s(?:ec(?:onds?)?)?)?$/);
    if (m && (m[1] || m[2])) return (+m[1] || 0) * 60 + (+m[2] || 0);
    return /^\d+(\.\d+)?$/.test(t) ? +t : NaN;
  }
  function showLen(fromText) {
    o('lenv').textContent = fmtLen(st.seconds) + ' · range ' + fmtLen(minLen()) + '–' + fmtLen(maxLen());
    if (!fromText) o('lentext').value = st.seconds >= 60 ? Math.floor(st.seconds / 60) + ':' + ('0' + Math.round(st.seconds % 60)).slice(-2) : String(Math.round(st.seconds));
  }
  function syncShape() {
    len.min = minLen(); len.max = maxLen(); len.step = maxLen() > 60 ? 5 : 1;
    st.seconds = Math.max(minLen(), Math.min(maxLen(), +st.seconds || 15)); len.value = st.seconds;
    showLen(false); syncSummary();
  }
  len.addEventListener('input', function () { st.seconds = +len.value; showLen(false); persist(); syncSummary(); });
  o('lentext').addEventListener('input', function () {
    var v = parseLen(o('lentext').value), bad = !(v > 0);
    o('lentext').style.borderColor = bad || v < minLen() || v > maxLen() ? 'var(--warn,#d97706)' : '';
    if (bad) return;
    st.seconds = Math.max(minLen(), Math.min(maxLen(), Math.round(v))); len.value = st.seconds; showLen(true); persist(); syncSummary();
  });
  o('lentext').addEventListener('change', function () { o('lentext').style.borderColor = ''; showLen(false); });
  function syncSummary() {
    var m = cur(), n = Math.max(1, Math.min(50, Math.floor(+st.count || 1)));
    o('sum').textContent = n + ' × ' + fmtLen(st.seconds) + ' with ' + m.name;
    var gpuMin = { '300M': 0.2, '1.5B': 0.6, '3.3B': 1.2, '1.1B': 0.4, '4B': 0.15, '11B': 1.5, '?': 0.5 }[m.size] || 0.5;   // seconds of compute per second of music, rough
    var cpu = st.device === 'CPU';
    var per = st.seconds * gpuMin * (cpu ? (m.size === '300M' ? 6 : m.size === '11B' ? 145 : 25) : 1) + (song() && cpu ? 120 : 0);
    var tot = n * per;
    var mem = MEM[m.size] ? MEM[m.size] * { 0: 1, 8: 0.55, 4: 0.35 }[qbits()] : 0;
    o('est').innerHTML = 'rough time on ' + (cpu ? 'a CPU' : 'a GPU') + ': ' + (tot < 90 ? Math.max(5, Math.round(tot)) + ' s' : tot < 7200 ? Math.round(tot / 60) + ' min' : (tot / 3600).toFixed(1) + ' h') + ' + model load'
      + (mem ? ' · model memory ≈ ' + (mem < 10 ? mem.toFixed(1) : Math.round(mem)) + ' GB' + (qbits() ? ' (' + qbits() + '-bit)' : '') : '')
      + (fam() === 'minimax' && cpu ? ' · <span class="ms-warn">slow on CPU: use 8-bit, 1 variation and a short length</span>'
        : fam() === 'minimax' && st.device !== 'NVIDIA GPU' ? ' · <span class="ms-warn">on a worker without a usable GPU it runs on the CPU, very slowly</span>'
        : cpu && (fam() === 'acestep' || fam() === 'stable' || m.size === '3.3B') ? ' · <span class="ms-warn">slow on CPU</span>' : '');
  }

  // ---------- run
  function params() {
    var n = Math.max(1, Math.min(50, Math.floor(+st.count || 1)));
    var p = { prompt: String(st.prompt || '').trim(), model: st.model, count: n, seconds: Math.round(+st.seconds || 15), bpm: Math.max(0, Math.floor(+st.bpm || 0)),
      key: st.key, lyrics: song() ? String(st.lyrics || '') : '', language: st.language, seed: Math.max(0, Math.floor(+st.seed || 0)),
      steps: Math.max(0, Math.floor(+st.steps || 0)), guidance: Math.max(0, +st.guidance || 0), negative: String(st.negative || ''), device: st.device,
      model_id: String(st.model_id || '').trim(), custom_family: st.custom_family, quant: QUANTS.indexOf(st.quant) >= 0 ? st.quant : QUANTS[0] };
    var out = {}; out[NODE] = p; return out;
  }
  function start() {
    if (busy || (ctx.run && ctx.run.active)) return;
    if (!String(st.prompt || '').trim()) { msg = 'Describe the music first.'; k('prompt').focus(); refresh(); return; }
    if (cur().fam === 'other' && !String(st.model_id || '').trim()) { msg = 'Other model: write its Hugging Face id in Advanced.'; o('adv').open = true; refresh(); return; }
    persist(true); busy = true; msg = ''; refresh();
    ctx.run({ params: params() }).then(function () { busy = false; refresh(); }, function (e) { busy = false; msg = e && e.message ? e.message : 'Could not start the run.'; refresh(); });
  }
  o('go').addEventListener('click', start);
  ctx.el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); start(); } });

  function refresh() {
    var active = !!(busy || (ctx.run && ctx.run.active));
    o('go').disabled = active;
    o('run').textContent = ctx.run && ctx.run.id ? 'Run #' + ctx.run.id + ' · ' + (ctx.run.status || '') : '';
    var items = [];
    ((ctx.input('status') || {}).stream || []).forEach(function (it) { if (it.channel === 'studio_status' && it.data && typeof it.data === 'object') items.push(it.data); });
    var last = items.length ? items[items.length - 1] : null;
    var pct = last ? (+last.percent || 0) : 0;
    var failed = !active && ctx.run && ['failed', 'canceled', 'lost'].indexOf(ctx.run.status) >= 0;
    var done = !active && ctx.run && ctx.run.status === 'succeeded';
    if (done) pct = 100;
    o('spin').style.display = active ? 'block' : 'none';
    var phase = last && last.phase === 'installing' ? 'Installing the music runtime (first run only)' : last && last.phase === 'loading' ? 'Loading the model' : 'Composing';
    o('phase').textContent = msg ? msg : failed ? 'Run ' + ctx.run.status + (last && last.phase === 'failed' ? ': ' + last.message : '') : done ? '✓ Done — listen and rate the takes' : active ? phase : 'Ready';
    o('detail').textContent = failed ? 'Open the run log for the details.' : last ? last.message : (active ? 'Waiting for a worker…' : 'Describe the music and press Compose.');
    o('bar').style.width = Math.round(pct) + '%'; o('pct').textContent = Math.round(pct) + '%';
    var seen = {}, ev = [];
    items.forEach(function (d) { if (d.message && !d.heartbeat && d.phase !== 'generating' && !seen[d.message]) { seen[d.message] = 1; ev.push(d.message); } });
    o('events').replaceChildren.apply(o('events'), ev.slice(-6).reverse().map(function (t) { var x = document.createElement('div'); x.textContent = '• ' + t; return x; }));
  }
  ctx.on('update', refresh);
  ctx.on('run', function () { msg = ''; refresh(); });
  drawModels(); syncCounts(); syncShape(); refresh();
  k('device').addEventListener('change', syncSummary);
}
