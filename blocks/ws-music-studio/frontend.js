// ── EsaSim block ──────────────────────────────────────────────────────
// Music Studio (ws-music-studio) · version 26 · view, JavaScript: function render(ctx)
// A three-step music studio: a gear for the model, GPU/CPU and quantization; 1 describe what you want to hear, 2 tempo, key, length and lyrics, 3 how many variations, then Compose: starts a run of the T
// Workspace: Gianluca De Novi's workspace · Author: Gianluca De Novi
// Saved: 2026-11-30
//
// Inputs   ctx.input("id") gives { files, stream }; ctx.rows("id"), ctx.json("id"), ctx.text("id")
//   status      Stream                    Live progress · several · optional · The Text to music block's live telemetry (channel studio_status)
// Settings ctx.params.key
//   music_node  text      Text to music block = "music"
// EsaSim rewrites these lines from the block's definition each time it is saved: change the definition, not them.
// ── end of EsaSim block header ────────────────────────────────────────

/* Music Studio, three steps: 1 describe what you want to hear · 2 tempo, key, length (and lyrics for the song models)
 * · 3 how many variations, then Compose. The gear opens the settings: model, where it runs, quantization, advanced.
 * The view starts a run of the flow with these settings for the Text to music block (ctx.run). */
function render(ctx) {
  var NODE = ctx.params.music_node || 'music';

  // ---------- models, small to large (ids match the Text to music block's Model options)
  var MODELS = [
    { id: 'MusicGen Small · 300M · mono · fast, CPU OK', name: 'MusicGen Small', tier: 'Small', size: '300M', ch: 'mono', rate: '32 kHz', max: 30, hw: 'CPU OK · GPU 3 GB', lic: 'CC-BY-NC', fam: 'musicgen', note: 'Fast sketches; runs well on any CPU.' },
    { id: 'MusicGen Stereo Small · 300M · stereo · CPU OK', name: 'MusicGen Stereo Small', tier: 'Small', size: '300M', ch: 'stereo', rate: '32 kHz', max: 30, hw: 'CPU OK · GPU 3 GB', lic: 'CC-BY-NC', fam: 'musicgen', note: 'The same, with a stereo image.' },
    { id: 'MusicGen Medium · 1.5B · mono', name: 'MusicGen Medium', tier: 'Medium', size: '1.5B', ch: 'mono', rate: '32 kHz', max: 30, hw: 'GPU 6 GB · CPU slow', lic: 'CC-BY-NC', fam: 'musicgen', note: 'Richer arrangements, better prompt following.' },
    { id: 'MusicGen Stereo Medium · 1.5B · stereo', name: 'MusicGen Stereo Medium', tier: 'Medium', size: '1.5B', ch: 'stereo', rate: '32 kHz', max: 30, hw: 'GPU 6 GB · CPU slow', lic: 'CC-BY-NC', fam: 'musicgen', note: 'Medium, in stereo.' },
    { id: 'MusicGen Melody · 1.5B · mono', name: 'MusicGen Melody', tier: 'Medium', size: '1.5B', ch: 'mono', rate: '32 kHz', max: 30, hw: 'GPU 6 GB · CPU slow', lic: 'CC-BY-NC', fam: 'melody', note: 'Trained with melody conditioning; a different flavour from text alone.' },
    { id: 'MusicGen Large · 3.3B · mono (GPU 10 GB)', name: 'MusicGen Large', tier: 'Large', size: '3.3B', ch: 'mono', rate: '32 kHz', max: 30, hw: 'GPU 10 GB', lic: 'CC-BY-NC', fam: 'musicgen', note: 'The best MusicGen.' },
    { id: 'MusicGen Stereo Large · 3.3B · stereo (GPU 10 GB)', name: 'MusicGen Stereo Large', tier: 'Large', size: '3.3B', ch: 'stereo', rate: '32 kHz', max: 30, hw: 'GPU 10 GB', lic: 'CC-BY-NC', fam: 'musicgen', note: 'The best MusicGen, in stereo.' },
    { id: 'Stable Audio Open 1.0 · 1.1B · stereo 44 kHz, 47 s (token)', name: 'Stable Audio Open 1.0', tier: 'Large', size: '1.1B', ch: 'stereo', rate: '44.1 kHz', max: 47, hw: 'GPU 8 GB · token', lic: 'Stability Community', fam: 'stable', note: 'Diffusion: hi-fi loops, beats and textures. Gated: needs a Hugging Face token.' },
    { id: 'ACE-Step 1.5 XL Turbo · 4B · songs with lyrics, 8 steps (GPU)', name: 'ACE-Step 1.5 XL Turbo', tier: 'Songs', size: '4B', ch: 'stereo', rate: '48 kHz', max: 600, hw: 'GPU 8 GB+ (offload)', lic: 'MIT', fam: 'acestep', note: 'Whole pieces of exactly the length you ask, with vocals if you give lyrics, up to 10 min, in 8 steps. Commercial use allowed.' },
    { id: 'ACE-Step 1.5 XL SFT · 4B · best quality, 50 steps (GPU)', name: 'ACE-Step 1.5 XL SFT', tier: 'Songs', size: '4B', ch: 'stereo', rate: '48 kHz', max: 600, hw: 'GPU 8 GB+ (offload)', lic: 'MIT', fam: 'acestep', note: 'The finest ACE-Step: 50 steps, follows guidance.' },
    { id: 'MiniMax Music 3 · 11B · songs with lyrics, 5 min (GPU 24 GB)', name: 'MiniMax Music 3', tier: 'Songs', size: '11B', ch: 'stereo', rate: '44.1 kHz', max: 300, hw: 'GPU 24 GB best · 8 GB with offload · CPU slow', lic: 'MiniMax Community License', fam: 'minimax', note: 'Complete songs with expressive vocals; it decides where a song ends, so instrumentals may come out shorter than asked. The largest model here (~11B).' },
    { id: 'Other Hugging Face model (below)', name: 'Other model', tier: 'Other', size: '?', ch: '', rate: '', max: 600, hw: 'see its card', lic: 'see its card', fam: 'other', note: 'Any MusicGen, Stable Audio, ACE-Step 1.5 or MiniMax Music 3 repository on Hugging Face (set its id below).' }
  ];
  var BY = {}; MODELS.forEach(function (m) { BY[m.id] = m; });
  // presets: [label, prompt, bpm, key]
  var IDEAS = [
    ['Cinematic', 'Epic cinematic orchestral soundtrack, soaring strings and French horns, steady timpani pulse, choir swelling into a triumphant climax, heroic and hopeful', 90, 'D minor'],
    ['Lo-fi', 'Lo-fi hip hop beat, dusty vinyl crackle, mellow Rhodes piano chords, soft boom-bap drums, warm bass, relaxed late-night study mood', 80, 'F major'],
    ['Synthwave', '80s synthwave, driving analog bass arpeggio, gated reverb drums, shimmering pads and a bright lead synth, neon night drive', 110, 'A minor'],
    ['Ambient', 'Slow evolving ambient soundscape, airy pads, distant piano notes, gentle field-recording textures, calm and spacious, no drums', 0, 'Auto'],
    ['Jazz', 'Smoky jazz trio, brushed drums, walking upright bass, expressive piano solo, intimate late-night club', 120, 'B♭ major'],
    ['Rock', 'Anthemic rock, overdriven electric guitars, powerful drums, big chorus energy, stadium feel', 128, 'E minor'],
    ['Dark electronic', 'Dark atmospheric electronic music, deep sub basses, pulsing synths, sense of mystery and discovery', 100, 'C minor'],
    ['Trailer', 'Dark tension trailer music, pulsing low brass hits, ticking percussion, rising risers and a massive final impact', 100, 'C minor'],
    ['Piano', 'Emotional solo piano ballad, gentle melody over warm sustained chords, reflective and tender', 70, 'E♭ major'],
    ['Chiptune', 'Upbeat 8-bit chiptune video game theme, square-wave melody, fast arpeggios, retro arcade energy', 150, 'C major'],
    ['Afrobeat', 'Joyful Afrobeat groove, syncopated percussion, bright guitar riffs, punchy horns, warm bass, danceable', 105, 'G major']
  ];
  var KEYS = ['Auto', 'C major', 'G major', 'D major', 'A major', 'E major', 'F major', 'B♭ major', 'E♭ major', 'A minor', 'E minor', 'B minor', 'D minor', 'G minor', 'C minor', 'F♯ minor'];
  var LANGS = [['en', 'English'], ['it', 'Italian'], ['fr', 'French'], ['es', 'Spanish'], ['de', 'German'], ['pt', 'Portuguese'], ['ja', 'Japanese'], ['zh', 'Chinese'], ['ko', 'Korean'], ['ru', 'Russian']];
  var QUANTS = ['None (full precision)', '8-bit (about half the memory)', '4-bit (about a third, experimental)'];
  var DEVICES = ['Auto (GPU if present)', 'NVIDIA GPU', 'CPU'];
  var MEM = { '300M': 1.2, '1.5B': 3.5, '3.3B': 7, '1.1B': 3, '4B': 10, '11B': 23 };   // GB in 16-bit, roughly

  // ---------- state, kept between runs
  var defaults = { prompt: '', model: MODELS[0].id, count: 2, seconds: 60, bpm: 0, key: 'Auto', lyrics: '', language: 'en',
    seed: 1, steps: 0, guidance: 0, negative: 'low quality, distorted, noise', device: DEVICES[0], quant: QUANTS[0], model_id: '', custom_family: 'MusicGen' };
  var saved = (ctx.state && ctx.state.settings) || {};
  var st = Object.assign({}, defaults, saved);
  if (!BY[st.model]) st.model = MODELS[0].id;
  if (QUANTS.indexOf(st.quant) < 0) st.quant = QUANTS[0];
  if (DEVICES.indexOf(st.device) < 0) st.device = DEVICES[0];
  var page = (ctx.state && ctx.state.page) || 1, gear = false, busy = false, msg = '';
  var askSession = !!(ctx.state && ctx.state.askSession), sentJob = null, sentAt = 0;
  function persist(sync) { if (ctx.saveState) ctx.saveState({ settings: st, page: page === 'run' ? 'run' : page, askSession: askSession }, !!sync); }
  function statusItems() {
    var items = [];
    ((ctx.input('status') || {}).stream || []).forEach(function (it) { if (it.channel === 'studio_status' && it.data && typeof it.data === 'object') items.push(it.data); });
    return items;
  }
  function sessionState() {                    // 'ready': the open session waits for the next song
    if (!(ctx.run && ctx.run.active)) return null;
    var items = statusItems(), last = items.length ? items[items.length - 1] : null;
    if (!last || !last.session) return 'busy';
    if (sentJob && last.job !== sentJob && Date.now() - sentAt < 90000) return 'busy';
    return last.phase === 'idle' ? 'ready' : 'busy';
  }
  function isActive() { return !!(busy || (ctx.run && ctx.run.active && sessionState() !== 'ready')); }
  function keepOpen() {                        // the run Compose started stays open for the next songs
    if (!askSession || !ctx.send || !(ctx.run && ctx.run.active)) return;
    try {
      Promise.resolve(ctx.send('ttm_session', { on: true })).then(function () { askSession = false; persist(); }, function () {});
    } catch (e) {}
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cur() { return BY[st.model]; }
  function fam() { var m = cur(); return m.fam === 'other' ? ({ 'MusicGen': 'musicgen', 'MusicGen Melody': 'melody', 'Stable Audio': 'stable', 'ACE-Step 1.5': 'acestep', 'MiniMax Music 3': 'minimax' })[st.custom_family] || 'musicgen' : m.fam; }
  function maxLen() { return { musicgen: 30, melody: 30, stable: 47, acestep: 600, minimax: 300 }[fam()]; }
  function song() { return fam() === 'acestep' || fam() === 'minimax'; }
  function minLen() { return song() ? 10 : 1; }
  function qbits() { return /^8/.test(st.quant) ? 8 : /^4/.test(st.quant) ? 4 : 0; }
  function effLen() { return Math.max(minLen(), Math.min(maxLen(), Math.round(+st.seconds || 60))); }   // the wish is kept; each model gets what it can do
  function clampLen() {}
  function fmtLen(s) { s = Math.round(s); return s >= 60 ? Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2) : s + ' s'; }
  function fmtLong(s) { s = Math.round(s); var m = Math.floor(s / 60), r = s % 60; return m ? m + ' min' + (r ? ' ' + r + ' s' : '') : r + ' s'; }
  function parseLen(t) {            // 90 · 1:30 · 2m 30s · 2 min · 45s
    t = String(t || '').trim().toLowerCase().replace(',', '.');
    if (!t) return NaN;
    var m = t.match(/^(\d+):(\d{1,2})$/); if (m) return +m[1] * 60 + +m[2];
    m = t.match(/^(?:(\d+(?:\.\d+)?)\s*m(?:in(?:utes?)?)?)?\s*(?:(\d+(?:\.\d+)?)\s*s(?:ec(?:onds?)?)?)?$/);
    if (m && (m[1] || m[2])) return (+m[1] || 0) * 60 + (+m[2] || 0);
    return /^\d+(\.\d+)?$/.test(t) ? +t : NaN;
  }
  clampLen();

  // ---------- look
  var ARROW = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var BACK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  var GEAR = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
  var css = '<style>'
    + '.st{position:relative;min-height:640px;height:100%;display:flex;flex-direction:column;overflow:hidden;border-radius:16px;color:#1d1640;'
    + 'font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-sizing:border-box;'
    + 'background:radial-gradient(85% 75% at 0% 100%,#fff6fd 0%,#f7ddf5 30%,rgba(247,221,245,0) 70%),'
    + 'radial-gradient(80% 70% at 100% 100%,#ff7062 0%,#f8747d 30%,rgba(248,116,125,0) 72%),'
    + 'radial-gradient(90% 70% at 100% 0%,#2316ad 0%,rgba(35,22,173,0) 70%),'
    + 'linear-gradient(160deg,#6c48c2 0%,#8a5cc4 35%,#c58ad0 62%,#f1b9cf 100%);background-size:100% 100%}'
    + '@keyframes st-drift{from{background-position:0% 0%}to{background-position:100% 100%}}'
    + '.st *{box-sizing:border-box}'
    + '.st-top{position:relative;z-index:1;display:flex;align-items:center;gap:10px;padding:14px 16px 0;min-height:58px}'
    + '.st-logo{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);height:min(34vh,180px);width:auto;opacity:.13;pointer-events:none;z-index:0;display:none}'
    + '.st-page{position:relative;z-index:1}'
    + '.st-ring{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;opacity:0;transition:opacity .5s}'
    + '.st-eq{flex:1;min-height:120px;display:flex;align-items:center;justify-content:center;gap:5px;position:relative;padding:10px 0}'
    + '.st-eq i{display:block;width:7px;height:12%;border-radius:4px;background:linear-gradient(180deg,#fff,rgba(255,255,255,.35));box-shadow:0 0 14px rgba(255,255,255,.35);animation:st-eq 1s ease-in-out infinite alternate}'
    + '@keyframes st-eq{0%{height:10%}50%{height:62%}100%{height:24%}}'
    + '.st-eq b{position:absolute;bottom:18%;font-size:22px;color:rgba(255,255,255,.75);animation:st-note 4.5s linear infinite;opacity:0}'
    + '@keyframes st-note{0%{transform:translateY(0) rotate(-8deg);opacity:0}15%{opacity:.9}100%{transform:translateY(-150px) rotate(12deg);opacity:0}}'
    + '.st-eq.idle i{animation-play-state:paused;opacity:.35}.st-eq.idle b{display:none}'
    + '.st-gear{width:40px;height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.45);background:rgba(255,255,255,.18);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(8px);transition:transform .25s,background .2s}'
    + '.st-gear:hover{background:rgba(255,255,255,.32)}.st-gear.on{transform:rotate(60deg);background:rgba(255,255,255,.4)}'
    + '.st-model{display:flex;flex-direction:column;color:#fff;min-width:0;cursor:pointer}.st-model b{font-size:15px;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.st-model span{font-size:11.5px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.st-dots{margin-left:auto;display:flex;gap:6px;align-items:center}.st-dot{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.4);transition:all .3s}'
    + '.st-dot.on{width:22px;border-radius:4px;background:#fff}'
    + '.st-run{font-size:11.5px;color:#fff;background:rgba(0,0,0,.18);border-radius:999px;padding:3px 10px;cursor:pointer;white-space:nowrap}'
    + '.st-page{flex:1;display:none;flex-direction:column;padding:0 22px 22px;min-height:0;animation:st-in .35s ease}.st-page.on{display:flex}'
    + '@keyframes st-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}'
    + '.st-hero{flex:1;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:24px 4px;min-height:150px}'
    + '.st-kicker{font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.85)}'
    + '.st-q{font-size:clamp(26px,4.2vw,40px);font-weight:800;letter-spacing:-.03em;line-height:1.1;color:#fff;margin:6px 0 0;text-shadow:0 2px 24px rgba(40,10,90,.25)}'
    + '.st-qs{color:rgba(255,255,255,.9);margin-top:8px;font-size:14px;max-width:560px}'
    + '.st-bottom{display:flex;flex-direction:column;gap:12px}'
    + '.st-glass{background:rgba(255,255,255,.78);border:1px solid rgba(255,255,255,.9);border-radius:18px;box-shadow:0 10px 40px rgba(60,20,110,.18);backdrop-filter:blur(14px)}'
    + '.st-box{display:flex;align-items:flex-end;gap:10px;padding:10px 10px 10px 16px}'
    + '.st-box textarea{flex:1;border:0;outline:0;background:transparent;resize:none;font:16px/1.5 system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;color:#1d1640;min-height:52px;max-height:180px;padding:6px 0}'
    + '.st-box textarea::placeholder{color:#7d6f9a}'
    + '.st-send{width:46px;height:46px;border-radius:50%;border:0;cursor:pointer;color:#fff;flex-shrink:0;display:flex;align-items:center;justify-content:center;'
    + 'background:linear-gradient(135deg,#5b3ce0,#e0567a);box-shadow:0 6px 18px rgba(91,60,224,.35);transition:transform .15s,opacity .2s}'
    + '.st-send:hover{transform:translateX(2px)}.st-send:disabled{opacity:.4;cursor:default;transform:none}'
    + '.st-chips{display:flex;flex-wrap:wrap;gap:7px}'
    + '.st-chip{font:600 12.5px system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;border:1px solid rgba(255,255,255,.85);background:rgba(255,255,255,.55);color:#2a1b5c;border-radius:999px;padding:6px 13px;cursor:pointer;transition:background .15s,transform .15s}'
    + '.st-chip:hover{background:#fff;transform:translateY(-1px)}.st-chip.on{background:#2a1b5c;color:#fff;border-color:#2a1b5c}'
    + '.st-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}'
    + '.st-card{padding:14px 16px;display:flex;flex-direction:column;gap:9px}'
    + '.st-lab{font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6a5a8c;display:flex;justify-content:space-between;gap:8px}'
    + '.st-big{font-size:28px;font-weight:800;letter-spacing:-.02em;color:#2a1b5c;font-variant-numeric:tabular-nums}'
    + '.st input.st-lenin[type=text]{width:160px;border:0;border-bottom:2px dashed #cbb8ea;border-radius:0;background:transparent;padding:0 0 2px;font-size:28px;font-weight:800;color:#2a1b5c;letter-spacing:-.02em}'
    + '.st-card input[type=range]{width:100%;accent-color:#6a44d8}'
    + '.st select,.st input[type=text],.st input[type=number],.st .st-ta{width:100%;padding:8px 10px;border-radius:10px;border:1px solid #d9cdea;background:#fff;color:#1d1640;font:inherit}'
    + '.st .st-ta{min-height:110px;resize:vertical;line-height:1.5}'
    + '.st-hint{font-size:12px;color:#6a5a8c}.st-hint-w{font-size:12.5px;color:#2a1b5c;background:rgba(255,255,255,.72);border:1px solid rgba(255,255,255,.9);border-radius:999px;padding:6px 14px;align-self:flex-start}'
    + '.st-nav{display:flex;align-items:center;gap:10px;margin-top:4px}'
    + '.st-back{display:flex;align-items:center;gap:6px;border:1px solid rgba(255,255,255,.9);background:rgba(255,255,255,.6);color:#2a1b5c;font:600 13px system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;padding:9px 14px;border-radius:999px;cursor:pointer}'
    + '.st-back:hover{background:#fff}'
    + '.st-next{margin-left:auto;display:flex;align-items:center;gap:8px;border:0;cursor:pointer;color:#fff;font:700 15px system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;padding:12px 18px 12px 22px;border-radius:999px;'
    + 'background:linear-gradient(135deg,#5b3ce0,#e0567a);box-shadow:0 8px 22px rgba(91,60,224,.35)}.st-next:disabled{opacity:.45;cursor:default}'
    + '.st-counts{display:flex;flex-wrap:wrap;gap:10px;align-items:center}'
    + '.st-count{width:64px;height:64px;border-radius:18px;border:1px solid rgba(255,255,255,.9);background:rgba(255,255,255,.6);font:800 22px system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;color:#2a1b5c;cursor:pointer;transition:all .15s}'
    + '.st-count:hover{background:#fff}.st-count.on{background:#2a1b5c;color:#fff;border-color:#2a1b5c;transform:scale(1.05)}'
    + '.st-countin{width:110px!important;height:64px;border-radius:18px!important;font-size:22px!important;font-weight:800!important;text-align:center}'
    + '.st-msg{padding:10px 14px;border-radius:12px;background:rgba(255,255,255,.92);color:#8a2b3c;font-weight:600;font-size:13px}'
    + '.st-prog{height:8px;background:rgba(42,27,92,.12);border-radius:8px;overflow:hidden}.st-prog>div{height:100%;width:0;border-radius:8px;background:linear-gradient(90deg,#5b3ce0,#e0567a);transition:width .4s}'
    + '.st-pulse{width:14px;height:14px;border-radius:50%;background:#e0567a;box-shadow:0 0 0 0 rgba(224,86,122,.6);animation:st-pulse 1.6s infinite;flex-shrink:0}'
    + '@keyframes st-pulse{70%{box-shadow:0 0 0 12px rgba(224,86,122,0)}100%{box-shadow:0 0 0 0 rgba(224,86,122,0)}}'
    + '.st-ev{display:flex;flex-direction:column;gap:3px;max-height:130px;overflow:auto;font-size:12px;color:#4d3f70}'
    + '.st-sum{display:flex;flex-wrap:wrap;gap:6px}.st-tag{font-size:12px;padding:3px 10px;border-radius:999px;background:#efe7fb;color:#3d2a78;font-weight:600}'
    // settings drawer
    + '.st-veil{position:absolute;inset:0;background:rgba(25,10,60,.28);opacity:0;pointer-events:none;transition:opacity .25s;z-index:4}.st-veil.on{opacity:1;pointer-events:auto}'
    + '.st-drawer{position:absolute;top:0;left:0;bottom:0;width:min(440px,100%);z-index:5;transform:translateX(-104%);transition:transform .3s ease;'
    + 'background:rgba(255,255,255,.94);backdrop-filter:blur(18px);box-shadow:10px 0 40px rgba(40,10,90,.25);display:flex;flex-direction:column}'
    + '.st-drawer.on{transform:none}.st-dh{display:flex;align-items:center;gap:10px;padding:16px 18px;border-bottom:1px solid #eadff6;font-weight:800;font-size:16px}'
    + '.st-db{flex:1;overflow:auto;padding:16px 18px;display:flex;flex-direction:column;gap:16px}'
    + '.st-seg{display:flex;background:#f1eaf9;border-radius:12px;padding:3px;gap:3px}.st-seg button{flex:1;border:0;background:transparent;border-radius:9px;padding:8px 6px;font:600 12.5px system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;color:#4d3f70;cursor:pointer}'
    + '.st-seg button.on{background:#fff;color:#2a1b5c;box-shadow:0 1px 4px rgba(60,20,110,.15)}'
    + '.st-mchips{display:flex;flex-wrap:wrap;gap:5px}.st-mchip{font-size:11.5px;padding:2px 9px;border-radius:999px;background:#f1eaf9;color:#4d3f70}'
    + '.st-mdesc{font-size:12.5px;color:#4d3f70;border-left:3px solid #6a44d8;padding:6px 10px;background:#faf6ff;border-radius:6px}'
    + '.st details summary{cursor:pointer;font-weight:700;font-size:13px;color:#2a1b5c}.st-adv{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding-top:10px}'
    + '.st-f{display:flex;flex-direction:column;gap:4px}.st-f>span{font-size:11.5px;font-weight:700;color:#6a5a8c}'
    // dark mode: EsaSim's dark tones instead of white (white text on the gradient stays)
    + '.st.dk{background:radial-gradient(85% 75% at 0% 100%,#5a2f78 0%,#4a2a6e 30%,rgba(74,42,110,0) 70%),radial-gradient(80% 70% at 100% 100%,#c2414f 0%,#b84a62 30%,rgba(184,74,98,0) 72%),radial-gradient(90% 70% at 100% 0%,#1a1080 0%,rgba(26,16,128,0) 70%),linear-gradient(160deg,#3f2a7a 0%,#53368a 35%,#6e4a8e 62%,#7a4a6e 100%)}'
    + '.st.dk .st-glass{background:color-mix(in srgb,var(--panel,#1d1e26) 90%,transparent);border-color:var(--line,#2e2f3a);box-shadow:0 10px 40px rgba(0,0,0,.35)}'
    + '.st.dk .st-box textarea{color:var(--ink,#e7e5ef)}.st.dk .st-box textarea::placeholder{color:var(--ink-3,#8d8a9e)}'
    + '.st.dk .st-chip,.st.dk .st-back,.st.dk .st-count{background:color-mix(in srgb,var(--panel,#1d1e26) 80%,transparent);border-color:var(--line,#2e2f3a);color:var(--ink,#e7e5ef)}'
    + '.st.dk .st-chip:hover,.st.dk .st-back:hover,.st.dk .st-count:hover{background:var(--panel-2,#252632)}'
    + '.st.dk .st-chip.on,.st.dk .st-count.on{background:#6a44d8;border-color:#6a44d8;color:#fff}'
    + '.st.dk .st-lab,.st.dk .st-hint,.st.dk .st-f>span{color:var(--ink-3,#8d8a9e)}'
    + '.st.dk .st-big,.st.dk input.st-lenin[type=text]{color:var(--ink,#e7e5ef)}.st.dk input.st-lenin[type=text]{border-bottom-color:rgba(255,255,255,.25)}'
    + '.st.dk select,.st.dk input[type=text],.st.dk input[type=number],.st.dk .st-ta{background:var(--panel-2,#252632);border-color:var(--line,#2e2f3a);color:var(--ink,#e7e5ef)}'
    + '.st.dk .st-hint-w{background:color-mix(in srgb,var(--panel,#1d1e26) 85%,transparent);border-color:var(--line,#2e2f3a);color:var(--ink,#e7e5ef)}'
    + '.st.dk .st-msg{background:var(--panel,#1d1e26);color:#ff9fb0}.st.dk .st-prog{background:rgba(255,255,255,.12)}'
    + '.st.dk .st-ev{color:var(--ink-2,#b9b6c8)}.st.dk .st-tag{background:rgba(140,110,240,.22);color:#d6c9ff}'
    + '.st.dk .st-drawer{background:color-mix(in srgb,var(--panel,#1d1e26) 96%,transparent);color:var(--ink,#e7e5ef)}.st.dk .st-dh{border-bottom-color:var(--line,#2e2f3a)}'
    + '.st.dk .st-seg{background:var(--panel-2,#252632)}.st.dk .st-seg button{color:var(--ink-2,#b9b6c8)}.st.dk .st-seg button.on{background:linear-gradient(135deg,#6a44d8,#c04fd0);color:#fff;box-shadow:0 2px 10px rgba(0,0,0,.4)}'
    + '.st.dk .st-mchip{background:var(--panel-2,#252632);color:var(--ink-2,#b9b6c8)}.st.dk .st-mdesc{background:var(--panel-2,#252632);color:var(--ink-2,#b9b6c8)}'
    + '.st.dk [data-o="pct"]{color:var(--ink,#e7e5ef)!important}'
    + '.st.dk details summary{color:var(--ink,#e7e5ef)}.st.dk .st-glass{color:var(--ink,#e7e5ef)}'
    + '.st.dk input.st-lenin[type=text]{background:transparent;border:0;border-bottom:2px dashed rgba(255,255,255,.25);border-radius:0}'
    + '.st-done{margin:12px 18px 18px;border:0;border-radius:12px;padding:12px;font:700 14px system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;color:#fff;cursor:pointer;background:linear-gradient(135deg,#5b3ce0,#e0567a)}'
    + '</style>';

  function f(label, inner, wide) { return '<label class="st-f"' + (wide ? ' style="grid-column:1/-1"' : '') + '><span>' + label + '</span>' + inner + '</label>'; }
  function seg(key, opts, labels) { return '<div class="st-seg" data-seg="' + key + '">' + opts.map(function (v, i) { return '<button type="button" data-v="' + esc(v) + '">' + esc(labels[i]) + '</button>'; }).join('') + '</div>'; }

  ctx.el.innerHTML = css + '<div class="st"><img class="st-logo" data-o="logo" alt="">'
    + '<div class="st-top"><button class="st-gear" data-o="gear" title="Settings: model, GPU/CPU, quantization">' + GEAR + '</button>'
    + '<div class="st-model" data-o="mname" title="Change the model"><b></b><span></span></div>'
    + '<div class="st-dots"><span class="st-run" data-o="runbadge" style="display:none"></span><i class="st-dot" data-d="1"></i><i class="st-dot" data-d="2"></i><i class="st-dot" data-d="3"></i></div></div>'

    // step 1
    + '<section class="st-page" data-p="1"><div class="st-hero"><div class="st-kicker">Step 1 · describe</div><h1 class="st-q">What would you like to hear?</h1>'
    + '<div class="st-qs">Genre, mood, instruments, how it builds. Be as vivid as you like.</div></div>'
    + '<div class="st-bottom"><div class="st-glass st-box"><textarea data-k="prompt" rows="2" placeholder="e.g. Warm acoustic folk, fingerpicked guitar and soft cello, nostalgic and hopeful"></textarea>'
    + '<button class="st-send" data-o="go1" title="Next (Enter)">' + ARROW + '</button></div>'
    + '<div class="st-chips" data-o="ideas"></div></div></section>'

    // step 2
    + '<section class="st-page" data-p="2"><div class="st-hero" style="flex:0 0 auto;padding:22px 4px 16px"><div class="st-kicker">Step 2 · details</div><h1 class="st-q">Shape it</h1>'
    + '<div class="st-qs" data-o="p2sub"></div></div>'
    + '<div class="st-bottom" style="flex:1;justify-content:flex-end"><div class="st-grid">'
    + '<div class="st-glass st-card"><div class="st-lab"><span>Tempo</span><span data-o="bpmfree" style="cursor:pointer;text-decoration:underline">free</span></div><div class="st-big" data-o="bpmv"></div><input type="range" data-o="bpm" min="40" max="200" step="1"></div>'
    + '<div class="st-glass st-card"><div class="st-lab"><span>Key</span></div><div class="st-big" data-o="keyv" style="font-size:22px"></div><select data-k="key">' + KEYS.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select></div>'
    + '<div class="st-glass st-card"><div class="st-lab"><span>Length</span><span data-o="lenr"></span></div><div style="display:flex;align-items:baseline;gap:8px"><input type="text" data-o="lentext" class="st-lenin" title="Seconds (90), minutes:seconds (1:30) or 2m 30s"></div>'
    + '<input type="range" data-o="len" step="1"></div>'
    + '</div>'
    + '<div class="st-glass st-card" data-o="lyr"><div class="st-lab"><span>Lyrics · optional</span><span data-o="lyrhint">empty = instrumental</span></div>'
    + '<textarea class="st-ta" data-k="lyrics" placeholder="[verse]\nCity lights are fading slow\n[chorus]\nWe are the echo in the night"></textarea>'
    + '<div data-o="langrow">' + f('Vocal language', '<select data-k="language">' + LANGS.map(function (l) { return '<option value="' + l[0] + '">' + l[1] + '</option>'; }).join('') + '</select>') + '</div></div>'
    + '<div class="st-nav"><button class="st-back" data-back="1">' + BACK + 'Back</button><button class="st-next" data-o="go2">Next' + ARROW + '</button></div></div></section>'

    // step 3
    + '<section class="st-page" data-p="3"><div class="st-hero"><div class="st-kicker">Step 3 · variations</div><h1 class="st-q">How many variations?</h1>'
    + '<div class="st-qs">Each one starts from a different seed: same idea, different take. Rate them afterwards and keep the best.</div></div>'
    + '<div class="st-bottom"><div class="st-counts" data-o="counts">' + [1, 2, 4, 8].map(function (n) { return '<button type="button" class="st-count" data-c="' + n + '">' + n + '</button>'; }).join('')
    + '<input type="number" class="st-countin" data-o="countin" min="1" max="50" step="1" title="Any number up to 50"></div>'
    + '<div class="st-glass st-card" style="padding:12px 16px"><div class="st-sum" data-o="sum"></div><div class="st-hint" data-o="est"></div></div>'
    + '<div class="st-msg" data-o="msg" style="display:none"></div>'
    + '<div class="st-nav"><button class="st-back" data-back="2">' + BACK + 'Back</button><button class="st-next" data-o="go3">Compose' + ARROW + '</button></div></div></section>'

    // run
    + '<section class="st-page" data-p="run"><div class="st-hero" style="flex:0 0 auto;padding:26px 4px 16px"><div class="st-kicker" data-o="rkick">Composing</div><h1 class="st-q" data-o="rphase">Composing…</h1>'
    + '<div class="st-qs" data-o="rdetail"></div></div>'
    + '<div class="st-bottom" style="flex:1;justify-content:flex-end"><div class="st-eq" data-o="eq"></div><div class="st-glass st-card"><div style="display:flex;align-items:center;gap:10px"><div class="st-pulse" data-o="pulse"></div>'
    + '<div style="flex:1" class="st-prog"><div data-o="bar"></div></div><b data-o="pct" style="font-variant-numeric:tabular-nums;color:#2a1b5c">0%</b></div>'
    + '<div class="st-sum" data-o="rsum"></div><div class="st-ev" data-o="events"></div></div>'
    + '<div class="st-hint-w">Listen, rate and download the takes in <b>2 · Listen, rate and download</b>, as each one arrives.</div>'
    + '<div class="st-nav"><button class="st-next" data-o="again">New soundtrack' + ARROW + '</button></div></div></section>'

    // settings drawer
    + '<div class="st-veil" data-o="veil"></div><aside class="st-drawer" data-o="drawer"><div class="st-dh">' + GEAR + 'Settings</div><div class="st-db">'
    + f('Model', '<select data-o="models" style="font-weight:700"></select>')
    + '<div class="st-mchips" data-o="mchips"></div><div class="st-mdesc" data-o="mdesc"></div>'
    + f('Run on', seg('device', DEVICES, ['Auto', 'NVIDIA GPU', 'CPU']))
    + f('Quantization', seg('quant', QUANTS, ['None', '8-bit', '4-bit']))
    + '<div class="st-hint" data-o="memv"></div>'
    + '<details data-o="adv"><summary>Advanced</summary><div class="st-adv">'
    + f('First seed (0 = random)', '<input type="number" data-k="seed" min="0" max="2147483647" step="1">')
    + f('Steps (0 = model\'s own)', '<input type="number" data-k="steps" min="0" max="200" step="1">')
    + f('Guidance (0 = model\'s own)', '<input type="number" data-k="guidance" min="0" max="20" step="0.5">')
    + f('Negative prompt (Stable Audio)', '<input type="text" data-k="negative">')
    + f('Other model (owner/name)', '<input type="text" data-k="model_id" placeholder="facebook/musicgen-small">', true)
    + f('Its family', '<select data-k="custom_family"><option>MusicGen</option><option>MusicGen Melody</option><option>Stable Audio</option><option>ACE-Step 1.5</option><option>MiniMax Music 3</option></select>', true)
    + '</div></details></div><button class="st-done" data-o="done">Done</button></aside>'
    + '</div>';
  function o(k) { return ctx.el.querySelector('[data-o="' + k + '"]'); }
  function k(key) { return ctx.el.querySelector('[data-k="' + key + '"]'); }
  function all(sel) { return Array.prototype.slice.call(ctx.el.querySelectorAll(sel)); }

  // ---------- header and pages
  function drawHeader() {
    var m = cur(), dev = { 'Auto (GPU if present)': 'Auto', 'NVIDIA GPU': 'GPU', 'CPU': 'CPU' }[st.device];
    o('mname').querySelector('b').textContent = m.fam === 'other' ? (st.model_id || 'Other model') : m.name;
    o('mname').querySelector('span').textContent = [m.size !== '?' ? m.size : st.custom_family, dev, qbits() ? qbits() + '-bit' : 'full precision'].join(' · ');
  }
  function show(p) {
    page = p;
    all('.st-page').forEach(function (s) { s.classList.toggle('on', String(s.getAttribute('data-p')) === String(p)); });
    all('.st-dot').forEach(function (d) { d.classList.toggle('on', p !== 'run' && +d.getAttribute('data-d') === +p); d.style.display = p === 'run' ? 'none' : ''; });
    if (p === 1) setTimeout(function () { try { k('prompt').focus(); } catch (e) {} }, 30);
    if (p === 2) drawStep2();
    if (p === 3) drawStep3();
    persist();
    refresh();
  }
  function setGear(on) { gear = on; o('drawer').classList.toggle('on', on); o('veil').classList.toggle('on', on); o('gear').classList.toggle('on', on); }
  o('gear').onclick = function () { setGear(!gear); };
  o('mname').onclick = function () { setGear(true); };
  o('veil').onclick = o('done').onclick = function () { setGear(false); };
  all('[data-back]').forEach(function (b) { b.onclick = function () { show(+b.getAttribute('data-back')); }; });

  // ---------- step 1
  var pr = k('prompt');
  function grow() { pr.style.height = 'auto'; pr.style.height = Math.min(180, pr.scrollHeight) + 'px'; }
  pr.value = st.prompt;
  function syncGo1() { o('go1').disabled = !String(st.prompt || '').trim(); }
  pr.addEventListener('input', function () { st.prompt = pr.value; grow(); syncGo1(); syncIdeas(); persist(); });
  pr.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (String(st.prompt).trim()) show(2); } });
  o('go1').onclick = function () { if (String(st.prompt).trim()) show(2); };
  IDEAS.forEach(function (it) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'st-chip'; b.textContent = it[0]; b.title = it[1];
    b.onclick = function () { st.prompt = it[1]; st.bpm = it[2]; st.key = it[3]; pr.value = it[1]; grow(); syncGo1(); syncIdeas(); persist(); };
    o('ideas').appendChild(b);
  });
  function syncIdeas() { all('[data-o="ideas"] .st-chip').forEach(function (b, i) { b.classList.toggle('on', IDEAS[i][1] === st.prompt); }); }

  // ---------- step 2
  var bpm = o('bpm'), len = o('len');
  function drawStep2() {
    clampLen();
    o('p2sub').textContent = 'Tempo, key and length' + (song() ? ', and lyrics if you want vocals' : '') + '. Leave tempo and key free to let ' + (cur().fam === 'other' ? 'the model' : cur().name) + ' decide.';
    bpm.value = st.bpm || 100;
    o('bpmv').textContent = st.bpm ? st.bpm + ' BPM' : 'Free';
    o('bpmfree').style.visibility = st.bpm ? 'visible' : 'hidden';
    k('key').value = st.key; o('keyv').textContent = st.key === 'Auto' ? 'Free' : st.key;
    len.min = minLen(); len.max = maxLen(); len.step = maxLen() > 60 ? 5 : 1; len.value = effLen();
    o('lentext').value = fmtLen(effLen()); o('lentext').style.color = '';
    o('lenr').textContent = (+st.seconds > maxLen() ? cur().name + ' max ' : '') + fmtLong(minLen()) + ' – ' + fmtLong(maxLen());
    o('lyr').style.display = song() ? '' : 'none';
    o('langrow').style.display = fam() === 'acestep' ? '' : 'none';
    o('lyrhint').textContent = fam() === 'minimax' ? 'empty = instrumental · [verse] [chorus] … set the song\'s length' : 'empty = instrumental · tags: [verse] [chorus] [bridge]';
    k('lyrics').value = st.lyrics; k('language').value = st.language;
  }
  bpm.addEventListener('input', function () { st.bpm = +bpm.value; o('bpmv').textContent = st.bpm + ' BPM'; o('bpmfree').style.visibility = 'visible'; persist(); });
  o('bpmfree').onclick = function () { st.bpm = 0; drawStep2(); persist(); };
  k('key').addEventListener('change', function () { st.key = k('key').value; o('keyv').textContent = st.key === 'Auto' ? 'Free' : st.key; persist(); });
  len.addEventListener('input', function () { st.seconds = +len.value; o('lentext').value = fmtLen(st.seconds); persist(); });
  o('lentext').addEventListener('input', function () {
    var v = parseLen(o('lentext').value);
    o('lentext').style.color = !(v > 0) || v < minLen() || v > maxLen() ? '#c2410c' : '';
    if (v > 0) { st.seconds = Math.round(v); len.value = effLen(); persist(); }
  });
  o('lentext').addEventListener('change', function () { o('lentext').style.color = ''; o('lentext').value = fmtLen(effLen()); });
  o('lentext').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); show(3); } });
  ['lyrics', 'language'].forEach(function (key) { k(key).addEventListener('input', function () { st[key] = k(key).value; persist(); }); k(key).addEventListener('change', function () { st[key] = k(key).value; persist(); }); });
  o('go2').onclick = function () { show(3); };

  // ---------- step 3
  function nCount() { return Math.max(1, Math.min(50, Math.floor(+st.count || 1))); }
  function drawStep3() {
    all('.st-count').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-c') === nCount()); });
    o('countin').value = [1, 2, 4, 8].indexOf(nCount()) >= 0 ? '' : nCount();
    o('countin').placeholder = 'other';
    var m = cur(), n = nCount();
    var tags = [m.fam === 'other' ? (st.model_id || 'Other model') : m.name, fmtLong(effLen()), st.bpm ? st.bpm + ' BPM' : 'free tempo', st.key === 'Auto' ? 'free key' : st.key,
      song() ? (String(st.lyrics).trim() ? 'with lyrics' : 'instrumental') : '', { 'Auto (GPU if present)': 'GPU or CPU', 'NVIDIA GPU': 'NVIDIA GPU', 'CPU': 'CPU' }[st.device], qbits() ? qbits() + '-bit' : ''];
    o('sum').innerHTML = tags.filter(Boolean).map(function (t) { return '<span class="st-tag">' + esc(t) + '</span>'; }).join('');
    var gpuMin = { '300M': 0.2, '1.5B': 0.6, '3.3B': 1.2, '1.1B': 0.4, '4B': 0.15, '11B': { 0: 28, 8: 22, 4: 4 }[qbits()], '?': 0.5 }[m.size] || 0.5;   // seconds of compute per second of music, rough
    var cpu = st.device === 'CPU';
    var per = effLen() * gpuMin * (cpu ? (m.size === '300M' ? 6 : m.size === '11B' ? 8 : 25) : 1) + (song() && cpu ? 120 : 0);
    var tot = n * per;
    o('est').textContent = n + ' take' + (n > 1 ? 's' : '') + ' of ' + fmtLong(effLen()) + ' · rough time ' + (tot < 90 ? Math.max(5, Math.round(tot)) + ' s' : tot < 7200 ? Math.round(tot / 60) + ' min' : (tot / 3600).toFixed(1) + ' h')
      + ' on ' + (cpu ? 'a CPU' : 'a GPU') + ' + model load' + (fam() === 'minimax' && !cpu ? ' (on an 8 GB card' + (qbits() === 4 ? ')' : '; 4-bit is about 5x faster there)') : '');
  }
  all('.st-count').forEach(function (b) { b.onclick = function () { st.count = +b.getAttribute('data-c'); persist(); drawStep3(); }; });
  o('countin').addEventListener('input', function () { var v = Math.floor(+o('countin').value); if (v >= 1) { st.count = Math.min(50, v); if (v > 50) o('countin').value = 50; persist(); drawStep3(); } });
  o('countin').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); start(); } });
  o('go3').onclick = start;

  // ---------- settings drawer
  function drawModels() {
    var sel = o('models'), html = '';
    [['Small', 'Small · quick sketches'], ['Medium', 'Medium'], ['Large', 'Large'], ['Songs', 'Songs & long pieces'], ['Other', 'Other']].forEach(function (g) {
      html += '<optgroup label="' + esc(g[1]) + '">' + MODELS.filter(function (m) { return m.tier === g[0]; }).map(function (m) {
        return '<option value="' + esc(m.id) + '">' + esc(m.name + (m.size !== '?' ? '  ·  ' + m.size : '')) + '</option>';
      }).join('') + '</optgroup>';
    });
    sel.innerHTML = html; sel.value = st.model;
    var m = cur();
    o('mchips').innerHTML = [m.size !== '?' ? m.size + ' parameters' : '', m.ch, m.rate, m.fam === 'other' ? '' : 'up to ' + fmtLong(m.max), m.hw, m.lic].filter(Boolean).map(function (t) { return '<span class="st-mchip">' + esc(t) + '</span>'; }).join('');
    o('mdesc').textContent = m.note;
    all('[data-seg]').forEach(function (s) { var key = s.getAttribute('data-seg'); Array.prototype.forEach.call(s.querySelectorAll('button'), function (b) { b.classList.toggle('on', b.getAttribute('data-v') === st[key]); }); });
    var mem = MEM[m.size] ? MEM[m.size] * { 0: 1, 8: 0.55, 4: 0.35 }[qbits()] : 0;
    o('memv').textContent = (mem ? 'Model memory ≈ ' + (mem < 10 ? mem.toFixed(1) : Math.round(mem)) + ' GB' + (qbits() ? ' at ' + qbits() + '-bit' : '') + '. ' : '')
      + 'Quantization shrinks the large parts when the model loads, for machines with less memory; 8-bit sounds almost the same.';
    drawHeader();
  }
  o('models').addEventListener('change', function () { st.model = o('models').value; clampLen(); persist(); drawModels(); if (cur().fam === 'other') o('adv').open = true; });
  all('[data-seg]').forEach(function (s) {
    var key = s.getAttribute('data-seg');
    Array.prototype.forEach.call(s.querySelectorAll('button'), function (b) { b.onclick = function () { st[key] = b.getAttribute('data-v'); persist(); drawModels(); }; });
  });
  ['seed', 'steps', 'guidance', 'negative', 'model_id', 'custom_family'].forEach(function (key) {
    var e = k(key); e.value = st[key];
    function upd() { st[key] = e.type === 'number' ? Number(e.value) : e.value; if (key === 'custom_family') clampLen(); persist(); drawHeader(); }
    e.addEventListener('input', upd); e.addEventListener('change', upd);
  });

  // ---------- run
  function params() {
    var p = { prompt: String(st.prompt || '').trim(), model: st.model, count: nCount(), seconds: effLen(), bpm: Math.max(0, Math.floor(+st.bpm || 0)),
      key: st.key, lyrics: song() ? String(st.lyrics || '') : '', language: st.language, seed: Math.max(0, Math.floor(+st.seed || 0)),
      steps: Math.max(0, Math.floor(+st.steps || 0)), guidance: Math.max(0, +st.guidance || 0), negative: String(st.negative || ''), device: st.device,
      model_id: String(st.model_id || '').trim(), custom_family: st.custom_family, quant: st.quant };
    var out = {}; out[NODE] = p; return out;
  }
  function say(t) { msg = t; o('msg').textContent = t; o('msg').style.display = t ? '' : 'none'; }
  function start() {
    if (busy) return;
    var inSession = ctx.run && ctx.run.active;
    if (inSession && sessionState() !== 'ready') { say('A song is still being composed: the next one can start when it is ready (or stop the run from its run page).'); show('run'); return; }
    if (!String(st.prompt || '').trim()) { show(1); return; }
    if (cur().fam === 'other' && !String(st.model_id || '').trim()) { setGear(true); o('adv').open = true; say('Other model: write its Hugging Face id in the settings.'); return; }
    clampLen(); say(''); busy = true; page = 'run';
    lastAsked = { model: cur().fam === 'other' ? st.model_id : cur().name, quant: qbits(), device: st.device, seconds: effLen(), count: nCount() };
    if (inSession) {                           // the open session composes it: no new run, the views stay as they are
      var id = 'c' + Date.now(); sentJob = id; sentAt = Date.now(); persist();
      show('run');
      Promise.resolve(ctx.send('ttm_compose', { id: id, params: params()[NODE] })).then(function () { busy = false; refresh(); },
        function (e) { busy = false; sentJob = null; say(e && e.message ? e.message : 'Could not send the song to the session.'); show(3); });
      return;
    }
    askSession = true; persist(true);
    show('run');
    ctx.run({ params: params() }).then(function () { busy = false; keepOpen(); refresh(); }, function (e) { busy = false; askSession = false; persist(); say(e && e.message ? e.message : 'Could not start the run.'); show(3); });
  }
  var lastAsked = (ctx.state && ctx.state.asked) || null;
  o('again').onclick = function () {
    if (isActive()) return;
    st.prompt = ''; st.lyrics = ''; st.bpm = 0; st.key = 'Auto';     // a new track starts from a clean description
    pr.value = ''; grow(); syncGo1(); syncIdeas(); persist();
    show(1);
  };
  o('runbadge').onclick = function () { show('run'); };

  function refresh() {
    keepOpen();
    var active = isActive();
    var items = statusItems();
    var last = items.length ? items[items.length - 1] : null;
    var ready = sessionState() === 'ready';
    var failed = !active && ctx.run && ['failed', 'canceled', 'lost'].indexOf(ctx.run.status) >= 0;
    var done = !active && ctx.run && (ctx.run.status === 'succeeded' || ready);
    var pct = done ? 100 : last ? (+last.percent || 0) : 0;
    o('runbadge').style.display = active && page !== 'run' ? '' : 'none';
    o('runbadge').textContent = active && ctx.run && ctx.run.id ? '● Run #' + ctx.run.id + ' · ' + Math.round(pct) + '%' : '● composing';
    o('go3').disabled = active;
    o('again').disabled = active;
    o('again').style.display = active ? 'none' : '';
    o('pulse').style.display = active ? '' : 'none';
    o('eq').classList.toggle('idle', !active);
    var phase = last && last.phase === 'installing' ? 'Installing the runtime' : last && last.phase === 'loading' ? 'Loading the model' : 'Composing';
    o('rkick').textContent = ctx.run && ctx.run.id ? (last && last.session ? 'Session #' + ctx.run.id + (ready ? ' · ready for the next song' : ' · composing') : 'Run #' + ctx.run.id + (ctx.run.status ? ' · ' + ctx.run.status : '')) : 'Starting';
    o('rphase').textContent = failed ? 'Run ' + ctx.run.status : done ? 'Done ✓' : active ? phase + '…' : 'Ready';
    o('rdetail').textContent = failed ? (last && last.phase === 'failed' ? last.message : 'Open the run log for the details.') : ready ? 'Listen to the takes, rate them, keep the best. New soundtrack composes the next song in this session, without reloading anything.' : done ? 'Listen to the takes, rate them, keep the best.' : last ? last.message : (active ? 'Waiting for a worker…' : '');
    o('bar').style.width = Math.round(pct) + '%'; o('pct').textContent = Math.round(pct) + '%';
    // what the running run really uses, from its own messages (it may have been started elsewhere)
    var withModel = items.filter(function (d) { return d.model; }).pop();
    var used = [], model = withModel ? String(withModel.model).split(' · ')[0] : (lastAsked && lastAsked.model);
    if (model) used.push(model);
    items.forEach(function (d) { var mm = /(\d)-bit weights/.exec(d.message || ''); if (mm) used.q = mm[1] + '-bit'; var dv = /on (NVIDIA [A-Za-z0-9 ]+?|CPU)(?= in | \(|\.|,|$)/.exec(d.message || ''); if (dv) used.d = dv[1].trim(); });
    if (used.d) used.push(used.d);
    if (used.q) used.push(used.q);
    var fell = null;
    items.forEach(function (d) { var fb = /(\d)-bit is not available here \(([^)]*)\)/.exec(d.message || ''); if (fb) fell = fb; });
    if (fell) used.push(fell[1] + '-bit not available on this worker, used ' + (used.q || '8-bit'));
    o('rsum').innerHTML = used.map(function (t) { return '<span class="st-tag">' + esc(t) + '</span>'; }).join('');
    var seen = {}, ev = [];
    items.forEach(function (d) { if (d.message && !d.heartbeat && d.phase !== 'generating' && !seen[d.message]) { seen[d.message] = 1; ev.push(d.message); } });
    o('events').replaceChildren.apply(o('events'), ev.slice(-6).reverse().map(function (t) { var x = document.createElement('div'); x.textContent = '• ' + t; return x; }));
  }
  function theme() { var s = ctx.el.querySelector('.st'); if (s) s.classList.toggle('dk', ctx.theme === 'dark'); }
  theme();
  ctx.on('update', function () { theme(); refresh(); });
  try { ctx.on('theme', theme); } catch (e) {}
  setInterval(theme, 1500);                    // the mode can change while the view is open
  ctx.on('run', function () { keepOpen(); if (ctx.run && ctx.run.active && page !== 'run' && isActive()) show('run'); else refresh(); });
  ctx.el.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && gear) setGear(false);
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); start(); }
  });

  (function () {                          // wavy rings around the logo: fast while the model composes, with the music while a take plays
    var st = ctx.el.querySelector('.st'), lg = o('logo'), cv = document.createElement('canvas');
    cv.className = 'st-ring'; st.insertBefore(cv, lg.nextSibling); cv.style.opacity = '1';
    var g = cv.getContext('2d'), raf = 0, lastF = 0, lastT = performance.now(), energy = 0, ph = [0, 0, 0], sm = [0, 0, 0];
    var lvl = { at: 0, b: [0, 0, 0], l: 0 };
    try {
      ctx.on('peer', function (topic, d) {     // levels of the take playing in the takes view
        if (topic !== 'ttm-level' || !d) return;
        lvl.at = d.stop ? 0 : performance.now(); lvl.b = d.b || [0, 0, 0]; lvl.l = +d.l || 0; kick();
      });
    } catch (e) {}
    function composing() { return page === 'run' && !o('eq').classList.contains('idle'); }
    function playing() { return performance.now() - lvl.at < 400; }
    function draw(gen, mus) {
      var b = st.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, W = Math.round(b.width * dpr), H = Math.round(b.height * dpr);
      if (!W || !H) return;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      g.clearRect(0, 0, W, H);
      var lb = lg.style.display === 'block' ? lg.getBoundingClientRect() : null;
      if (lb && (!lb.width || !lb.height)) lb = null;
      var cx = (lb ? lb.left + lb.width / 2 - b.left : b.width / 2) * dpr, cy = (lb ? lb.top + lb.height / 2 - b.top : b.height / 2) * dpr;
      var R = (lb ? Math.max(lb.width, lb.height) / 2 * 1.08 + 16 : Math.min(b.width, b.height) * 0.24) * dpr, e = energy;
      var cols = ['255,255,255', '255,186,214', '196,176,255'];
      for (var k = 2; k >= 0; k--) {
        var amp = (mus ? 3 + 46 * sm[k] : 4 + 18 * e) * dpr, rk = R + k * 11 * dpr + (mus ? 14 * sm[0] * dpr : 0), p = ph[k];
        g.beginPath();
        for (var i = 0; i <= 200; i++) {
          var a = i / 200 * Math.PI * 2;
          var w = Math.sin(a * (5 + k) + p) * 0.55 + Math.sin(a * (9 + 2 * k) - p * 1.4) * 0.3 + Math.sin(a * 3 + p * 0.45 + k * 2) * 0.15;
          var r = rk + w * amp, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
          if (i) g.lineTo(x, y); else g.moveTo(x, y);
        }
        g.closePath();
        g.strokeStyle = 'rgba(' + cols[k] + ',' + (((k ? 0.45 : 0.85) * e)).toFixed(3) + ')';
        g.lineWidth = (k ? 1.6 : 2.6) * dpr;
        g.shadowColor = 'rgba(255,255,255,.55)'; g.shadowBlur = (k ? 6 : 16) * dpr * e;
        g.stroke();
      }
    }
    function frame(now) {
      raf = 0;
      if (!cv.isConnected) return;
      var dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
      var gen = composing(), mus = !gen && playing();
      for (var k = 0; k < 3; k++) { var tg = mus ? (+lvl.b[k] || 0) : 0; sm[k] += (tg - sm[k]) * (tg > sm[k] ? 0.55 : 0.15); }
      var want = gen ? 1 : mus ? 0.45 + 0.55 * Math.min(1, lvl.l * 2.5) : 0;
      energy += (want - energy) * (want > energy ? 0.08 : 0.05);
      var speed = gen ? 3.4 : mus ? 1 + 6 * lvl.l : 1.5;
      for (k = 0; k < 3; k++) ph[k] += dt * speed * (1 + k * 0.3);
      if (energy > 0.01) { if (now - lastF > 30) { lastF = now; draw(gen, mus); } }
      else { energy = 0; g.clearRect(0, 0, cv.width, cv.height); }
      if (gen || mus || energy > 0) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); } }
    setInterval(kick, 400);                  // follows the start and the end of a run
    kick();
  })();
  try {                                   // the EsaSim logo, from the project's assets
    var lg = ctx.assets && ctx.assets.find(['textures/esacode-logo.png', 'esacode-logo.png']);
    if (lg) Promise.resolve(ctx.assets.url(lg)).then(function (u) { if (u) { o('logo').src = u; o('logo').style.display = 'block'; } }).catch(function () {});
  } catch (e) {}
  drawModels(); syncGo1(); syncIdeas(); grow();
  if (ctx.run && ctx.run.active) page = 'run';
  if (page === 'run' && !(ctx.run && ctx.run.id) && !busy) page = 1;
  show(page);
}
