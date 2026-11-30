# Music takes · listen, rate, download

Every take of every run as a track list (newest first): play with waveform and cursor, details, rename, 1-5 stars, MP3/WAV download, delete or clear

Takes stay in the list across runs (newest run first, each row tagged with its run) until you delete them (bin icon, or the Delete key) or press Clear twice. Deleting only removes the take from this list: the files stay in the run's results. The (i) icon shows the prompt and the settings of the take (model, length, tempo, key, seed, device, quantization, time to make) with Copy prompt; the pencil (or a double-click on the name) renames it, and downloads use that name. Play shows a spinner while the audio loads; a click during loading plays it as soon as it is ready.

An [EsaSim](https://esacode.com/) blueprint block: a view that draws in the browser, in JavaScript (`frontend.js`, `function render(ctx)`).

| | |
|---|---|
| Block | `ws-music-takes-listen-rate-download` · version 15 |
| Workspace | Gianluca De Novi's workspace |
| Author | Gianluca De Novi |

## Inputs

| Port | Type | Description |
|---|---|---|
| `music` Music | Files (wav, flac, ogg) | Several connections. |
| `mp3` MP3 | Files (mp3) | Several connections. Optional. |
| `table` Takes table | Table (csv) | Several connections. Optional. |
| `live` Live takes | Stream | Several connections. Optional. |

## Settings

| Key | Type | Default | Description |
|---|---|---|---|
| `autoplay` Autoplay | bool | `false` |  |
| `volume` Volume | number | `80` |  |

## Use it in EsaSim

In a workspace, open **Projects > Blocks > New block**, choose this kind of block, copy the ports and settings above and paste the code; or ask an AI assistant connected to EsaSim (MCP) to create it from this folder.
