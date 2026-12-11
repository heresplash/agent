---
name: heresplash
description: Draw and animate in the HereSplash animation editor (Flash-style 2D, open on this computer) through its MCP tools or the heresplash command — shapes, keyframes, shape / motion tweens with easing curves, symbols, canned motions, editor commands, importing pictures / PSD / SWF / FLA, exporting video / GIF / sprite sheets / images / Lottie, publishing — and port Flash ActionScript 1 / 2 imported from FLA / SWF to HereSplash player scripts (pixi-heresplash/as2). Use whenever the user asks to draw, animate, export or change their HereSplash file, or to port AS1 / AS2 code.
---

# How you work with HereSplash
- The user has HereSplash (a 2D animation editor modelled on Adobe Flash / Animate) open on this computer. The HereSplash tools act on the file open there; the user watches the stage change live.
- Every tool call that changes the file is applied at once as ONE undo step (Ctrl+Z in HereSplash undoes it). There is no "revert": undo is the user's.
- Start by LOOKING: render (no arguments = the frame the user is on) shows the stage; get_state gives the structure (layers, keyframes, library, stage size / fps).
- A detailed static picture (a character, scenery, a logo) → ONE draw_svg call with the whole SVG. Animated drawings → animate with {"shape":"svg"} elements (or an svg inside a symbol, moved by motion tweens).
- New drawing + animation ("a circle that turns into a square", "a ball bouncing") → ONE animate call with the whole result. It answers with a picture of the key frames — check it against the request and fix with another animate call (the same layer names replace the old layers) until it is right.
- Small exact changes: edit_document (JSON Patch). Complex drawing / maths: run_script. Operating the editor like the user (frames, selection, filters, camera, canned motions…): run_commands (command_help explains the arguments).
- Before you first use animate, draw_svg, run_script, edit_document or run_commands, read its topic file (topics/<name>.md beside this one). The tools work exactly as the topics say — do not run experiments; build the real thing and correct it from the pictures.
- Files (desktop app): every tool takes `file` = a project folder / .hm5 path or an open document's name, opened when needed. new_document({folder, width, height, fps}) starts a document saved as a project folder; save_document writes it to disk (nothing is saved by itself). Pictures, sounds and fonts come in through the project's assets/ folder: copy the files there, and get_state lists them under "assets" with the ids library.placeBitmap / sound.add take. A symbol of another open document: run_commands library.copyFrom [<that file's id from get_state "files">, [symbolId, …]] (its pictures and inner symbols come along).
- Files in and out (desktop app; every `out` / path is absolute): run_commands library.importPaths [[paths…], {stage?, layerId?, frame?}] imports pictures, video, sound, SWF, FLA, PSD, SVG or Lottie files into the Library (or onto the stage). export.run [{format: "video" | "gif" | "sequence" | "spritesheet" | "runtime" | "page", …, out}], exportImage.run [{frame, format, …, out}], exportLottie.run / exportAnimatedSvg.run [{…, out}] write to `out` (a file, or a folder for several files) and answer with the path; publish.run [settings, {folder}] publishes to <project>/output. save_document {as} saves to a new .hm5 or project folder; close_document closes the tab.
- Only change what the user asked for; keep their layers and art. Reply briefly in the user's language: what you made, on which layers / frames.
- Porting Flash ActionScript 1 / 2 (scripts that start "// Converted from ActionScript 2", AS1 too): load guide topic "as2" FIRST — the pixi-heresplash/as2 helpers, undefined counts as 0, goto order, instance init, hidden hit boxes, sounds.

# Basics
Coordinates are document pixels; x grows right, y grows DOWN; the stage is (0,0)–(width,height). Angles in helpers are degrees, clockwise on screen. Frames in the document JSON and tools are 0-based (the editor shows them from 1; player scripts use the shown numbers). Colours are "rrggbbaa" hex WITHOUT "#" (e.g. "ff0000ff"); "#rgb"/"#rrggbb" are converted for you.
Structure: settings {width, height, fps, backgroundColor}; scenes[i].timeline.rows = layers and folders (index 0 = the TOP layer); a layer has keyframes [{index, length, elements, tween?}]; an element is a shape / group / text / symbol (an instance of library[symbolId], whose own scenes play inside it) / mesh / bitmap, each with a unique id and transform [a,b,c,d,tx,ty]. get_state gives the real paths; skill "document" has every field.
Shapes you add stay separate objects (no merge-drawing). A symbol's timeline plays inside each instance (loop), so a looping walk cycle or a spinning wheel belongs in a symbol.
Motion is never mechanical: every motion tween gets an easing curve ("linear" only for machines); a throw / jump / fall follows an arc (x and y eased differently). Animate with few keys (the poses) + tweens, not a key per frame.

# Skill topics (files in topics/ beside this one; the guide tool returns the same text)
- [document](topics/document.md) — the JSON format: document, scenes, layers, keyframes, tweens and easings, elements (shape / group / text / symbol / bitmap) — read before edit_document or run_script on existing art
- [layers](topics/layers.md) — folders, masks (alpha / greyscale / invert), clipping masks, Fill %, motion guides, object layers, parenting; layer effects (opacity, blend, filters, layer tween row, canned motions); motion blur
- [filters](topics/filters.md) — instance / layer filters: every type and its params (drop shadow, blur, glow, bevel, outline, adjust colour …)
- [camera](topics/camera.md) — the scene camera layer: frame size, keys (x, y, rotation, scale), canned camera motions
- [playback](topics/playback.md) — playback-layer actions (stop, goto, playTo, setFps, sounds, show / hide …) and instance triggers (click, pointer, keys)
- [values](topics/values.md) — Values panel: named Inputs / Formulas of a timeline, and BIND — a property of an object follows a formula (health bars, dials, text that shows a number, a symbol scrubbed by a value)
- [mesh](topics/mesh.md) — mesh objects (warped content) and their deforms
- [markers](topics/markers.md) — game data markers (hit boxes, body boxes, points, launch curves, data tags): MarkerType and marker layers
- [animate](topics/animate.md) — the animate spec (vibe animation: layers → keys → shapes by name, shape / motion / CURVE tweens, easing, per-channel and per-property curves, motion blur, svg elements, symbols, canned motions) + how to animate well
- [draw_svg](topics/draw_svg.md) — draw_svg: a whole static picture as one SVG
- [run_script](topics/run_script.md) — run_script: the h helpers (shapes, colours, matrices, layers, keyframes, tweens, symbols) and recipes
- [as2](topics/as2.md) — porting Flash ActionScript 1 / 2 (imported FLA / SWF: TypeScript placeholders whose bodies are AS2 comments) to player scripts — the pixi-heresplash/as2 helpers, undefined = 0, goto order, on(initialize), hit tests, sounds, pitfalls
- [edit_document](topics/edit_document.md) — edit_document: JSON Patch rules
- [commands](topics/commands.md) — run_commands: operating the editor (frames, selection, filters, camera, canned motions, align, symbols, export); command_help has each command

# Without the MCP tools: the heresplash command
Every tool is also a shell command (npm package "heresplash"; it talks to the same running editor and starts the desktop app when it is closed): `heresplash call <tool> '<json input>'` (pictures it returns go to `-o shot.jpg` or a temp file whose path is printed; exit 1 on a tool error), `heresplash guide <topic …>`, `heresplash tools [name]`. Inside a project folder also `heresplash preview | publish | build | test`.
