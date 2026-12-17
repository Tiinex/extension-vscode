import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, lstat, mkdir, mkdtemp, open, rm, stat, statfs, type FileHandle } from 'node:fs/promises';
import { constants as bufferConstants } from 'node:buffer';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import * as zlib from 'node:zlib';
import { safeRelativePath, safeTarget } from '../core/paths';

// Archive sizes are not validity rules. Disk-backed operations read fixed-size
// chunks; only explicitly requested in-memory material is subject to the host's
// Buffer representation limit. The current Tiinex carrier format is classic ZIP.
const CHUNK_BYTES = 256 * 1024;
const EOCD_SIG = 0x06054b50;
const CENTRAL_SIG = 0x02014b50;
const LOCAL_SIG = 0x04034b50;

export interface ZipEntryInfo { path: string; bytes: number; directory: boolean; mtimeMs: number }
export interface ZipTextEntry extends ZipEntryInfo { data: Buffer }
interface CentralEntry extends ZipEntryInfo {
  compressedBytes: number; compression: number; crc32: number; flags: number;
  localOffset: number; externalAttributes: number; rawName: string; exactPaths?: boolean;
}
interface ByteSource { size: number; read(offset: number, bytes: number): Promise<Buffer> }
export interface ZipReader {
  entries: readonly ZipEntryInfo[];
  read(entryName: string): Promise<Buffer>;
  identity(entryName: string): Promise<{ bytes: number; sha256: string }>;
  write(entryName: string, destination: string): Promise<{ bytes: number; sha256: string }>;
  extract(outputDir: string): Promise<ZipEntryInfo[]>;
}

export async function withZipFile<T>(filename: string, work: (archive: ZipReader) => Promise<T>, options: { exactPaths?: boolean } = {}): Promise<T> {
  const handle = await open(filename, 'r');
  try {
    const info = await handle.stat();
    if (!info.isFile()) throw new Error('tiinex.zip.source-not-file');
    return await work(await zipReader(fileSource(handle, info.size), options.exactPaths === true));
  } finally { await handle.close(); }
}

export async function sha256File(filename: string): Promise<string> {
  const digest = createHash('sha256');
  for await (const chunk of createReadStream(filename)) digest.update(chunk);
  return digest.digest('hex');
}

/** An operation-local, disk-backed snapshot, never a new carrier or a mutation
 * of the source. Its digest is of the actual copied bytes. */
export async function withZipSnapshot<T>(filename: string, work: (snapshot: string, digest: string) => Promise<T>): Promise<T> {
  const scratch = await mkdtemp(path.join(os.tmpdir(), 'tiinex-zip-snapshot-'));
  const snapshot = path.join(scratch, 'carrier.zip');
  try {
    const before = await stat(filename);
    if (!before.isFile()) throw new Error('tiinex.zip.source-not-file');
    await copyFile(filename, snapshot);
    const after = await stat(filename);
    if (!after.isFile() || after.size !== before.size || after.mtimeMs !== before.mtimeMs || after.ctimeMs !== before.ctimeMs || (await stat(snapshot)).size !== before.size) throw new Error('tiinex.zip.source-changed');
    const digest = await sha256File(snapshot);
    return await work(snapshot, digest);
  } finally { await rm(scratch, { recursive: true, force: true }); }
}

/** Materialize one nested archive to private scratch and release it even on failure. */
export async function withZipEntryFile<T>(archive: ZipReader, name: string, work: (filename: string, identity: { bytes: number; sha256: string }) => Promise<T>): Promise<T> {
  const scratch = await mkdtemp(path.join(os.tmpdir(), 'tiinex-zip-member-'));
  const filename = path.join(scratch, 'member.zip');
  try { return await work(filename, await archive.write(name, filename)); }
  finally { await rm(scratch, { recursive: true, force: true }); }
}

export async function readExactZipEntryFromFile(zipPath: string, entryName: string): Promise<Buffer> {
  return withZipFile(zipPath, archive => archive.read(entryName));
}
export async function readExactZipEntryFromBuffer(buffer: Buffer, entryName: string): Promise<Buffer> {
  return (await zipReader(bufferSource(buffer))).read(entryName);
}
export async function inspectZipBuffer(buffer: Buffer): Promise<ZipEntryInfo[]> {
  return [...(await zipReader(bufferSource(buffer))).entries];
}
export async function inspectZipFile(filename: string): Promise<ZipEntryInfo[]> {
  return withZipFile(filename, async archive => [...archive.entries]);
}
export async function readZipEntriesFromBuffer(buffer: Buffer, predicate: (entry: ZipEntryInfo) => boolean = () => true): Promise<ZipTextEntry[]> {
  const archive = await zipReader(bufferSource(buffer));
  const out: ZipTextEntry[] = [];
  for (const info of archive.entries) if (!info.directory && predicate(info)) out.push({ ...info, data: await archive.read(info.path) });
  return out;
}
export async function extractZipBuffer(buffer: Buffer, outputDir: string): Promise<ZipEntryInfo[]> {
  return (await zipReader(bufferSource(buffer))).extract(outputDir);
}
export async function extractZipFile(filename: string, outputDir: string): Promise<ZipEntryInfo[]> {
  return withZipFile(filename, archive => archive.extract(outputDir));
}
export function sha256Hex(data: Buffer): string { return createHash('sha256').update(data).digest('hex'); }

function fileSource(handle: FileHandle, size: number): ByteSource {
  return { size, async read(offset, bytes) {
    requireRange(size, offset, bytes);
    const data = Buffer.allocUnsafe(bytes);
    let read = 0;
    while (read < bytes) {
      const result = await handle.read(data, read, bytes - read, offset + read);
      if (!result.bytesRead) throw new Error('tiinex.zip.source-truncated');
      read += result.bytesRead;
    }
    return data;
  } };
}
function bufferSource(buffer: Buffer): ByteSource {
  return { size: buffer.byteLength, async read(offset, bytes) { requireRange(buffer.byteLength, offset, bytes); return buffer.subarray(offset, offset + bytes); } };
}
function entryInfo({ path: entryPath, bytes, directory, mtimeMs }: CentralEntry): ZipEntryInfo { return { path: entryPath, bytes, directory, mtimeMs }; }

async function zipReader(source: ByteSource, exactPaths = false): Promise<ZipReader> {
  const { entries, centralOffset } = await parseCentralDirectory(source, exactPaths);
  const byPath = new Map(entries.map(entry => [entry.path, entry]));
  const selected = (name: string): CentralEntry => {
    const expected = safeRelativePath(name);
    const entry = byPath.get(expected);
    if (!entry) throw new Error(`tiinex.zip.entry-missing:${expected}`);
    if (entry.directory || isSymlink(entry)) throw new Error(`tiinex.zip.entry-invalid:${expected}`);
    return entry;
  };
  async function write(entry: CentralEntry, destination: string): Promise<{ bytes: number; sha256: string }> {
    await mkdir(path.dirname(destination), { recursive: true });
    await requireAvailableDisk(path.dirname(destination), entry.bytes);
    // Never overwrite an existing file or follow a destination-file symlink.
    const target = await open(destination, 'wx');
    let success = false;
    try {
      const identity = await consumeEntry(source, entry, centralOffset, async chunk => {
        let written = 0;
        while (written < chunk.length) {
          const result = await target.write(chunk, written, chunk.length - written, null);
          if (!result.bytesWritten) throw new Error('tiinex.zip.resource-write-incomplete');
          written += result.bytesWritten;
        }
      });
      success = true;
      return identity;
    } finally {
      try { await target.close(); } finally { if (!success) await rm(destination, { force: true }); }
    }
  }
  return {
    entries: entries.map(entryInfo),
    async read(name) {
      const entry = selected(name);
      if (entry.bytes > bufferConstants.MAX_LENGTH) throw new Error(`tiinex.zip.buffer-representation-unavailable:${entry.path}`);
      // Do not allocate an entry's untrusted declared size up front. The actual
      // inflated data must agree with the central size and CRC before return.
      const chunks: Buffer[] = [];
      const identity = await consumeEntry(source, entry, centralOffset, async chunk => { chunks.push(Buffer.from(chunk)); });
      return Buffer.concat(chunks, identity.bytes);
    },
    async identity(name) { return consumeEntry(source, selected(name), centralOffset, async () => {}); },
    async write(name, destination) { return write(selected(name), destination); },
    async extract(outputDir) {
      // All callers extract to private, operation-local directories. Validate
      // the complete path inventory before any writes; existing files are not
      // replaced. Callers discard scratch on a failed member or resource error.
      for (const entry of entries) if (isSymlink(entry)) throw new Error(`tiinex.zip.symlink-unsupported:${entry.rawName}`);
      await mkdir(outputDir, { recursive: true });
      const rootInfo = await lstat(outputDir);
      if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) throw new Error('tiinex.zip.output-root-not-directory');
      await requireAvailableDisk(outputDir, entries.reduce((sum, entry) => sum + (entry.directory ? 0 : entry.bytes), 0));
      for (const entry of entries) {
        const target = safeTarget(outputDir, entry.path);
        // Never follow an existing symlink/junction inside the extraction root.
        await ensureLocalDirectories(outputDir, entry.directory ? entry.path : entry.path.split('/').slice(0, -1).join('/'));
        if (!entry.directory) await write(entry, target);
      }
      return entries.map(entryInfo);
    }
  };
}

async function parseCentralDirectory(source: ByteSource, exactPaths = false): Promise<{ entries: CentralEntry[]; centralOffset: number }> {
  const tailOffset = Math.max(0, source.size - 22 - 0xffff);
  const tail = await source.read(tailOffset, source.size - tailOffset);
  const end = findEocd(tail);
  const disk = tail.readUInt16LE(end + 4), centralDisk = tail.readUInt16LE(end + 6);
  const diskEntries = tail.readUInt16LE(end + 8), count = tail.readUInt16LE(end + 10);
  const centralBytes = tail.readUInt32LE(end + 12), centralOffset = tail.readUInt32LE(end + 16);
  if (disk !== 0 || centralDisk !== 0 || diskEntries !== count) throw new Error('tiinex.zip.multidisk-unsupported');
  if (count === 0xffff || centralBytes === 0xffffffff || centralOffset === 0xffffffff) throw new Error('tiinex.zip.zip64-unsupported');
  const centralEnd = centralOffset + centralBytes;
  if (centralEnd > tailOffset + end || count > Math.floor(centralBytes / 46)) throw new Error('tiinex.zip.central-directory-invalid');
  const entries: CentralEntry[] = [], seen = new Set<string>();
  const hostPaths = new Map<string, string>();
  let cursor = centralOffset;
  for (let index = 0; index < count; index += 1) {
    requireRange(centralEnd, cursor, 46);
    const header = await source.read(cursor, 46);
    if (header.readUInt32LE(0) !== CENTRAL_SIG) throw new Error('tiinex.zip.central-entry-invalid');
    const flags = header.readUInt16LE(8), compression = header.readUInt16LE(10);
    const mtimeMs = dosDateTimeToEpochMs(header.readUInt16LE(14), header.readUInt16LE(12));
    const crc32 = header.readUInt32LE(16), compressedBytes = header.readUInt32LE(20), bytes = header.readUInt32LE(24);
    const nameBytes = header.readUInt16LE(28), extraBytes = header.readUInt16LE(30), commentBytes = header.readUInt16LE(32);
    if (header.readUInt16LE(34) !== 0) throw new Error('tiinex.zip.multidisk-unsupported');
    const externalAttributes = header.readUInt32LE(38), localOffset = header.readUInt32LE(42);
    if ([compressedBytes, bytes, localOffset].includes(0xffffffff)) throw new Error('tiinex.zip.zip64-unsupported');
    requireRange(centralEnd, cursor + 46, nameBytes + extraBytes + commentBytes);
    const nameData = await source.read(cursor + 46, nameBytes);
    const originalName = exactPaths ? new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(nameData) : nameData.toString('utf8');
    const rawName = originalName.replace(/\\/g, '/');
    if (!rawName) throw new Error('tiinex.zip.empty-entry-name');
    const directory = rawName.endsWith('/'), trimmed = rawName.replace(/\/+$/, '');
    if (!trimmed && directory) throw new Error('tiinex.zip.root-entry-unsupported');
    const entryPath = safeRelativePath(trimmed || rawName);
    if (exactPaths && originalName !== entryPath + (directory ? '/' : '')) throw new Error(`tiinex.zip.path-not-exact:${originalName}`);
    if (process.platform === 'win32') {
      const parts = entryPath.split('/');
      for (let i=0;i<parts.length;i++) {
        if (/[<>:"|?*\x00-\x1f]|[. ]$/.test(parts[i]) || /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(parts[i])) throw new Error(`tiinex.zip.windows-path-unsafe:${entryPath}`);
        const prefix = parts.slice(0,i+1).join('/');
        const folded = prefix.toLowerCase();
        if (hostPaths.has(folded) && hostPaths.get(folded) !== prefix) throw new Error(`tiinex.zip.windows-path-alias:${entryPath}`);
        hostPaths.set(folded, prefix);
      }
    }
    if (seen.has(entryPath)) throw new Error(`tiinex.zip.duplicate-path:${entryPath}`);
    seen.add(entryPath);
    if (directory && (bytes !== 0 || crc32 !== 0)) throw new Error(`tiinex.zip.directory-content-invalid:${entryPath}`);
    if ((flags & 1) !== 0) throw new Error(`tiinex.zip.encryption-unsupported:${entryPath}`);
    if (![0, 8].includes(compression)) throw new Error(`tiinex.zip.compression-unsupported:${entryPath}:${compression}`);
    requireRange(centralOffset, localOffset, 30);
    entries.push({ path: entryPath, bytes, directory, mtimeMs, compressedBytes, compression, crc32, flags, localOffset, externalAttributes, rawName, exactPaths });
    cursor += 46 + nameBytes + extraBytes + commentBytes;
  }
  if (cursor !== centralEnd) throw new Error('tiinex.zip.central-directory-size-mismatch');
  // Detect file-as-parent collisions before extraction (independent of order).
  const files = new Set(entries.filter(entry => !entry.directory).map(entry => entry.path));
  for (const entry of entries) {
    const parts = entry.path.split('/');
    for (let i=1;i<parts.length;i++) if (files.has(parts.slice(0,i).join('/'))) throw new Error(`tiinex.zip.path-collision:${entry.path}`);
  }
  return { entries, centralOffset };
}

async function consumeEntry(source: ByteSource, entry: CentralEntry, centralOffset: number, sink: (chunk: Buffer) => Promise<void>): Promise<{ bytes: number; sha256: string }> {
  const header = await source.read(entry.localOffset, 30);
  if (header.readUInt32LE(0) !== LOCAL_SIG) throw new Error(`tiinex.zip.local-entry-invalid:${entry.path}`);
  const nameBytes = header.readUInt16LE(26), extraBytes = header.readUInt16LE(28);
  const dataOffset = entry.localOffset + 30 + nameBytes + extraBytes;
  requireRange(centralOffset, dataOffset, entry.compressedBytes);
  const localNameData = await source.read(entry.localOffset + 30, nameBytes);
  const localName = entry.exactPaths ? new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(localNameData) : localNameData.toString('utf8').replace(/\\/g, '/');
  if (localName !== entry.rawName || header.readUInt16LE(6) !== entry.flags || header.readUInt16LE(8) !== entry.compression) throw new Error(`tiinex.zip.local-entry-mismatch:${entry.path}`);
  if (!(entry.flags & 8) && (header.readUInt32LE(14) !== entry.crc32 || header.readUInt32LE(18) !== entry.compressedBytes || header.readUInt32LE(22) !== entry.bytes)) throw new Error(`tiinex.zip.local-size-or-crc-mismatch:${entry.path}`);
  if (entry.compression === 0 && entry.compressedBytes !== entry.bytes) throw new Error(`tiinex.zip.entry-size-mismatch:${entry.path}`);
  async function* compressed() {
    for (let offset=0;offset<entry.compressedBytes;offset+=CHUNK_BYTES) yield await source.read(dataOffset+offset, Math.min(CHUNK_BYTES, entry.compressedBytes-offset));
  }
  const input = Readable.from(compressed());
  const inflater = entry.compression === 8 ? zlib.createInflateRaw() : undefined;
  if (inflater) input.on('error', error => inflater.destroy(error));
  const stream = inflater ? input.pipe(inflater) : input;
  const digest = createHash('sha256');
  let bytes = 0, crc = 0;
  try {
    for await (const value of stream) {
      const chunk = Buffer.isBuffer(value) ? value : Buffer.from(value);
      bytes += chunk.length;
      // Stop an inflater immediately when it exceeds its own declared size;
      // no arbitrary per-member or aggregate size ceiling is imposed.
      if (bytes > entry.bytes) throw new Error(`tiinex.zip.entry-size-mismatch:${entry.path}`);
      crc = updateCrc32(chunk, crc);
      digest.update(chunk);
      await sink(chunk);
    }
    if (bytes !== entry.bytes || (inflater && inflater.bytesWritten !== entry.compressedBytes)) throw new Error(`tiinex.zip.entry-size-mismatch:${entry.path}`);
    if (crc !== entry.crc32) throw new Error(`tiinex.zip.entry-crc-mismatch:${entry.path}`);
    return { bytes, sha256: digest.digest('hex') };
  } finally { input.destroy(); inflater?.destroy(); }
}

async function requireAvailableDisk(directory: string, bytes: number): Promise<void> {
  // This is a resource observation, not a ZIP validity ceiling. Quotas, concurrent
  // writers and filesystems can still change; actual I/O failures remain errors.
  try {
    const info = await statfs(directory, { bigint: true });
    if (BigInt(bytes) > info.bavail * info.bsize) throw new Error('tiinex.zip.resource-disk-insufficient');
  } catch (error) {
    if (!['ENOSYS', 'ENOTSUP', 'EOPNOTSUPP'].includes((error as NodeJS.ErrnoException).code || '')) throw error;
  }
}
async function ensureLocalDirectories(root: string, relative: string): Promise<void> {
  let current = root;
  for (const segment of relative.split('/').filter(Boolean)) {
    current = path.join(current, segment);
    try { await mkdir(current); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
    const info = await lstat(current);
    if (!info.isDirectory() || info.isSymbolicLink()) throw new Error(`tiinex.zip.output-directory-unsafe:${relative}`);
  }
}

function findEocd(buffer: Buffer): number {
  if (buffer.byteLength < 22) throw new Error('tiinex.zip.too-small');
  for (let offset=buffer.byteLength-22;offset>=0;offset--) {
    if (buffer.readUInt32LE(offset) === EOCD_SIG && offset+22+buffer.readUInt16LE(offset+20) === buffer.byteLength) return offset;
  }
  throw new Error('tiinex.zip.eocd-missing');
}
function dosDateTimeToEpochMs(date: number, time: number): number {
  if (!date) return 0;
  const year=1980+((date>>>9)&0x7f), month=(date>>>5)&0x0f, day=date&0x1f;
  if (!month || !day) return 0;
  const value=new Date(year,month-1,day,(time>>>11)&0x1f,(time>>>5)&0x3f,(time&0x1f)*2).getTime();
  return Number.isFinite(value)?value:0;
}
function requireRange(size: number, offset: number, bytes: number): void {
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(bytes) || offset<0 || bytes<0 || offset>size || bytes>size-offset) throw new Error('tiinex.zip.bounds-invalid');
}
function isSymlink(entry: CentralEntry): boolean { return ((entry.externalAttributes>>>16)&0o170000)===0o120000; }
const CRC_TABLE = (() => { const table=new Uint32Array(256); for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;table[n]=c>>>0;}return table; })();
function updateCrc32(data: Buffer, previous: number): number {
  if (typeof zlib.crc32 === 'function') return zlib.crc32(data, previous) >>> 0;
  let crc=(previous^0xffffffff)>>>0;
  for(let i=0;i<data.length;i++)crc=CRC_TABLE[(crc^data[i])&0xff]^(crc>>>8);
  return (crc^0xffffffff)>>>0;
}
