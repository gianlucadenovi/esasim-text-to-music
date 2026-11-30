<!-- esasim: cover -->
![Text to music](assets/cover.jpg)
<!-- /esasim: cover -->

<div align="center">

# Text to music

**Describe a soundtrack. Pick a model, from a quick 300M sketch to an 11B song with vocals. Compose as many variations as you want, rate them, and keep the best.**

Turn one prompt into original music with open text-to-music models from Hugging Face, run on your own NVIDIA GPU or on any CPU. The **Music Studio** view lets you write the description, choose among eleven models from small to sophisticated (up to **MiniMax Music 3**), type the **length of the soundtrack**, set the number of variations, the tempo and the key, add **lyrics** for the song models, and **quantize** the model to 8 or 4 bits so it fits machines with less memory. Every take is played, **rated from 1 to 5 stars** and downloaded as WAV or MP3, and a **model leaderboard** shows which models you like best over all your runs.

![type](https://img.shields.io/badge/type-Generative%20Audio-blue) ![language](https://img.shields.io/badge/language-Python-3776AB) ![runs on](https://img.shields.io/badge/runs%20on-NVIDIA%20%7C%20CPU-6f42c1) ![models](https://img.shields.io/badge/models-Hugging%20Face-ffcc4d) ![output](https://img.shields.io/badge/output-WAV%20%7C%20MP3%20%7C%20CSV%20%7C%20JSON-178c8c) [![made with](https://img.shields.io/badge/made%20with-EsaSim-0b7285)](https://esacode.com/)

</div>

## Overview

Imagine you need **a heroic orchestral cue for a trailer**, **a lo-fi beat to study to**, **a synthwave loop for a night drive**, or **a full pop song with your own words**. Instead of searching a music library, describe it: the genre, the mood, the instruments, the tempo, how it builds.

A text-to-music model reads the description and writes the audio. **MusicGen** writes it token by token, like a language model writing text; **Stable Audio Open** and **ACE-Step** start from noise and shape it into music over a number of steps; **MiniMax Music 3** combines both, with a large language model that plans the song and a flow-matching model that renders the sound. The random **seed** decides where each take starts: consecutive seeds give different takes of the same idea, and the same seed with the same settings gives the same take again.

**One prompt → N seeded takes → players, waveforms, stars, downloads → a leaderboard of models.**

**The Music Studio is the control panel:** describe the music, choose the model and settings, and press **♪ Compose** in the View. You do not need to edit the Blueprint or press Run; the View starts a run with your settings for that run only. A normal Blueprint **Run** also works: it composes with the settings stored on the **Text to music** block.

The models download from Hugging Face into the worker's cache on first use and run on that machine. No hosted music API is used.

## The flow

### 1 · Compose, listen and rate

[**Open the blueprint →**](https://esacode.com/app/projects/39/flows/142)

| Block | What it does |
|---|---|
| **START HERE · Describe, pick a model & Compose** | The Music Studio. Write the description (or start from one of ten ideas: Cinematic, Lo-fi, Synthwave, Ambient, Jazz, Rock, Trailer, Piano, Chiptune, Afrobeat), pick the model from the dropdown (a line under it shows its size, sound, maximum length, hardware and licence), type the length of the soundtrack (`45`, `1:30` or `2m 30s`, or use the slider), set the number of variations, tempo, key, where it runs and the quantization, add lyrics for the song models, and press **♪ Compose**. Shows live progress, a rough time estimate and the model's approximate memory. |
| **1 · Text to music** | Runs the chosen model on the GPU or the CPU and writes one WAV (with an MP3 copy) per variation, plus a table and a manifest. Each take is also sent live, so you can listen while the next one is being composed. |
| **2 · Listen, rate and download every take** | A card per take: waveform (click to jump), play, **1–5 stars**, **↓ WAV** and **↓ MP3**. Sort by rating, show only the best, download **all takes** or the **best-rated** ones as one zip, save the ratings as CSV, and compare models in the **leaderboard**. |
| **3 · Waveforms side by side** | Zoom, scroll and play every take in its own lane. |
| **4 · Seeds, lengths, model and time of each take** | The details of every take: model, seed, length, sample rate, channels, steps, guidance, tempo, key, time to make, device and quantization. |

## The models

From small and fast to large and sophisticated. In the Studio's dropdown they are grouped as **Small**, **Medium**, **Large** and **Songs with vocals & lyrics**.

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
| **ACE-Step 1.5 XL Turbo** | [ACE-Step/acestep-v15-xl-turbo-diffusers](https://huggingface.co/ACE-Step/acestep-v15-xl-turbo-diffusers) | 4B | stereo, 48 kHz | 10 s to 10 min | Whole songs with vocals and your lyrics, in 8 steps | MIT |
| **ACE-Step 1.5 XL SFT** | [ACE-Step/acestep-v15-xl-sft-diffusers](https://huggingface.co/ACE-Step/acestep-v15-xl-sft-diffusers) | 4B | stereo, 48 kHz | 10 s to 10 min | The finest ACE-Step: 50 steps, follows guidance | MIT |
| **MiniMax Music 3** | [MiniMaxAI/MiniMax-Music3](https://huggingface.co/MiniMaxAI/MiniMax-Music3) | 11B | stereo, 44.1 kHz | 10 s to 5 min | Complete songs with expressive vocals and evolving arrangements; the largest model here. Best on a 24 GB GPU; runs on the CPU too, slowly (8-bit: about 11 GB) | MiniMax-Music3 Community License |
| **Other model** | Your model id | — | — | by family | Any MusicGen, Stable Audio, ACE-Step 1.5 or MiniMax Music 3 repository | see its card |

**Which one?** For quick ideas on any machine, **MusicGen Small**. For the best instrumental cues up to 30 s on a GPU, **MusicGen (Stereo) Large**. For hi-fi loops and textures, **Stable Audio Open**. For complete songs with singing, **ACE-Step 1.5** (fast, MIT licence) or **MiniMax Music 3** (the largest and richest, on a big GPU).

**Default demo:** MusicGen Small composes **4 takes of 15 seconds** of an epic orchestral soundtrack, from seeds 1–4. Change the description to any music you want.

## Rating and the model leaderboard

- Click the **stars** on a take, or focus a card and press **1–5** (0 clears). **Space** plays and pauses.
- **Sort** by *Order made*, *Best rated first* or *Unrated first*, and **show** *All takes*, *★ 4 and up* or *Unrated*.
- **↓ Best rated** downloads every take rated 4 or 5 stars (WAV and MP3, with a `takes.csv` of their stars, seeds and prompt) as one zip; **↓ All takes** does the same for the whole run.
- The **Model leaderboard** at the bottom averages your stars per model over **every run you rated**, so after a few runs you can see which models suit your music.
- Ratings are kept with the view (up to the last 600 rated takes). **Ratings CSV** saves all of them (run, file, stars, model, length, prompt, time) for a permanent record.

## Where it runs

- **NVIDIA GPU:** used when PyTorch sees a CUDA GPU. MusicGen and Stable Audio run in half precision, ACE-Step in bfloat16 (float32 on GPUs without bfloat16, such as the V100). Stable Audio and ACE-Step are **offloaded** automatically on GPUs smaller than they need (parts of the model wait in the computer's memory until used), so ACE-Step XL also works on an 8 GB card, more slowly.
- **MiniMax Music 3:** best on an NVIDIA GPU. With 40 GB or more it is held whole on the GPU; below that it is loaded with automatic CPU offloading (about 22 GB), and below 24 GB the language model is also streamed layer by layer, which fits 8 GB cards but is much slower (quantization lowers these thresholds). **It also runs on the CPU** (Run on: *CPU*, or *Auto* on a worker without a usable GPU). On a CPU with native bfloat16 (AVX512-BF16 or AMX) it computes in bfloat16 (about 22 GB); elsewhere in float32 (about 44 GB), because emulated bfloat16 is several times slower. **With Quantization: 8-bit it needs about 11 GB** and is the recommended way to run it on a CPU. It is slow: on *Server2 PC* (8 threads, AVX2, 8-bit) a 10-second take takes about 34 minutes and a 60-second take about 3 h 20 min. The Studio estimates the time. The model card describes CUDA inference; CPU runs use the same Diffusers pipeline on the CPU.
- **CPU:** fully supported. MusicGen Small and Stereo Small are practical (about 3.5 seconds of compute per second of music on 8 threads). The 1.5B and 3.3B MusicGen, Stable Audio and ACE-Step work but are slow. The block uses half the cores (at most 8) at low priority, so the worker stays responsive.
- **Long runs:** a run goes on until every take is made, for hours or days: 100 takes are fine. Studio runs take their time limit from the flow's last run, which is set to EsaSim's maximum of **7 days** (10,080 minutes); the block's log shows the limit at the start of each run. If a run ever has a shorter **Stop after**, the block respects it: when MiniMax runs on a CPU it checks the time before composing and stops at once, saying how long Stop after should be, if a take cannot finish; with any model, if the next take would not finish in time, it stops after the current one and **keeps the takes already made**.
- **Run on** in the Studio: **Auto** uses a GPU if the worker has one, otherwise the CPU, and falls back to the CPU if a model does not fit in the GPU. **NVIDIA GPU** sends the run only to workers with one and stops with an explanation if PyTorch cannot use it. **CPU** never uses the GPU.
- **Cache:** model weights go into the worker's shared Hugging Face cache (`<EsaSim data>/cache/huggingface`) and are reused by later runs and by other projects.

### Quantization: big models on smaller machines

**Quantization** (in the Studio, next to *Run on*) shrinks the model when it loads, so a model that would not fit in a machine's memory or its GPU can still run:

| Setting | Weights of the large parts | Memory, roughly | Notes |
|---|---|---|---|
| **None (full precision)** | 16-bit on a GPU (32-bit for MusicGen on a CPU) | MiniMax Music 3 ≈ 23 GB, ACE-Step XL ≈ 10 GB, MusicGen Large ≈ 7 GB | The reference quality |
| **8-bit** | int8, weight-only | about half of 16-bit (a quarter of 32-bit): MiniMax ≈ 11 GB (measured), ACE-Step XL ≈ 5.5 GB | Quality very close to full precision; works on the CPU and on NVIDIA GPUs |
| **4-bit** (experimental) | int4, weight-only, groups of 128 | about a third: MiniMax ≈ 8 GB | Smallest; may cost some quality. Falls back to 8-bit, with a note in the log, where this machine or model cannot do 4-bit |

- Only the large transformer parts are quantized (the language model, the DiT, the text encoders: anything over 50 million parameters). The **audio decoders** (VAE, vocoder, EnCodec) stay in full precision, because they shape the sound directly.
- It uses **torchao** weight-only quantization, installed once per worker into its own folder (the shared Python is not changed). If torchao cannot be installed or imported, the run goes on in full precision and the log says so.
- The model is loaded first and then quantized, so loading briefly needs the full-precision size in the computer's memory (not in the GPU); what stays in memory while composing is the smaller size. On a GPU, quantization also lowers the point at which offloading is needed (for example MiniMax Music 3 at 8-bit fits whole on a 24 GB card).
- The take table and `generation.json` record the quantization that was used.

### An isolated runtime, so other projects keep working

The workers' Python is shared by every block, and the audio blocks of *Text to Sound Generation* and *Text to Speech* pin `transformers 4.47.1`, while ACE-Step 1.5 and MiniMax Music 3 need recent Diffusers and `transformers 5`. So the **Text to music** block installs Diffusers, Transformers 5 and Accelerate **once per worker** into a folder of their own (`<EsaSim data>/cache/text-to-music-runtime/`) and runs the model in a child Python that looks there first. PyTorch, NumPy and SoundFile come from the worker's own Python. **Nothing in the shared environment is changed.**

## What you need

1. An EsaSim worker available to this project under **Compute**. Any CPU works for MusicGen Small; an NVIDIA GPU is recommended for the larger models, and for the song models (ACE-Step, MiniMax Music 3), which also run, slowly, on the CPU.
2. Internet access the first time, for:
   - the music runtime (about 90 seconds, once per worker): Diffusers, Transformers 5, Accelerate and their dependencies; and torchao (a few seconds) the first time a run asks for quantization;
   - the model weights from Hugging Face (MusicGen Small about 1 GB, Large about 7 GB, ACE-Step XL about 10 GB, MiniMax Music 3 the largest: its repository is about 57 GB, of which the Diffusers components are a part; about 10 minutes to download on *Server2 PC*).

   Later runs reuse them.
3. **Stable Audio Open only:** accept its licence on [its Hugging Face page](https://huggingface.co/stabilityai/stable-audio-open-1.0) and save your Hugging Face token in EsaSim (**Profile › Keys**) or in the **Text to music** block's **Hugging Face token**. The other models are public; a token still helps with download rate limits.

## How to run it

1. Under **Compute**, check that a worker is available for this project.
2. Open [**1 · Compose, listen and rate**](https://esacode.com/app/projects/39/flows/142) and switch to **View**. Find the **Music Studio**.
3. **Describe the music:** genre, mood, instruments, tempo and how it evolves, or click an idea to start from it.
4. **Pick a model** from the dropdown. The line under it shows its size, channels, sample rate, maximum length, the hardware it needs and its licence.
5. **Variations & shape:** type the **length of the soundtrack** (`45`, `1:30`, `2m 30s`; it is kept within the model's range, shown beside the slider), choose how many takes (1, 2, 4, 8 or any number up to 50), and optionally the tempo, the key, **Run on** and **Quantization** (8-bit for big models on smaller machines).
6. **Lyrics** (ACE-Step and MiniMax Music 3): write them with section tags such as `[verse]`, `[chorus]`, `[bridge]` on their own lines; for ACE-Step choose the vocal language (MiniMax reads it from the lyrics). Leave empty for an instrumental.
7. Press **♪ Compose** (or **Ctrl+Enter**). Follow the progress bar; the first run on a worker also installs the runtime and downloads the model. Long jobs simply keep going; listen to the takes as they arrive.
8. In **2 · Listen, rate and download**, play each take as it arrives, rate it, and download the WAV or MP3, or the best-rated ones as one zip.

Your description and choices stay in the Studio between runs. A new run can start once the previous one has finished.

## Settings worth knowing

| Setting | Meaning |
|---|---|
| **Music description** | What to compose. Concrete words work best: genre, instruments, mood, tempo, structure (*"starts with solo piano, drums enter, builds to a big chorus"*). English works best. |
| **Model** | One of the eleven models above, or **Other** with a Hugging Face id and its family (MusicGen, MusicGen Melody, Stable Audio, ACE-Step 1.5, MiniMax Music 3). |
| **Variations** | 1–50 takes from consecutive seeds. |
| **Length of the soundtrack** | Type it as seconds (`45`), minutes:seconds (`2:30`) or with units (`2m 30s`), or drag the slider. MusicGen up to 30 s, Stable Audio up to 47 s, MiniMax Music 3 10 s to 5 min, ACE-Step 10 s to 10 min. Longer than the limit is capped. |
| **Tempo / Key** | ACE-Step takes them as settings; for the other models they are added to the description (*"…, 100 BPM, in A minor"*). |
| **Lyrics / Vocal language** | ACE-Step and MiniMax Music 3: the words to sing. ACE-Step also takes their language (English, Italian, French, Spanish, German, Portuguese, Japanese, Chinese, Korean, Russian); MiniMax reads it from the lyrics. |
| **First seed** | Take 1 uses this seed, take 2 the next, and so on; **0** picks a random start. |
| **Steps** | Stable Audio and ACE-Step. 0 uses the model's own: Stable Audio 100 (50 on a CPU), ACE-Step Turbo 8, SFT 50. More steps take longer. |
| **Guidance** | How closely to follow the description. 0 uses the model's own: MusicGen 3, Stable Audio 7, ACE-Step SFT 7. ACE-Step Turbo and MiniMax Music 3 ignore it (MiniMax also ignores Steps). |
| **Negative prompt** | Stable Audio only: what to avoid (default *low quality, distorted, noise*). |
| **Quantization** | *None*, *8-bit* (about half the memory) or *4-bit* (about a third, experimental): see *Quantization* above. |
| **Send each take live** (block setting) | On by default: each take is sent to the takes view as soon as it is made. |

**Tips for better music:** name the instruments and the feel, not just the genre; give a tempo; describe how the piece develops. Generate several variations and rate them: the seed changes a lot, and the stars tell you which models and prompts work for you.

## What you get

Each run produces:

- **WAV takes**, 16-bit PCM, named like `music_01_musicgen-small_seed1.wav`, `music_02_musicgen-small_seed2.wav` …, peak-normalised to −1 dBFS with short fades, and an **MP3 copy** of each.
- **`music.csv`**: one row per take with the model, repository, size, seed, length, sample rate, channels, steps, guidance, tempo, key, whether it has lyrics, time to make, device, quantization and prompt.
- **`generation.json`**: the model, licence, every setting, the seeds, the device, the quantization, the model load time and the versions of PyTorch, Diffusers and Transformers used, to make the same takes again.
- From the takes view: **zips** of all or best-rated takes with `takes.csv`, and **`ratings.csv`** of every rating.

The same seed with the same settings makes the same take again on the same hardware and library versions.

## Models, licensing and responsible use

- **MusicGen** (all sizes, stereo and melody), [huggingface.co/facebook/musicgen-small](https://huggingface.co/facebook/musicgen-small) and the others: weights under **CC-BY-NC-4.0, non-commercial use only**.
- **Stable Audio Open 1.0**, [huggingface.co/stabilityai/stable-audio-open-1.0](https://huggingface.co/stabilityai/stable-audio-open-1.0): **Stability AI Community License** (gated; commercial use has conditions, see the model card).
- **ACE-Step 1.5 XL Turbo / SFT**, [huggingface.co/ACE-Step](https://huggingface.co/ACE-Step): **MIT**; its text encoder (Qwen3-Embedding-0.6B) is Apache-2.0.
- **MiniMax Music 3**, [huggingface.co/MiniMaxAI/MiniMax-Music3](https://huggingface.co/MiniMaxAI/MiniMax-Music3): **MiniMax-Music3 Community License**. As reported at its release, companies with more than 20 million US dollars of yearly revenue need MiniMax's written permission for commercial use, publicly distributed music must be disclosed as AI-generated, and some uses (military, election disinformation) are prohibited. Read the `LICENSE` file in the repository before any commercial use.
- **torchao** (quantization): BSD-3-Clause. The code of the blocks is EsaSim's.

**Openly available weights do not always mean unrestricted commercial use:** check the current model card before using generated music commercially. Do not use the song models to imitate a real artist's voice or to pass generated music off as someone else's work.

## Notes

- **Tested:** the default demo (MusicGen Small, 4 takes of 15 s) end to end on the CPU of *Server2 PC* (8 threads): the runtime installed in about 90 seconds on the first run; the model then loads in about 5 seconds from the cache (40 seconds the first time, with the download), and each 15-second take takes about 51 seconds. **Not yet tested here:** the larger MusicGen models, Stable Audio Open, ACE-Step 1.5, 4-bit quantization, any generation on a GPU, and the views in a browser.
- **MiniMax Music 3 on the CPU (tested on *Server2 PC*, 8 threads, AVX2, no native bfloat16):** with 8-bit quantization the model takes **11.1 GB instead of 43.4 GB** (language model 8.6B, RVQ depth decoder 0.6B and flow transformer 2.4B quantized; the decoder kept in full precision) and loads in 42 s from the cache. A 10-second take: about 16½ minutes for the language model, then 60 flow steps of 14–19 s each: **2,014 s in all for a 10.0 s stereo take at 44.1 kHz** (run 1074, WAV and MP3 written). The first attempt in emulated bfloat16 needed 127 s per flow step (about 2½ hours per take), so CPUs without native bfloat16 now use float32.
- **Time limits, tested:** with a 5-minute Stop after, the demo made 3 of its 4 takes, stopped before the fourth and kept the three (run 1078); with a 2-hour Stop after, 4 MiniMax takes of 60 s on the CPU stopped within 5 seconds with the reason (run 1075). The flow's runs now carry EsaSim's 7-day maximum.
- **MiniMax Music 3 checks:** the Diffusers 0.43.0 of the music runtime includes the MiniMax Music 3 pipeline (checked on *Server2 PC*); if a worker's runtime ever lacks it, the block installs Diffusers from the commit that added it into a second runtime folder. When **Run on: NVIDIA GPU** is chosen but a worker's GPU cannot be used, the run stops at once and the log shows why (the CUDA driver's own answer, `nvidia-smi` and `CUDA_VISIBLE_DEVICES`).
- **Server2 PC:** EsaSim lists its Tesla V100, but the worker's PyTorch cannot see it (*"No CUDA GPUs are available"*), so *Auto* runs on the CPU there and *NVIDIA GPU* stops with the diagnosis above. The RTX 3070 of *Gianluca De Novi PC* (8 GB) suits MusicGen Small to Large, runs ACE-Step XL with offloading, and MiniMax Music 3 with 8-bit or 4-bit quantization and offloading (slow); a 24 GB or larger GPU is the right home for MiniMax, and any worker with 48 GB or more of memory can run it on the CPU at 8-bit (loading briefly needs the full-precision size).
- ACE-Step 1.5 in Diffusers is the generation half of ACE-Step (its DiT). The optional language-model planner of the original ACE-Step app, which can write lyrics and choose the tempo and key by itself, is not used: give tempo and key yourself, or leave them on Auto for the model to decide.
- The first run on each worker takes longer: it installs the runtime and downloads the model.

---

<sub>Built with EsaSim · Open-model music generation · Local compute · Rate and compare</sub>

<!-- esasim: files of the project -->

---

An [EsaSim](https://esacode.com/) project of the workspace Gianluca De Novi's workspace (generative-audio).

### Blueprints in this repository

- [1 · Compose, listen and rate](blueprints/1-compose-listen-and-rate.json) · 5 blocks · version 10

### Workspace blocks it uses

- [Music Studio](blocks/ws-music-studio) · version 9
- [Text to music](blocks/ws-text-to-music) · version 23
- [Music takes · listen, rate, download](blocks/ws-music-takes-listen-rate-download) · version 1

### Assets

The files the project's views draw with (3D models, textures, sounds), in [assets/](assets/):

- [covers/48ffa55d-daa1-435c-9d1b-2b95976af81c.webp](assets/covers/48ffa55d-daa1-435c-9d1b-2b95976af81c.webp) · 243 KB

Keys pasted in blocks (secret settings) are not saved here, nor are the team and the results of runs.
