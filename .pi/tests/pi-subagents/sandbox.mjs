import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';

const read = file => fs.readFileSync(file, 'utf8');
const absent = file => fs.lstatSync(file, { throwIfNoEntry: false }) === undefined;

function guard(spec) {
  const { env, namespaces, mounts, hostFixture } = spec;
  assert(Object.keys(process.env).length === Object.keys(env).length + 1 && process.env.PWD === process.cwd()
    && Object.entries(env).every(([key, value]) => process.env[key] === value), 'environment boundary');
  assert.equal(process.cwd(), path.dirname(env.PI_CODING_AGENT_DIR), 'logical working directory');
  for (const [name, host] of Object.entries(namespaces)) {
    assert.notEqual(fs.readlinkSync(`/proc/self/ns/${name}`), host, `private ${name} namespace`);
  }
  const network = read('/proc/net/dev').split('\n').slice(2).filter(line => line.trim()).map(line => line.split(':')[0].trim());
  assert.deepEqual(network, ['lo'], 'non-loopback network interface');
  assert.equal(read('/proc/net/route').trim().split('\n').length, 1, 'network route exists');
  assert(absent(hostFixture), 'host-only file visible');
  const knownPrivate = ['.ssh', '.gnupg', '.npmrc', '.git-credentials', '.codex', '.claude', '.config/gh',
    '.config/cortexkit/aft.jsonc', '.config/cortexkit/magic-context.jsonc', '.local/share/pi',
    '.pi/agent/auth.json', '.pi/agent/models.json', '.pi/agent/sessions', '.pi/agent/web-search.json',
    '.pi/agent/mcp.json', '.pi/agent/mcp-servers.json'];
  for (const file of [...knownPrivate.map(file => path.join(env.HOME, file)), '/run', '/var/run']) {
    assert(absent(file), 'unexpected host state present');
  }
  if (spec.phase !== 'project-aft') assert(absent('/inputs/aft.jsonc'), 'raw AFT configuration visible to the runtime');
  const privateMounts = new Set(['/', '/home', '/tmp', '/proc', '/usr/lib/node_modules', '/dev', '/dev/pts', '/dev/shm',
    '/dev/null', '/dev/zero', '/dev/full', '/dev/random', '/dev/urandom', '/dev/tty']);
  const actual = new Map();
  for (const line of read('/proc/self/mountinfo').trim().split('\n')) {
    const [, , , , encoded, opts] = line.split(' ');
    const dest = encoded.replace(/\\([0-7]{3})/g, (_, octal) => String.fromCharCode(parseInt(octal, 8)));
    assert(mounts.includes(dest) || privateMounts.has(dest), 'undeclared mount');
    actual.set(dest, opts.split(','));
  }
  for (const dest of mounts) assert(actual.get(dest)?.includes('ro'), 'admitted source is not mounted read-only');
  assert.equal(fs.statfsSync(env.HOME).type, 0x01021994, 'home is not tmpfs');
  assert.equal(fs.statfsSync('/tmp').type, 0x01021994, 'tmp is not tmpfs');
}

function record(value, label) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw Error(`${label} must be an object`);
  return value;
}

const legacySelectors = new Set(['aft_read', 'aft_write', 'aft_edit', 'aft_apply_patch', 'aft_grep', 'aft_glob', 'aft_bash']);

function registration(block, label) {
  for (const key of ['tool_surface', 'hoist_builtin_tools', 'enabled', 'experimental_bash_background',
    'experimental_bash_rewrite', 'experimental_bash_compress']) {
    if (Object.hasOwn(block, key)) throw Error(`unsupported AFT registration input ${label}${key}`);
  }
  if (block.experimental && Object.hasOwn(block.experimental, 'bash')) throw Error(`unsupported AFT registration input ${label}experimental.bash`);
  const out = {};
  if (Object.hasOwn(block, 'disabled_tools')) {
    const disabled = block.disabled_tools;
    if (!Array.isArray(disabled) || disabled.some(name => typeof name !== 'string' || !/^[a-z][a-z0-9_]*$/.test(name))) {
      throw Error(`invalid AFT registration input ${label}disabled_tools`);
    }
    if (disabled.some(name => legacySelectors.has(name))) throw Error(`legacy AFT tool selector in ${label}disabled_tools`);
    out.disabled_tools = [...disabled];
  }
  if (Object.hasOwn(block, 'bash')) {
    if (typeof block.bash === 'boolean') out.bash = block.bash;
    else {
      const bash = record(block.bash, `${label}bash`);
      out.bash = {};
      if (Object.hasOwn(bash, 'background')) {
        if (typeof bash.background !== 'boolean') throw Error(`invalid AFT registration input ${label}bash.background`);
        out.bash.background = bash.background;
      }
    }
  }
  return out;
}

function projectAft(spec) {
  const require = createRequire(path.join(spec.parser, 'dist/index.js'));
  const { parse } = require('comment-json');
  let document;
  try {
    document = parse(read('/inputs/aft.jsonc'));
  } catch {
    throw Error('invalid AFT JSONC document');
  }
  const config = record(document, 'AFT document');
  const out = registration(config, '');
  if (Object.hasOwn(config, 'harnesses')) {
    const overrides = record(config.harnesses, 'AFT harnesses');
    if (Object.hasOwn(overrides, 'pi')) out.harnesses = { pi: registration(record(overrides.pi, 'AFT harnesses.pi'), 'harnesses.pi.') };
  }
  return out;
}

function write(file, contents) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.writeFileSync(file, contents, { flag: 'wx', mode: 0o600 });
}

function prepareState(spec, markers) {
  const home = spec.env.HOME;
  const agent = spec.env.PI_CODING_AGENT_DIR;
  const configDir = path.join(home, '.config/cortexkit');
  const sources = [path.join(process.cwd(), 'AGENTS.md'), path.join(agent, 'AGENTS.md'), path.join(agent, 'APPEND_SYSTEM.md')];
  sources.forEach((file, i) => {
    const text = read(`/inputs/instructions/${i}`);
    write(file, markers ? `${text}\n\n${markers[i]}\n` : text);
  });
  write(path.join(configDir, 'magic-context.jsonc'), JSON.stringify({ enabled: true, dreamer: { disable: true } }));
  write(path.join(agent, 'web-search.json'), JSON.stringify({ autoOpenBrowser: false }));
  const aft = path.join(configDir, 'aft.jsonc');
  if (spec.withAft) write(aft, read('/inputs/aft-projected.json'));
  else assert(absent(aft), 'missing AFT input was materialized');
  return sources;
}

function verifyNpmDiscovery(spec) {
  const result = spawnSync('/usr/bin/npm', ['root', '-g'], { cwd: process.cwd(), encoding: 'utf8', timeout: 5000, maxBuffer: 16 * 1024 });
  assert(result.status === 0 && !result.stderr && result.stdout.trim() === spec.npmDiscovery.root, 'isolated default npm root differs');
}

async function observe(spec) {
  const sources = prepareState(spec);
  assert.equal(process.version, spec.expectedVersions.node, 'selected Node differs');
  const versions = { node: process.version };
  const agent = spec.env.PI_CODING_AGENT_DIR;
  for (const [name, manifest] of Object.entries({
    pi: path.join(spec.env.PI_SUBAGENTS_PI_CODING_AGENT_PACKAGE_ROOT, 'package.json'),
    subagents: path.join(agent, 'npm/node_modules/pi-subagents/package.json'),
    aft: path.join(agent, 'npm/node_modules/@cortexkit/aft-pi/package.json'),
  })) {
    versions[name] = JSON.parse(read(manifest)).version;
    assert.equal(versions[name], spec.expectedVersions[name], `selected ${name} differs`);
  }
  for (const file of [path.join(spec.env.HOME, '.write-probe'), '/tmp/.write-probe', path.join(process.cwd(), '.write-probe')]) {
    write(file, spec.phase);
    assert.equal(read(file), spec.phase, 'disposable write was not observed');
  }
  assert.throws(() => {
    const fd = fs.openSync(path.join(agent, 'settings.json'), 'r+');
    fs.closeSync(fd);
  }, { code: 'EROFS' }, 'operational settings are writable');
  const worker = new Worker(new URL(import.meta.url));
  assert.deepEqual(await once(worker, 'message'), ['ordinary-worker'], 'ordinary .mjs worker did not execute');
  await worker.terminate();
  // The sandbox must reap an independent process, not just the main Node entry.
  const descendant = spawn(process.execPath, ['--eval', 'setInterval(() => {}, 1000)'], { detached: true, stdio: 'ignore' });
  await once(descendant, 'spawn');
  assert(fs.existsSync(`/proc/${descendant.pid}`), 'cleanup control descendant did not start');
  descendant.unref();
  console.log(JSON.stringify({ ready: spec.phase, versions, sources, npmDiscovery: spec.npmDiscovery, privateNamespaces: true, networkRoutes: 0,
    hostFixtureVisible: false, credentialMounts: 0, disposableWrites: ['HOME', 'TMPDIR', 'CWD'], workerStarted: true,
    detachedDescendantStarted: true, aftInput: spec.withAft ? 'projected' : 'missing' }));
  if (spec.phase === 'error') process.exitCode = 17;
  if (spec.phase === 'timeout') setInterval(() => {}, 1000);
}

async function main() {
  const spec = JSON.parse(process.argv[2]);
  guard(spec);
  if (spec.phase === 'project-aft') {
    process.stdout.write(JSON.stringify(projectAft(spec)));
    return;
  }
  verifyNpmDiscovery(spec);
  if (['success', 'error', 'timeout'].includes(spec.phase)) await observe(spec);
  else if (spec.runAdapter) {
    const markers = ['project', 'global', 'primary', 'role'].map(source => `offline-probe-${source}-${randomUUID()}`);
    const sources = prepareState(spec, markers);
    const { run } = await import(path.join(spec.suite, 'adapter.mjs'));
    const fixture = spec.fixture ? await import(path.join(spec.suite, 'commissioning.mjs')) : undefined;
    const report = await run({ name: spec.phase, sources, markers, fixture });
    process.stdout.write(JSON.stringify({ ...report, npmDiscovery: spec.npmDiscovery }));
    if (report.status !== 'pass') process.exitCode = 2;
  }
  else throw Error('unknown isolation phase');
}

if (!isMainThread) parentPort.postMessage('ordinary-worker');
else {
  main().catch(error => {
    // Do not emit assertion diffs or parser excerpts; these inputs can contain local data.
    const reason = typeof error.message === 'string' && /^[a-zA-Z0-9 .,:/()_-]+$/.test(error.message)
      ? error.message : 'environment or probe error';
    console.error(`unavailable: ${reason}`);
    process.exitCode = 1;
  });
}
