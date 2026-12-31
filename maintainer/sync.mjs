import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const host = resolve(process.env.MOKIDOWN_ROOT || resolve(root, '../../mokidown'));
const read = (file) => readFile(resolve(host, file), 'utf8');
const sdk = JSON.parse(await read('plugins/sdk/package.json'));

// Only publish the public SDK, the example templates, build tools and licence.
const paths = [
  'LICENSE',
  'shared/plugin-api.mjs',
  'shared/plugin-package.mjs',
  'shared/plugin-ui-policy.mjs',
  'shared/plugin-ui-values.mjs',
  'scripts/lib/plugin-ui-check.mjs',
  'scripts/lib/plugin-ui-schema.mjs',
  'scripts/create-plugin.mjs',
  'plugins/_variants/express.ts',
  'plugins/_variants/jimple.js',
  'plugins/_variants/stats.js',
  'plugins/_variants/legacy.tsx',
  'scripts/plugin-dev.mjs',
  'scripts/package-plugin.mjs',
  'scripts/lib/plugin-wizard.mjs',
  'scripts/lib/package-plugin.mjs',
  ...['package.json', 'README.md', ...sdk.files].map((file) => 'plugins/sdk/' + file),
  ...[
    'manifest.json',
    'tsconfig.json',
    'example.mnote',
    'src/index.ts',
    'src/services/stats.service.ts',
    'src/controllers/summary.ts',
    'src/views/summary.tsx',
  ].map((file) => 'plugins/_nest/' + file),
  ...[
    'manifest.json',
    'tsconfig.json',
    'example.mnote',
    'src/index.ts',
    'src/features/status.ts',
    'src/features/preview.tsx',
    'src/services/stats.ts',
    'src/views/summary.tsx',
  ].map((file) => 'plugins/_template/' + file),
  ...[
    'command/manifest.json',
    'command/src/index.mjs',
    'reading/manifest.json',
    'reading/src/index.mjs',
    'reading/src/reading.css',
    'markdown-style/manifest.json',
    'markdown-style/reading.css',
  ].map((file) => 'plugins/examples/' + file),
];
for (const path of paths) {
  const text = (await read(path)).replaceAll('\r\n', '\n');
  const dest = resolve(root, path);
  if (process.argv.includes('--check')) {
    if ((await readFile(dest, 'utf8')).replaceAll('\r\n', '\n') !== text)
      throw new Error('Out of date: ' + path);
  } else {
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, text);
  }
}
console.log('MokiDown SDK ' + sdk.version + ' · ' + paths.length + ' files');
