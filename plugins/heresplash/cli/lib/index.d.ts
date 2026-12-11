export * from "./projectFiles.mjs";

export interface BridgeInfo {
	url: string;
	token: string;
	appPath?: string;
	version?: string;
	cliVersion?: string;
}

export interface ProjectResult {
	ok: boolean;
	message?: string;
	errors?: string[];
	warnings?: string[];
	output?: string;
	/** `test`: what the page logged while it played */
	logs?: string[];
}

export type ProjectAction = "preview" | "publish" | "build" | "open" | "test";

export declare const BRIDGE_FILE: string;
export declare function readBridgeInfo(file?: string): Promise<Partial<BridgeInfo> | null>;
export declare function findProjectRoot(start?: string): Promise<string | null>;
export declare function installCandidates(platform?: string, home?: string, env?: Record<string, string | undefined>): string[];
/** The running app's server, starting the app when needed. `args` go to
 * the app only when this call starts it. */
export declare function connectApp(o?: { log?: (line: string) => void; waitMs?: number; file?: string; args?: string[]; launch?: (exe: string, args: string[]) => void }): Promise<BridgeInfo>;
/** is a DevTools Protocol endpoint (the app started with
 * --remote-debugging-port) listening on this port? */
export declare function debugPortOpen(port: number, signal?: AbortSignal): Promise<boolean>;
/** `frames`: how many frames a `test` plays before it reports */
export declare function callProject(info: { url: string; token: string }, body: { folder: string; action: ProjectAction; frames?: number }): Promise<ProjectResult>;
