'use strict';
// Actual disk-backed ZIPs, not stubs or larger arbitrary ceilings. A small
// streaming fixture crosses both historical host limits while using little RAM.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { createHash } = require('node:crypto');
const zlib = require('node:zlib');
const { Readable } = require('node:stream');
const { withZipFile, withZipEntryFile, inspectZipFile, extractZipFile, sha256File } = require('../dist/host/zip.js');
const MiB=1024*1024;
async function zipFixture(filename, entries) {
  const handle=await fs.open(filename,'wx');let offset=0;const central=[];
  async function write(data){let i=0;while(i<data.length){const r=await handle.write(data,i,data.length-i,offset+i);assert.ok(r.bytesWritten);i+=r.bytesWritten;}offset+=data.length;}
  try {
    for (const e of entries) {
      const name=Buffer.from(e.name), start=offset, header=Buffer.alloc(30);
      header.writeUInt32LE(0x04034b50);header.writeUInt16LE(20,4);header.writeUInt16LE(8,6);header.writeUInt16LE(e.method,8);header.writeUInt16LE(name.length,26);await write(header);await write(name);
      let crc=0,bytes=0;const digest=createHash('sha256');
      async function* content(){for await(const chunk of e.chunks()){crc=zlib.crc32(chunk,crc);bytes+=chunk.length;digest.update(chunk);yield chunk;}}
      const dataStart=offset;const stream=e.method===8?Readable.from(content()).pipe(zlib.createDeflateRaw()):Readable.from(content());for await(const chunk of stream)await write(chunk);
      const compressed=offset-dataStart;const descriptor=Buffer.alloc(16);descriptor.writeUInt32LE(0x08074b50);descriptor.writeUInt32LE(crc,4);descriptor.writeUInt32LE(compressed,8);descriptor.writeUInt32LE(bytes,12);await write(descriptor);
      const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(8,8);c.writeUInt16LE(e.method,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(compressed,20);c.writeUInt32LE(bytes,24);c.writeUInt16LE(name.length,28);c.writeUInt32LE(e.attributes||0,38);c.writeUInt32LE(start,42);central.push({data:Buffer.concat([c,name]),name:e.name,bytes,sha256:digest.digest('hex'),start,dataStart});
    }
    const centralStart=offset;for(const e of central)await write(e.data);const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(central.length,8);end.writeUInt16LE(central.length,10);end.writeUInt32LE(offset-centralStart,12);end.writeUInt32LE(centralStart,16);await write(end);return {centralStart,entries:central};
  } finally {await handle.close();}
}
function repeat(name,bytes,method=8,fill=0x5a){return {name,method,async *chunks(){const chunk=Buffer.alloc(MiB,fill);for(let n=0;n<bytes;n+=chunk.length)yield chunk.subarray(0,Math.min(chunk.length,bytes-n));}};}
function small(name,content,attributes=0){return {name,method:0,attributes,async *chunks(){yield Buffer.from(content);}};}
async function run(){
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'tiinex-large-carrier-'));
  try{
    const inner=path.join(root,'inner.zip');const n=129*MiB;
    const fixture=await zipFixture(inner,[repeat('payload-1.bin',n,0,1),repeat('payload-2.bin',n,8,2),repeat('payload-3.bin',n,8,3),repeat('payload-4.bin',n,8,4),small('metadata.md','# exact metadata\n')]);
    const outer=path.join(root,'outer.zip');await zipFixture(outer,[{name:'workspace.zip',method:8,async *chunks(){for await(const b of require('node:fs').createReadStream(inner))yield b;}},small('Start.md','# fixture\n')]);
    assert.ok((await fs.stat(inner)).size>128*MiB);
    const outerEntries=await inspectZipFile(outer);assert.ok(outerEntries.find(x=>x.path==='workspace.zip').bytes>128*MiB);
    await withZipFile(outer, zip=>withZipEntryFile(zip,'workspace.zip',async (member,identity)=>{
      assert.equal(identity.sha256,await sha256File(inner));
      const inventory=await inspectZipFile(member);assert.ok(inventory.reduce((n,x)=>n+x.bytes,0)>512*MiB);
      await withZipFile(member,async nested=>assert.equal((await nested.read('metadata.md')).toString(),'# exact metadata\n'));
      const dest=path.join(root,'restored');await extractZipFile(member,dest);
      for(const row of fixture.entries){const file=path.join(dest,row.name);assert.equal((await fs.stat(file)).size,row.bytes);assert.equal(await sha256File(file),row.sha256);}
      assert.ok(process.memoryUsage.rss()<384*MiB,`large archive copied into memory; RSS=${process.memoryUsage.rss()}`);
    }));
    // Reject invalid declared size, CRC, aliases, traversal and unsafe symlinks.
    const bad=path.join(root,'bad.zip');const one=await zipFixture(bad,[small('data.bin','exact')]);const badHandle=await fs.open(bad,'r+');try{await badHandle.write(Buffer.from([0]),0,1,one.entries[0].dataStart);}finally{await badHandle.close();}
    const badOutput=path.join(root,'bad-output.bin');await assert.rejects(withZipFile(bad,zip=>zip.write('data.bin',badOutput)),/entry-crc-mismatch/);await assert.rejects(fs.stat(badOutput),/ENOENT/);
    const undersized=path.join(root,'undersized.zip');const u=await zipFixture(undersized,[repeat('large.bin',2*MiB,8)]);const h=await fs.open(undersized,'r+');try{const length=Buffer.alloc(4);length.writeUInt32LE(1);await h.write(length,0,4,u.centralStart+24);}finally{await h.close();}await assert.rejects(withZipFile(undersized,zip=>zip.write('large.bin',badOutput)),/entry-size-mismatch/);await assert.rejects(fs.stat(badOutput),/ENOENT/);
    for(const [name,entries,re] of [['traversal',[small('../outside.txt','bad')],/path.unsafe/],['duplicate',[small('x','1'),small('./x','2')],/duplicate-path/],['collision',[small('a','1'),small('a/b','2')],/path-collision/]]){const f=path.join(root,name+'.zip');await zipFixture(f,entries);await assert.rejects(inspectZipFile(f),re);}
    const symlink=path.join(root,'symlink.zip');await zipFixture(symlink,[small('link','target',0o120777<<16>>>0)]);await assert.rejects(extractZipFile(symlink,path.join(root,'symlink-out')),/symlink-unsupported/);
    const existing=path.join(root,'existing');await fs.mkdir(existing);await fs.writeFile(path.join(existing,'data.bin'),'do not overwrite');const exact=path.join(root,'exact.zip');await zipFixture(exact,[small('data.bin','exact')]);await assert.rejects(extractZipFile(exact,existing),/EEXIST/);assert.equal(await fs.readFile(path.join(existing,'data.bin'),'utf8'),'do not overwrite');
    console.log(JSON.stringify({status:'passed',memberMiB:n/MiB,totalExtractedMiB:4*n/MiB,innerArchiveBytes:(await fs.stat(inner)).size,outerArchiveBytes:(await fs.stat(outer)).size,maxRssKiB:process.resourceUsage().maxRSS,exactMembers:fixture.entries.length,crcAndDeclaredSizeFailClosed:true,traversalDuplicateCollisionSymlinkAndOverwriteRejected:true}));
  }finally{await fs.rm(root,{recursive:true,force:true});}
}
module.exports={run};if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
