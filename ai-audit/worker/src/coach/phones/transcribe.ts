import type { Audio } from './types';

const MODEL = '@cf/openai/whisper-large-v3-turbo';
/** Compressed audio (MP3 and the like) is sent in slices of this size; decoders pick up again at the next frame. */
const SLICE_BYTES = 1024 * 1024;
/** Uncompressed WAV is cut into pieces of at most this many seconds and bytes, each with its own header. */
const WAV_SECONDS = 60;
const WAV_MAX_BYTES = 2 * 1024 * 1024;
/** About an hour of audio. Longer recordings are cut off here. */
const MAX_PIECES = 60;
const MAX_TRANSCRIPT_CHARS = 120000;

const toBase64 = (bytes: Uint8Array): string => {
	let binary = '';
	for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
	return btoa(binary);
};

const tag = (view: DataView, at: number): string => String.fromCharCode(view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2), view.getUint8(at + 3));

interface WavLayout {
	/** Bytes before the samples: the RIFF header, the fmt chunk and any others, and the data chunk's own header. */
	header: Uint8Array;
	data: Uint8Array;
	byteRate: number;
	blockAlign: number;
}

/** The parts of a RIFF WAV file, or null when the bytes are not one. */
function wavLayout(bytes: ArrayBuffer): WavLayout | null {
	const view = new DataView(bytes);
	if (bytes.byteLength < 44 || tag(view, 0) !== 'RIFF' || tag(view, 8) !== 'WAVE') return null;
	let at = 12;
	let byteRate = 0;
	let blockAlign = 0;
	while (at + 8 <= bytes.byteLength) {
		const id = tag(view, at);
		const size = view.getUint32(at + 4, true);
		if (id === 'fmt ') {
			byteRate = view.getUint32(at + 16, true);
			blockAlign = view.getUint16(at + 20, true);
		}
		if (id === 'data') {
			const start = at + 8;
			const end = Math.min(bytes.byteLength, start + size);
			return byteRate > 0 && blockAlign > 0 ? { header: new Uint8Array(bytes, 0, start), data: new Uint8Array(bytes, start, end - start), byteRate, blockAlign } : null;
		}
		at += 8 + size + (size % 2);
	}
	return null;
}

/** A WAV recording cut into whole-sample pieces, each a playable WAV file with its sizes rewritten. */
function wavPieces(layout: WavLayout): Uint8Array[] {
	const bytes = Math.min(layout.byteRate * WAV_SECONDS, WAV_MAX_BYTES);
	const step = Math.max(layout.blockAlign, Math.floor(bytes / layout.blockAlign) * layout.blockAlign);
	const pieces: Uint8Array[] = [];
	for (let at = 0; at < layout.data.length && pieces.length < MAX_PIECES; at += step) {
		const samples = layout.data.subarray(at, Math.min(layout.data.length, at + step));
		const piece = new Uint8Array(layout.header.length + samples.length);
		piece.set(layout.header, 0);
		piece.set(samples, layout.header.length);
		const view = new DataView(piece.buffer);
		view.setUint32(4, piece.length - 8, true);
		view.setUint32(layout.header.length - 4, samples.length, true);
		pieces.push(piece);
	}
	return pieces;
}

function slices(bytes: ArrayBuffer): Uint8Array[] {
	const all = new Uint8Array(bytes);
	const pieces: Uint8Array[] = [];
	for (let at = 0; at < all.length && pieces.length < MAX_PIECES; at += SLICE_BYTES) pieces.push(all.subarray(at, at + SLICE_BYTES));
	return pieces;
}

/**
 * Turns a call recording into text with Workers AI Whisper. Phone systems other than HighLevel hand over audio, not a
 * transcript, and Whisper does not say who is speaking, so the text comes without speaker labels.
 */
export async function transcribe(ai: Ai, audio: Audio): Promise<string> {
	const wav = wavLayout(audio.bytes);
	const pieces = wav ? wavPieces(wav) : slices(audio.bytes);
	const parts: string[] = [];
	for (const piece of pieces) {
		const result = await ai.run(MODEL, { audio: toBase64(piece), task: 'transcribe', language: 'en', vad_filter: true });
		const text = result.text.trim();
		if (text) parts.push(text);
	}
	return parts.join('\n').slice(0, MAX_TRANSCRIPT_CHARS);
}

/** The transcript as the scorer reads it, with a line saying the speakers are not labeled. */
export const unlabeledTranscript = (text: string): string =>
	text ? `(Recording transcribed without speaker labels. Tell the dealership's staff member from the customer by what each says.)\n${text}` : '';
