import path from 'node:path';
import { constants } from 'node:fs';
import { copyFile, link, lstat, mkdir, mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import { sha256File } from './zip';
import { checkedCarrierFilename } from '../core/carrierFilename';

export type CarrierDestinationState = 'absent' | 'identical' | 'different';

/** Host-owned filesystem fact only: enumerate names currently present in the
 * selected destination. Core remains the owner of what any collision name means.
 */
export async function existingCarrierFilenames(folder: string): Promise<string[]> {
  const targetFolder = path.resolve(String(folder || '').trim());
  try { return await readdir(targetFolder); }
  catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return [];
    throw error;
  }
}

/** Compare one already-manufactured qualified carrier with an exact destination
 * filename without mutating either side. Unsafe destination objects fail closed.
 */
export async function inspectCarrierDestination(source: string, folder: string, filename: string): Promise<CarrierDestinationState> {
  const name = checkedCarrierFilename(filename);
  const destination = path.resolve(folder, name);
  let info;
  try { info = await lstat(destination); }
  catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return 'absent';
    throw error;
  }
  if (!info.isFile() || info.isSymbolicLink()) throw new Error('tiinex.package-builder.output-exists-different');
  return info.size === (await stat(source)).size && await sha256File(destination) === await sha256File(source) ? 'identical' : 'different';
}

/** Complete the file in destination-local staging, then link it into place.
 * No overwrite, no partially copied final filename, no silent fallback to clobber.
 * Filesystems without hard links fail closed; Windows/VS Code acceptance is separate.
 */
export async function publishCarrierFile(source: string, folder: string, filename: string): Promise<string> {
  const name = checkedCarrierFilename(filename);
  const destination = path.resolve(folder, name);
  await mkdir(path.dirname(destination), { recursive: true });
  const stage = await mkdtemp(path.join(path.dirname(destination), '.tiinex-publish-'));
  const candidate = path.join(stage, 'candidate.zip');
  try {
    await copyFile(source, candidate, constants.COPYFILE_EXCL);
    try { await link(candidate, destination); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
        throw new Error(`tiinex.package-builder.output-publish-failed:${(error as NodeJS.ErrnoException).code || 'unknown'}`);
      }
      const info = await lstat(destination);
      if (!info.isFile() || info.isSymbolicLink()) throw new Error('tiinex.package-builder.output-exists-different');
      if (info.size !== (await stat(candidate)).size || await sha256File(destination) !== await sha256File(candidate)) throw new Error('tiinex.package-builder.output-exists-different');
    }
    return destination;
  } finally { await rm(stage, { recursive: true, force: true }); }
}
