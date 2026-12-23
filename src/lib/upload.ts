import { fail, ok, type Result } from './result';
import { browserClient } from './supabase/browser';

const MB = 1024 * 1024;
export const MAX_MB: Record<MediaKind, number> = { image: 15, cursor: 15, video: 10, audio: 20, font: 3 };
const MAX_SIDE = 2000;
const EXT: Record<string, string> = {
  'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/avif': 'avif', 'video/mp4': 'mp4', 'video/webm': 'webm',
  'font/woff2': 'woff2', 'font/woff': 'woff', 'font/ttf': 'ttf', 'font/otf': 'otf',
  'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg', 'audio/wav': 'wav',
};
// Browsers disagree on these names.
const ALIAS: Record<string, string> = { 'audio/x-m4a': 'audio/mp4', 'audio/m4a': 'audio/mp4', 'audio/mp3': 'audio/mpeg', 'audio/x-wav': 'audio/wav', 'audio/wave': 'audio/wav' };

const images = 'image/png,image/jpeg,image/webp,image/gif,image/avif';
export const ACCEPT = { image: images, cursor: images, video: 'video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov', audio: '.mp3,.m4a,.ogg,.wav,audio/mpeg,audio/mp4,audio/ogg,audio/wav', font: '.woff2,.woff,.ttf,.otf' } as const;
export type MediaKind = keyof typeof ACCEPT;
const WRONG: Record<MediaKind, string> = {
  image: 'Use a PNG, JPG, WebP, AVIF or GIF image.', cursor: 'Use a PNG, JPG, WebP, AVIF or GIF image.',
  video: 'Use an MP4, MOV or WebM video.', audio: 'Use an MP3, M4A, OGG or WAV file.', font: 'Use a WOFF2, WOFF, TTF or OTF font.',
};

/** Shrinks and re-encodes pictures before they leave the device. This also drops location data. */
async function compress(file: File, maxSide: number): Promise<Blob> {
  if (file.type === 'image/gif' && maxSide === MAX_SIDE) return file; // would lose its animation
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // Browsers only accept PNG reliably as a cursor.
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, maxSide === MAX_SIDE ? 'image/webp' : 'image/png', 0.84));
  if (!blob) throw new Error('encode');
  return blob;
}

/** Browsers often do not know what a font file is, so look at how it starts. */
async function fontType(file: File): Promise<string> {
  const start = new TextDecoder('latin1').decode(await file.slice(0, 4).arrayBuffer());
  return { wOF2: 'font/woff2', wOFF: 'font/woff', OTTO: 'font/otf', true: 'font/ttf', '\0\u0001\0\0': 'font/ttf' }[start] ?? '';
}

/** A .mov from a phone is an MP4 under another name, so go by how the file starts. */
async function videoType(file: File): Promise<string> {
  const start = new TextDecoder('latin1').decode(await file.slice(0, 8).arrayBuffer());
  return start.startsWith('\u001aE\u00df\u00a3') ? 'video/webm' : start.endsWith('ftyp') ? 'video/mp4' : '';
}

/** Phones like to record HEVC, which many browsers show as nothing at all. The name of the format follows "stsd". */
async function isHevc(file: File): Promise<boolean> {
  return /stsd[^]{12}(hvc1|hev1|dvh1|dvhe)/.test(new TextDecoder('latin1').decode(await file.arrayBuffer()));
}

/** Whether this browser finds a picture in it. */
function plays(file: File): Promise<boolean> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  return new Promise<boolean>((done) => {
    const timer = setTimeout(() => done(false), 10_000);
    video.onloadeddata = () => { clearTimeout(timer); done(video.videoWidth > 0); };
    video.onerror = () => { clearTimeout(timer); done(false); };
    video.muted = true;
    video.preload = 'auto';
    video.src = url;
  }).finally(() => { video.removeAttribute('src'); URL.revokeObjectURL(url); });
}

export async function uploadMedia(file: File, profileId: string, kind: MediaKind): Promise<Result<string>> {
  const type = kind === 'font' ? await fontType(file) : kind === 'video' ? await videoType(file) : (ALIAS[file.type] ?? file.type);
  const family = kind === 'cursor' ? 'image' : kind;
  if (!(type in EXT) || !type.startsWith(`${family}/`)) return fail(WRONG[kind]);
  if (kind === 'video') {
    if (file.size > MAX_MB.video * MB) return fail(`That video is over ${MAX_MB.video} MB. Cut it to a few seconds, or save it in 720p.`);
    if (await isHevc(file)) return fail('That video is in HEVC, which many browsers cannot show. Save it as H.264 and try again. On an iPhone, pick Most Compatible under Settings, Camera, Formats before you record.');
    if (!(await plays(file))) return fail('That video could not be played. Try saving it again as an MP4.');
  }
  // Storage goes by the type the file itself carries, so give it the one found above.
  let body: Blob = file.type === type ? file : new Blob([file], { type });
  if (family === 'image') {
    try {
      body = await compress(file, kind === 'cursor' ? 48 : MAX_SIDE);
    } catch {
      return fail('That image could not be read. Try saving it again as a PNG or JPG.');
    }
  }
  if (kind === 'font') {
    try {
      await new FontFace('check', await file.arrayBuffer()).load();
    } catch {
      return fail('That font file is damaged, or not a font.');
    }
  }
  if (body.size > MAX_MB[kind] * MB) return fail(`That file is over ${MAX_MB[kind]} MB. Use a smaller one.`);
  const contentType = family === 'image' ? body.type : type;

  const storage = browserClient().storage.from('media');
  const path = `${profileId}/${crypto.randomUUID()}.${EXT[contentType]}`;
  try {
    const { error } = await storage.upload(path, body, { contentType, cacheControl: '31536000' });
    if (error) {
      console.error('[upload]', error.message);
      return fail(/security policy/i.test(error.message) ? 'Upload refused. You may have reached your limit of 120 files, or need to log in again.' : 'The upload failed. Try again in a moment.');
    }
  } catch {
    return fail('Could not reach the server. Check your connection and try again.');
  }
  return ok(storage.getPublicUrl(path).data.publicUrl);
}
