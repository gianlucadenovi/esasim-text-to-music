# Music takes · listen, rate, download

One card per music take: waveform (click to seek), play, 1–5 star rating, WAV/MP3 downloads; zip of all or best-rated takes, ratings CSV and a model leaderboard over all runs.

Wire the Text to music block's Music, MP3 copies and Takes outputs, and its live telemetry into Live takes so each take plays as soon as it is made. Rate with the stars or the keys 1–5 (0 clears) on a focused card; Space plays. Ratings stay with the view across runs; Ratings CSV saves them all.

An [EsaSim](https://esacode.com/) blueprint block: a view that draws in the browser, in JavaScript (`frontend.js`, `function render(ctx)`).

| | |
|---|---|
| Block | `ws-music-takes-listen-rate-download` · version 1 |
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
