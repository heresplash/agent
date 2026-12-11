// The files that make an HereSplash project folder a JS / TS project you open in
// VS Code, and THE rules for
// merging them into a folder that already has some: shared by the desktop
// app ("Edit Scripts in VS Code…") and `heresplash init`. Pure: no Node, no DOM.

/** what `heresplash preview` & co. are in package.json */
export const PACKAGE_SCRIPTS = {
	preview: "heresplash preview",
	publish: "heresplash publish",
	build: "heresplash build",
	typecheck: "tsc --noEmit",
	debug: "heresplash preview --watch --debug",
};

/** the preview window's Chrome DevTools Protocol port (`heresplash preview
 * --debug` starts the app with it; VS Code's launch.json attaches to it) */
export const DEBUG_PORT = 9333;

/** every file `planProjectFiles` looks at: callers read exactly these
 * (a path not read counts as missing and would be created over it) */
export const PROJECT_FILE_PATHS = ["package.json", "tsconfig.json", ".gitignore", ".vscode/tasks.json", ".vscode/extensions.json", ".vscode/launch.json"];

export const GITIGNORE_LINES = ["node_modules/", "output/", ".hm05/"];

/** the TypeScript a new project gets, and the pixi.js the player uses
 * (only its types: the published page loads pixi.js itself) */
export const DEFAULT_VERSIONS = { typescript: "^7.0.2", pixi: "8.22.0" };

/** the two VS Code tasks (Ctrl+Shift+B = preview); errors are
 * "scripts/Hero.ts:12:4: error: message", relative to the folder */
export function hm05Tasks() {
	const problemMatcher = {
		owner: "heresplash",
		fileLocation: ["relative", "${workspaceFolder}"],
		pattern: { regexp: "^(.+?):(\\d+):(\\d+): (error|warning): (.*)$", file: 1, line: 2, column: 3, severity: 4, message: 5 },
	};
	return [
		{ label: "HereSplash: Preview", type: "npm", script: "preview", group: { kind: "build", isDefault: true }, problemMatcher },
		{ label: "HereSplash: Publish", type: "npm", script: "publish", group: "build", problemMatcher },
	];
}

/** VS Code's "attach" to the preview window (F5): breakpoints in the
 * project's .ts files — the preview's source map points at them */
export function hm05Launch() {
	return {
		name: "HereSplash: Attach to preview",
		type: "chrome",
		request: "attach",
		port: DEBUG_PORT,
		urlFilter: "*hm05-preview*",
		webRoot: "${workspaceFolder}",
	};
}

/**
 * @typedef {{ name: string; heresplash: string; typescript: string; pixi: string }} TemplateOptions
 * name = the npm name for package.json; heresplash = the heresplash package's version
 * spec ("^0.1.0", or "file:/…" before it is on npm); typescript / pixi =
 * versions (pixi.js only for types — the page provides the real one).
 */

/** a folder name → a legal npm package name */
export function npmName(folder) {
	const n = String(folder)
		.toLowerCase()
		.replace(/[^a-z0-9._-]+/g, "-")
		.replace(/^[._-]+|[-.]+$/g, "");
	return n || "hm05-project";
}

/** the files to create, path → text (when the folder has none of them) */
export function projectTemplates(/** @type {TemplateOptions} */ o) {
	const json = (v) => JSON.stringify(v, null, "\t") + "\n";
	return {
		"package.json": json({
			name: npmName(o.name),
			private: true,
			type: "module",
			scripts: PACKAGE_SCRIPTS,
			dependencies: {},
			devDependencies: { heresplash: o.heresplash, typescript: o.typescript, "pixi.js": o.pixi },
		}),
		"tsconfig.json": json({
			compilerOptions: {
				target: "ES2020",
				module: "ESNext",
				moduleResolution: "bundler",
				lib: ["ES2020", "DOM"],
				strict: true,
				noEmit: true,
				skipLibCheck: true,
				resolveJsonModule: true,
				allowImportingTsExtensions: true,
				// a "file:" heresplash is a symlink: its types must find THIS folder's pixi.js
				preserveSymlinks: true,
				paths: {
					"pixi-heresplash": ["./node_modules/heresplash/types/pixi-heresplash/index.d.ts"],
					// ActionScript 1 / 2 helpers for ported Flash scripts (bundled only when imported)
					"pixi-heresplash/as2": ["./node_modules/heresplash/types/pixi-heresplash/as2.d.ts"],
				},
			},
			include: ["scripts/**/*", "src/**/*"],
		}),
		".gitignore": GITIGNORE_LINES.join("\n") + "\n",
		".vscode/tasks.json": json({ version: "2.0.0", tasks: hm05Tasks() }),
		".vscode/extensions.json": json({ recommendations: ["dbaeumer.vscode-eslint", "esbenp.prettier-vscode"] }),
		".vscode/launch.json": json({ version: "0.2.0", configurations: [hm05Launch()] }),
	};
}

/** JSON with // and /* comments and trailing commas (VS Code's files) */
export function parseJsonc(text) {
	let out = "";
	let i = 0;
	let inString = false;
	while (i < text.length) {
		const c = text[i];
		if (inString) {
			out += c;
			if (c === "\\") out += text[++i] ?? "";
			else if (c === '"') inString = false;
			i++;
		} else if (c === '"') {
			inString = true;
			out += c;
			i++;
		} else if (c === "/" && text[i + 1] === "/") {
			while (i < text.length && text[i] !== "\n") i++;
		} else if (c === "/" && text[i + 1] === "*") {
			i = text.indexOf("*/", i + 2);
			i = i < 0 ? text.length : i + 2;
		} else {
			out += c;
			i++;
		}
	}
	return JSON.parse(out.replace(/,(\s*[}\]])/g, "$1"));
}

/**
 * @typedef {{ path: string; action: "create" | "update" | "keep"; text?: string; note?: string }} FilePlan
 */

/**
 * What to write: `existing` = the folder's current text of each template
 * path (null = no such file). Rules: package.json only gains the missing
 * scripts / devDependencies; tsconfig.json and extensions.json are never
 * touched; .gitignore gains the missing lines; tasks.json gains the two
 * HereSplash tasks when missing, launch.json the HereSplash attach configuration. A
 * file that cannot be read as JSON is kept.
 * @param {Record<string, string | null>} existing
 * @param {TemplateOptions} o
 * @returns {FilePlan[]}
 */
export function planProjectFiles(existing, o) {
	const templates = projectTemplates(o);
	/** @type {FilePlan[]} */
	const out = [];
	for (const [path, fresh] of Object.entries(templates)) {
		const have = existing[path];
		if (have == null) {
			out.push({ path, action: "create", text: fresh });
			continue;
		}
		if (path === "package.json") {
			let pkg;
			try {
				pkg = JSON.parse(have);
			} catch {
				out.push({ path, action: "keep", note: "package.json is not valid JSON — left as it is" });
				continue;
			}
			const want = JSON.parse(fresh);
			let changed = false;
			for (const field of ["scripts", "devDependencies"]) {
				const into = (pkg[field] ??= {});
				for (const [k, v] of Object.entries(want[field])) {
					if (into[k] === undefined && !(field === "devDependencies" && pkg.dependencies?.[k] !== undefined)) {
						into[k] = v;
						changed = true;
					}
				}
			}
			out.push(changed ? { path, action: "update", text: JSON.stringify(pkg, null, "\t") + "\n" } : { path, action: "keep" });
		} else if (path === ".gitignore") {
			const lines = have.split(/\r?\n/).map((l) => l.trim());
			const missing = GITIGNORE_LINES.filter((l) => !lines.includes(l) && !lines.includes(l.replace(/\/$/, "")));
			out.push(missing.length ? { path, action: "update", text: have.replace(/\s*$/, "\n") + missing.join("\n") + "\n" } : { path, action: "keep" });
		} else if (path === ".vscode/tasks.json") {
			let tasks;
			try {
				tasks = parseJsonc(have);
			} catch {
				out.push({ path, action: "keep", note: ".vscode/tasks.json could not be read — add the HereSplash tasks yourself" });
				continue;
			}
			const list = Array.isArray(tasks.tasks) ? tasks.tasks : (tasks.tasks = []);
			const add = hm05Tasks().filter((t) => !list.some((x) => x && x.label === t.label));
			if (!add.length) out.push({ path, action: "keep" });
			else {
				// another default build task stays the default
				if (list.some((x) => x?.group?.isDefault)) add[0].group = "build";
				list.push(...add);
				tasks.version ??= "2.0.0";
				out.push({ path, action: "update", text: JSON.stringify(tasks, null, "\t") + "\n", note: "comments in .vscode/tasks.json were dropped" });
			}
		} else if (path === ".vscode/launch.json") {
			let launch;
			try {
				launch = parseJsonc(have);
			} catch {
				out.push({ path, action: "keep", note: ".vscode/launch.json could not be read — add the HereSplash attach configuration yourself" });
				continue;
			}
			const list = Array.isArray(launch.configurations) ? launch.configurations : (launch.configurations = []);
			const mine = hm05Launch();
			if (list.some((x) => x && x.name === mine.name)) out.push({ path, action: "keep" });
			else {
				list.push(mine);
				launch.version ??= "0.2.0";
				out.push({ path, action: "update", text: JSON.stringify(launch, null, "\t") + "\n", note: "comments in .vscode/launch.json were dropped" });
			}
		} else {
			out.push({ path, action: "keep", note: path === "tsconfig.json" ? "tsconfig.json exists — kept (pixi-heresplash types: see the tutorial)" : undefined });
		}
	}
	return out;
}

/**
 * The npm packages the scripts use, for the document (`scriptPackages`):
 * package.json dependencies at the version node_modules really has (else
 * the spec when it is an exact version). heresplash / typescript / pixi.js and
 * @types/* are tools, not script packages.
 * @param {string} packageJson
 * @param {(name: string) => string | null} installedVersion
 * @returns {Record<string, string>}
 */
export function scriptPackagesOf(packageJson, installedVersion) {
	let pkg;
	try {
		pkg = JSON.parse(packageJson);
	} catch {
		return {};
	}
	/** @type {Record<string, string>} */
	const out = {};
	for (const [name, spec] of Object.entries(pkg.dependencies ?? {})) {
		if (name === "heresplash" || name === "typescript" || name === "pixi.js" || name.startsWith("@types/")) continue;
		const v = installedVersion(name) ?? (/^\d+\.\d+\.\d+[\w.+-]*$/.test(String(spec)) ? String(spec) : null);
		if (v) out[name] = v;
	}
	return out;
}
