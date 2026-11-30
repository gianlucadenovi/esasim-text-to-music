# Music takes · listen, rate, download

A track list of music takes: one row each with play, a waveform with a moving playback cursor (click or drag to seek), 1–5 stars and MP3/WAV downloads; zip of all or best-rated takes, ratings CSV and 

An [EsaSim](https://esacode.com/) blueprint block: a view that draws in the browser, in JavaScript (`frontend.js`, `function render(ctx)`).

| | |
|---|---|
| Block | `ws-music-takes-listen-rate-download` · version 2 |
| Workspace | Gianluca De Novi's workspace |
| Author | Gianluca De Novi |

## Inputs

| Port | Type | Description |
|---|---|---|
| `music` Music (WAV) | Files (wav, flac, ogg) | Several connections. |
| `mp3` MP3 copies | Files (mp3) | Several connections. Optional. |
| `table` Takes table | Table (csv) | music.csv: model, seed, length, prompt of each take Several connections. Optional. |
| `live` Live takes | Stream | The Text to music block's live telemetry: each take, whole, as soon as it is made (channel music_clip) Several connections. Optional. |

## Settings

| Key | Type | Default | Description |
|---|---|---|---|
| `autoplay` Play the first take by itself | bool | `false` |  |
| `volume` Volume (%) | number | `80` |  |

## Use it in EsaSim

In a workspace, open **Projects > Blocks > New block**, choose this kind of block, copy the ports and settings above and paste the code; or ask an AI assistant connected to EsaSim (MCP) to create it from this folder.
