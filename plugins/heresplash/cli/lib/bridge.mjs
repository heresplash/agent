// Finding the HereSplash desktop app from a terminal.
// The app writes ~/.hm05/bridge.json when it starts: its local server
// (url + token), where its executable is (appPath) and its version. Nothing
// for the user to set up: open → connect; closed → start it and wait;
// never opened → try the usual install places.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";

export const BRIDGE_FILE = join(homedir(), ".hm05", "bridge.json");
const TOKEN_HEADER = "x-hm05-token";

/** @returns {Promise<{token?: string; url?: string; appPath?: string; version?: string; cliVersion?: string} | null>} */
export async function readBridgeInfo(file = BRIDGE_FILE) {
	try {
		return JSON.parse(await readFile(file, "utf8"));
	} catch {
		return null;
	}
}

/** the project folder: the nearest folder (from `start` up) whose doc.json
 * is an HereSplash project */
export async function findProjectRoot(start = process.cwd()) {
	let dir = resolve(start);
	for (;;) {
		try {
			const head = JSON.parse(await readFile(join(dir, "doc.json"), "utf8"));
			if (head?.format === "hm05-project") return dir;
		} catch {
			/* not here */
		}
		const up = dirname(dir);
		if (up === dir) return null;
		dir = up;
	}
}

/** where an installed HereSplash usually is (used when the app never ran) */
export function installCandidates(platform = process.platform, home = homedir(), env = process.env) {
	if (platform === "win32") {
		const local = env.LOCALAPPDATA ?? join(home, "AppData", "Local");
		return [join(local, "Programs", "HereSplash", "HereSplash.exe"), join(env.ProgramFiles ?? "C:\\Program Files", "HereSplash", "HereSplash.exe")];
	}
	if (platform === "darwin") return ["/Applications/HereSplash.app/Contents/MacOS/HereSplash", join(home, "Applications", "HereSplash.app", "Contents", "MacOS", "HereSplash")];
	return [join(home, "Applications", "HereSplash.AppImage"), "/opt/HereSplash/heresplash", "/usr/bin/heresplash", join(home, ".local", "bin", "HereSplash.AppImage")];
}

async function status(info, signal) {
	try {
		const res = await fetch(`${info.url.replace(/\/+$/, "")}/bridge/status`, { headers: { [TOKEN_HEADER]: info.token }, signal });
		return res.ok ? await res.json() : null;
	} catch {
		return null;
	}
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * The running app's server, starting the app when needed (≤ 30 s).
 * `args` go to the app only when this starts it (a running app keeps the
 * command line it was started with).
 * @param {{ log?: (line: string) => void; waitMs?: number; file?: string; args?: string[]; launch?: (exe: string, args: string[]) => void }} [o]
 * @returns {Promise<{ url: string; token: string; version?: string; cliVersion?: string }>}
 */
export async function connectApp(o = {}) {
	const log = o.log ?? (() => undefined);
	const waitMs = o.waitMs ?? 30_000;
	let info = await readBridgeInfo(o.file);
	if (info?.url && info.token) {
		const s = await status(info);
		if (s?.editor) return info;
		if (s) log("HereSplash is starting…");
	}
	if (!info?.url || !(await status(info))) {
		const exe = [info?.appPath, ...installCandidates()].find((p) => p && existsSync(p));
		if (!exe) throw new Error("HereSplash desktop app not found — install it, or open it once so the HereSplash command can find it.");
		log(`Starting HereSplash (${exe})…`);
		(o.launch ?? ((p, args) => spawn(p, args, { detached: true, stdio: "ignore" }).unref()))(exe, o.args ?? []);
	}
	const until = Date.now() + waitMs;
	while (Date.now() < until) {
		await sleep(500);
		info = await readBridgeInfo(o.file);
		if (info?.url && info.token && (await status(info))?.editor) return info;
	}
	throw new Error("HereSplash did not get ready within 30 seconds — open it yourself and try again.");
}

/** is a DevTools Protocol endpoint (the app started with
 * --remote-debugging-port) listening on this port? */
export async function debugPortOpen(port, signal = AbortSignal.timeout(2000)) {
	try {
		return (await fetch(`http://127.0.0.1:${port}/json/version`, { signal })).ok;
	} catch {
		return false;
	}
}

/**
 * Ask the app to preview / publish / build / open the project folder.
 * @param {{ url: string; token: string }} info
 * @param {{ folder: string; action: "preview" | "publish" | "build" | "open" | "test"; frames?: number }} body
 * @returns {Promise<{ ok: boolean; message?: string; errors?: string[]; warnings?: string[]; output?: string; logs?: string[] }>}
 */
export async function callProject(info, body) {
	const res = await fetch(`${info.url.replace(/\/+$/, "")}/bridge/project`, {
		method: "POST",
		headers: { [TOKEN_HEADER]: info.token, "content-type": "application/json" },
		body: JSON.stringify(body),
	});
	if (res.status === 401) throw new Error("HereSplash refused the connection (token changed?) — restart HereSplash and try again.");
	if (res.status === 404) throw new Error("This HereSplash version cannot be driven from the terminal yet — update HereSplash.");
	const out = await res.json().catch(() => null);
	if (!out) throw new Error(`HereSplash answered ${res.status}`);
	return out;
}
