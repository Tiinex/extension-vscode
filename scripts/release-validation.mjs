import { execFileSync } from 'node:child_process';
import { readFile, lstat, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { npmInvocation } from './npm-invocation.mjs';
import { qualifyReleaseContentLock } from './vsix-release-content.mjs';
import { qualifyCoreAgentAbi } from './vsix-core-abi.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = async file => JSON.parse(await readFile(file,'utf8'));
// Release validation must never consume the developer's ambient content/runtime
// overrides or substitute locally packed bytes under a published version label.
const env = Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^TIINEX_/i.test(key)&&!/^(NODE_PATH|NODE_OPTIONS)$/i.test(key)));
let state;
try { state=await json(path.join(root,'.vscode','link','dependency-mode.json')); }
catch(error) { if(error.code!=='ENOENT')throw error; }
if(state&&(state.mode!=='published'||(state.contentPackages||[]).length)) throw Error('tiinex.release.development-mode-active: run npm run release:dependencies to select the exact published composition.');
const manifest=await json(path.join(root,'package.json')),lock=await json(path.join(root,'package-lock.json'));
for(const name of Object.keys(manifest.dependencies||{}))qualifyReleaseContentLock(manifest,lock,name);
function npm(args) {
 const invocation=npmInvocation(args);
 execFileSync(invocation.command,invocation.args,{cwd:root,env,stdio:'inherit',windowsHide:true,shell:false});
}
npm(['ci','--ignore-scripts','--no-audit','--no-fund']);
for(const name of Object.keys(manifest.dependencies||{})){
 const dir=path.join(root,'node_modules',...name.split('/'));
 const installed=await json(path.join(dir,'package.json'));
 if((await lstat(dir)).isSymbolicLink()||path.relative(path.join(await realpath(root),'node_modules',...name.split('/')),await realpath(dir))||installed.name!==name||installed.version!==manifest.dependencies[name])throw Error(`tiinex.release.installed-binding-mismatch:${name}`);
}
const entrypoint=path.join(root,'node_modules','@tiinex','core','tools','tiinex-portable.mjs');
try {
 const result=execFileSync(process.execPath,[entrypoint,'inspect-agent-capabilities','--query','agent','--compact'],{cwd:root,env,encoding:'utf8',windowsHide:true,maxBuffer:4*1024*1024});
 qualifyCoreAgentAbi(JSON.parse(result));
} catch(error){throw Error(`tiinex.release.published-core-incompatible: run npm run release:dependencies after publishing the corrected Core. ${String(error.message).slice(0,600)}`);}
env.TIINEX_RELEASE_CHECK='1';
npm(['run','validate']);
