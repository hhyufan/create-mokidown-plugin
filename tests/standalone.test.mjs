import cli from '../package.json' with { type: 'json' };
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, writeFile, rm, rename } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { SDK_VERSION } from '../shared/plugin-api.mjs';
import { verifyPluginPackage } from '../shared/plugin-package.mjs';

const root = resolve(import.meta.dirname, '..');
const execute = promisify(execFile);
const run = (cwd, ...args) => execute(process.execPath, args, { cwd, timeout: 90000 });
const create = join(root, 'bin/create.mjs');
const temp = async (t) => {
  const folder = await mkdtemp(join(tmpdir(), 'moki-plugin-test-'));
  t.after(() => rm(folder, { recursive: true, force: true, maxRetries: 4 }));
  return folder;
};
const readJSON = async (path) => JSON.parse(await readFile(path, 'utf8'));
test('every remote template is portable and supports direct builds', async (t) => {
  const folder = await temp(t);
  for (const name of ['express', 'legacy', 'nest', 'starter', 'command', 'reading', 'style']) {
    await run(folder, create, name, 'test.' + name, '-t', name);
    const pkg = await readJSON(join(folder, name, 'package.json'));
    assert.equal(
      pkg.devDependencies['@mokidown/sdk'],
      'https://github.com/hhyufan/create-mokidown-plugin/releases/download/v' +
        SDK_VERSION +
        '/mokidown-sdk-' +
        SDK_VERSION +
        '.tgz',
    );
    assert.equal(pkg.scripts.build, 'mokidown-plugin build');
    assert.equal(pkg.scripts['check:ui'], 'mokidown-plugin check');
    assert.equal((await readJSON(join(folder, name, 'manifest.json'))).strictSdkUI, true);
    if (['express', 'legacy', 'nest', 'starter'].includes(name)) {
      assert.match(await readFile(join(folder, name, 'src/views/summary.tsx'), 'utf8'), /<button id="copy"/);
    }
    const { stdout } = await run(folder, create, 'build', name);
    const path = stdout.split(/\r?\n/)[0];
    assert.equal((await verifyPluginPackage(await readFile(path, 'utf8'))).pkg.id, 'test.' + name);
  }
  await assert.rejects(run(folder, create, 'starter'), /already exists/);
  await assert.rejects(run(folder, create, 'bad', '-l', 'js', '-t', 'nest'), /JavaScript 不支持 DI/);
  await run(folder, create, 'js-notes', 'test.js-notes', '--language', 'javascript');
  const jsPkg = await readJSON(join(folder, 'js-notes', 'package.json'));
  assert.equal(jsPkg.devDependencies.typescript, undefined);
  assert.match(await readFile(join(folder, 'js-notes', 'src/index.js'), 'utf8'), /plugin\(/);
  assert.equal(jsPkg.dependencies?.jimple, undefined);
  await assert.rejects(run(folder, create, 'bad-di', '--di', '--no-di'), /不能同时使用/);
  await assert.rejects(run(folder, create, 'bad-ts', '-l', 'ts', '-t', 'jimple'), /JavaScript 不支持 DI/);
  await assert.rejects(run(folder, create, 'bad-js', '-l', 'js', '--di'), /JavaScript 不支持 DI/);
  await run(folder, create, 'typed', '-l', 'ts');
  await run(folder, create, 'plain', '-l', 'ts', '--no-di');
  assert.match(await readFile(join(folder, 'plain', 'src/index.ts'), 'utf8'), /plugin\(/);
  assert.equal((await readJSON(join(folder, 'typed', 'package.json'))).dependencies?.jimple, undefined);
  assert.match(await readFile(join(folder, 'typed', 'src/controllers/summary.ts'), 'utf8'), /@Inject\(/);
  await run(folder, create, 'build', 'js-notes');
});

test(
  'install tarballs outside the checkout, move project, check TSX, build and start dev server',
  { timeout: 180000 },
  async (t) => {
    const folder = await temp(t);
    const npm = (cwd, ...args) => run(cwd, process.env.npm_execpath, ...args);
    const tgz = (name) =>
      join(
        root,
        'dist',
        name + '-' + (name === 'mokidown-sdk' ? SDK_VERSION : cli.version) + '.tgz',
      );
    await npm(
      folder,
      'exec',
      '--yes',
      '--no-audit',
      '--package=' + tgz('create-mokidown-plugin'),
      '--',
      'create-mokidown-plugin',
      'notes',
      'local.notes',
    );
    const project = join(folder, 'My Notes');
    await rename(join(folder, 'notes'), project);
    const json = join(project, 'package.json');
    const pkg = await readJSON(json);
    // 发布前使用同一构建的本地 SDK 压缩包，避免测试依赖尚未发布的远程版本。
    pkg.devDependencies['@mokidown/sdk'] = 'file:' + tgz('mokidown-sdk').replaceAll('\\', '/');
    await writeFile(json, JSON.stringify(pkg));
    await npm(project, 'install', '--no-audit', '--no-fund');
    await run(folder, create, 'composed', '-l', 'js');
    const js = join(folder, 'composed');
    const jsPkg = await readJSON(join(js, 'package.json'));
    assert.equal(jsPkg.dependencies, undefined);
    assert.match(await readFile(join(js, 'src/views/summary.jsx'), 'utf8'), /<button id="copy"/);
    assert.equal(jsPkg.devDependencies.typescript, undefined);
    jsPkg.devDependencies['@mokidown/sdk'] = pkg.devDependencies['@mokidown/sdk'];
    await writeFile(join(js,'package.json'), JSON.stringify(jsPkg));
    await npm(js, 'install', '--no-audit', '--no-fund');
    await npm(js, 'run', 'check');
    await npm(js, 'run', 'build');
    const sample = join(project, 'src/views/summary.tsx');
    const original = await readFile(sample, 'utf8');
    // 间接展开属性可以通过 TypeScript，必须由随发行包安装的校验器独立拒绝。
    const spread =
      "const props = {label: '保存', style: {color:'red'}};\n" +
      original.replace('<space>', '<space><button {...props} />');
    for (const source of [
      spread,
      original.replace('<space>', '<space style={{ color: "red" }}>'),
    ]) {
      await writeFile(sample, source);
      for (const action of ['check:ui', 'dev', 'build']) {
        await assert.rejects(npm(project, 'run', action), (error) => {
          assert.equal(error.code, 1);
          assert.match(error.stderr, /summary\.tsx:\d+:\d+: SDK_UI_UNDEFINED.*style/);
          return true;
        });
      }
    }
    await writeFile(sample, original);
    await npm(project, 'run', 'check');
    await npm(project, 'run', 'build');
    const tools = join(project, 'node_modules/@mokidown/sdk/bin/tools.mjs');
    const server = spawn(process.execPath, [tools, 'dev', '--port', '0'], {
      cwd: project,
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    try {
      const url = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Missing dev URL')), 12000);
        server.once('exit', (code) => {
          clearTimeout(timer);
          reject(new Error('Dev exit ' + code));
        });
        let log = '';
        server.stdout.on('data', (data) => {
          log += data;
          const match = log.match(/http:\/\/127\.0\.0\.1:\d+\/package/);
          if (match) {
            clearTimeout(timer);
            resolve(match[0]);
          }
        });
      });
      const pkg = await verifyPluginPackage(await fetch(url).then((r) => r.text()));
      assert.equal(pkg.pkg.id, 'local.notes');
    } finally {
      server.kill();
    }
  },
);
