# HereSplash for AI agents

Let Claude Code, Codex or any MCP client draw, animate, import, export
and publish in [HereSplash](https://heresplash.com), the Flash-style 2D
animation editor, while it is open on your computer. You watch the stage
change live; every change is one undo step.

Three pieces, one set of tools:

| Piece | What it is | Use it when |
| --- | --- | --- |
| **Skill** ([`plugins/heresplash/skills/heresplash`](plugins/heresplash/skills/heresplash/SKILL.md)) | How to work: the workflow, the document format, the animate spec, the editor commands, as topic files the agent reads when needed | always — it is what makes the agent good at it |
| **MCP server** (`heresplash mcp`) | The editor's tools (`animate`, `render`, `get_state`, `run_commands` …) for any MCP client | your agent speaks MCP (Claude Code, Codex, Cursor …) |
| **CLI** (`heresplash call`) | The same tools as shell commands, plus project preview / publish / build / test | scripts, CI, or an agent with only a shell |

All three talk to the editor through its local server (127.0.0.1 only,
with a token the app writes to `~/.hm05/bridge.json`). The tools need the
**HereSplash desktop app**; the command starts it when it is closed.

## Install

### Claude Code (plugin: skill + MCP server)

```bash
claude plugin marketplace add heresplash/agent
claude plugin install heresplash@heresplash
```

Restart Claude Code, then ask: *"In HereSplash, draw a red ball that
bounces three times."* Needs Node.js 18+ on the PATH.

### Codex

Copy the skill, then add the server to `~/.codex/config.toml`:

```bash
git clone https://github.com/heresplash/agent ~/heresplash-agent
mkdir -p ~/.codex/skills && cp -r ~/heresplash-agent/plugins/heresplash/skills/heresplash ~/.codex/skills/
```

```toml
[mcp_servers.heresplash]
command = "node"
args = ["/home/you/heresplash-agent/plugins/heresplash/cli/bin/heresplash.mjs", "mcp"]
tool_timeout_sec = 200
```

### Any other MCP client

A stdio server: `node <this repo>/plugins/heresplash/cli/bin/heresplash.mjs mcp`
(or `npx heresplash mcp` once the `heresplash` npm package is installed).
Give the agent the skill folder too, or let it call the `guide` tool
first — it returns the same text.

### The command line

```bash
heresplash tools                                   # every tool, one line each
heresplash tools animate                           # one tool's description and input
heresplash guide animate                           # a skill topic
heresplash call get_state
heresplash call render '{"frames":[0,12,24]}' -o frames.jpg
heresplash call run_commands '{"commands":[{"key":"export.run","args":[{"format":"gif","out":"/tmp/ball.gif"}]}]}'
heresplash call animate - < ball.json              # input from stdin
heresplash call save_document --file ~/films/ball  # --file = the document to act on
```

Pictures a tool returns (`render`, `animate`) are written to `-o` or a
temp file, and the path is printed. A tool error exits with 1. Until the
npm package is published, run it as
`node plugins/heresplash/cli/bin/heresplash.mjs …` from this repository.

## What the tools can do

[docs/tools.md](docs/tools.md) lists every tool with its input. In short:

- **Look**: `render` (frames as a picture), `get_state` (layers, keyframes,
  Library, open documents), `read_document`, `list_elements`.
- **Make**: `animate` (a whole animation as one JSON spec, answered with
  a picture of its key frames), `draw_svg`, `edit_document` (JSON Patch),
  `run_script` (JavaScript with drawing helpers).
- **Operate the editor**: `run_commands` runs any editor command (frames,
  layers, filters, camera, bones, sound, export, import …);
  `list_commands` / `command_help` explain them.
- **Files**: `new_document`, `save_document` (also *save as*),
  `close_document`; every tool takes `file` to pick or open a document.
  `library.importPaths` brings in pictures, PSD, SWF, FLA, SVG, Lottie;
  `export.run`, `exportImage.run`, `exportLottie.run`,
  `exportAnimatedSvg.run` write video, GIF, PNG sequences, sprite sheets,
  images and Lottie to the path given as `out`; `publish.run` publishes
  the web page.

## Where this comes from

Generated from the editor's own repository, where the tools, the skill
text and the CLI live: the skill files are the same text the editor's
`guide` tool returns, and `plugins/heresplash/cli` is a copy of the
`heresplash` npm package. Edit them there, not here; issues are welcome
here. MIT licensed.
