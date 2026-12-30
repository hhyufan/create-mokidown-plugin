#!/usr/bin/env node
import pkg from '../package.json' with { type: 'json' };
import { runCreate } from '../scripts/create-plugin.mjs';
import { SDK_VERSION } from '../shared/plugin-api.mjs';

const command = 'npx github:hhyufan/create-mokidown-plugin';
const sdkSource =
  'https://github.com/hhyufan/create-mokidown-plugin/releases/download/v' +
  SDK_VERSION +
  '/mokidown-sdk-' +
  SDK_VERSION +
  '.tgz';
const action = process.argv[2];

try {
  if (action === 'dev' || action === 'build' || action === 'check') {
    await import('./tools.mjs');
  } else if (action === '--version' || action === '-v') {
    console.log(pkg.version);
  } else {
    if (action === 'create') process.argv.splice(2, 1);
    await runCreate({ command, sdkSource });
    if (process.argv.includes('--help') || process.argv.includes('-h')) {
      console.log('  ' + command + ' check [目录]');
      console.log('  ' + command + ' dev [目录] [--port 3141]');
      console.log('  ' + command + ' build [目录] [输出目录]');
    }
  }
} catch (error) {
  console.error('  ×  ' + error.message);
  process.exitCode = error.code === 'CANCELLED' ? 130 : 1;
}
