# Music Studio

Describe a soundtrack, pick a model from a dropdown (small to large, MiniMax Music 3 included), type the length and the number of variations, and press Compose: starts a run of the Text to music block

Wire the Text to music block's live telemetry into Status. The view writes its settings into the block named in Text to music block (node id, default music) for that run only. Length accepts 90, 1:30 or 2m 30s.

An [EsaSim](https://esacode.com/) blueprint block: a view that draws in the browser, in JavaScript (`frontend.js`, `function render(ctx)`).

| | |
|---|---|
| Block | `ws-music-studio` · version 9 |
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
