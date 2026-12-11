export declare const PACKAGE_SCRIPTS: Record<"preview" | "publish" | "build" | "typecheck" | "debug", string>;
export declare const DEBUG_PORT: number;
export declare const PROJECT_FILE_PATHS: string[];
export declare const GITIGNORE_LINES: string[];
export declare const DEFAULT_VERSIONS: { typescript: string; pixi: string };

export interface TemplateOptions {
	/** becomes the npm name in package.json */
	name: string;
	/** the HereSplash package's version spec ("^0.1.0" or "file:/…") */
	heresplash: string;
	typescript: string;
	pixi: string;
}

export interface FilePlan {
	path: string;
	action: "create" | "update" | "keep";
	text?: string;
	note?: string;
}

export declare function hm05Tasks(): Record<string, unknown>[];
export declare function hm05Launch(): Record<string, unknown>;
export declare function npmName(folder: string): string;
export declare function projectTemplates(o: TemplateOptions): Record<string, string>;
export declare function parseJsonc(text: string): unknown;
export declare function planProjectFiles(existing: Record<string, string | null>, o: TemplateOptions): FilePlan[];
export declare function scriptPackagesOf(packageJson: string, installedVersion: (name: string) => string | null): Record<string, string>;
