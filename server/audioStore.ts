import fs from 'node:fs';
import path from 'node:path';
import type { AmbienceChannelId, AudioManifest, AudioRecordingMeta } from '../src/types/game.ts';

const AUDIO_ROOT = path.resolve('.data', 'audio');
const VOICES_DIR = path.join(AUDIO_ROOT, 'voices');
const AMBIENCE_DIR = path.join(AUDIO_ROOT, 'ambience');
const MANIFEST_PATH = path.join(AUDIO_ROOT, 'manifest.json');

const PUBLIC_AUDIO_ROOT = path.resolve('public', 'audio');
const PUBLIC_VOICES_DIR = path.join(PUBLIC_AUDIO_ROOT, 'voices');
const PUBLIC_AMBIENCE_DIR = path.join(PUBLIC_AUDIO_ROOT, 'ambience');

export const VALID_AMBIENCE_CHANNELS: ReadonlySet<AmbienceChannelId> = new Set([
  'tunis_streets',
  'medina_markets',
  'tunisian_cafe',
  'city_traffic',
  'sea_waves',
  'desert_wind',
  'port_harbor',
  'train_station',
]);

const MIME_TO_EXT: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/opus': 'ogg',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/wave': 'wav',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/flac': 'flac',
};

const EXT_TO_MIME: Record<string, string> = {
  '.webm': 'audio/webm',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.flac': 'audio/flac',
};

export type AudioKind = 'voice' | 'ambience';

interface PersistedManifest {
  voices: Record<string, AudioRecordingMeta & { fileName: string }>;
  ambience: Record<string, AudioRecordingMeta & { fileName: string }>;
}

function ensureDirs(): void {
  fs.mkdirSync(VOICES_DIR, { recursive: true });
  fs.mkdirSync(AMBIENCE_DIR, { recursive: true });
}

export const EXTRA_VOICE_SLOTS: ReadonlySet<string> = new Set([
  'welcome_host',
  'char_police',
  'char_merchant',
  'char_cafe',
  'char_desert',
  'char_warden',
  'char_robot',
]);

export function isValidSlotId(kind: AudioKind, slotId: string): boolean {
  if (kind === 'voice') {
    return /^square_(?:[0-3][0-9])$/.test(slotId) || EXTRA_VOICE_SLOTS.has(slotId);
  }
  return VALID_AMBIENCE_CHANNELS.has(slotId as AmbienceChannelId);
}

export function normalizeMimeType(rawContentType: string | undefined): { mimeType: string; ext: string } | null {
  if (!rawContentType) return null;
  const base = rawContentType.split(';')[0]?.trim().toLowerCase() || '';
  const ext = MIME_TO_EXT[base];
  if (!ext) return null;
  return { mimeType: base === 'audio/mp3' ? 'audio/mpeg' : base, ext };
}

function resolveConfinedPath(baseDir: string, fileName: string): string | null {
  const safeBase = path.basename(fileName);
  if (!safeBase || safeBase !== fileName) return null;
  const resolved = path.resolve(baseDir, safeBase);
  if (!resolved.startsWith(baseDir + path.sep)) return null;
  return resolved;
}

export class AuthenticAudioStore {
  private manifest: PersistedManifest = { voices: {}, ambience: {} };

  constructor() {
    ensureDirs();
    this.loadManifest();
  }

  private loadManifest(): void {
    try {
      if (fs.existsSync(MANIFEST_PATH)) {
        const raw = fs.readFileSync(MANIFEST_PATH, 'utf8');
        const parsed = JSON.parse(raw) as Partial<PersistedManifest>;
        this.manifest = {
          voices: parsed.voices && typeof parsed.voices === 'object' ? parsed.voices : {},
          ambience: parsed.ambience && typeof parsed.ambience === 'object' ? parsed.ambience : {},
        };
      }
    } catch {
      this.manifest = { voices: {}, ambience: {} };
    }
  }

  private saveManifest(): void {
    ensureDirs();
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(this.manifest, null, 2), 'utf8');
  }

  private scanBundled(kind: AudioKind): Record<string, AudioRecordingMeta> {
    const dir = kind === 'voice' ? PUBLIC_VOICES_DIR : PUBLIC_AMBIENCE_DIR;
    const out: Record<string, AudioRecordingMeta> = {};
    if (!fs.existsSync(dir)) return out;
    try {
      const files = fs.readdirSync(dir);
      for (const f of files) {
        const ext = path.extname(f).toLowerCase();
        const mimeType = EXT_TO_MIME[ext];
        if (!mimeType) continue;
        const slotId = path.basename(f, ext);
        if (!isValidSlotId(kind, slotId)) continue;
        const full = resolveConfinedPath(dir, f);
        if (!full) continue;
        const stat = fs.statSync(full);
        if (!stat.isFile() || stat.size < 64) continue;
        out[slotId] = {
          id: slotId,
          kind,
          url: `/audio/${kind === 'voice' ? 'voices' : 'ambience'}/${encodeURIComponent(f)}`,
          mimeType,
          sizeBytes: stat.size,
          updatedAt: Math.round(stat.mtimeMs),
          source: 'bundled',
        };
      }
    } catch {
      // ignore missing public/audio directories
    }
    return out;
  }

  public getManifest(): AudioManifest {
    const voices: Record<string, AudioRecordingMeta> = this.scanBundled('voice');
    const ambience: Record<string, AudioRecordingMeta> = this.scanBundled('ambience');

    for (const [slotId, entry] of Object.entries(this.manifest.voices)) {
      if (!isValidSlotId('voice', slotId)) continue;
      const full = resolveConfinedPath(VOICES_DIR, entry.fileName);
      if (full && fs.existsSync(full)) {
        const { fileName: _unused, ...meta } = entry;
        voices[slotId] = meta;
      }
    }

    for (const [slotId, entry] of Object.entries(this.manifest.ambience)) {
      if (!isValidSlotId('ambience', slotId)) continue;
      const full = resolveConfinedPath(AMBIENCE_DIR, entry.fileName);
      if (full && fs.existsSync(full)) {
        const { fileName: _unused, ...meta } = entry;
        ambience[slotId] = meta;
      }
    }

    return { voices, ambience };
  }

  public saveRecording(params: {
    kind: AudioKind;
    slotId: string;
    buffer: Buffer;
    mimeType: string;
    ext: string;
    actorName?: string;
    durationMs?: number;
  }): AudioRecordingMeta | null {
    const { kind, slotId, buffer, mimeType, ext, actorName, durationMs } = params;
    if (!isValidSlotId(kind, slotId)) return null;
    if (!Buffer.isBuffer(buffer) || buffer.byteLength < 64 || buffer.byteLength > 12 * 1024 * 1024) {
      return null;
    }

    ensureDirs();
    const baseDir = kind === 'voice' ? VOICES_DIR : AMBIENCE_DIR;
    const bucket = kind === 'voice' ? this.manifest.voices : this.manifest.ambience;

    // Remove previous file for this slot if extension changed
    const prev = bucket[slotId];
    if (prev?.fileName) {
      const oldPath = resolveConfinedPath(baseDir, prev.fileName);
      if (oldPath && fs.existsSync(oldPath)) {
        try {
          fs.unlinkSync(oldPath);
        } catch {
          // ignore
        }
      }
    }

    const fileName = `${slotId}.${ext}`;
    const targetPath = resolveConfinedPath(baseDir, fileName);
    if (!targetPath) return null;

    fs.writeFileSync(targetPath, buffer);
    const updatedAt = Date.now();
    const cleanActor = actorName ? actorName.trim().slice(0, 60) : undefined;
    const cleanDuration =
      typeof durationMs === 'number' && Number.isFinite(durationMs) && durationMs > 0
        ? Math.round(durationMs)
        : undefined;

    const meta: AudioRecordingMeta = {
      id: slotId,
      kind,
      url: `/api/audio/file/${kind}/${slotId}?v=${updatedAt}`,
      mimeType,
      sizeBytes: buffer.byteLength,
      ...(cleanActor ? { actorName: cleanActor } : {}),
      ...(cleanDuration ? { durationMs: cleanDuration } : {}),
      updatedAt,
      source: 'uploaded',
    };

    bucket[slotId] = { ...meta, fileName };
    this.saveManifest();
    return meta;
  }

  public getRecordingFile(kind: AudioKind, slotId: string): { filePath: string; mimeType: string } | null {
    if (!isValidSlotId(kind, slotId)) return null;
    const bucket = kind === 'voice' ? this.manifest.voices : this.manifest.ambience;
    const baseDir = kind === 'voice' ? VOICES_DIR : AMBIENCE_DIR;
    const entry = bucket[slotId];
    if (!entry?.fileName) return null;
    const filePath = resolveConfinedPath(baseDir, entry.fileName);
    if (!filePath || !fs.existsSync(filePath)) return null;
    return { filePath, mimeType: entry.mimeType };
  }

  public deleteRecording(kind: AudioKind, slotId: string): boolean {
    if (!isValidSlotId(kind, slotId)) return false;
    const bucket = kind === 'voice' ? this.manifest.voices : this.manifest.ambience;
    const baseDir = kind === 'voice' ? VOICES_DIR : AMBIENCE_DIR;
    const entry = bucket[slotId];
    if (!entry) return false;
    const filePath = resolveConfinedPath(baseDir, entry.fileName);
    if (filePath && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // ignore
      }
    }
    delete bucket[slotId];
    this.saveManifest();
    return true;
  }
}
