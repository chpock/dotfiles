import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { alternateParent, compare, compareSet, packages, parentModel, policy, webTools } from './policy.mjs';

const cwd = process.cwd();
const agentDir = process.env.PI_CODING_AGENT_DIR;
const root = path.join(agentDir, 'npm/node_modules/pi-subagents');
const expectations = policy(agentDir, process.env.HOME, root);
const target = 'offline-regression-fixture';
const task = `Offline regression input ${randomUUID()}; no provider response is requested.`;
const parentId = 'offline-parent-fixture';
const modulePath = file => import(pathToFileURL(path.join(root, file)));
const shared = file => modulePath(`src/runs/shared/${file}.js`);
const toolNames = tools => tools.map(tool => tool.name);
const skillIds = skills => skills.map(skill => `${skill.name}:${skill.path}`);
const absoluteExtension = file => path.resolve(cwd, file.startsWith('~/') ? path.join(process.env.HOME, file.slice(2)) : file);

function inventory(discovered, findings) {
  const agents = discovered.agents;
  compareSet(findings, 'role identities', toolNames(agents), [...expectations.keys()]);
  const identities = agents.map(({ name, source, filePath, runner }) => {
    const expected = expectations.get(name);
    if (expected) {
      compare(findings, `${name} source`, source, expected.source);
      compare(findings, `${name} file`, filePath, expected.filePath);
      compare(findings, `${name} native runner`, runner?.type ?? 'pi', 'pi');
    }
    return { name, source, filePath };
  });
  for (const dir of discovered.directories) if (['unreadable', 'not-directory'].includes(dir.state)) {
    findings.push({ field: 'agent discovery directory', path: dir.path, actual: dir.state });
  }
  for (const item of discovered.agentDiagnostics ?? []) {
    findings.push({ field: 'agent discovery diagnostic', role: item.name, path: item.filePath });
  }
  return identities;
}

function checkPermissions(findings, label, tools, decide) {
  const count = findings.length;
  for (const tool of tools) compare(findings, `${label} permission ${tool}`, decide(tool), 'allow');
  return findings.length === count;
}

function checkContract(role, c, findings, model, unavailable) {
  const expected = expectations.get(role);
  const value = (field, actual, required) => compare(findings, `${role} ${field}`, actual, required);
  const names = (field, actual, required) => compareSet(findings, `${role} ${field}`, actual, required);
  value('identity', c.agent.name, role);
  value('source', c.agent.source, expected.source);
  value('file', c.agent.filePath, expected.filePath);
  value('context', c.context, expected.context);
  value('model', c.model, `${model}:${expected.thinking}`);
  value('thinking', c.thinking, expected.thinking);
  value('prompt mode', c.systemPromptMode, expected.promptMode);
  value('project inheritance', c.inheritProjectContext, true);
  value('global inheritance', c.inheritGlobalContext, true);
  value('ambient skill inheritance', c.inheritSkills, false);
  value('ambient extensions disabled', c.tools.disableAmbientExtensions, true);
  value('explicit allowlist', c.tools.explicitAllowlist, true);
  value('fanout', c.tools.fanoutAuthorized, false);
  value('supervisor bridge', c.intercomBridge.active, true);
  names('extensions', c.tools.configuredExtensions.map(absoluteExtension), expected.extensions);
  names('direct MCP selections', c.tools.effectiveMcpTools, []);
  names('missing skills', c.skills.missing, []);
  names('skills', skillIds(c.skills.resolved), skillIds(expected.skills));
  names('tool grants', c.tools.effectiveAllowlist, expected.tools);
  const diagnostics = c.diagnostics.map(({ code, severity, message }) => {
    if (code === 'host_required' && severity === 'host-required') {
      // The API uses the same code for several host gaps. Only fork history is outside metadata coverage.
      const exactFork = role === 'oracle' && c.context === 'fork'
        && message === 'Exact fork session branching requires Pi host session snapshots.';
      if (exactFork) return { code, severity, scope: 'fork-history' };
      unavailable.push({ field: `${role} preflight diagnostic`, code, severity });
    } else findings.push({ field: `${role} preflight diagnostic`, code, severity });
    return { code, severity };
  });
  if (diagnostics.filter(d => d.scope === 'fork-history').length > 1) {
    unavailable.push({ field: `${role} ambiguous fork-history diagnostics` });
  }
  return { role, source: c.agent.source, context: c.context, model: c.model, skills: c.skills.resolved.map(skill => skill.name), diagnostics };
}

function createFork(pi, loader) {
  const parent = pi.SessionManager.create(cwd, '/tmp/fixture-fork');
  const parentSessionId = parent.getSessionId();
  const parentSessionFile = parent.getSessionFile();
  const stamp = Date.now() - 2000;
  const user = `Synthetic previous turn ${randomUUID()}`;
  const assistant = `Synthetic earlier acknowledgement ${randomUUID()}`;
  const parentTool = 'subagent';
  const project = loader.getAgentsFiles().agentsFiles.map(({ path, content }) =>
    `<project_instructions path="${path}">\n${content}\n</project_instructions>`).join('\n');
  parent.appendMessage({ role: 'system', timestamp: stamp, content: '',
    sections: { preamble: 'Offline fixture parent', addendum: loader.getAppendSystemPrompt().join('\n'), project_context: project },
    toolsAdded: [{ name: parentTool, description: 'Parent fixture declaration only', parameters: { type: 'object', properties: {} } }] });
  parent.appendMessage({ role: 'user', timestamp: stamp + 1, content: [{ type: 'text', text: user }] });
  const leaf = parent.appendMessage({ role: 'assistant', timestamp: stamp + 2, ...parentModel, model: parentModel.id,
    api: 'openai-codex-responses', content: [{ type: 'text', text: assistant }], stopReason: 'stop',
    usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0,
      cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } } });
  const sessionFile = parent.createBranchedSession(leaf);
  const forkedAt = Date.parse(parent.getHeader()?.timestamp ?? '');
  if (!sessionFile || !fs.existsSync(sessionFile) || !(stamp + 2 < forkedAt)) throw Error('synthetic fork was not persisted with earlier history');
  return { sessionFile, parentSessionId, parentSessionFile, forkedAt, stamp, user, assistant, parentTool };
}

function safeStart(session, ai, branch) {
  const prior = session.agent.state.messages.filter(message => message.role === 'assistant' || message.role === 'user');
  const opened = Boolean(branch && session.sessionManager.getSessionFile() === branch.sessionFile);
  if (!opened) {
    if (prior.length) throw Error('unexpected prior history without the synthetic branch');
    return false;
  }
  const [user, assistant] = prior;
  if (prior.length !== 2 || user.role !== 'user' || user.timestamp !== branch.stamp + 1
      || ai.contentText(user.content) !== branch.user || assistant.role !== 'assistant'
      || assistant.timestamp !== branch.stamp + 2 || assistant.stopReason !== 'stop'
      || assistant.errorMessage !== undefined || ai.contentText(assistant.content) !== branch.assistant
      || assistant.provider !== parentModel.provider || assistant.model !== parentModel.id || assistant.usage?.totalTokens !== 0
      || Date.parse(session.sessionManager.getHeader()?.timestamp ?? '') !== branch.forkedAt
      || session.settingsManager.getCompactionSettings(session.model).enabled !== false) {
    throw Error('unexpected history or compaction policy at the fork capture boundary');
  }
  return true;
}

function supportsDeferredWeb(model) {
  return model?.api === 'openai-codex-responses' && model.compat?.supportsMidConvoSystemMessages === true
    && (model.compat.supportsAdditionalTools === true || model.compat.supportsToolSearch === true);
}

function toolSnapshot(session) {
  return { all: session.getAllTools(), active: session.getActiveToolNames(), callable: session.getCallableToolNames() };
}

function checkOrigins(findings, all, tools, label = '') {
  for (const name of tools) {
    const pkg = name.startsWith('ctx_') ? 'memory' : name === 'mcp' ? 'mcp'
      : webTools.includes(name) || name === 'web_enable' ? 'web'
        : /^(aft_|ast_grep_|bash(?:_|$)|read$|edit$|write$|grep$)/.test(name) ? 'aft' : undefined;
    const origin = pkg ? path.join(agentDir, 'npm/node_modules', packages[pkg]) : name === 'find' ? 'builtin:find'
      : ['watchdog_diff', 'contact_supervisor'].includes(name) ? '<inline:pi-subagents:prompt-runtime>' : undefined;
    if (!origin) throw Error('unknown required tool provider in the offline policy');
    compare(findings, `${label}${name} provider`, all.find(tool => tool.name === name)?.sourceInfo?.path, origin);
  }
}

async function activateWeb(session, observed, expected, fixture, findings, decide) {
  // This direct call does not go through Pi's `tool_call` permission hook.
  if (!checkPermissions(findings, 'activation', expected.tools, decide)) return { tool: 'web_enable', calls: 0 };
  const loader = session.agent.state.tools.find(tool => tool.name === 'web_enable');
  if (typeof loader?.execute !== 'function') throw Error('registered Web loader is not executable at activation');
  let calls = 0;
  const activate = () => {
    if (++calls !== 1) throw Error('Web loader re-execution is outside the fixture');
    return loader.execute('offline-web-activation', {}, new AbortController().signal);
  };
  const result = fixture?.activateWeb ? await fixture.activateWeb(activate) : await activate();
  const next = toolSnapshot(session);
  const added = next.active.filter(name => !observed.active.includes(name));
  const removed = observed.active.filter(name => !next.active.includes(name));
  compareSet(findings, 'activation additions', added, webTools);
  compareSet(findings, 'activation removals', removed, []);
  compareSet(findings, 'after activation callable', next.callable, expected.tools.filter(name => name !== 'contact_supervisor'));
  compareSet(findings, 'after activation registrations', toolNames(next.all), toolNames(observed.all));
  checkOrigins(findings, next.all, expected.tools, 'after activation ');
  compare(findings, 'activation loader calls', calls, 1);
  if (calls) compare(findings, 'activation result is successful', Boolean(result && result.isError !== true), true);
  return { tool: 'web_enable', calls, added, removed, active: next.active, callable: next.callable,
    registered: next.all.filter(tool => expected.tools.includes(tool.name)).map(tool => ({ name: tool.name, source: tool.sourceInfo?.path ?? null })) };
}

export async function run({ name, sources, markers, fixture }) {
  const findings = [];
  const report = { case: name, status: 'pass', phase: 'inventory', findings };
  const unavailable = [];
  const finish = () => {
    if (unavailable.length) { report.status = 'unavailable'; report.unavailable = unavailable; }
    else if (findings.length) report.status = 'violation';
    return report;
  };
  await fixture?.beforeDiscovery?.();
  const { discoverAgentSnapshot } = await modulePath('src/agents/agents.js');
  const preferredProvider = parentModel.provider;
  const { effective } = discoverAgentSnapshot(cwd, 'both', preferredProvider, { includeChains: false, projectTrusted: true });
  const origins = inventory(effective, findings);
  if (name === 'inventory' || findings.length) report.origins = origins;
  if (findings.length) return finish();

  const { loadConfig } = await modulePath('src/extension/config.js');
  const config = loadConfig();
  const { resolvePermissionRules, permissionDecision } = await shared('permissions');
  const definitions = new Map(effective.agents.map(agent => [agent.name, agent]));
  const rulesFor = role => resolvePermissionRules(config.permissions, definitions.get(role).permissions);
  report.phase = 'preflight';
  const pi = await import('@earendil-works/pi-coding-agent');
  const ai = await import('@earendil-works/pi-ai');
  const catalog = await pi.ModelRuntime.create({ modelsPath: null, credentials: new ai.InMemoryCredentialStore(), allowModelNetwork: false });
  const availableModels = catalog.getAllModels();
  const knownProviders = () => catalog.getProviders().map(provider => provider.id);
  const require = createRequire(path.join(root, 'package.json'));
  const { resolveSubagentLaunchContract } = await import(pathToFileURL(require.resolve('pi-subagents/preflight')));
  const roles = name === 'inventory' ? [...expectations.keys()] : [name];
  report.contracts = [];
  const parentSessionFile = '/tmp/fixture-parent.jsonl';
  fs.writeFileSync(parentSessionFile, '', { flag: 'wx' });
  async function preflight(role, inheritedParent) {
    const input = { agent: role, agentScope: 'both', cwd, projectTrusted: true, task,
      parentModel: inheritedParent, preferredProvider, availableModels, knownProviders,
      parentSessionFile, parentLeafId: 'fixture-leaf', parentSessionId: parentId,
      sessionRoot: '/tmp/offline-preflight', orchestratorTarget: target };
    await fixture?.preflightInput?.(input);
    const result = await resolveSubagentLaunchContract(input);
    if (!result.ok) {
      findings.push({ field: `${role} preflight`, actual: result.code, diagnostics: result.diagnostics.map(d => d.code) });
      return;
    }
    const parent = `${inheritedParent.provider}/${inheritedParent.id}`;
    const expectedModel = role === 'reviewer' ? parent : expectations.get(role).model;
    const permissionRules = rulesFor(role);
    checkPermissions(findings, role, expectations.get(role).tools, tool => permissionDecision(permissionRules, tool));
    report.contracts.push({ ...checkContract(role, result.contract, findings, expectedModel, unavailable), parent });
    return result.contract;
  }
  let contract;
  for (const role of roles) contract = await preflight(role, parentModel);
  if (name === 'inventory') await preflight('reviewer', alternateParent);
  if (findings.length || unavailable.length || name === 'inventory') return finish();

  report.phase = 'sources';
  const settingsManager = pi.SettingsManager.create(cwd, agentDir, { projectTrusted: true });
  const loader = new pi.DefaultResourceLoader({ cwd, agentDir, settingsManager, noExtensions: true,
    noSkills: true, noPromptTemplates: true, noThemes: true });
  await loader.reload();
  const observedSources = loader.getAgentsFiles().agentsFiles;
  for (const [index, source] of sources.slice(0, 2).entries()) {
    compare(findings, `${source} loaded with marker`, observedSources.some(f => f.path === source && f.content.includes(markers[index])), true);
  }
  compare(findings, 'primary APPEND loaded with marker', loader.getAppendSystemPrompt().some(text => text.includes(markers[2])), true);
  if (findings.length) return finish();

  const definition = definitions.get(name);
  const { resolveSkills } = await modulePath('src/agents/skills.js');
  const { buildEffectiveSystemPrompt } = await shared('effective-system-prompt');
  const { buildRunnerChildLaunch } = await modulePath('src/runs/background/runner-child-launch.js');
  const { resolveIntercomBridge, applyIntercomBridgeToAgent } = await modulePath('src/intercom/intercom-bridge.js');
  const permissionRules = rulesFor(name);
  const resolved = resolveSkills(definition.skills, cwd, definition.skillPath, path.dirname(definition.filePath));
  const bridge = resolveIntercomBridge({ config: config.intercomBridge, context: contract.context, orchestratorTarget: target });
  const marked = { ...definition, systemPrompt: `${definition.systemPrompt}\n\n${markers[3]}` };
  const step = { ...applyIntercomBridgeToAgent(marked, bridge), agent: name, cwd, context: contract.context,
    parentSessionId: parentId, permissionRules };
  const branch = contract.context === 'fork' ? createFork(pi, loader) : undefined;
  if (branch) Object.assign(step, { parentSessionFile: branch.parentSessionFile,
    parentSessionId: branch.parentSessionId, sessionFile: branch.sessionFile });
  const { applyThinkingSuffix } = await shared('child-tool-plan');
  const { resolveEffectiveSubagentModel, resolveModelSelection } = await shared('model-resolution');
  const preferred = definition.modelProvider ?? preferredProvider;
  const candidates = availableModels.map(model => ({ ...model, fullId: `${model.provider}/${model.id}` }));
  const primary = resolveEffectiveSubagentModel(undefined, step.model, parentModel, candidates, preferred, { knownProviders });
  const model = applyThinkingSuffix(resolveModelSelection(primary, candidates, preferred, { knownProviders }).model, step.thinking);
  step.systemPrompt = buildEffectiveSystemPrompt({ agent: step, resolvedSkills: resolved.resolved, cwd });
  const ctx = { cwd, projectTrusted: true, flatIndex: 0, id: `offline-${randomUUID()}`, orchestratorIntercomTarget: target };
  const attempt = { model, sessionEnabled: true, sessionDir: '/tmp/child' };
  const launch = buildRunnerChildLaunch(step, ctx, attempt);
  report.phase = 'launch';
  compareSet(findings, 'launch skills', skillIds(resolved.resolved), skillIds(contract.skills.resolved));
  compareSet(findings, 'launch missing skills', resolved.missing, []);
  compareSet(findings, 'launch tools', launch.session.tools, contract.tools.effectiveAllowlist);
  compareSet(findings, 'launch extensions', launch.toolPlan.configuredExtensions.map(absoluteExtension), contract.tools.configuredExtensions.map(absoluteExtension));
  compare(findings, 'launch model', launch.session.model, contract.model);
  compare(findings, 'launch role', launch.config.agent, contract.agent.name);
  compare(findings, 'launch ambient extensions', launch.session.ambientExtensions, !contract.tools.disableAmbientExtensions);
  compare(findings, 'launch bridge', Boolean(launch.config.orchestratorTarget), contract.intercomBridge.active);
  compare(findings, 'launch inherited project', launch.config.inheritProjectContext, contract.inheritProjectContext);
  compare(findings, 'launch inherited global', launch.config.inheritGlobalContext, contract.inheritGlobalContext);
  compare(findings, 'launch inherited skills', launch.config.inheritSkills, contract.inheritSkills);
  compare(findings, 'launch storage', launch.session.storage.kind, branch ? 'file' : 'dir');
  compare(findings, 'launch fork projection', Boolean(launch.config.forkCacheKey), contract.context === 'fork');
  compare(findings, 'launch parent file', launch.session.parentSessionFile, branch?.parentSessionFile);
  const ruleEntries = rules => Object.entries(rules ?? {}).map(([tool, decision]) => `${tool}:${decision}`);
  compareSet(findings, 'launch permission rules', ruleEntries(launch.config.permissions?.rules), ruleEntries(permissionRules));
  if (findings.length) return finish();

  await fixture?.afterPreflight?.({ step, ctx, attempt, launch });
  const effectiveLaunch = fixture?.rebuild ? buildRunnerChildLaunch(step, ctx, attempt) : launch;
  report.phase = 'capture';
  const decide = tool => permissionDecision(effectiveLaunch.config.permissions?.rules, tool);
  await capture({ pi, ai, launch: effectiveLaunch, sources, markers, contract, report, branch, fixture, unavailable, decide });
  return finish();
}

async function capture({ pi, ai, launch, sources, markers, contract, report, branch, fixture, unavailable, decide }) {
  const findings = report.findings;
  const role = contract.agent.name;
  const expected = expectations.get(role);
  const mutationTools = ['worker', 'delegate'].includes(role) ? ['aft_move', 'aft_delete'] : [];
  const { createDefaultChildSessionFactory } = await shared('child-session');
  let session, extensions, child;
  const events = [];
  const lifecycle = [];
  const hooks = [...launch.session.hooks, { name: 'offline-lifecycle-observer', factory: api => {
    for (const event of ['session_start', 'before_agent_start', 'agent_start', 'session_shutdown']) {
      api.on(event, () => { lifecycle.push(event); });
    }
  } }];
  const factory = createDefaultChildSessionFactory({ loadPiCodingAgent: async () => ({ ...pi, createAgentSession: async opts => {
    // A real prior assistant message makes Pi's preparation eligible for auto-compaction.
    if (branch) opts.settingsManager.applyOverrides({ compaction: { enabled: false } });
    const result = await pi.createAgentSession(opts);
    extensions = result.extensionsResult;
    session = result.session;
    return result;
  } }) });
  try {
    process.env.PI_SUBAGENT_CHILD = '1';
    child = await factory.create({ ...launch.session, hooks, onExtensionError: item => events.push({ event: item.event, path: item.extensionPath }) });
    if (!session || typeof session._prepareRun !== 'function' || typeof session.agent?.prompt !== 'function'
        || typeof session.agent.streamFunction !== 'function' || session.agent.getApiKey !== undefined) {
      throw Error('unsupported short capture boundary before preparation');
    }
    if (mutationTools.length && typeof session.getToolDefinition !== 'function') {
      throw Error('unsupported raw tool definition lookup');
    }
    await fixture?.afterSession?.(session);
    const openedBranch = safeStart(session, ai, branch);
    if (role === 'researcher' && (!supportsDeferredWeb(session.model)
        || session.sessionManager.buildSessionProjection().messages.length !== 0)) {
      unavailable.push({ field: 'deferred Web prerequisite', adapterSupportsDeferred: supportsDeferredWeb(session.model),
        historyEmpty: session.sessionManager.buildSessionProjection().messages.length === 0 });
      return;
    }
    const agent = session.agent;
    const stop = `offline-observer-stop-${randomUUID()}`;
    let captures = 0, observed, starts = 0, intentional = 0, toolExecutions = 0;
    const unsub = agent.subscribe(event => {
      if (event.type === 'agent_start') starts++;
      if (event.type === 'tool_execution_start') toolExecutions++;
      if (event.type === 'message_end' && event.message.role === 'assistant' && event.message.stopReason === 'error'
          && event.message.errorMessage === stop) intentional++;
    });
    try {
      const observer = (model, context, options) => {
        captures++;
        if (options.apiKey !== undefined) throw Error('credential value at observer');
        observed = { model, messages: context.messages, ...toolSnapshot(session) };
        if (mutationTools.length) {
          observed.rawHandlers = Object.fromEntries(mutationTools.map(name => [name, typeof session.getToolDefinition(name)?.execute === 'function']));
        }
        throw Error(stop);
      };
      agent.streamFunction = observer;
      const messages = await session._prepareRun({ messageType: 'user', prompt: task });
      if (agent.streamFunction !== observer || agent.getApiKey !== undefined) throw Error('capture boundary changed during preparation');
      await agent.prompt(messages);
    } finally { unsub(); }
    if (captures !== 1 || intentional !== 1 || starts !== 1 || toolExecutions !== 0 || !observed || agent.state.errorMessage !== stop) {
      throw Error('short capture did not produce exactly one intentional stop');
    }
    const request = observed.messages;
    const matchingInputs = request.filter(message => message.role === 'user' && ai.contentText(message.content).includes(task));
    compare(findings, 'observer input occurrences', matchingInputs.length, 1);
    compare(findings, 'observed model', `${observed.model.provider}/${observed.model.id}`, expected.model);
    compare(findings, 'observed thinking', session.thinkingLevel, contract.thinking);
    const system = ai.getCurrentSystemPrompt(request);
    const visibility = markers.map(marker => system.includes(marker));
    let catalogText = system;
    let inherited = [];
    if (branch) {
      const own = matchingInputs[0];
      inherited = request.slice(0, request.indexOf(own)).filter(message => message.timestamp < branch.forkedAt);
      catalogText = ai.contentText(own?.content ?? []);
      // Context extensions can add metadata to both messages; look for the unique payloads in order.
      const priorUser = inherited.findIndex(message => message.role === 'user' && ai.contentText(message.content).includes(branch.user));
      const priorAssistant = inherited.findIndex(message => message.role === 'assistant' && ai.contentText(message.content).includes(branch.assistant));
      report.fork = { openedBranch, primaryInPrefix: ai.getCurrentSystemPrompt(inherited).includes(markers[2]),
        priorTurn: priorUser >= 0 && priorAssistant > priorUser,
        roleOnNewTask: catalogText.includes(markers[3]), compactionDisabled: session.settingsManager.getCompactionSettings(session.model).enabled === false };
      for (const [field, value] of Object.entries(report.fork)) compare(findings, `fork ${field}`, value, true);
    } else {
      for (const [index, expected] of [true, true, false, true].entries()) {
        compare(findings, `prompt ${['project', 'global', 'primary', 'role'][index]}`, visibility[index], expected);
      }
    }
    if (role === 'delegate') {
      const sections = ai.getCurrentSystemMessage(request)?.sections;
      const native = path.join(process.env.PI_SUBAGENTS_PI_CODING_AGENT_PACKAGE_ROOT, 'dist/core/system-prompt.js');
      const { buildSystemPromptSections } = await import(pathToFileURL(native));
      const base = buildSystemPromptSections({ cwd }).preamble;
      report.append = { roleInAddendum: Boolean(sections?.addendum?.includes(markers[3])), standardBase: Boolean(base && sections?.preamble === base) };
      for (const [field, value] of Object.entries(report.append)) compare(findings, `append ${field}`, value, true);
    }
    const catalog = [...catalogText.matchAll(/<name>([^<]+)<\/name>\s*<description>[\s\S]*?<\/description>\s*<location>([^<]+)<\/location>/g)].map(([, name, path]) => ({ name, path }));
    compareSet(findings, 'prompt skills', skillIds(catalog), skillIds(contract.skills.resolved));
    const { all, active, callable } = observed;
    const declared = toolNames(ai.getCurrentTools(request));
    const diag = launch.capture.toolDiagnostic();
    compareSet(findings, 'registered required', toolNames(all).filter(name => expected.tools.includes(name)), expected.tools);
    const initial = role === 'researcher' ? expected.tools.filter(name => !webTools.includes(name)) : expected.tools;
    compareSet(findings, 'active', active, initial);
    // Supervisor contact is model-only; other tools must not be able to relay a message.
    compareSet(findings, 'callable', callable, initial.filter(name => name !== 'contact_supervisor'));
    const retainedParentTool = branch && ai.getCurrentTools(inherited).some(tool => tool.name === branch.parentTool)
      && !request.some(message => message.role === 'system' && !inherited.includes(message)
        && message.toolsAdded?.some(tool => tool.name === branch.parentTool));
    const ownDeclared = retainedParentTool ? declared.filter(name => name !== branch.parentTool) : declared;
    compareSet(findings, 'declared vs active', ownDeclared, active);
    for (const key of ['missing', 'undeclared', 'uncallable']) {
      if (diag?.[key]?.length) findings.push({ field: `native ${key}`, [key]: [...diag[key]].sort() });
    }
    checkOrigins(findings, all, expected.tools);
    for (const [name, executable] of Object.entries(observed.rawHandlers ?? {})) {
      compare(findings, `${name} raw execute handler`, executable, true);
    }
    const startup = extensions.errors.map(error => ({ event: 'extension load', path: error.path }));
    const loadedExtensions = extensions.extensions.map(extension => extension.resolvedPath).filter(file => path.isAbsolute(file));
    compareSet(findings, 'loaded extensions', loadedExtensions, expected.extensions);
    findings.push(...startup, ...events);
    report.observed = { sources, prompt: visibility, skills: toolNames(catalog),
      ...(observed.rawHandlers ? { rawHandlers: observed.rawHandlers } : {}),
      registered: all.filter(tool => expected.tools.includes(tool.name)).map(tool => ({ name: tool.name, source: tool.sourceInfo?.path ?? null })),
      active, callable, declared, native: diag ? { missing: diag.missing, undeclared: diag.undeclared, uncallable: diag.uncallable } : null,
      unexpectedTools: all.filter(tool => !expected.tools.includes(tool.name) && callable.includes(tool.name)).map(tool => ({ name: tool.name, exposure: tool.exposure })),
      captured: true, intentionalStop: true, toolExecutions, loadedExtensions, lifecycle };
    if (role === 'researcher' && !findings.length) {
      report.phase = 'activation';
      report.activation = await activateWeb(session, observed, expected, fixture, findings, decide);
    }
  } finally {
    try { await child?.dispose(); } finally { await factory.dispose(); }
  }
  for (const item of events) if (!findings.includes(item)) findings.push(item);
  for (const event of ['session_start', 'before_agent_start', 'agent_start', 'session_shutdown']) {
    compare(findings, `observed ${event}`, lifecycle.includes(event), true);
  }
}
