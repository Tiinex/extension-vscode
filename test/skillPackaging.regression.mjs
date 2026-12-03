import assert from 'node:assert/strict';
import { readFile, mkdtemp, mkdir, symlink, lstat, realpath, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { collectVscodeSkillEntries } from '../scripts/skill-packaging.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const manifest=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
const entries=await collectVscodeSkillEntries(root,manifest);
assert.ok(entries.some(([name,body])=>name==='extension/skills/tiinex-discovery/SKILL.md' && body.includes('name: tiinex-discovery')));
const unique = new Set(entries.map(([name])=>name));assert.equal(unique.size,entries.length);
const source = await readFile(path.join(root,'scripts/package-vsix.mjs'),'utf8');
assert.match(source,/files\.push\(\.\.\.await collectVscodeSkillEntries\(ROOT, packagedManifest\)\)/);
const temp=await mkdtemp(path.join(os.tmpdir(),'tiinex-vsix-skill-test-'));
try {
  const dir=path.join(temp,'skills','ti-test');await mkdir(dir,{recursive:true});
  await writeFile(path.join(dir,'SKILL.md'),'---\nname: ti-test\n---\n');
  await mkdir(path.join(dir,'references'));await writeFile(path.join(dir,'references','guide.md'),'hello');
  const local={contributes:{chatSkills:[{path:'./skills/ti-test/SKILL.md'}]}};
  assert.deepEqual((await collectVscodeSkillEntries(temp,local)).map(([name])=>name),[
    'extension/skills/ti-test/SKILL.md','extension/skills/ti-test/references/guide.md'
  ]);
  await assert.rejects(()=>collectVscodeSkillEntries(temp,{contributes:{chatSkills:[{path:'./skills/../../outside/SKILL.md'}]}}),/declaration-unsafe/);
  await assert.rejects(()=>collectVscodeSkillEntries(temp,{contributes:{chatSkills:[...local.contributes.chatSkills,...local.contributes.chatSkills]}}),/declaration-duplicate/);
  // Exercise the same lstat-based rejection on both hosts without requiring
  // Windows symlink privileges or reading an actual system file.
  const linkType=process.platform==='win32'?'junction':'dir';
  const external=path.join(temp,'outside-skill');await mkdir(external);
  const externalFile=path.join(external,'private-fixture.md');await writeFile(externalFile,'test-only external material');
  const directoryAlias=path.join(dir,'references','outside-directory');
  await symlink(external,directoryAlias,linkType);
  assert.ok((await lstat(directoryAlias)).isSymbolicLink());
  assert.equal(await realpath(directoryAlias),await realpath(external));
  await assert.rejects(()=>collectVscodeSkillEntries(temp,local),/symlink-denied/);
  await rm(directoryAlias,{force:true,recursive:true});
  assert.equal(await readFile(externalFile,'utf8'),'test-only external material');
  // POSIX also exercises a file symlink. A Windows file symlink requires
  // additional privileges; the mandatory junction exercises the same guard.
  if(process.platform!=='win32'){
    const fileAlias=path.join(dir,'references','outside-file');
    await symlink(externalFile,fileAlias,'file');
    assert.ok((await lstat(fileAlias)).isSymbolicLink());
    await assert.rejects(()=>collectVscodeSkillEntries(temp,local),/symlink-denied/);
    await rm(fileAlias);
  }
  const parent=path.join(temp,'symlink-parent');await mkdir(parent);
  const skillsAlias=path.join(parent,'skills');
  await symlink(path.join(temp,'skills'),skillsAlias,linkType);
  assert.ok((await lstat(skillsAlias)).isSymbolicLink());
  await assert.rejects(()=>collectVscodeSkillEntries(parent,local),/skills-root-unsafe/);

}finally {await rm(temp,{recursive:true,force:true});}
console.log('PASS real VSIX pack-list includes all declared skill files and blocks unsafe declarations, duplicate trees and symlinks');
