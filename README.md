<!-- esasim: cover -->
![Text to music](assets/cover.jpg)
<!-- /esasim: cover -->

<div align="center">

# Text to music

**Say what you want to hear. Shape it. Choose how many variations. Rate them and keep the best.**

Turn one description into original music with open text-to-music models from Hugging Face, run on your own NVIDIA GPU or on any CPU. The **Music Studio** walks you through three steps: describe the music, set tempo, key and **length** (and lyrics for the song models), then choose **how many variations**. A **gear** opens the settings: eleven models from a quick 300M sketch to the 11B **MiniMax Music 3**, where it runs, and **8- or 4-bit quantization** for machines with less memory (applied automatically when a model does not fit). Every take lands in one **track list**, numbered **Track 1, 2, 3…**, where it is played with its waveform, **rated from 1 to 5 stars**, renamed, and downloaded as WAV or MP3; a **model leaderboard** shows which models you like best over all your runs. A **composing session** keeps the page as it is between songs: each new song is simply added to the list.

![type](https://img.shields.io/badge/type-Generative%20Audio-blue) ![language](https://img.shields.io/badge/language-Python-3776AB) ![runs on](https://img.shields.io/badge/runs%20on-NVIDIA%20%7C%20CPU-6f42c1) ![models](https://img.shields.io/badge/models-Hugging%20Face-ffcc4d) ![output](https://img.shields.io/badge/output-WAV%20%7C%20MP3%20%7C%20CSV%20%7C%20JSON-178c8c) [![made with](https://img.shields.io/badge/made%20with-EsaSim-0b7285)](https://esacode.com/)

</div>

## Overview

Imagine you need **a heroic orchestral cue for a trailer**, **a lo-fi beat to study to**, **a synthwave loop for a night drive**, or **a full pop song with your own words**. Instead of searching a music library, describe it: the genre, the mood, the instruments, how it builds.

A text-to-music model reads the description and writes the audio. **MusicGen** writes it token by token, like a language model writing text; **Stable Audio Open** and **ACE-Step** start from noise and shape the whole piece at once over a number of steps; **MiniMax Music 3** combines both, with a large language model that plans the song and a flow-matching model that renders the sound. The random **seed** decides where each take starts: consecutive seeds give different takes of the same idea, and the same seed with the same settings gives the same take again.

**One description → N seeded takes → a numbered track list with players, waveforms, stars and downloads → a leaderboard of models.**

**The Music Studio is the control panel:** you never need to edit the Blueprint or press Run; **Compose** in the View starts a composing session with your settings, and the next songs go to the same session. A normal Blueprint **Run** also works: it composes once with the settings stored on the **Text to music** block (the demo below) and ends.

The models download from Hugging Face into the worker's cache on first use and run on that machine. No hosted music API is used.

## The flow

### 1 · Compose, listen and rate

[**Open the blueprint →**](https://esacode.com/app/projects/39/flows/142)

| Block | What it does |
|---|---|
| **START HERE · Describe, pick a model & Compose** | The Music Studio, in three steps on a gradient background with the EsaSim logo in the middle. **Gear** (top left): the settings, with the chosen model shown beside it. **Step 1**: *What would you like to hear?* A prompt box with a send arrow, and eleven presets (Cinematic, Lo-fi, Synthwave, Ambient, Jazz, Rock, Dark electronic, Trailer, Piano, Chiptune, Afrobeat) that also set a tempo and key. **Step 2**: tempo, key and length (1 minute by default), plus lyrics for the song models. **Step 3**: how many variations (1, 2, 4, 8 or any number up to 50), a summary and a time estimate, then **Compose**. The run screen follows the progress and shows what the run really uses (model, GPU or CPU, the bits actually used, and any fall-back). While the model composes, **wavy rings** ripple around the logo; when a take plays in the track list, the rings move with the music (bass, middle and treble). **New soundtrack** starts again from an empty description. Light and dark mode follow EsaSim's. |
| **1 · Text to music** | Runs the chosen model on the GPU or the CPU and writes one WAV (with an MP3 copy) per variation, plus a table and a manifest. Each take is sent live, so you can listen while the next one is being composed. It keeps every take in the worker's **takes library** and gives it the next **track number**. |
| **2 · Listen, rate and download** | One **track list** for every take of every run, newest first: play, a **waveform with a moving playback cursor** (click or drag to seek), the time, **1–5 stars**, **↓ MP3** and **↓ WAV**. **ⓘ** shows the original prompt (with *Copy prompt*) and the settings of the take: track, model, length, tempo, key, seed, device, quantization, time to make, run. The **pencil** (or a double-click on the name) gives a take a title of your own. The **bin** removes a take; **Clear** removes them all (click twice). Sort, filter, download all or the best-rated as one zip, save the ratings as CSV, and compare models in the **leaderboard**. |

## The models

From small and fast to large and sophisticated. In the Studio's settings they are grouped as **Small**, **Medium**, **Large** and **Songs & long pieces**.

| Model | Hugging Face repository | Size | Sound | Length | Best for | Licence |
|---|---|---|---|---|---|---|
| **MusicGen Small** · default | [facebook/musicgen-small](https://huggingface.co/facebook/musicgen-small) | 300M | mono, 32 kHz | up to 30 s | Fast sketches; good on any CPU | CC-BY-NC-4.0 |
| **MusicGen Stereo Small** | [facebook/musicgen-stereo-small](https://huggingface.co/facebook/musicgen-stereo-small) | 300M | stereo, 32 kHz | up to 30 s | The same, with a stereo image | CC-BY-NC-4.0 |
| **MusicGen Medium** | [facebook/musicgen-medium](https://huggingface.co/facebook/musicgen-medium) | 1.5B | mono, 32 kHz | up to 30 s | Richer arrangements, better prompt following | CC-BY-NC-4.0 |
| **MusicGen Stereo Medium** | [facebook/musicgen-stereo-medium](https://huggingface.co/facebook/musicgen-stereo-medium) | 1.5B | stereo, 32 kHz | up to 30 s | Medium in stereo | CC-BY-NC-4.0 |
| **MusicGen Melody** | [facebook/musicgen-melody](https://huggingface.co/facebook/musicgen-melody) | 1.5B | mono, 32 kHz | up to 30 s | A different flavour (trained with melody conditioning; used here from text) | CC-BY-NC-4.0 |
| **MusicGen Large** | [facebook/musicgen-large](https://huggingface.co/facebook/musicgen-large) | 3.3B | mono, 32 kHz | up to 30 s | The best MusicGen | CC-BY-NC-4.0 |
| **MusicGen Stereo Large** | [facebook/musicgen-stereo-large](https://huggingface.co/facebook/musicgen-stereo-large) | 3.3B | stereo, 32 kHz | up to 30 s | The best MusicGen, in stereo | CC-BY-NC-4.0 |
| **Stable Audio Open 1.0** | [stabilityai/stable-audio-open-1.0](https://huggingface.co/stabilityai/stable-audio-open-1.0) | 1.1B | stereo, 44.1 kHz | up to 47 s | Hi-fi loops, beats, textures and sound design (gated: needs a token) | Stability AI Community License |
| **ACE-Step 1.5 XL Turbo** | [ACE-Step/acestep-v15-xl-turbo-diffusers](https://huggingface.co/ACE-Step/acestep-v15-xl-turbo-diffusers) | 4B | stereo, 48 kHz | 10 s to 10 min | Pieces of exactly the length you ask, instrumental or sung with your lyrics, in 8 steps | MIT |
| **ACE-Step 1.5 XL SFT** | [ACE-Step/acestep-v15-xl-sft-diffusers](https://huggingface.co/ACE-Step/acestep-v15-xl-sft-diffusers) | 4B | stereo, 48 kHz | 10 s to 10 min | The finest ACE-Step: 50 steps, follows guidance | MIT |
| **MiniMax Music 3** | [MiniMaxAI/MiniMax-Music3](https://huggingface.co/MiniMaxAI/MiniMax-Music3) | 11B | stereo, 44.1 kHz | 10 s to 5 min | Complete songs with expressive vocals and evolving arrangements; the largest model here. It decides where a song ends (see below). Best on a 24 GB GPU; runs on an 8 GB GPU with offloading (fastest at 4-bit) and on the CPU, slowly | MiniMax-Music3 Community License |
| **Other model** | Your model id | — | — | by family | Any MusicGen, Stable Audio, ACE-Step 1.5 or MiniMax Music 3 repository | see its card |

**Which one?** For quick ideas on any machine, **MusicGen Small**. For the best instrumental cues up to 30 s on a GPU, **MusicGen (Stereo) Large**. For hi-fi loops and textures, **Stable Audio Open**. For **instrumental soundtracks of an exact length** (one minute, five minutes), **ACE-Step 1.5**: it builds the whole piece at once, so the length is always the one you set, and on an 8 GB GPU a 2-minute piece takes about 2 minutes with the SFT model. For **songs with singing**, **ACE-Step 1.5** (fast, MIT licence) or **MiniMax Music 3** (the largest, made for complete songs from lyrics).

**Default demo** (Blueprint Run): MusicGen Small composes **4 takes of 15 seconds** of an epic orchestral soundtrack, from seeds 1–4.

### MiniMax Music 3: how long its songs are

MiniMax Music 3 writes a song frame by frame and **decides by itself where the song ends**; the length you set is an upper limit, not a promise. Its plan comes from the section tags of the lyrics (`[Intro]`, `[Verse]`, `[Chorus]`, `[Bridge]`, `[Instrumental]`, `[Solo]`, `[Outro]`). So the block:

- **with lyrics:** sends your lyrics as they are. Write enough sections for the length you want (verses and choruses make longer songs);
- **without lyrics:** writes an instrumental plan sized to the length, about one section every 12 seconds plus one (for 1 minute: `[Intro] [Instrumental] [Solo] [Instrumental] [Bridge] [Outro]`), so the song wants to run a little longer than asked; the length then cuts it with a **2.5-second fade-out**. The log shows the plan;
- describes the music to MiniMax in the labelled style of its model card: your description, then `BPM: 128. Key: E minor.`, and `Instrumental, no vocals.` when there are no lyrics;
- **on a GPU, tries again when a song ends too early:** if a take is shorter than 90% of the length asked, it is composed again with another seed, up to 3 tries, and the longest is kept. The log says so;
- **never forces the song to go on.** If the model still ends early, the take is simply shorter and the log says so (*"The model ended this song at 42.0 s of the 60 s asked…"*). Forcing it was tried and is a bad idea: the model fills the time it did not plan with **silence** and starts again later, which left long gaps in the takes.

While MiniMax writes the song, the run screen shows how far it got (*"Take 1 of 1: writing the song, 32 s of 60 s…"*), then the sound is rendered. After every take the block also checks for **silent stretches** of 1.5 s or more and lists them in the log with their times, so a take with a gap is easy to spot.

MiniMax's own card notes that tempo, key, instrumentation and structure may not always match the request: it is a song model built around lyrics. For instrumentals, compare it with ACE-Step 1.5.

## The track list: rating, names and the leaderboard

- **Every take is a track.** The worker keeps one **track counter** for all takes of all runs and sessions; a number is never used twice. A take is named **`Track_<n>_<tempo>BPM_<key>`**, for example `Track_18_92BPM_D-minor` (tempo and key are left out when they were left free). The **pencil** gives it a title of your own; clearing the title brings the track name back. **Downloads use the name shown**, so the files are not all called `music_01_…`.
- **Newest first** sorts by track number; *Best rated first* and *Unrated first* sort by stars. **Show** *All takes*, *4 stars and up* or *Unrated*.
- Click the **stars** on a take, or focus a row and press **1–5** (0 clears). **Space** plays and pauses, the arrows skip 5 seconds, **Delete** removes the take.
- **Play** shows a spinner while the take's audio is loading, and a click during loading plays it as soon as it is ready.
- **↓ Best rated** downloads every take rated 4 or 5 stars (WAV and MP3, with a `takes.csv` of their names, stars, seeds and prompt) as one zip; **↓ All** does the same for every take shown.
- The **Model leaderboard** at the bottom averages your stars per model over **every run you rated**, so after a few runs you can see which models suit your music. **Ratings CSV** saves all ratings (run, file, stars, model, length, prompt, time).
- **The list keeps every take** until you remove it with the bin or **Clear**. Removing a take only takes it off the list and out of the worker's library; the files stay in the results of the run that made them.

## Composing sessions: the page stays as it is

EsaSim rebuilds a flow's views when a new run of the flow starts, and a view can only start or message runs of its own flow. So **Compose opens a composing session**: the first Compose starts a run (the one time the page is rebuilt); when its song is ready, the run stays open, and the Studio shows *Session #… · ready for the next song*. Every later Compose goes to that session as a message: **no new run, nothing reloaded**; the new song streams into the track list while you keep listening to the others.

- The model process ends after each song, so **the GPU is free between songs**.
- The session closes after **2 hours without a new song**, or when you stop the run from its run page; the next Compose opens a new one.
- Runs started from the Blueprint (**Run**) are not sessions: they compose once and end.
- While a session (or any run) is open, the worker is busy with it: stop the session to use that worker for other flows.

## Where the takes are kept: the worker's takes library

A view can only open the files of the run it shows. So that every earlier take can still be played, the **Text to music** block keeps a **takes library** in the worker's cache (`<EsaSim data>/cache/text-to-music-library`, up to the **150** most recent takes, with their settings and track numbers):

- every take is added as soon as it is made; the first time, the takes of earlier runs still on the worker were added too (oldest first, which is how the first track numbers were given);
- each run **hands the earlier takes back** to the track list (as `r<run>__<file>` files with `library.csv`), and at its start it sends their list, so their rows are there at once;
- while a run composes, **press play on an earlier take** and the running block streams it to the list (*"fetching it from the worker…"*): it plays within seconds, without waiting for the run to end;
- a take removed in the list is removed from the library at the end of the next run; **clearing the worker's cache** empties the library;
- a take whose audio is nowhere any more (another worker made it, or the cache was cleared) leaves the list instead of staying grey.

## Where it runs

- **NVIDIA GPU:** used when PyTorch sees a CUDA GPU. MusicGen and Stable Audio run in half precision, ACE-Step in bfloat16 (float32 on GPUs without bfloat16, such as the V100). Stable Audio and ACE-Step are **offloaded automatically** on GPUs smaller than they need (parts of the model wait in the computer's memory until used; the log says *"GPU memory 8 GB: parts of the model wait in the computer's memory until used"*), so ACE-Step XL works well on an 8 GB card.
- **MiniMax Music 3 on a GPU:** with 40 GB or more it is held whole on the GPU; below that it is loaded with automatic CPU offloading (about 22 GB of the computer's memory), and below 24 GB the language model is also streamed layer by layer at full precision or 8-bit (quantization lowers these thresholds). At **4-bit** on a small GPU, the language model and its depth decoder sit on the GPU together while a song is written and the other parts wait in the computer's memory: no layer streaming, much faster. The log shows how much **GPU memory is free** at the start: other programs on the same card (games, 3D apps, browser tabs) take memory MiniMax needs. If loading runs out of memory, the block **switches to 8-bit by itself** (see *Quantization*).
- **MiniMax Music 3 on the CPU** (Run on: *CPU*, or *Auto* on a worker without a usable GPU): on a CPU with native bfloat16 (AVX512-BF16 or AMX) it computes in bfloat16 (about 22 GB); elsewhere in float32 (about 44 GB), because emulated bfloat16 is several times slower. **With Quantization: 8-bit it needs about 11 GB** and is the way to run it on a CPU. It is slow: on *Server2 PC* (8 threads, AVX2, 8-bit) a 10-second take takes about 34 minutes and a 60-second take about 3 h 20 min.
- **CPU:** fully supported. MusicGen Small and Stereo Small are practical (about 3.5 seconds of compute per second of music on 8 threads). The 1.5B and 3.3B MusicGen, Stable Audio and ACE-Step work but are slow. The block uses half the cores (at most 8) at low priority, so the worker stays responsive.
- **Run on** in the settings: **Auto** uses a GPU if the worker has one, otherwise the CPU, and **falls back to the CPU** if a model does not fit in the GPU even with offloading. **NVIDIA GPU** sends the run only to workers with one and stops with a diagnosis if PyTorch cannot use it. **CPU** never uses the GPU.
- **Long runs:** a run goes on until every take is made, for hours or days: 100 takes are fine. EsaSim stops a run after its **Stop after** time, at most **7 days** (10,080 minutes). **Runs started from the Studio take Stop after (and the worker) from the flow's last run**, so when you start a run from the run panel, set **Stop after to 10080**; otherwise the panel's default of 2 hours carries over to the next Studio runs and sessions. The block's log shows the limit at the start of each run, and the block respects it: when MiniMax runs on a CPU it checks the time before composing and stops at once, saying how long Stop after should be, if a take cannot finish; with any model, if the next take would not finish in time, it stops after the current one and **keeps the takes already made**; a session closes itself 10 minutes before the limit.
- **Cache:** model weights go into the worker's shared Hugging Face cache (`<EsaSim data>/cache/huggingface`) and are reused by later runs and by other projects.

### Quantization: big models on smaller machines

**Quantization** (in the settings) shrinks the model when it loads, so a model that would not fit in a machine's memory or its GPU can still run:

| Setting | Weights of the large parts | Memory, roughly | Notes |
|---|---|---|---|
| **None (full precision)** | 16-bit on a GPU (32-bit for MusicGen on a CPU) | MiniMax Music 3 ≈ 22 GB, ACE-Step XL ≈ 10 GB, MusicGen Large ≈ 7 GB | The reference quality |
| **8-bit** | int8, weight-only (torchao) | about half of 16-bit: MiniMax **11.1 GB instead of 21.7 GB** (measured), ACE-Step XL **5.1 GB instead of 10.0 GB** (measured) | Quality very close to full precision; tested on the CPU and on an RTX 3070, where it was also faster |
| **4-bit** | NF4 (bitsandbytes) on an NVIDIA GPU; int4 (torchao) where the model stays whole on one device | about a third: MiniMax language model 5.1 GB, depth decoder 0.3 GB, flow transformer 1.1 GB | Smallest and, for MiniMax on an 8 GB GPU, by far the fastest (see *Notes*). May cost some quality |

**Applied automatically at load time:**

- **You do not have to guess.** If MiniMax Music 3 runs out of memory while loading on a GPU at full precision, the block **retries once with 8-bit weights** by itself (it prepares the 8-bit library in advance for every MiniMax GPU run). The log says *"Loading ran out of GPU memory (… GB free): … Retrying once with 8-bit weights"*; if that fails too, it stops with the free memory and the options.
- **4-bit falls back to 8-bit where it cannot run:** on a GPU that needs offloading, 4-bit uses **NF4 weights from bitsandbytes**, which can move between the computer's memory and the GPU; bitsandbytes is installed once per worker into its own folder. If it cannot be installed there, or a machine cannot do 4-bit for another reason, the run goes on at **8-bit** and says why in the log (*"4-bit is not available here (…): using 8-bit."*).
- **Offloading is chosen by itself:** Stable Audio and ACE-Step are offloaded when the GPU is smaller than they need, and loaded again with offloading if they run out of memory; with Run on *Auto*, a model that still does not fit goes to the CPU.
- **The run screen shows what was really used:** the bits actually loaded (from the run's own log) and, when the run fell back, a tag such as *"4-bit not available on this worker, used 8-bit"*. The settings show a memory estimate for the chosen model and quantization.

More about how it works:

- Only the large transformer parts are quantized (the language model, the DiT, the text encoders: anything over 50 million parameters). The **audio decoders** (VAE, vocoder, EnCodec) stay in full precision, because they shape the sound directly.
- **torchao** (8-bit, and 4-bit where the model stays on one device) and **bitsandbytes** (4-bit NF4 on NVIDIA GPUs) are installed once per worker into folders of their own (the shared Python is not changed). If neither can be used, the run goes on in full precision and the log says so.
- The model is loaded first and then quantized, so **the peak memory at load time is the same** at every setting; what changes is what stays in memory while composing. The log line *"Quantized to N-bit weights: … about X GB instead of Y GB"* confirms the setting used.
- The take table and `generation.json` record the quantization that was asked for and the one used.

### An isolated runtime, so other projects keep working

The workers' Python is shared by every block, and the audio blocks of *Text to Sound Generation* and *Text to Speech* pin `transformers 4.47.1`, while ACE-Step 1.5 and MiniMax Music 3 need recent Diffusers and `transformers 5`. So the **Text to music** block installs Diffusers, Transformers 5 and Accelerate **once per worker** into a folder of their own (`<EsaSim data>/cache/text-to-music-runtime/`) and runs the model in a child Python that looks there first. PyTorch, NumPy and SoundFile come from the worker's own Python. **Nothing in the shared environment is changed.**

## What you need

1. An EsaSim worker available to this project under **Compute**. Any CPU works for MusicGen Small; an NVIDIA GPU is recommended for the larger models and for the song models (ACE-Step, MiniMax Music 3), which also run, slowly, on the CPU.
2. Internet access the first time, for:
   - the music runtime (about 90 seconds, once per worker): Diffusers, Transformers 5, Accelerate and their dependencies; torchao (a few seconds), the first time a run asks for quantization or runs MiniMax on a GPU; and bitsandbytes, the first time a run asks for 4-bit on a GPU;
   - the model weights from Hugging Face (MusicGen Small about 1 GB, Large about 7 GB, ACE-Step XL about 10 GB, MiniMax Music 3 the largest: about 10 minutes to download on the first run of a worker).

   Later runs reuse them.
3. **Stable Audio Open only:** accept its licence on [its Hugging Face page](https://huggingface.co/stabilityai/stable-audio-open-1.0) and save your Hugging Face token in EsaSim (**Profile › Keys**) or in the **Text to music** block's **Hugging Face token**. The other models are public; a token still helps with download rate limits.

## How to run it

1. Under **Compute**, check that a worker is available for this project. If you choose the worker in the run panel, set **Stop after** to **10080** there too: Studio runs keep both.
2. Open [**1 · Compose, listen and rate**](https://esacode.com/app/projects/39/flows/142) and switch to **View**. Find the **Music Studio**.
3. **Gear** (top left): choose the model, **Run on** and **Quantization** (8-bit or 4-bit for big models on smaller machines). The model's size, sound, maximum length, hardware, licence and a memory estimate are shown under it. Close with **Done**; the model stays shown next to the gear.
4. **Step 1 · What would you like to hear?** Describe the music, or click a preset, then the arrow (or **Enter**).
5. **Step 2 · Shape it.** Tempo (or *free*), key (or *Free*) and **length**: type `45`, `1:30` or `2m 30s`, or drag the slider; it is kept within the model's range, which is shown on the card. For ACE-Step and MiniMax Music 3, add **lyrics** with section tags such as `[verse]`, `[chorus]`, `[bridge]` on their own lines (ACE-Step also asks for the vocal language), or leave them empty for an instrumental. Then the arrow.
6. **Step 3 · How many variations?** 1, 2, 4, 8 or any number up to 50. Check the summary and the time estimate, then **Compose** (or **Ctrl+Enter** from any step).
7. The **run screen** follows the run: installing (first run only), loading the model, composing each take, with the wavy rings moving around the logo. The first run on a worker also downloads the model.
8. In **2 · Listen, rate and download**, play each take as it arrives, rate it, name it, and download the WAV or MP3, or the best-rated ones as one zip.
9. **New soundtrack** on the run screen starts again from an empty description; **Compose** sends the next song to the open session, and it is added to the track list without reloading anything.

Your settings stay in the Studio between runs; the description is cleared by **New soundtrack**.

## Settings worth knowing

| Setting | Meaning |
|---|---|
| **Description** (step 1) | What to compose. Concrete words work best: genre, instruments, mood, structure (*"starts with solo piano, drums enter, builds to a big chorus"*). English works best. The presets also set a tempo and key. |
| **Tempo / Key** (step 2) | ACE-Step takes them as settings; for MiniMax they are added as `BPM: … Key: …`; for the others they are added to the description (*"…, 100 BPM, in A minor"*). *Free* lets the model decide. They also go into the track's name. |
| **Length** (step 2) | 1 minute by default. MusicGen up to 30 s, Stable Audio up to 47 s, MiniMax Music 3 10 s to 5 min (an upper limit: see above), ACE-Step 10 s to 10 min. Your choice is kept when you switch models; each model gets as much of it as it can do. |
| **Lyrics / Vocal language** (step 2) | ACE-Step and MiniMax Music 3: the words to sing, with section tags. ACE-Step also takes their language (English, Italian, French, Spanish, German, Portuguese, Japanese, Chinese, Korean, Russian); MiniMax reads it from the lyrics. |
| **Variations** (step 3) | 1–50 takes from consecutive seeds; each becomes its own track. |
| **Model** (gear) | One of the eleven models above, or **Other** with a Hugging Face id and its family (MusicGen, MusicGen Melody, Stable Audio, ACE-Step 1.5, MiniMax Music 3). |
| **Run on / Quantization** (gear) | Where it runs, and *None*, *8-bit* or *4-bit*: see above (with the automatic fall-backs). |
| **First seed** (gear › Advanced) | Take 1 uses this seed, take 2 the next, and so on; **0** picks a random start. |
| **Steps** (gear › Advanced) | Stable Audio and ACE-Step. 0 uses the model's own: Stable Audio 100 (50 on a CPU), ACE-Step Turbo 8, SFT 50. MiniMax uses its own 30 flow steps. |
| **Guidance** (gear › Advanced) | How closely to follow the description. 0 uses the model's own: MusicGen 3, Stable Audio 7, ACE-Step SFT 7. ACE-Step Turbo and MiniMax Music 3 ignore it. |
| **Negative prompt** (gear › Advanced) | Stable Audio only: what to avoid (default *low quality, distorted, noise*). |
| **Send each take live** (block setting) | On by default: each take is sent to the track list as soon as it is made. |

**Tips for better music:** name the instruments and the feel, not just the genre; give a tempo; describe how the piece develops. Generate several variations and rate them: the seed changes a lot, and the stars tell you which models and prompts work for you.

## What you get

Each run produces:

- **WAV takes**, 16-bit PCM, named like `music_01_musicgen-small_seed1.wav` (songs of a session start with `s02_`, `s03_`…), peak-normalised to −1 dBFS with short fades, and an **MP3 copy** of each. Downloaded from the track list, they carry the track's name or your title.
- **`music.csv`**: one row per take with its **track number**, the model, repository, size, seed, length, sample rate, channels, steps, guidance, tempo, key, whether it has lyrics, time to make, device, quantization and prompt.
- **`generation.json`**: the model, licence, every setting, the seeds, the device, the quantization asked for and used, the model load time and the versions of PyTorch, Diffusers and Transformers used, to make the same takes again.
- The **earlier takes** handed back from the takes library (`r<run>__…` files with `library.csv`).
- In the **log**: the run's time limit, the GPU memory free at the start, the quantization used and any fall-back, MiniMax's section plan and retries, and any **silent stretches** found in a take.
- From the track list: **zips** of all or best-rated takes with `takes.csv`, and **`ratings.csv`** of every rating.

The same seed with the same settings makes the same take again on the same hardware and library versions.

## Models, licensing and responsible use

- **MusicGen** (all sizes, stereo and melody), [huggingface.co/facebook/musicgen-small](https://huggingface.co/facebook/musicgen-small) and the others: weights under **CC-BY-NC-4.0, non-commercial use only**.
- **Stable Audio Open 1.0**, [huggingface.co/stabilityai/stable-audio-open-1.0](https://huggingface.co/stabilityai/stable-audio-open-1.0): **Stability AI Community License** (gated; commercial use has conditions, see the model card).
- **ACE-Step 1.5 XL Turbo / SFT**, [huggingface.co/ACE-Step](https://huggingface.co/ACE-Step): **MIT**; its text encoder (Qwen3-Embedding-0.6B) is Apache-2.0.
- **MiniMax Music 3**, [huggingface.co/MiniMaxAI/MiniMax-Music3](https://huggingface.co/MiniMaxAI/MiniMax-Music3) (released August 13, 2026; the only release so far): **MiniMax-Music3 Community License**. As reported at its release, companies with more than 20 million US dollars of yearly revenue need MiniMax's written permission for commercial use, publicly distributed music must be disclosed as AI-generated, and some uses (military, election disinformation) are prohibited. Read the `LICENSE` file in the repository before any commercial use.
- **torchao** (quantization): BSD-3-Clause. **bitsandbytes** (4-bit NF4): MIT. The code of the blocks is EsaSim's.

**Openly available weights do not always mean unrestricted commercial use:** check the current model card before using generated music commercially. Do not use the song models to imitate a real artist's voice or to pass generated music off as someone else's work.

## Notes

- **Tested:** the default demo (MusicGen Small, 4 takes of 15 s) end to end on the CPU of *Server2 PC* (8 threads): the runtime installed in about 90 seconds on the first run; the model then loads in about 5 seconds from the cache, and each 15-second take takes about 51 seconds. With a 5-minute Stop after it made 3 of its 4 takes and kept them (run 1078).
- **ACE-Step 1.5 XL on the RTX 3070 of *Gianluca De Novi PC* (8 GB, 8-bit, offloading):** 5.1 GB of weights instead of 10.0 GB, loaded in 11–12 s from the cache. **Turbo:** a 60-second piece in 25.5 s (run 1122). **SFT:** 90-second pieces in 76–89 s and **2-minute pieces in 113 s** (runs 1129, 1130). Run 1129 was the first **composing session**: three songs in one run, the second and third sent from the Studio as messages, and an earlier take streamed to the track list on request.
- **MiniMax Music 3 on the same RTX 3070:** the first run installed the runtime and downloaded the model (loading 649 s in all); later loads take 41–61 s. Full precision: a 60.0-second take in 1,776 s (run 1086). 8-bit: 11.1 GB instead of 21.7 GB, a 60.0-second take in 1,366–1,434 s (runs 1096, 1097). **4-bit (NF4): the model loads in 33 s and 10-second takes take about 40 s each, with no gaps (run 1110); a 60-second song in about 3½ minutes.** One 4-bit song ended at 29 s of the 60 s asked (run 1111), which is why short songs are now tried again with other seeds. One run failed to load because other programs held part of the GPU memory; the GPU memory check and the automatic 8-bit retry were added after it.
- **What did not work, for the record:** holding back MiniMax's end of the song (so that it would reach the length) made it fill the remaining time with silence: a 15-second gap in run 1096, ending exactly where the hold stopped. A bare `[Instrumental]` section ended songs after about 22 s. Both are replaced by the section plan described above. torchao's 4-bit formats could not run with offloading (one needs a library that cannot be installed on Windows, the other cannot move between the computer's memory and the GPU), which is why 4-bit on a GPU uses bitsandbytes NF4.
- **Not yet tested here:** the larger MusicGen models, Stable Audio Open, the 8-bit retry after running out of GPU memory (the card could not be made to run out on purpose), and 4-bit on the CPU.
- **MiniMax Music 3 on the CPU (tested on *Server2 PC*, 8 threads, AVX2, no native bfloat16):** with 8-bit quantization the model takes 11.1 GB instead of 43.4 GB (language model 8.6B, RVQ depth decoder 0.6B and flow transformer 2.4B quantized; the decoder kept in full precision) and loads in 42 s from the cache. A 10-second take: about 16½ minutes for the language model, then 60 flow steps of 14–19 s each: 2,014 s in all (run 1074). The first attempt in emulated bfloat16 needed 127 s per flow step, so CPUs without native bfloat16 now use float32.
- **Server2 PC's Tesla V100:** EsaSim lists it, but the worker's PyTorch cannot use it. The diagnosis (run 1080): the worker runs as a **Windows service under the LocalService account**, `nvidia-smi` answers *"you do not have sufficient permissions"*, and the CUDA driver answers `cuInit` with error 100 (no device visible to this process). To fix it, on that machine as an administrator: in `services.msc`, set the EsaSim worker service's **Log On** account to *Local System* (or a user account) and restart it; if CUDA is still not seen, switch the V100 to TCC mode (`nvidia-smi -i 0 -dm 1`, then reboot), or run the worker as a normal program in a logged-in session. Until then *Auto* runs on its CPU there and *NVIDIA GPU* stops with this diagnosis.
- **MiniMax Music 3 checks:** the Diffusers 0.43.0 of the music runtime includes the MiniMax Music 3 pipeline; if a worker's runtime ever lacks it, the block installs Diffusers from the commit that added it into a second runtime folder. The block uses the model's own defaults (30 flow steps, guidance 1.7), which match the settings recommended for it.
- ACE-Step 1.5 in Diffusers is the generation half of ACE-Step (its DiT). The optional language-model planner of the original ACE-Step app, which can write lyrics and choose the tempo and key by itself, is not used: give tempo and key yourself, or leave them free for the model to decide.
- **Views and their limits:** EsaSim's views run in a protected frame with no storage of their own, can only open the files of the run they show, and are rebuilt when a new run of their flow starts. The composing sessions, the takes library on the worker and the streaming of earlier takes on request are the answers to these limits.
- The first run on each worker takes longer: it installs the runtime and downloads the model.

---

<sub>Built with EsaSim · Open-model music generation · Local compute · Rate and compare</sub>

<!-- esasim: files of the project -->

---

An [EsaSim](https://esacode.com/) project of the workspace Gianluca De Novi's workspace (generative-audio).

### Blueprints in this repository

- [1 · Compose, listen and rate](blueprints/1-compose-listen-and-rate.json) · 3 blocks · version 31

### Workspace blocks it uses

- [Music Studio](blocks/ws-music-studio) · version 26
- [Text to music](blocks/ws-text-to-music) · version 50
- [Music takes · listen, rate, download](blocks/ws-music-takes-listen-rate-download) · version 15

### Assets

The files the project's views draw with (3D models, textures, sounds), in [assets/](assets/):

- [covers/48ffa55d-daa1-435c-9d1b-2b95976af81c.webp](assets/covers/48ffa55d-daa1-435c-9d1b-2b95976af81c.webp) · 243 KB
- [covers/d737df32-e14f-454d-af99-58db56a50c0e.png](assets/covers/d737df32-e14f-454d-af99-58db56a50c0e.png) · 408 KB
- [textures/esacode-logo.png](assets/textures/esacode-logo.png) · 25 KB

Keys pasted in blocks (secret settings) are not saved here, nor are the team and the results of runs.
