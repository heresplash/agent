// `heresplash lipsync`: a voice (WAV) → its mouth-shape cues as the `.lipsync.json`
// file the player loads next to the voice (`lipSync.play(channel, url)`).
// The engine is imported on use, so the other commands need none of it.

/** "voices/line1.wav" → "voices/line1.lipsync.json" */
export function sidecarPath(voicePath) {
	return `${voicePath.replace(/\.[A-Za-z0-9]{1,5}$/, "")}.lipsync.json`;
}

async function engine() {
	try {
		const [lipsync, file] = await Promise.all([import("@heresplash/lipsync"), import("@utils/pure/lipSync")]);
		return { ...lipsync, lipSyncFile: file.lipSyncFile };
	} catch (err) {
		throw new Error(`the lip sync engine (@heresplash/lipsync) is not installed next to this command: ${err instanceof Error ? err.message : String(err)}`, { cause: err });
	}
}

/**
 * The `.lipsync.json` content of a WAV file's bytes. `dialog` = the words
 * spoken (English, optional, more accurate); `onProgress(0..1)`.
 */
export async function lipSyncFromWav(bytes, { dialog, onProgress } = {}) {
	const { analyzeLipSync, readWav, lipSyncFile } = await engine();
	const audio = readWav(bytes);
	const cues = await analyzeLipSync(audio, { dialog: dialog?.trim() || undefined, onProgress });
	return lipSyncFile(cues, { duration: audio.samples.length / audio.sampleRate, dialog });
}
