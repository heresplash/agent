# Porting ActionScript 1 / 2 to HereSplash player scripts
Applies when a script starts "// Converted from ActionScript 2 (AS2)" (also AS1 / Flash 4–8 files): each frameN() method holds the original code as comments; rewrite it as TypeScript in place. HereSplash never runs ActionScript. Lessons from a real port (a Flash 6 beat-'em-up).

## RULE 1 — undefined counts as 0 (the most common bug)
In AS1 / AS2 (SWF6+) an unset variable is 0 in maths AND in comparisons: undefined + 1 = 1, undefined >= 0 is TRUE, hp -= dmg on an unset hp = -dmg, "x" + undefined = "x" (SWF6). In JS these give NaN / false / "xundefined" — and a NaN written to x / y / alpha makes the clip vanish (Flash ignored it). Wrap EVERY operand that may be unset: n0(v.hp) - n0(dmg), if (n0(v.comeout) <= 0), s0(name). Typical silent failures: an enemy without "comeout" never appears; _root.score - undefined → NaN → the hero disappears.

## Use the helpers: import { … } from "pixi-heresplash/as2"
Bundled into the project only when imported. Types: the project's tsconfig paths map "pixi-heresplash/as2" (new projects get it; older ones add "pixi-heresplash/as2": ["./node_modules/heresplash/types/pixi-heresplash/as2.d.ts"]).
- numbers: n0 (undefined/NaN → 0), s0 (undefined → ""), int, random(n), getTimer, trace
- variables: vars(clipOrThis) = the clip's AS2 variable bag (per CLIP, so _parent.x / _root.deep.hp reads work); G = _root's bag; setRoot(this) in the main timeline's onCreate; root(); up(this, n) = _parent^n; alive(c) (AS2 calls on removed clips did nothing — JS throws)
- names / depths: attach(parent, linkageId, name, depth, initObj?) = attachMovie, duplicateSymbol, removeClip, swapDepths, getDepth, nameOf / setName (_name), child(this, "a.b" | "_parent.x" | "_root.y") = clip by name (also clips named at run time), text(this, "box") = TextField
- properties: setProp(clip, "_x" | "_xscale" (%) | "_alpha" (%) | …, value) (skips NaN like Flash), getProp(clip, "_currentframe" (1-based) …), applyInit(clip, initObj)
- timeline, AS2 order: gotoAndStop / gotoAndPlay(this, frame1Based | "label"), stop(this), play(this), nextFrame, prevFrame, currentFrame — see "goto order"
- on(initialize) / onClipEvent(load) of child instances: files imported since 2026-11-07 carry plain "name = value" blocks as the instance's variables (element "vars") — vars(clip) starts with them, nothing to port. Other blocks (code, not just values): InstanceInit table [{frame (1-based), layer, init: {…}, run?}] + watchInit(this, TABLE) once in onCreate
- clip.onEnterFrame = function… on ANY clip: setEnterFrame(clip, c => …), clearEnterFrame(clip) (= delete clip.onEnterFrame), getEnterFrame. The clip's OWN handler can stay the Behaviour's onEnterFrame() method.
- input: Key.isDown(Key.LEFT), Key.getCode(), Key.getAscii(), Key.addListener({onKeyDown}), isDown(code) (codes = Flash's)
- sound: playSound(this, linkageId | name, {loops, volume}) (new Sound + attachSound + start), stopAllSounds()
- coordinates / hits (in _root space): toRoot (localToGlobal), fromRoot (globalToLocal), hitTest(a, b), hitTestPoint(c, x, y, shapeFlag), getBounds(c)
- ensureFrame1(this): only for files played by an older player — an object-layer clip made before its first key now runs its frame-0 call when first shown

## Wiring (do not break)
- A symbol binds its script; each clip gets its own Behaviour (this = per instance). Frame scripts run from Playback "call" actions {type:"call", script, fn:"frame12"}: never rename / delete frameN() (N = 1-based Flash frame = HereSplash frame N-1).
- Numeric frames: HereSplash's own timeline API uses the numbers the timeline shows — from the symbol's First frame (this.timeline.frameBase; default 1, so Flash frame n = this.timeline.gotoAndStop(n)); the as2 helpers always take Flash's 1-based numbers.
- Frame order: playhead moves → the frame's children exist → onEnterFrame() → the frame's Playback actions in order (incl. call frameN) → onExitFrame(). A new clip's frame-0 actions run in a microtask after it is made, so props set right after attach() are visible in its frame1() (as in AS2).
- Action order: plain stop() / play() / gotoAndPlay() lines standing BEFORE all other code were turned into Playback actions ahead of the call — do not port them again. (Files imported before 2026-11-06 may list them AFTER the call: if the ported code moves the playhead or starts sounds, a trailing stop / stopSounds undoes it — reorder the frame's actions (call last) or delete the action and port the line in place.)
- Child-instance scripts (imported since 2026-11-07): on(initialize) values → the instance's vars; on(press / release / rollOver / rollOut / keyPress "<Left>") → its object layer's triggers (click / pointerOver / pointerOut / key:…): simple stop / play / goto lines = Playback actions, other code = a Name_onPressN() method in the PARENT's script the trigger calls (target _parent; in Flash "this" was the instance for a movie clip, the timeline for a button — port accordingly). Anything else (onClipEvent(enterFrame) …) stays in Name_frameN() methods that nothing calls: port them (setEnterFrame …).
- Field initialisers run before this.clip exists: "v = vars(this)" is fine (a lazy view); never call other helpers (up, child …) in fields — do that in onCreate / frame1.
- import { Behaviour } from "pixi-heresplash" (the old name "pixi-mc2" is gone). Shared helpers go in src/ (not Library items).

## Runtime differences from Flash (and the fix)
- goto runs AT ONCE in HereSplash (the target frame's actions and frameN() run in the middle of your script; several gotos = every target runs). AS2 ran only the LAST goto, after the script. Use the as2 gotoAndStop / gotoAndPlay / stop / play (queued per clip, last wins, run when the script is done; a goto to the current frame does not re-run it) — or put the goto as the script's LAST statement.
- A frame reached by a goto gets NO onEnterFrame beat: per-frame setup must listen to this.timeline.on("frame", …) (watchInit does).
- Goto into the middle of a keyframe span: Flash still made the instance and ran on(initialize) — watchInit matches the keyframe covering the frame.
- Object layers: "New instance per keyframe (Flash)" (LayerObject.flashInstances, on for imported Flash files) = Flash's instances — a new clip (fresh vars, frame1 again) after a frame not showing it, when the symbol or the instance's vars change; no instance off its frames. Without it ONE clip lives across all keys (watchInit can fake new instances). Either way find("louis") / target paths return null on frames that do not show it (clip.layers.get("louis").object still reaches a kept clip).
- Hidden clips: Flash's hitTest ignored _visible (invisible hit boxes are the usual AS2 pattern); clip.hitTestObject / hitTestPoint and the as2 hitTest / hitTestPoint measure hidden clips the same way (pixi's own getBounds() of a hidden container is empty — use the as2 getBounds).
- NaN writes: Flash ignored _x = NaN, pixi takes it (clip gone). setProp skips them; guard direct writes (or fix the n0 source).
- swapDepths moves a timeline clip out of its layer, so find() loses its name — the as2 swapDepths keeps it reachable through child().
- Values a script sets (x, y, alpha …) win over the timeline until clip.releaseProps().
- AS2 frame-defined functions (function foo(){} on frame 2) exist only after that frame ran; class methods always exist — usually harmless.
- Flash 6 was case-insensitive (gotoandstop, _root.Deep): normalise spelling. stop; / resetall; without parentheses = no-ops. call("label") (Flash 4) = call that frame's method without moving the playhead. Keep original bugs (if (a = "true")) with "// sic" unless they crash in JS. getURL("FSCommand:…") / preloaders (getBytesLoaded) → drop. Decompiler leftovers (§§pop(), §0§; the importer marks them "// FIXME: decompiler artefact") → reconstruct from context.
- eval-like strings (spx = "_root.deep.xsp") stay strings in JS — resolve them by hand.

## Sounds
The exporter only publishes sounds placed on a timeline or with an Export id (Linkage id). Sounds only scripts use (loadSound("bgm1.mp3") / attachSound("id")) need an Export id — the FLA import gives the named Library sound that id, and on the desktop imports a .mp3 / .wav it finds next to the .fla with it; otherwise set it (Library › Details, or edit_document on the asset's exportId); clip.playSound and the as2 playSound accept it. Load level "auto" for music avoids a silent gap online.

## Workflow pitfalls
- A document change made through MCP is applied at once but is NOT saved: ask the user to save (Ctrl+S). Reload from Disk asks before it replaces unsaved changes; files changed only outside load on their own.
- With externalScripts on, scripts/ on disk is the master copy (a reload keeps the switch); check settings.externalScripts (read_document /settings) when a build says No script "../../src/…".
- Every tool takes "file" (a path: .hm5, project folder, its doc.json / .xh5, or the document name) to act on that document instead of the active tab; "heresplash build ../game" names the project the same way.
- Build / preview / publish / test take the files changed on disk first (no stale code from slow /mnt watching).
- Done = type-check clean (tsc --noEmit), "heresplash build" OK, "heresplash test --frames 300" without errors (headless play; the page's console printed in the terminal), and watched in preview (page globals for drivers: window.__AS2_G__ = _root's bag, __AS2_VARS__(clip), __HM05_ROOT__ = the main clip).
