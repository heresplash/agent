#!/usr/bin/env node
// `heresplash` — drive the HereSplash desktop app from a terminal / VS Code task
//: preview / publish / build / open the
// project folder this is run in, or `init` its package.json & co.
import { watch } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { callProject, connectApp, debugPortOpen, findProjectRoot } from "../lib/bridge.mjs";
import { DEBUG_PORT, DEFAULT_VERSIONS, PROJECT_FILE_PATHS, planProjectFiles } from "../lib/projectFiles.mjs";
import { lipSyncFromWav, sidecarPath } from "../lib/lipsync.mjs";
import { callTool, listTools, serveStdio, writeResult } from "../lib/mcp.mjs";

const HELP = `heresplash — the HereSplash animation editor from a terminal

  heresplash preview [--watch] [--debug]
                           play the project in the preview window (--watch: again on every save;
                           --debug: start HereSplash with the DevTools port ${DEBUG_PORT} for VS Code breakpoints)
  heresplash publish             publish to output/ with the document's own publish settings
  heresplash build               bundle the scripts only and report errors
  heresplash test [--frames N]   play the project headless for N frames (default 120) with its
                           scripts; the page's console is printed here, exit 1 on errors
  heresplash open                open this project in HereSplash
  heresplash init                add package.json, tsconfig.json, .gitignore and VS Code tasks

The editor's tools (the same ones AI agents get over MCP; the open document, or --file):
  heresplash guide [topic …]     how to draw and animate: the workflow and skill topics
  heresplash tools [name]        the tools; with a name, its description and input
  heresplash call <tool> [json] [--file doc] [-o picture.jpg]
                           run one tool: json = its input ("-" = stdin); pictures it
                           returns (render) are written to -o or a temp file
  heresplash mcp                 an MCP server on stdin / stdout for AI agents
                           (claude mcp add heresplash -- npx heresplash mcp)

  heresplash lipsync voice.wav [--dialog "what is said"] [-o voice.lipsync.json]
                           mouth shapes of a voice (lip sync data) as the JSON file a script
                           loads next to it: lipSync.play("bob", "voice.wav"); no app needed

Run it inside an HereSplash project folder (the folder with doc.json), or name the
project after the command: heresplash build ../game (a folder, its doc.json or its
.xh5 index) — that document is used, whichever tab is active in HereSplash. The
HereSplash desktop app is found automatically and started when it is not running.`;

const here = dirname(fileURLToPath(import.meta.url));
const own = JSON.parse(await readFile(join(here, "..", "package.json"), "utf8"));

const [cmd, ...rest] = process.argv.slice(2);
const { flags, values, paths } = parseArgs(rest);

function fail(message) {
	console.error(`heresplash: ${message}`);
	process.exit(1);
}

async function projectRoot() {
	// a project named on the command line (folder, doc.json or the .xh5 index), else the one around cwd
	const named = paths[0];
	const start = named ? (/\.(json|xh5|hm05)$/i.test(named) ? dirname(resolve(named)) : resolve(named)) : process.cwd();
	const root = await findProjectRoot(start);
	if (!root) fail(named ? `${named} is not inside an HereSplash project folder (no doc.json with format hm05-project).` : "not inside an HereSplash project folder (no doc.json with format hm05-project here or above). Save the document as a folder in HereSplash first.");
	return root;
}

/** one action; prints errors as "file:line:col: error: …" (VS Code problem matcher) */
async function run(info, root, action) {
	const frames = Number(values.frames);
	const r = await callProject(info, { folder: root, action, ...(action === "test" && frames > 0 ? { frames } : {}) });
	for (const w of r.warnings ?? []) console.warn(w);
	for (const e of r.errors ?? []) console.error(e);
	for (const l of r.logs ?? []) (l.startsWith("error:") ? console.error : l.startsWith("warning:") ? console.warn : console.log)(l);
	if (r.message) (r.ok ? console.log : console.error)(r.message);
	return r.ok;
}

async function init(root) {
	const read = async (p) => readFile(join(root, p), "utf8").catch(() => null);
	const existing = Object.fromEntries(await Promise.all(PROJECT_FILE_PATHS.map(async (p) => [p, await read(p)])));
	const plan = planProjectFiles(existing, { name: basename(root), heresplash: `^${own.version}`, ...DEFAULT_VERSIONS });
	for (const f of plan) {
		if (f.text !== undefined && f.action !== "keep") {
			await mkdir(dirname(join(root, f.path)), { recursive: true });
			await writeFile(join(root, f.path), f.text);
		}
		console.log(`${f.action.padEnd(6)} ${f.path}${f.note ? ` — ${f.note}` : ""}`);
	}
	console.log("Next: npm install, then npm run preview (or Ctrl+Shift+B in VS Code).");
}

/** re-run `action` whenever a file of the project changes (not node_modules / output / .hm05) */
function watchProject(root, again) {
	let timer = null;
	let running = false;
	let pending = false;
	const fire = async () => {
		if (running) return void (pending = true);
		running = true;
		console.log(`\n[${new Date().toLocaleTimeString()}] change → preview`);
		await again().catch((e) => console.error(e instanceof Error ? e.message : String(e)));
		running = false;
		if (pending) {
			pending = false;
			void fire();
		}
	};
	watch(root, { recursive: true }, (_event, file) => {
		const rel = String(file ?? "").split(sep).join("/");
		if (!rel || /^(node_modules|output|\.hm05|\.git)(\/|$)/.test(rel) || rel.startsWith(".")) return;
		clearTimeout(timer);
		timer = setTimeout(fire, 300);
	});
	console.log(`Watching ${relative(process.cwd(), root) || "."} — Ctrl+C to stop.`);
}

/** `--flag`, `--name value` / `--name=value` (`--frames`, `--dialog`, `-o` / `--out` take one) and paths */
function parseArgs(args) {
	const flags = new Set();
	const values = {};
	const paths = [];
	for (let i = 0; i < args.length; i++) {
		const a = args[i];
		const eq = /^--([\w-]+)=(.*)$/.exec(a);
		if (eq) values[eq[1]] = eq[2];
		else if (a === "--frames") values.frames = args[++i];
		else if (a === "--dialog") values.dialog = args[++i];
		else if (a === "-o" || a === "--out") values.out = args[++i];
		else if (a === "--file") values.file = args[++i];
		else if (a.startsWith("--")) flags.add(a);
		else paths.push(a);
	}
	return { flags, values, paths };
}

async function readStdin() {
	const chunks = [];
	for await (const c of process.stdin) chunks.push(c);
	return Buffer.concat(chunks).toString("utf8");
}

try {
	switch (cmd) {
		case "preview":
		case "publish":
		case "build":
		case "test":
		case "open": {
			const root = await projectRoot();
			const debug = cmd === "preview" && flags.has("--debug");
			// the port is a Chromium switch: only an app started by this command gets it
			const info = await connectApp({ log: (l) => console.log(l), args: debug ? [`--remote-debugging-port=${DEBUG_PORT}`] : [] });
			if (debug) {
				if (await debugPortOpen(DEBUG_PORT)) console.log(`Debugging: VS Code → Run and Debug → "HereSplash: Attach to preview" (port ${DEBUG_PORT}).`);
				else console.warn(`heresplash: debugging is off — HereSplash was already running without it. Quit HereSplash and run this again (it starts HereSplash with port ${DEBUG_PORT}).`);
			}
			if (info.cliVersion && info.cliVersion !== own.version) console.warn(`heresplash: this command is ${own.version}, the app ships ${info.cliVersion} — npm update heresplash`);
			const ok = await run(info, root, cmd);
			if (cmd === "preview" && flags.has("--watch")) watchProject(root, () => run(info, root, "preview"));
			else process.exit(ok ? 0 : 1);
			break;
		}
		case "init":
			await init((await findProjectRoot()) ?? process.cwd());
			break;
		case "mcp":
			await serveStdio({ version: own.version });
			break;
		case "tools": {
			const tools = await listTools(await connectApp({ log: (l) => console.error(l) }));
			const one = paths[0] && tools.find((t) => t.name === paths[0]);
			if (paths[0] && !one) fail(`no tool "${paths[0]}" — heresplash tools lists them`);
			if (one) console.log(`${one.name}\n\n${one.description}\n\ninput: ${JSON.stringify(one.inputSchema, null, 2)}`);
			else for (const t of tools) console.log(`${t.name.padEnd(16)} ${t.description.split(/(?<=[.!?])\s+(?=[A-Z])/)[0]}`);
			break;
		}
		case "guide":
		case "call": {
			const name = cmd === "guide" ? "guide" : paths[0];
			if (!name) fail("usage: heresplash call <tool> [json] [--file doc] [-o picture.jpg]");
			const raw = cmd === "guide" ? null : paths[1] === "-" ? await readStdin() : paths[1];
			let args;
			try {
				args = cmd === "guide" ? (paths.length ? { topics: paths } : {}) : raw ? JSON.parse(raw) : {};
			} catch {
				fail(`the input is not JSON: ${raw}`);
			}
			if (values.file) args.file = resolve(values.file);
			const result = await callTool(await connectApp({ log: (l) => console.error(l) }), name, args);
			await writeResult(result, { out: values.out, print: result.isError ? console.error : console.log });
			process.exit(result.isError ? 1 : 0);
			break;
		}
		case "lipsync": {
			const voice = paths[0];
			if (!voice) fail('usage: heresplash lipsync voice.wav [--dialog "what is said"] [-o voice.lipsync.json]');
			const out = values.out ?? sidecarPath(voice);
			let shown = -1;
			const file = await lipSyncFromWav(await readFile(voice), {
				dialog: values.dialog,
				onProgress: (f) => {
					const p = Math.floor(f * 10);
					if (p !== shown && process.stderr.isTTY) process.stderr.write(`\r${(shown = p) * 10} %`);
				},
			});
			if (process.stderr.isTTY) process.stderr.write("\r");
			await writeFile(out, JSON.stringify(file, null, "\t") + "\n");
			console.log(`${out}: ${file.cues.length} cues over ${file.duration ?? 0} s`);
			break;
		}
		case "--version":
		case "-v":
			console.log(own.version);
			break;
		default:
			console.log(HELP);
			if (cmd && cmd !== "help" && cmd !== "--help" && cmd !== "-h") process.exit(1);
	}
} catch (err) {
	fail(err instanceof Error ? err.message : String(err));
}
