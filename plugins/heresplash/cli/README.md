# heresplash

Preview, publish and build [HereSplash](https://heresplash.com) animation
projects from a terminal or VS Code. The `heresplash` command talks to the
running HereSplash desktop app (and starts it when it is closed); there is
nothing to configure.

```bash
npm install --save-dev heresplash
npx heresplash preview          # play the project in the preview window
npx heresplash preview --watch  # again on every save
npx heresplash publish          # publish to output/ with the document's own settings
npx heresplash build            # bundle the player scripts, report errors
npx heresplash open             # open this project in HereSplash
npx heresplash init             # add package.json scripts, tsconfig.json, .gitignore, VS Code tasks
```

Run it inside an HereSplash project folder (a document saved as a folder: the
folder with `doc.json`). Errors come out as
`scripts/Hero.ts:12:4: error: message`, so VS Code's problem matcher (set up
by `heresplash init`) links them.

## The editor's tools, for AI agents and scripts

The tools AI agents get over MCP work from a shell too, on the document
open in HereSplash (or the one `--file` names):

```bash
npx heresplash tools                                  # every tool, one line each
npx heresplash guide animate                          # how to use one (the skill topics)
npx heresplash call render '{"frames":[0,12]}' -o frames.jpg
npx heresplash call animate - < spec.json              # input from stdin
npx heresplash mcp                                     # a stdio MCP server for agents
```

`claude mcp add heresplash -- npx heresplash mcp` connects Claude Code;
the [HereSplash agent plugin](https://github.com/heresplash/agent) adds
the skill as well.

## Lip sync data

```bash
npx heresplash lipsync voice.wav --dialog "Hello, my name is Bob."   # → voice.lipsync.json
npx heresplash lipsync line1_fr.wav -o voices/line1_fr.lipsync.json
```

The mouth shapes of a voice (a WAV file; the dialog text is optional and
makes them more accurate) as the file the player loads next to the voice:
`lipSync.play("bob", "voice.wav")`. It runs on its own — no project and no
app needed.

## Types for player scripts

The package ships the declarations of the HereSplash player (`pixi-heresplash`). A
project's `tsconfig.json` maps the module name to them:

```json
{ "compilerOptions": { "paths": { "pixi-heresplash": ["./node_modules/heresplash/types/pixi-heresplash/index.d.ts"] } } }
```

```ts
import { Behaviour } from "pixi-heresplash";

export default class Hero extends Behaviour {
	static fields = { speed: { type: "number", default: 3 } };
	onEnterFrame() {
		this.clip.x += Number(this.fields.speed);
	}
}
```

npm packages the scripts import (`npm install gsap`) are bundled into the
published page by the desktop app; `pixi.js`, `pixi-filters` and
`pixi-heresplash` are always the page's own copy.
