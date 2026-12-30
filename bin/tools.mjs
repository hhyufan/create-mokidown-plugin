#!/usr/bin/env node
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { SDK_VERSION } from '../shared/plugin-api.mjs';

const [action, ...args] = process.argv.slice(2);
/** 将校验、开发和构建命令转发到随 SDK 安装的工具。 */
async function run() {
  if (action === '--version' || action === '-v') {
    console.log(SDK_VERSION);
    return;
  }
  if (
    !['dev', 'build', 'check'].includes(action) ||
    args.includes('--help') ||
    args.includes('-h')
  ) {
    console.log(
      '  mokidown-plugin check [目录]\n  mokidown-plugin dev [目录] [--port 3141]\n  mokidown-plugin build [目录] [输出目录]',
    );
    if (action && !['--help', '-h', 'dev', 'build', 'check'].includes(action)) process.exitCode = 1;
    return;
  }
  const dir = args.length && !args[0].startsWith('-') ? args.shift() : '.';
  const project = resolve(dir);
  if (!existsSync(resolve(project, 'manifest.json')))
    throw new Error('找不到插件清单 ' + resolve(project, 'manifest.json'));
  const dev = action === 'dev';
  if (
    dev &&
    args.length &&
    (args.length !== 2 || args[0] !== '--port' || !/^\d+$/.test(args[1]) || Number(args[1]) > 65535)
  ) {
    throw new Error('请使用 --port 0 至 65535，0 表示自动选择端口');
  }
  if (action === 'check') {
    if (args.length) throw new Error('check 仅接受插件目录');
    args.push('--check');
  } else if (!dev) {
    if (args.length > 1 || args[0]?.startsWith('-'))
      throw new Error('build 仅接受插件目录和输出目录');
    if (!args.length) args.push(resolve(project, 'releases/plugins'));
  }
  const entry = new URL(
    dev ? '../scripts/plugin-dev.mjs' : '../scripts/package-plugin.mjs',
    import.meta.url,
  );
  process.argv = [process.execPath, fileURLToPath(entry), project, ...args];
  await import(entry.href);
}

try {
  await run();
} catch (error) {
  console.error('  ×  ' + error.message);
  process.exitCode = 1;
}
