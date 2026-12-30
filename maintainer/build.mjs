import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { SDK_VERSION } from '../shared/plugin-api.mjs';
import { SDK_VERSION as runtimeVersion } from '../plugins/sdk/index.mjs';

const root = resolve(import.meta.dirname, '..');
const output = join(root, 'dist');
const metadata = async (name) => JSON.parse(await readFile(join(root, name), 'utf8'));
const cli = await metadata('package.json');
const sdk = await metadata('plugins/sdk/package.json');
if ([cli.version, sdk.version, runtimeVersion].some((v) => v !== SDK_VERSION))
  throw new Error('SDK version mismatch');
if (!process.env.npm_execpath) throw new Error('Run npm run build');
await mkdir(output, { recursive: true });

async function pack(cwd, expected) {
  const [pkg] = JSON.parse(
    execFileSync(
      process.execPath,
      [
        process.env.npm_execpath,
        'pack',
        '--ignore-scripts',
        '--json',
        '--pack-destination',
        output,
      ],
      { cwd, encoding: 'utf8' },
    ),
  );
  if (pkg.name !== expected || pkg.version !== SDK_VERSION)
    throw new Error('Invalid package ' + pkg.name);
  const bytes = await readFile(join(output, pkg.filename));
  console.log(pkg.filename, pkg.entryCount + ' files', bytes.length + ' bytes');
  return createHash('sha256').update(bytes).digest('hex') + '  ' + pkg.filename;
}

// SDK 发行包包含开发服务与打包器，生成的项目不会引用脚手架缓存。
const stage = await mkdtemp(join(tmpdir(), 'mokidown-sdk-'));
try {
  const files = [
    'LICENSE',
    'bin/tools.mjs',
    'plugins/sdk',
    'shared',
    'scripts/lib',
    'scripts/plugin-dev.mjs',
    'scripts/package-plugin.mjs',
  ];
  for (const name of files) await cp(join(root, name), join(stage, name), { recursive: true });
  await cp(join(root, 'plugins/sdk/README.md'), join(stage, 'README.md'));
  const exports = Object.fromEntries(
    Object.entries(sdk.exports).map(([key, entry]) => [
      key,
      Object.fromEntries(
        Object.entries(entry).map(([kind, file]) => [
          kind,
          file.replace(/^\.\//, './plugins/sdk/'),
        ]),
      ),
    ]),
  );
  const manifest = {
    ...sdk,
    description: 'MokiDown plugin SDK and local build tools',
    exports,
    files,
    repository: cli.repository,
    engines: cli.engines,
    bin: { 'mokidown-plugin': 'bin/tools.mjs' },
    dependencies: cli.dependencies,
  };
  await writeFile(join(stage, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
  const sums = [await pack(stage, sdk.name), await pack(root, cli.name)];
  await writeFile(join(output, 'SHA256SUMS'), sums.join('\n') + '\n');
} finally {
  await rm(stage, { recursive: true, force: true });
}
