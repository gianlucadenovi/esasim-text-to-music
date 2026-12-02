# Music Studio

A three-step music studio: a gear for the model, GPU/CPU and quantization; 1 describe what you want to hear, 2 tempo, key, length and lyrics, 3 how many variations, then Compose: starts a run of the T

An [EsaSim](https://esacode.com/) blueprint block: a view that draws in the browser, in JavaScript (`frontend.js`, `function render(ctx)`).

| | |
|---|---|
| Block | `ws-music-studio` · version 26 |
| Workspace | Gianluca De Novi's workspace |
| Author | Gianluca De Novi |

## Inputs

| Port | Type | Description |
|---|---|---|
| `status` Live progress | Stream | The Text to music block's live telemetry (channel studio_status) Several connections. Optional. |

## Settings

| Key | Type | Default | Description |
|---|---|---|---|
| `music_node` Text to music block | text | `"music"` | The node id of the Text to music block that Compose fills |

## Use it in EsaSim

In a workspace, open **Projects > Blocks > New block**, choose this kind of block, copy the ports and settings above and paste the code; or ask an AI assistant connected to EsaSim (MCP) to create it from this folder.
