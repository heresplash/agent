// The editor's MCP tools from a terminal: `heresplash mcp` (a stdio MCP
// server for agents that start their servers as commands — the HereSplash
// Claude Code plugin, Codex) and `heresplash call` / `tools` / `guide`
// (the same tools for scripts and shell-only agents). Both go to the app's
// local server (url + token from ~/.hm05/bridge.json), starting the app
// when it is closed.
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { connectApp, readBridgeInfo } from "./bridge.mjs";

const TOKEN_HEADER = "x-hm05-token";

/** what `initialize` says while the app is still starting (the app's own text replaces it once it answers) */
export const STARTING_INSTRUCTIONS =
	"HereSplash is a 2D animation editor running on this computer; these tools draw and animate in the document open there (each change = one undo step). Call guide once before your first edit for the workflow and the skill topics, then guide({\"topics\": [...]}) for the ones you need.";

let ids = 0;

/**
 * One JSON-RPC message (or batch) to the app's `/mcp`; null = no reply
 * (a notification).
 * @param {{ url: string; token: string }} info
 */
export async function mcpPost(info, body) {
	const res = await fetch(`${info.url.replace(/\/+$/, "")}/mcp`, {
		method: "POST",
		headers: { [TOKEN_HEADER]: info.token, "content-type": "application/json" },
		body: JSON.stringify(body),
	});
	if (res.status === 202) return null;
	if (res.status === 401) throw new Error("HereSplash refused the connection (token changed?) — restart HereSplash and try again.");
	const out = await res.json().catch(() => null);
	if (!out) throw new Error(`HereSplash answered ${res.status}`);
	return out;
}

/** `tools/call` → the result ({content, isError}) */
export async function callTool(info, name, args = {}) {
	const r = await mcpPost(info, { jsonrpc: "2.0", id: ++ids, method: "tools/call", params: { name, arguments: args } });
	if (r.error) throw new Error(r.error.message);
	return r.result;
}

/** `tools/list` → the tools ({name, description, inputSchema}[]) */
export async function listTools(info) {
	const r = await mcpPost(info, { jsonrpc: "2.0", id: ++ids, method: "tools/list" });
	if (r.error) throw new Error(r.error.message);
	return r.result.tools;
}

/**
 * Print a tool result: text to stdout, each picture written to a file
 * (`out` = the first one's path, the rest numbered; default a temp folder)
 * and its path printed. Returns the paths.
 */
export async function writeResult(result, { out, print = console.log } = {}) {
	const paths = [];
	const images = result.content.filter((c) => c.type === "image");
	for (const [i, img] of images.entries()) {
		const ext = img.mimeType === "image/png" ? "png" : img.mimeType === "image/webp" ? "webp" : "jpg";
		const path = out ? (i === 0 ? out : out.replace(/(\.\w+)?$/, (m) => `-${i + 1}${m || `.${ext}`}`)) : join(tmpdir(), "heresplash", `render-${Date.now()}-${i + 1}.${ext}`);
		await mkdir(dirname(path), { recursive: true });
		await writeFile(path, Buffer.from(img.data, "base64"));
		paths.push(path);
	}
	for (const c of result.content) if (c.type === "text") print(c.text);
	for (const p of paths) print(`picture: ${p}`);
	return paths;
}

/**
 * `heresplash mcp`: MCP over stdio (one JSON message per line), each
 * message passed to the app's server. `initialize` is answered at once
 * even while the app starts (agents give a server only seconds); the tools
 * arrive with the app, announced by notifications/tools/list_changed.
 * @param {{ input?: NodeJS.ReadableStream; output?: NodeJS.WritableStream; connect?: typeof connectApp; version?: string; log?: (l: string) => void; listWaitMs?: number }} [o]
 */
export function serveStdio(o = {}) {
	const output = o.output ?? process.stdout;
	const log = o.log ?? ((l) => process.stderr.write(`[heresplash] ${l}\n`));
	const connect = o.connect ?? connectApp;
	const listWaitMs = o.listWaitMs ?? 20_000;
	const send = (msg) => output.write(`${JSON.stringify(msg)}\n`);
	let info = null;
	let connecting = null;
	let toldEmpty = false;

	const ready = () => {
		connecting ??= connect({ log })
			.then((i) => {
				info = i;
				if (toldEmpty) send({ jsonrpc: "2.0", method: "notifications/tools/list_changed" });
				return i;
			})
			.catch((e) => {
				connecting = null;
				throw e;
			});
		return connecting;
	};
	const within = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);
	const reply = (id, result) => send({ jsonrpc: "2.0", id, result });
	const forward = async (msg) => {
		try {
			return await mcpPost(info, msg);
		} catch {
			// the app restarted (new token or port): connect again once
			info = null;
			connecting = null;
			info = await ready();
			return mcpPost(info, msg);
		}
	};

	async function handle(msg) {
		const id = msg.id;
		const isRequest = id !== undefined && id !== null;
		if (msg.method === "initialize") {
			const known = await readBridgeInfo();
			const up = known?.url && known.token ? await mcpPost(known, msg).catch(() => null) : null;
			if (up?.result) {
				info = known;
				return send({ ...up, result: { ...up.result, capabilities: { ...up.result.capabilities, tools: { listChanged: true } }, serverInfo: { ...up.result.serverInfo, name: "heresplash" } } });
			}
			void ready().catch((e) => log(e.message));
			return reply(id, {
				protocolVersion: msg.params?.protocolVersion ?? "2025-06-18",
				capabilities: { tools: { listChanged: true } },
				serverInfo: { name: "heresplash", title: "HereSplash animation editor", version: o.version ?? "0" },
				instructions: STARTING_INSTRUCTIONS,
			});
		}
		if (msg.method === "ping") return reply(id, {});
		if (!isRequest) {
			if (info) await mcpPost(info, msg).catch(() => undefined);
			return;
		}
		if (!info) {
			const waited = await within(
				ready().catch((e) => e),
				msg.method === "tools/list" ? listWaitMs : 35_000
			);
			if (!waited || waited instanceof Error) {
				const why = waited instanceof Error ? waited.message : "HereSplash is still starting.";
				if (msg.method === "tools/list") {
					toldEmpty = true;
					return reply(id, { tools: [] });
				}
				if (msg.method === "tools/call") return reply(id, { content: [{ type: "text", text: `${why} Open HereSplash (the desktop app, or the web app with \`heresplash-bridge\` running) and try again.` }], isError: true });
				return send({ jsonrpc: "2.0", id, error: { code: -32603, message: why } });
			}
		}
		const out = await forward(msg);
		if (out) send(out);
	}

	const lines = createInterface({ input: o.input ?? process.stdin, crlfDelay: Infinity });
	let chain = Promise.resolve();
	lines.on("line", (line) => {
		if (!line.trim()) return;
		let msg;
		try {
			msg = JSON.parse(line);
		} catch {
			return send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
		}
		// one at a time: the editor runs tool calls in order anyway
		chain = chain.then(() =>
			(Array.isArray(msg) ? Promise.all(msg.map(handle)) : handle(msg)).catch((e) => {
				if (!Array.isArray(msg) && msg.id != null) send({ jsonrpc: "2.0", id: msg.id, error: { code: -32603, message: e instanceof Error ? e.message : String(e) } });
				else log(e instanceof Error ? e.message : String(e));
			})
		);
	});
	return new Promise((resolve) => lines.on("close", () => void chain.then(resolve)));
}
