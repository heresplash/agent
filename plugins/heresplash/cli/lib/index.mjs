// The heresplash npm package's JS side: finding / driving the desktop app and
// the project-file rules. Player-script types are in types/pixi-heresplash
// (tsconfig "paths" maps "pixi-heresplash" there).
export { BRIDGE_FILE, callProject, connectApp, debugPortOpen, findProjectRoot, installCandidates, readBridgeInfo } from "./bridge.mjs";
export * from "./projectFiles.mjs";
