# Text to music

Compose N seeded music takes from one prompt with open Hugging Face models, small to large: MusicGen (300M–3.3B), Stable Audio Open, ACE-Step 1.5 XL and MiniMax Music 3 (songs with lyrics), on an NVID

Describe the music (genre, mood, instruments, tempo), choose a model, the length and how many variations, and press Run (or Compose in the Music Studio). Each variation uses the next seed and becomes a WAV with an MP3 copy, plus music.csv and generation.json. Models, small to large: MusicGen Small/Stereo Small (300M, CPU OK), Medium/Stereo Medium/Melody (1.5B), Large/Stereo Large (3.3B) — up to 30 s, CC-BY-NC-4.0; Stable Audio Open 1.0 (gated: accept its licence and save a Hugging Face token) — up to 47 s; ACE-Step 1.5 XL Turbo / SFT (4B) — songs with lyrics, 10 s to 10 min, MIT; MiniMax Music 3 (11B) — songs with lyrics up to 5 min, best on a 24 GB GPU, also on the CPU (slow; use 8-bit: about 11 GB), MiniMax-Music3 Community License. Quantization (8-bit or 4-bit weights, torchao, installed once per worker) shrinks the large parts of the model at load time so it fits machines with less memory; the audio decoders stay in full precision. The first run on a worker installs diffusers and transformers 5 into a folder of their own (the worker's shared Python is not changed) and downloads the model.

An [EsaSim](https://esacode.com/) blueprint block: it runs on a worker, in Python (`backend.py`, `def run(ctx)`).

| | |
|---|---|
| Block | `ws-text-to-music` · version 50 |
| Workspace | Gianluca De Novi's workspace |
| Author | Gianluca De Novi |
| Runs on | Any worker, NVIDIA GPU |

## Outputs

| Port | Type | Description |
|---|---|---|
| `music` Music (WAV) | Files (wav) | music_01_<model>_seed<n>.wav … one per variation, 16-bit PCM |
| `mp3` MP3 copies | Files (mp3) |  |
| `table` Takes | Table (csv) | music.csv: take, file, mp3, model, repo, parameters, seed, seconds, rate, channels, steps, guidance, bpm, key, lyrics, made_in_s, device, quantization, prompt |
| `metadata` Manifest | Files (json) | generation.json: model, licence, settings, seeds, quantization, runtime versions |

## Settings

| Key | Type | Default | Description |
|---|---|---|---|
| `prompt` Music description | textarea | `"Epic cinematic orchestral soundtrack, soaring strings and French horns, steady timpani pulse, choir swelling into a triumphant climax, heroic and hopeful"` | Genre, mood, instruments, tempo, how it evolves. Works best in English |
| `model` Model | select | `"MusicGen Small · 300M · mono · fast, CPU OK"` | Small to large. MusicGen: instrumental, up to 30 s, non-commercial. Stable Audio Open: up to 47 s, gated. ACE-Step 1.5: songs up to 10 min, MIT. MiniMax Music 3: songs up to 5 min, best on a 24 GB GPU, CPU works (slow) |
| `model_id` Other model | text | `""` | With Model: Other: a Hugging Face id (owner/name) of the family below |
| `custom_family` Other model's family | select | `"MusicGen"` |  |
| `count` Variations | number | `4` | How many takes: take k uses seed First seed + k − 1 |
| `seconds` Length of the soundtrack (seconds) | number | `15` | 0: 15 s (songs 30 s). Capped at 30 s for MusicGen, 47 s for Stable Audio, 5 min for MiniMax Music 3, 10 min for ACE-Step (songs at least 10 s) |
| `seed` First seed (0 = random) | number | `1` |  |
| `bpm` Tempo (BPM, 0 = free) | number | `0` | ACE-Step takes it as a setting; for the others it is added to the prompt |
| `key` Key | select | `"Auto"` | ACE-Step takes it as a setting; for the others it is added to the prompt |
| `lyrics` Lyrics (ACE-Step, MiniMax Music 3) | textarea | `""` | Sections in brackets on their own lines: [verse], [chorus], [bridge]. Empty: instrumental |
| `language` Vocal language (ACE-Step) | select | `"en"` | MiniMax Music 3 reads the language from the lyrics |
| `steps` Steps (0 = model's own) | number | `0` | Stable Audio and ACE-Step only. 0: Stable Audio 100 (50 on a CPU), ACE-Step Turbo 8, SFT 50 |
| `guidance` Guidance (0 = model's own) | number | `0` | How closely to follow the prompt. 0: MusicGen 3, Stable Audio 7, ACE-Step SFT 7 (Turbo and MiniMax ignore it) |
| `negative` Negative prompt (Stable Audio) | text | `"low quality, distorted, noise"` |  |
| `device` Run on | select | `"Auto (GPU if present)"` | Auto: any worker, its NVIDIA GPU if PyTorch sees one, else the CPU. NVIDIA GPU: only workers with one (stops with the reason if it cannot be used). CPU: never the GPU |
| `quant` Quantization | select | `"None (full precision)"` | 8- or 4-bit weights for the large parts of the model, applied when it loads, for machines with less memory. Audio decoders stay full precision. 4-bit falls back to 8-bit where unavailable |
| `stream_live` Send each take live as it is made | bool | `true` | The takes view plays each take while the next one is composed |
| `token` Hugging Face token | secret | (secret) | Empty: the token in the profile of whoever runs the flow. Needed for Stable Audio Open (gated) |

## Use it in EsaSim

In a workspace, open **Projects > Blocks > New block**, choose this kind of block, copy the ports and settings above and paste the code; or ask an AI assistant connected to EsaSim (MCP) to create it from this folder.
