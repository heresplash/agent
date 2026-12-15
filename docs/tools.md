# The tools

Generated from the editor. The same tools over MCP (`heresplash mcp`) and
from a shell (`heresplash call <tool> '<json>'`). Every tool but `guide`
takes `file`: the document to act on (opened when needed).

## guide

How to draw and animate in HereSplash. No topics = the workflow, the basics and the index of skill topics (read once before your first edit); topics = their details, e.g. {"topics": ["animate"]} or ["document", "run_script"] (the document format, the animate spec, script helpers, editor commands …).

| Input | Type | |
| --- | --- | --- |
| `topics` | array | skill topic names from the index |

## get_state

Outline of the document you are editing (your working copy): stage size/fps, the editor's current frame, active layer and selection, every scene's layers (with JSON paths) and keyframes, library symbols, the Library's pictures / sounds / scripts (ids for library.placeBitmap, sound.add …). Call this first.

| Input | Type | |
| --- | --- | --- |
| `file` | string | Optional: the document to act on — its path (an .hm5 file, a project folder, or that folder's doc.json / .xh5 index) or its name. It is opened if needed and becomes the active tab. Default = the active tab. |

## animate

Create a WHOLE animation in one call from a compact JSON spec (layers → keyframes → shapes by name, shape / motion / curve tweens between keys, per-property curves, motion blur) — the fastest way to draw and animate. Layers with the same name are replaced. Returns a picture of the key frames so you can check it. Format: skill "animate" (read_skill) — read it before the first call.

| Input | Type | |
| --- | --- | --- |
| `spec` (required) | string | the animation spec as JSON text: {"layers":[{"name":…,"keyframes":[{"frame":0,"tween":"shape","easing":"easeInOut","elements":[{"shape":"circle","cx":…,"cy":…,"r":…,"fill":"#…"}]}, …]}]} |
| `description` | string | one line: what it makes (shown to the user) |
| `file` | string | Optional: the document to act on — its path (an .hm5 file, a project folder, or that folder's doc.json / .xh5 index) or its name. It is opened if needed and becomes the active tab. Default = the active tab. |

## draw_svg

Draw a WHOLE picture in one call: an SVG document (paths, shapes, gradients, groups, transforms) becomes HereSplash vector art on a layer at a frame. Best for detailed static art (characters, scenery, logos, icons) — write the SVG in stage coordinates (viewBox="0 0 <stage width> <stage height>") or give x / y / width to place it. To ANIMATE drawings, use animate with {"shape":"svg"} elements instead. Returns a picture.

| Input | Type | |
| --- | --- | --- |
| `svg` (required) | string | the SVG document text, <svg …>…</svg> |
| `symbol` | string | a Library symbol (name or id) to draw INSIDE, its (0, 0) = the registration point; made when missing. Default: the symbol the editor is inside, else the main timeline; "" = the main timeline |
| `layer` | string | layer name (or id) to draw on; created at the top if missing (default: a new layer "Drawing") |
| `frame` | number | 0-based frame (default: the current frame); a keyframe is made there |
| `x` | number | left of the box the viewBox is fitted into (default 0) |
| `y` | number | top of that box (default 0) |
| `width` | number | box width (default: the SVG's own width); height follows the aspect unless given |
| `height` | number |  |
| `group` | boolean | true = one group object (moves as one); default = loose shapes (editable, morphable) |
| `replace` | boolean | true = clear what the keyframe already had |
| `description` | string | one line: what it draws (shown to the user) |
| `file` | string | Optional: the document to act on — its path (an .hm5 file, a project folder, or that folder's doc.json / .xh5 index) or its name. It is opened if needed and becomes the active tab. Default = the active tab. |

## read_document

Read part of the document JSON at a JSON Pointer path (e.g. "/scenes/0/timeline/rows/1/keyframes/0/elements"). Long number arrays (polygon rings, brush points) are summarised as "‹N numbers…›" unless full=true — never copy such a summary back into the document.

| Input | Type | |
| --- | --- | --- |
| `path` | string | JSON Pointer; "" = the whole document |
| `depth` | number | summarise objects deeper than this many levels below `path` |
| `full` | boolean | show number arrays in full |
| `file` | string | Optional: the document to act on — its path (an .hm5 file, a project folder, or that folder's doc.json / .xh5 index) or its name. It is opened if needed and becomes the active tab. Default = the active tab. |

## edit_document

Change the document with a JSON Patch (RFC 6902): a JSON array of {"op":"add"|"remove"|"replace"|"move"|"copy"|"test", "path", "value"/"from"}. Applied all-or-nothing, then validated; an invalid result is refused with the reasons. Best for small precise edits (rename, recolour, move a keyframe, set a tween). Use run_script for anything with geometry or loops.

| Input | Type | |
| --- | --- | --- |
| `patch` (required) | string | the JSON Patch array, as JSON text |
| `file` | string | Optional: the document to act on — its path (an .hm5 file, a project folder, or that folder's doc.json / .xh5 index) or its name. It is opened if needed and becomes the active tab. Default = the active tab. |

## run_script

Run JavaScript that edits the document: the body of a function with `doc` (your working copy, mutate it freely), `h` (helpers — skill "run_script") and `console.log` in scope. Synchronous, no network, 10 s limit. If it throws or leaves an invalid document, nothing changes. `return` a value to see it.

| Input | Type | |
| --- | --- | --- |
| `code` (required) | string | JavaScript function body |
| `description` | string | one line: what the script does (shown to the user) |
| `file` | string | Optional: the document to act on — its path (an .hm5 file, a project folder, or that folder's doc.json / .xh5 index) or its name. It is opened if needed and becomes the active tab. Default = the active tab. |

## render

Look at your working copy: renders frames as an image (one frame, or a labelled contact sheet of several, max 24). Use it after drawing and to check animation (e.g. frames [0,6,12,18,24]).

| Input | Type | |
| --- | --- | --- |
| `frames` | array | 0-based frames (default: the current frame) |
| `scene` | number | scene index (default: the current scene) |
| `symbolId` | string | render a library symbol's timeline instead |
| `area` | string | "stage" (default) = the stage rectangle; "content" = fit the drawn art |
| `size` | number | longest side per frame in px (default 512 for one frame, 256 for several) |
| `file` | string | Optional: the document to act on — its path (an .hm5 file, a project folder, or that folder's doc.json / .xh5 index) or its name. It is opened if needed and becomes the active tab. Default = the active tab. |

## set_view

Where the editor should show the user once your changes are applied: the current frame and/or the active layer (id or name).

| Input | Type | |
| --- | --- | --- |
| `frame` | number |  |
| `layer` | string |  |
| `file` | string | Optional: the document to act on — its path (an .hm5 file, a project folder, or that folder's doc.json / .xh5 index) or its name. It is opened if needed and becomes the active tab. Default = the active tab. |

## list_commands

Every editor command you can run with run_commands (key, label, whether it can run right now). Optional `filter` = a substring of the key, e.g. "timeline." or "filter".

| Input | Type | |
| --- | --- | --- |
| `filter` | string |  |
| `file` | string | Optional: the document to act on — its path (an .hm5 file, a project folder, or that folder's doc.json / .xh5 index) or its name. It is opened if needed and becomes the active tab. Default = the active tab. |

## command_help

The command reference: arguments and notes per command. Topics: rules, drawing, selection and transforms, timeline, layer effects (layer look, layer tween, canned motions), bitmap pictures, filters, symbols and library, values (named values of a timeline), plugins, bones (bone layers), sound, ai generation, command scripts (window › run script), files in and out (desktop app: agents, scripts, the `heresplash` cli), document, view, files. Read the topic before running commands you have not used yet.

| Input | Type | |
| --- | --- | --- |
| `topic` (required) | string | a topic name, or a command key to find (e.g. "camera.setPose") |
| `file` | string | Optional: the document to act on — its path (an .hm5 file, a project folder, or that folder's doc.json / .xh5 index) or its name. It is opened if needed and becomes the active tab. Default = the active tab. |

## run_commands

Operate the editor like the user does (menus, hotkeys, panel buttons): run commands in order, e.g. [{"key":"timeline.goto","args":[12]},{"key":"timeline.insertKeyframe"},{"key":"canned.add","args":["fadeIn"]}]. Stops at the first failure. Works on the REAL file at the editor's current scene / frame / active layer / selection; your working-copy edits so far are applied first, and later document tools see the result. Use command_help for arguments.

| Input | Type | |
| --- | --- | --- |
| `commands` (required) | array | the calls, in order |
| `file` | string | Optional: the document to act on — its path (an .hm5 file, a project folder, or that folder's doc.json / .xh5 index) or its name. It is opened if needed and becomes the active tab. Default = the active tab. |

## list_elements

The objects on the current frame (or `frame`) of the real editor: selection key "layerId/elementId", type, bounds, fill / stroke, symbol, name — for selection.set and other commands that act on the selection.

| Input | Type | |
| --- | --- | --- |
| `frame` | number |  |
| `file` | string | Optional: the document to act on — its path (an .hm5 file, a project folder, or that folder's doc.json / .xh5 index) or its name. It is opened if needed and becomes the active tab. Default = the active tab. |

## new_document

Start a NEW document, saved at once as a project folder (desktop app): `folder` = an absolute path holding no project yet (it is created). The document becomes the active tab. Afterwards: pictures / sounds / fonts copied into <folder>/assets/ show up in the Library by themselves (get_state lists them with their ids), player scripts are files in <folder>/scripts/, save_document writes your edits to disk.

| Input | Type | |
| --- | --- | --- |
| `folder` (required) | string | absolute path of the project folder to make |
| `name` | string | document name (default: the folder's name) |
| `width` | number | stage width in px (default 1920) |
| `height` | number | stage height in px (default 1080) |
| `fps` | number | frames per second (default 24) |
| `backgroundColor` | string | stage colour, "#rrggbb" (default white) |

## save_document

Save the document where it lives (its project folder, or its .hm5 file). Files changed on disk since it was opened (new pictures in assets/, edited scripts) are read in first. `as` = save it somewhere else from now on (desktop app): an absolute path ending in .hm5 = one file, any other path = a project folder (made when missing) — also how an opened .fla / .swf / demo becomes a document of its own.

| Input | Type | |
| --- | --- | --- |
| `file` | string | Optional: the document to act on — its path (an .hm5 file, a project folder, or that folder's doc.json / .xh5 index) or its name. It is opened if needed and becomes the active tab. Default = the active tab. |
| `as` | string | absolute path: a .hm5 file, or a project folder |

## close_document

Close the document's tab in the editor. A document with unsaved changes is refused unless `discard` is true (save_document first to keep them).

| Input | Type | |
| --- | --- | --- |
| `file` | string | Optional: the document to act on — its path (an .hm5 file, a project folder, or that folder's doc.json / .xh5 index) or its name. It is opened if needed and becomes the active tab. Default = the active tab. |
| `discard` | boolean | close even with unsaved changes (they are lost) |
