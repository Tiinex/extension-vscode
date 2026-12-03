import { existsSync } from 'node:fs';
import path from 'node:path';

// Use npm's actual JS entrypoint instead of routing executable paths through
// cmd.exe. This preserves paths and individual arguments containing spaces.
export function npmInvocation(args, env = process.env) {
  const cli = env.npm_execpath;
  if (cli && path.basename(cli).toLowerCase() === 'npm-cli.js' && existsSync(cli)) {
    return { command: process.execPath, args: [cli, ...args] };
  }
  if (process.platform !== 'win32') return { command: 'npm', args };
  const installedCli = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
  if (existsSync(installedCli)) return { command: process.execPath, args: [installedCli, ...args] };
  throw new Error('tiinex.npm-cli-unavailable: run this script through npm run');
}
