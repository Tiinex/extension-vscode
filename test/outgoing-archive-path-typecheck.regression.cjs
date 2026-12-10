'use strict';
// Typecheck the actual Outgoing method and actual Workspace interface against
// the real generic ZIP implementation. Transpilation alone cannot detect this
// narrowing regression. No artificial non-null assertion or any is permitted.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const file = path.join(root, 'src/operatorTrees.ts');
const text = fs.readFileSync(file, 'utf8');
const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
const workspace = source.statements.find(node => ts.isInterfaceDeclaration(node) && node.name.text === 'OutgoingWorkspace');
let method;
function find(node) {
  if (ts.isMethodDeclaration(node) && node.name.getText(source) === 'ensureOutgoingAuthoringRoot') method = node;
  ts.forEachChild(node, find);
}
find(source);
assert.ok(workspace && method, 'actual Workspace interface and Outgoing method must exist');
const actual = method.getText(source);
const prefix = `import path from 'node:path';\nimport os from 'node:os';\nimport { mkdtemp, rm } from 'node:fs/promises';\nimport { withZipFile, withZipEntryFile, extractZipFile } from './host/zip';\n${workspace.getText(source)}\nclass Harness {\n`;
// TypeScript uses slash-normalized absolute filenames even on Windows.
// Compare the host's canonical path identity, not a platform-specific spelling.
function absoluteSlashed(filename, pathApi = path) {
  return pathApi.resolve(filename).split(pathApi.sep).join('/');
}
function pathKey(filename, canonicalize, pathApi = path) {
  return canonicalize(absoluteSlashed(filename, pathApi));
}
const windowsCanonicalize = ts.createGetCanonicalFileName(false);
const winNative = path.win32.join('C:\\', 'checkout with spaces', 'src', '__outgoing_archive_path_typecheck.ts');
const winCompiler = 'c:/checkout with spaces/src/__outgoing_archive_path_typecheck.ts';
assert.equal(pathKey(winNative, windowsCanonicalize, path.win32), pathKey(winCompiler, windowsCanonicalize, path.win32));
assert.notEqual(pathKey(winNative, windowsCanonicalize, path.win32), pathKey(winCompiler.replace('.ts', '.other.ts'), windowsCanonicalize, path.win32));
const virtual = absoluteSlashed(path.join(root, 'src/__outgoing_archive_path_typecheck.ts'));
const options = { strict:true, noEmit:true, target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.CommonJS, moduleResolution:ts.ModuleResolutionKind.Node10, esModuleInterop:true, skipLibCheck:true, types:['node'], typeRoots:[path.join(root,'node_modules/@types')] };
function overlayVirtualSource(host, filename, contents, pathApi = path, canonicalize = host.getCanonicalFileName) {
  const key = p => pathKey(p, canonicalize, pathApi);
  const virtualKey = key(filename);
  const isVirtual = p => key(p) === virtualKey;
  const read = host.readFile.bind(host), exists = host.fileExists.bind(host), sourceFile = host.getSourceFile.bind(host);
  host.readFile = p => isVirtual(p) ? contents : read(p);
  host.fileExists = p => isVirtual(p) || exists(p);
  host.getSourceFile = (p, languageVersion, ...rest) => isVirtual(p) ? ts.createSourceFile(absoluteSlashed(filename, pathApi),contents,languageVersion,true) : sourceFile(p,languageVersion,...rest);
  return key;
}
// Exercise the real compiler's Windows root-name normalization on every host.
// This fixture has no imports; the actual method and ZIP generics are checked below.
const fixtureOptions = { strict:true, noEmit:true, target:ts.ScriptTarget.ES2022, types:[], skipLibCheck:true };
const fixtureContents = 'const fixture: string = "ok";';
const legacyHost = ts.createCompilerHost(fixtureOptions);
const legacySourceFile = legacyHost.getSourceFile.bind(legacyHost);
legacyHost.getSourceFile = (p, languageVersion, ...rest) => p === winNative
  ? ts.createSourceFile(p,fixtureContents,languageVersion,true)
  : pathKey(p, windowsCanonicalize, path.win32) === pathKey(winNative, windowsCanonicalize, path.win32)
    ? undefined // prevent an unrelated on-disk fixture from satisfying the negative control
    : legacySourceFile(p,languageVersion,...rest);
const legacyDiagnostics = ts.getPreEmitDiagnostics(ts.createProgram([winNative],fixtureOptions,legacyHost));
assert.deepEqual(legacyDiagnostics.map(d => d.code), [6053], 'old raw path comparison must reproduce the Windows missing-file error');
const windowsHost = ts.createCompilerHost(fixtureOptions);
overlayVirtualSource(windowsHost, winNative, fixtureContents, path.win32, windowsCanonicalize);
assert.equal(windowsHost.readFile(winCompiler), fixtureContents);
assert.equal(windowsHost.fileExists(winCompiler), true);
assert.equal(windowsHost.getSourceFile(winCompiler, ts.ScriptTarget.Latest).text, fixtureContents);
assert.deepEqual(ts.getPreEmitDiagnostics(ts.createProgram([winNative],fixtureOptions,windowsHost)), [], 'slash-normalized Windows root must compile');
function check(body) {
  const contents = prefix + body + '\n}\n';
  const host = ts.createCompilerHost(options);
  const key = overlayVirtualSource(host, virtual, contents);
  // Exercise an alias through all three hooks on every platform.
  const alias = `${path.dirname(virtual)}/./${path.basename(virtual)}`;
  assert.equal(host.readFile(alias), contents);
  assert.equal(host.fileExists(alias), true);
  assert.equal(host.getSourceFile(alias, ts.ScriptTarget.Latest).text, contents);
  return ts.getPreEmitDiagnostics(ts.createProgram([virtual],options,host)).map(d => ({code:d.code, file:d.file && key(d.file.fileName), message:ts.flattenDiagnosticMessageText(d.messageText,' ')}));
}
const diagnostics = check(actual);
assert.deepEqual(diagnostics, [], JSON.stringify(diagnostics,null,2));
const before = actual.replace('const { packagePath, archivePath } = workspace;\n    if (!packagePath || !archivePath)', 'if (!workspace.packagePath || !workspace.archivePath)').replace('withZipFile(packagePath, outer => withZipEntryFile(outer, archivePath,', 'withZipFile(workspace.packagePath, outer => withZipEntryFile(outer, workspace.archivePath,');
assert.notEqual(before, actual, 'negative control must restore the faulty callback');
const negative = check(before);
assert.deepEqual(negative.map(d=>d.code),[2345,2322,2322],JSON.stringify(negative,null,2));
assert.ok(negative.every(d=>d.file===pathKey(virtual, ts.createGetCanonicalFileName(ts.sys.useCaseSensitiveFileNames))), 'negative errors must arise in the actual method, not imported implementation');
console.log(`PASS strict TS ${ts.version} Outgoing staging method; Windows TS6053 and old TS2345 and both TS2322 errors reproduced and corrected`);
