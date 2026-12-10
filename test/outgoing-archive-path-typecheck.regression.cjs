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
const virtual = path.join(root, 'src/__outgoing_archive_path_typecheck.ts');
const options = { strict:true, noEmit:true, target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.CommonJS, moduleResolution:ts.ModuleResolutionKind.Node10, esModuleInterop:true, skipLibCheck:true, types:['node'], typeRoots:[path.join(root,'node_modules/@types')] };
function check(body) {
  const contents = prefix + body + '\n}\n';
  const host = ts.createCompilerHost(options);
  const read = host.readFile.bind(host), exists = host.fileExists.bind(host), sourceFile = host.getSourceFile.bind(host);
  host.readFile = p => p === virtual ? contents : read(p);
  host.fileExists = p => p === virtual || exists(p);
  host.getSourceFile = (p, languageVersion, ...rest) => p === virtual ? ts.createSourceFile(p,contents,languageVersion,true) : sourceFile(p,languageVersion,...rest);
  return ts.getPreEmitDiagnostics(ts.createProgram([virtual],options,host)).map(d => ({code:d.code, file:d.file?.fileName, message:ts.flattenDiagnosticMessageText(d.messageText,' ')}));
}
const diagnostics = check(actual);
assert.deepEqual(diagnostics, [], JSON.stringify(diagnostics,null,2));
const before = actual.replace('const { packagePath, archivePath } = workspace;\n    if (!packagePath || !archivePath)', 'if (!workspace.packagePath || !workspace.archivePath)').replace('withZipFile(packagePath, outer => withZipEntryFile(outer, archivePath,', 'withZipFile(workspace.packagePath, outer => withZipEntryFile(outer, workspace.archivePath,');
assert.notEqual(before, actual, 'negative control must restore the faulty callback');
const negative = check(before);
assert.deepEqual(negative.map(d=>d.code),[2345,2322,2322],JSON.stringify(negative,null,2));
assert.ok(negative.every(d=>d.file===virtual), 'negative errors must arise in the actual method, not imported implementation');
console.log(`PASS strict TS ${ts.version} Outgoing staging method; old TS2345 and both TS2322 errors reproduced with actual ZIP generics`);
