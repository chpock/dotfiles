import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runtimeCases } from './policy.mjs';

const suite = path.dirname(fileURLToPath(import.meta.url));
const cwd = path.resolve(suite, '../..');
const home = path.dirname(cwd);
const agent = path.join(cwd, 'agent');
const npmModules = path.join(agent, 'npm/node_modules');
const globalModules = '/usr/lib/node_modules';
const npmDiscovery = { scope: 'isolated-system-default', root: globalModules, userNpmrcPrefix: 'unobserved' };
const localManifest = '/w/projects/pi-toolview/package.json';
const trustedEnv = { PATH: path.dirname(process.execPath) + ':/usr/bin', LANG: 'C' };
const safeNpm = { npm_config_offline: 'true', npm_config_update_notifier: 'false', npm_config_logs_max: '0', npm_config_timing: 'false' };
const settings = path.join(agent, 'settings.json');
const subagentSettings = path.join(agent, 'extensions/subagent/config.json');
const instructionSources = [path.join(cwd, 'AGENTS.md'), path.join(agent, 'AGENTS.md'), path.join(agent, 'APPEND_SYSTEM.md')];

function missing(file) {
  return fs.lstatSync(file, { throwIfNoEntry: false }) === undefined;
}

function readable(file, directory = false) {
  const stat = fs.statSync(file);
  if (!(directory ? stat.isDirectory() : stat.isFile())) throw Error(`Unexpected source type: ${file}`);
  fs.accessSync(file, fs.constants.R_OK | (directory ? fs.constants.X_OK : 0));
}

function readJson(file) {
  readable(file);
  try {
    const value = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (value === null || typeof value !== 'object' || Array.isArray(value)) throw Error();
    return value;
  } catch {
    throw Error(`Expected a readable JSON object: ${file}`);
  }
}

function within(file, directory) {
  return file === directory || file.startsWith(directory + '/');
}

function plainSource(file, directory = false) {
  readable(file, directory);
  if (fs.realpathSync(file) !== file) throw Error(`Unsupported linked source: ${file}`);
}

function rejectPresent(paths, label) {
  for (const file of paths) if (!missing(file)) throw Error(`Unsupported ${label}: ${file}`);
}

function installedPackages(modules) {
  plainSource(modules, true);
  return fs.readdirSync(modules, { withFileTypes: true }).flatMap(entry => {
    if (entry.name.startsWith('.') || !(entry.isDirectory() || entry.isSymbolicLink())) return [];
    const dir = path.join(modules, entry.name);
    plainSource(dir, true);
    if (!entry.name.startsWith('@')) return [dir];
    return fs.readdirSync(dir, { withFileTypes: true }).filter(child =>
      !child.name.startsWith('.') && (child.isDirectory() || child.isSymbolicLink())
    ).map(child => path.join(dir, child.name));
  });
}

function addResources(bind, dir, fileFilter) {
  plainSource(dir, true);
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) throw Error(`Unsupported link in discovery input: ${file}`);
    if (entry.isDirectory()) {
      if (['.git', 'node_modules'].includes(entry.name)) continue;
      // A file-only projection would erase these boundaries and un-prune the definitions below them.
      for (const marker of ['.git', '.pi', '.agents']) {
        if (!missing(path.join(file, marker))) throw Error(`Unsupported nested project in discovery input: ${file}`);
      }
      addResources(bind, file, fileFilter);
    } else if (fileFilter(file)) {
      plainSource(file);
      bind(file);
    }
  }
}

const definitionFile = file => file.endsWith('.md') || file.endsWith('.chain.json');
const markdownFile = file => path.extname(file).toLowerCase() === '.md';
const skillFile = (root, file) => {
  const name = path.basename(file);
  return name === 'SKILL.md' || (path.dirname(file) === root && !name.startsWith('.') && markdownFile(file));
};

function addSkillResources(bind, source) {
  if (!fs.statSync(source).isFile()) return addResources(bind, source, file => skillFile(source, file));
  if (!markdownFile(source)) throw Error(`Unsupported skill resource: ${source}`);
  plainSource(source);
  bind(source);
}

function inspectPackage(bind, dir, isolated) {
  plainSource(dir, true);
  const manifestPath = path.join(dir, 'package.json');
  if (missing(manifestPath)) throw Error(`Missing discovery manifest: ${manifestPath}`);
  plainSource(manifestPath);
  if (!isolated) bind(manifestPath);
  const pkg = readJson(manifestPath);
  for (const [entries, projectResources] of [
    [pkg['pi-subagents']?.agents, (bind, source) => addResources(bind, source, definitionFile)],
    [pkg.pi?.subagents?.agents, (bind, source) => addResources(bind, source, definitionFile)],
    [pkg.pi?.skills, addSkillResources],
  ]) {
    if (entries === undefined) continue;
    if (!Array.isArray(entries) || entries.some(entry => typeof entry !== 'string' || !entry.trim())) {
      throw Error(`Unsupported discovery declaration: ${manifestPath}`);
    }
    for (const entry of entries) {
      const source = path.resolve(dir, entry);
      if (!within(source, dir)) throw Error(`Discovery resource outside its package: ${manifestPath}`);
      projectResources(isolated ? () => {} : bind, source);
    }
  }
}

function parserDependencies(aft) {
  const roots = new Set();
  function visit(parent, name) {
    const request = createRequire(parent);
    let dir = path.dirname(request.resolve(name));
    while (within(dir, npmModules)) {
      const file = path.join(dir, 'package.json');
      if (!missing(file)) {
        const manifest = readJson(file);
        if (manifest.name === name) {
          plainSource(dir, true);
          if (roots.has(dir)) return;
          roots.add(dir);
          for (const dep of Object.keys(manifest.dependencies ?? {})) visit(file, dep);
          return;
        }
      }
      dir = path.dirname(dir);
    }
    throw Error(`JSONC parser dependency is outside managed npm packages: ${name}`);
  }
  visit(path.join(aft, 'dist/index.js'), 'comment-json');
  return [...roots].filter(dir => ![...roots].some(parent => parent !== dir && within(dir, parent)));
}

function prepare() {
  if (process.platform !== 'linux' || process.env.HOME !== home || cwd !== path.join(home, '.pi') || fs.realpathSync(home) !== home) {
    throw Error('This suite requires Linux and the physical ~/.pi managed installation');
  }
  for (const key of ['PI_CODING_AGENT_DIR', 'PI_PACKAGE_DIR', 'PI_SUBAGENTS_PI_CODING_AGENT_PACKAGE_ROOT', 'PI_SUBAGENT_EXTRA_AGENT_DIRS', 'PI_OFFLINE', 'AFT_BINARY_PATH', 'AFT_TEST_ISOLATION_ROOT']) {
    if (process.env[key]) throw Error(`Unsupported discovery environment: ${key}`);
  }
  const xdg = process.env.XDG_CONFIG_HOME || path.join(home, '.config');
  if (!path.isAbsolute(xdg)) throw Error('Unsupported relative XDG_CONFIG_HOME');
  rejectPresent(['.git', '.pi', '.agents', 'package.json', 'node_modules', '.cortexkit/aft.jsonc', '.pi/aft.jsonc', '.pi/aft.json', '.opencode/aft.jsonc', '.opencode/aft.json'].map(p => path.join(cwd, p)), 'project discovery/configuration input');
  const opencode = process.env.OPENCODE_CONFIG_DIR?.trim() || path.join(xdg, 'opencode');
  rejectPresent([path.join(agent, 'aft'), path.resolve(cwd, opencode, 'aft')].flatMap(p => [p + '.jsonc', p + '.json']), 'legacy AFT configuration');

  const node = process.execPath;
  const managedNode = path.join(process.env.XDG_DATA_HOME || path.join(home, '.local/share'), 'pi-node/current/bin/node');
  const usesManaged = !missing(managedNode) && fs.realpathSync(managedNode) === node;
  if (!within(node, '/usr/bin') && !usesManaged) throw Error('Unsupported selected Node outside the system and managed locations');
  plainSource(node);

  const versionFile = path.join(agent, 'install/current-version');
  plainSource(versionFile);
  const version = fs.readFileSync(versionFile, 'utf8').split('\n', 1)[0];
  if (!/^[\w.+-]+$/.test(version) || version === '.' || version === '..') throw Error('Invalid managed Pi version');
  const sdk = path.join(agent, 'install/releases', version, 'node_modules');
  const piPackage = path.join(sdk, '@earendil-works/pi-coding-agent');
  plainSource(sdk, true);
  if (!within(fs.realpathSync(path.join(sdk, '.bin/pi')), piPackage)) throw Error('Managed Pi CLI does not resolve inside the selected release');
  fs.accessSync(path.join(sdk, '.bin/pi'), fs.constants.X_OK);
  const expectedVersions = {
    pi: readJson(path.join(piPackage, 'package.json')).version,
    subagents: readJson(path.join(npmModules, 'pi-subagents/package.json')).version,
    aft: readJson(path.join(npmModules, '@cortexkit/aft-pi/package.json')).version,
    node: process.version,
  };
  if (expectedVersions.pi !== version) throw Error('Managed Pi version does not match its selected manifest');

  const hostNpm = (process.env.PATH ?? '').split(':').map(dir => path.resolve(dir, 'npm')).find(file => {
    try { fs.accessSync(file, fs.constants.X_OK); return !fs.statSync(file).isDirectory(); } catch { return false; }
  });
  if (hostNpm !== '/usr/bin/npm' || process.env.PREFIX || process.env.DESTDIR
      || Object.keys(process.env).some(key => /^npm_config_(prefix|userconfig|globalconfig)$/i.test(key))) {
    throw Error('Unsupported npm executable or global-root environment');
  }
  const globalConfigs = new Set(['/etc/npmrc', '/usr/etc/npmrc', path.resolve(node, '../../etc/npmrc')]);
  rejectPresent([path.join(cwd, '.npmrc'), ...globalConfigs], 'project or global npm configuration');

  const env = {
    HOME: home, PATH: usesManaged ? trustedEnv.PATH : '/usr/bin',
    LANG: 'C.UTF-8', TMPDIR: '/tmp', XDG_RUNTIME_DIR: '/tmp/runtime',
    PI_CODING_AGENT_DIR: agent, PI_SUBAGENTS_PI_CODING_AGENT_PACKAGE_ROOT: piPackage,
    PI_SKIP_VERSION_CHECK: '1', RAYON_NUM_THREADS: '2', ...safeNpm,
  };
  const runtime = ['--unshare-all', '--unshare-user', '--disable-userns', '--new-session', '--die-with-parent', '--clearenv',
    '--ro-bind', '/usr/bin', '/usr/bin', '--ro-bind', '/usr/lib', '/usr/lib', '--tmpfs', globalModules,
    '--symlink', 'usr/lib', '/lib', '--symlink', 'usr/lib', '/lib64', '--symlink', 'usr/bin', '/bin',
    '--dev', '/dev', '--proc', '/proc', '--tmpfs', '/tmp', '--tmpfs', '/home', '--dir', cwd,
    '--dir', env.XDG_RUNTIME_DIR, '--chdir', cwd];
  const mounts = ['/usr/bin', '/usr/lib'];
  if (!within(node, '/usr/bin')) {
    runtime.push('--ro-bind', node, node);
    mounts.push(node);
  }
  const databases = [[settings, readJson(settings)], [subagentSettings, readJson(subagentSettings)]];
  const config = databases[0][1];
  for (const [file, doc] of databases) {
    plainSource(file);
    const unsafeKey = (obj) => obj && typeof obj === 'object' && Object.entries(obj).some(([key, value]) =>
      /^(auth|credentials|env|api.?keys?|password|secrets?|tokens?|mcpServers)$/i.test(key) || unsafeKey(value));
    if (unsafeKey(doc)) throw Error(`Unexpected credential/service setting in admitted input: ${file}`);
  }
  for (const key of ['agentScanDirs', 'agentExcludeDirs']) {
    const value = config.subagents?.[key];
    if (value !== undefined && (!Array.isArray(value) || value.length)) throw Error(`Unsupported configured subagents.${key}`);
  }
  for (const value of config.skills ?? []) {
    if (typeof value !== 'string' || !value.startsWith('-')) throw Error('Unsupported extra positive skill path in Pi settings');
  }
  const packages = config.packages ?? [];
  if (!Array.isArray(packages)) throw Error('Unsupported packages input in Pi settings');
  for (const entry of packages) {
    const source = typeof entry === 'string' ? entry : entry?.source;
    if (source === path.dirname(localManifest)) continue;
    const npm = typeof source === 'string' && /^npm:((?:@[\w.-]+\/)?[\w.-]+)(?:@[^/]+)?$/.exec(source);
    if (!npm || npm[1].split('/').some(part => part === '.' || part === '..')) throw Error('Unsupported configured package source');
    plainSource(path.join(npmModules, npm[1], 'package.json'));
  }

  const bind = (source, dest = source) => {
    if (mounts.includes(dest)) return;
    runtime.push('--ro-bind', source, dest);
    mounts.push(dest);
  };
  const bwrapBase = [...runtime];
  const baseMounts = [...mounts];
  const parser = path.join(npmModules, '@cortexkit/aft-pi');
  const aftInput = path.join(xdg, 'cortexkit/aft.jsonc');
  const hasAftInput = !missing(aftInput);
  if (hasAftInput) plainSource(aftInput);
  const parserMounts = hasAftInput ? parserDependencies(parser) : [];

  bind(sdk);
  bind(npmModules);
  // The system npm package places these runtime dependencies beside npm.
  const npmRuntime = new Set(['npm', 'semver', 'nopt', 'node-gyp'].map(name => path.join(globalModules, name)));
  for (const dir of installedPackages(npmModules)) inspectPackage(bind, dir, true);
  for (const dir of installedPackages(globalModules)) {
    if (npmRuntime.has(dir)) bind(dir);
    inspectPackage(bind, dir, npmRuntime.has(dir));
  }
  plainSource(localManifest);
  inspectPackage(bind, path.dirname(localManifest), false);
  for (const [file] of databases) bind(file);
  const dotAgents = path.join(home, '.agents');
  const agentRoot = path.join(agent, 'agents');
  const userSkills = path.join(agent, 'skills');
  const dotAgentSkills = path.join(dotAgents, 'skills');
  for (const dir of [agentRoot, userSkills, dotAgents]) runtime.push('--dir', dir);
  addResources(bind, agentRoot, definitionFile);
  addSkillResources(bind, userSkills);
  addResources(bind, dotAgents, file => within(file, dotAgentSkills) ? skillFile(dotAgentSkills, file) : definitionFile(file));
  const chains = path.join(agent, 'chains');
  if (!missing(chains)) addResources(bind, chains, definitionFile);
  instructionSources.forEach((file, i) => { plainSource(file); bind(file, `/inputs/instructions/${i}`); });
  runtime.push('--symlink', sdk, path.join(cwd, 'node_modules'));
  const guard = path.join(suite, 'sandbox.mjs');
  plainSource(guard);
  const hostFixture = path.join(suite, 'run');
  plainSource(hostFixture);
  return { runtime, mounts, bwrapBase, baseMounts, node, env, guard, hostFixture, parser, parserMounts, aftInput, hasAftInput, expectedVersions };
}

function sandbox(plan, phase, { input, timeout = 20000, minimal = false, fixture } = {}) {
  const args = [...(minimal ? plan.bwrapBase : plan.runtime)];
  const mounts = [...(minimal ? plan.baseMounts : plan.mounts)];
  const ro = (src, dst) => { args.push('--ro-bind', src, dst); mounts.push(dst); };
  ro(plan.guard, '/sandbox.mjs');
  if (minimal && phase === 'project-aft') {
    for (const dir of plan.parserMounts) ro(dir, dir);
    ro(plan.aftInput, '/inputs/aft.jsonc');
  }
  const runAdapter = phase === 'inventory' || runtimeCases.includes(phase);
  if (runAdapter) {
    for (const name of ['adapter.mjs', 'policy.mjs']) {
      const module = path.join(suite, name);
      plainSource(module);
      ro(module, module);
    }
    if (fixture) {
      plainSource(fixture);
      ro(fixture, path.join(suite, 'commissioning.mjs'));
    }
  }
  if (input !== undefined) args.push('--file', '0', '/inputs/aft-projected.json');
  const env = { ...plan.env };
  for (const [key, value] of Object.entries(env)) args.push('--setenv', key, value);
  const namespaces = Object.fromEntries(['mnt', 'net', 'pid', 'user'].map(n => [n, fs.readlinkSync(`/proc/self/ns/${n}`)]));
  args.push('--info-fd', '3', '--', plan.node, '/sandbox.mjs', JSON.stringify({ phase, namespaces, mounts, env, hostFixture: plan.hostFixture, parser: plan.parser, withAft: input !== undefined, expectedVersions: plan.expectedVersions, npmDiscovery, suite, runAdapter, fixture: Boolean(fixture) }));
  return new Promise((resolve, reject) => {
    const child = spawn('/usr/bin/bwrap', args, { cwd, env: { ...trustedEnv, PI_ISOLATION_HOST_SENTINEL: 'present' }, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe', 'pipe'] });
    let expired = false;
    const timer = setTimeout(() => { expired = true; child.kill('SIGKILL'); }, timeout);
    let output = '', info = '', diagnostics = '', overflow = false;
    const limit = 64 * 1024;
    const append = (previous, data) => {
      if (previous.length + data.length <= limit) return previous + data;
      overflow = true;
      child.kill('SIGKILL');
      return previous;
    };
    child.stdout.setEncoding('utf8').on('data', data => { output = append(output, data); });
    child.stderr.setEncoding('utf8').on('data', data => { diagnostics = append(diagnostics, data); });
    child.stdio[3].setEncoding('utf8').on('data', data => { info = append(info, data); });
    child.stdin?.on('error', () => {}).end(input);
    child.once('error', error => { clearTimeout(timer); reject(Error(`Bubblewrap did not start: ${error.code}`)); });
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      if (overflow) { reject(Error('Sandbox exceeded diagnostic output limit')); return; }
      let pid;
      try { pid = JSON.parse(info)['child-pid']; } catch { /* Bubblewrap can fail before namespace creation. */ }
      resolve({ code, signal, expired, output, diagnostics, pid });
    });
  });
}

function requirePass(result, phase) {
  if (result.code !== 0 || result.expired || result.diagnostics || !result.pid) {
    const diagnostic = /^unavailable: [a-zA-Z0-9 .,:/()_-]+\n?$/.test(result.diagnostics) ? ` (${result.diagnostics.trim()})` : '';
    throw Error(`${phase}: sandbox failed (status=${result.code ?? result.signal}, timeout=${result.expired})${diagnostic}`);
  }
  return result.output;
}

async function checkCleanup(result) {
  if (!Number.isSafeInteger(result.pid) || result.pid <= 1) throw Error('Bubblewrap did not report a valid namespace PID');
  for (let i = 0; i < 50 && !missing(`/proc/${result.pid}`); i++) {
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  if (!missing(`/proc/${result.pid}`)) throw Error('Sandbox process namespace was not torn down');
}

async function projectAftInput(plan) {
  if (!plan.hasAftInput) return undefined;
  const result = await sandbox(plan, 'project-aft', { minimal: true });
  if (result.pid) await checkCleanup(result);
  return requirePass(result, 'AFT input');
}

function classifyStderr(text) {
  const aftNotice = '[AFT] AFT indexes now default on; the local semantic backend may download an ONNX runtime and model and use CPU. Run npx @cortexkit/aft setup to change indexes.semantic.';
  const notices = [];
  let unaccountedLines = 0;
  for (const line of text.split('\n').map(line => line.trim()).filter(Boolean)) {
    if (line === aftNotice) notices.push('aft-semantic-defaults');
    else unaccountedLines++;
  }
  return { notices, unaccountedLines };
}

async function runCase(plan, phase, options) {
  const result = await sandbox(plan, phase, options);
  if (result.pid) await checkCleanup(result);
  if (!result.pid || result.expired || ![0, 2].includes(result.code)) requirePass(result, phase);
  let report;
  try { report = JSON.parse(result.output); } catch { throw Error(`${phase}: missing safe case report`); }
  const statuses = result.code === 0 ? ['pass'] : ['violation', 'unavailable'];
  if (report.case !== phase || !statuses.includes(report.status)) {
    throw Error(`${phase}: invalid case report`);
  }
  const stderr = classifyStderr(result.diagnostics);
  if (stderr.unaccountedLines || stderr.notices.length) report.stderr = stderr;
  if (stderr.unaccountedLines) report.status = 'unavailable';
  return report;
}

async function main() {
  const args = process.argv.slice(2);
  const isolationOnly = args.length === 1 && args[0] === '--isolation-only';
  const selected = args.length === 0 ? runtimeCases : args;
  if (!isolationOnly && selected.some(name => !['inventory', ...runtimeCases].includes(name))) {
    throw Error(`Usage: sh tests/pi-subagents/run [--isolation-only | inventory | ${runtimeCases.join(' | ')}]`);
  }
  const plan = prepare();
  const projected = await projectAftInput(plan);
  if (!isolationOnly) {
    const scope = runtimeCases.every(name => selected.includes(name)) ? 'full' : 'partial';
    console.log(JSON.stringify({ scope, versions: plan.expectedVersions, npmDiscovery }));
    for (const phase of ['inventory', ...new Set(selected.filter(name => name !== 'inventory'))]) {
      const report = await runCase(plan, phase, { input: projected });
      console.log(JSON.stringify(report));
      if (report.status !== 'pass') { process.exitCode = report.status === 'violation' ? 2 : 1; return; }
    }
    return;
  }
  for (const phase of ['success', 'error', 'timeout']) {
    const result = await sandbox(plan, phase, { input: projected, timeout: phase === 'timeout' ? 3500 : undefined });
    await checkCleanup(result);
    if (phase === 'success' || result.diagnostics) requirePass(result, phase);
    else if (phase === 'error') assert.equal(result.code, 17, 'Expected intentional sandbox failure');
    else assert(result.expired && result.signal === 'SIGKILL', 'Expected timeout after probe readiness');
    let readiness;
    try { readiness = JSON.parse(result.output.trim()); } catch { throw Error(`${phase}: missing isolation readiness record`); }
    assert(readiness?.ready === phase, 'Expected readiness before testing namespace teardown');
    console.log(JSON.stringify({ ...readiness, cleanup: 'namespace PID gone', exit: result.expired ? 'timeout' : result.code }));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error('Unavailable:', error.message);
    console.error(`Intended npm discovery: isolated system default ${npmDiscovery.root}; user npmrc prefix ${npmDiscovery.userNpmrcPrefix}.`);
    process.exitCode = 1;
  });
}

export { addResources, addSkillResources, prepare, projectAftInput, runCase };
