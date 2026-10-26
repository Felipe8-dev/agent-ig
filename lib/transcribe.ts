import "server-only";

const ENDPOINT = "https://api.groq.com/openai/v1/audio/transcriptions";
const MODEL = "whisper-large-v3-turbo";
// Groq accepts files up to 25 MB; a voice message is a fraction of that.
const MAX_BYTES = 24 * 1024 * 1024;

// The file name carries the format Groq reads the audio by, so it follows what Instagram sent.
function extensionFor(contentType: string) {
  if (contentType.includes("mpeg") || contentType.includes("mp3")) return "mp3";
  if (contentType.includes("ogg")) return "ogg";
  if (contentType.includes("wav")) return "wav";
  if (contentType.includes("webm")) return "webm";
  if (contentType.includes("flac")) return "flac";
  if (contentType.includes("mp4")) return "mp4";
  return "m4a";
}

async function download(url: string, accessToken: string) {
  // Instagram's media links are usually public; if one is refused, ask again as the connected account.
  let res = await fetch(url);
  if (!res.ok) res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`audio download failed: ${res.status}`);
  const declared = Number(res.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) return null;
  const bytes = await res.arrayBuffer();
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) return null;
  return { bytes, type: res.headers.get("content-type") ?? "audio/mp4" };
}

// Turns a customer's voice message into text, so the bot can answer it like any other message.
// The language is detected from the audio. Returns null when there is nothing usable to read.
export async function transcribeAudio(
  audioUrl: string,
  { accessToken, apiKey }: { accessToken: string; apiKey?: string | null },
): Promise<string | null> {
  const key = apiKey || process.env.GROQ_API_KEY;
  if (!key) throw new Error("no key available to transcribe audio");

  const audio = await download(audioUrl, accessToken);
  if (!audio) return null;

  const form = new FormData();
  form.set("file", new Blob([audio.bytes], { type: audio.type }), `audio.${extensionFor(audio.type)}`);
  form.set("model", MODEL);
  form.set("response_format", "json");
  form.set("temperature", "0");

  const res = await fetch(ENDPOINT, { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form });
  if (!res.ok) throw new Error(`transcription failed: ${res.status} ${await res.text()}`);
  const { text } = (await res.json()) as { text?: string };
  const clean = text?.trim();
  return clean ? clean : null;
}
