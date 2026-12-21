import path from 'node:path';

// Independent requirements: docs/pi-subagents.md, role, skill, and tool tables.
const base = 'read grep find contact_supervisor aft_search aft_outline aft_zoom aft_callgraph aft_inspect aft_conflicts ast_grep_search ctx_search ctx_expand ctx_reduce mcp';
const shell = 'bash bash_status bash_watch bash_write bash_kill';
const mutation = 'edit aft_move aft_delete aft_safety ast_grep_replace';
const web = 'web_search fetch_content get_search_content source_check';
export const webTools = web.split(' ');
export const runtimeCases = ['reviewer', 'worker', 'delegate', 'researcher', 'oracle'];
const reviewSkills = 'grill-for-unknowns ck-testing writing-for-agents codebase-design';
const executionSkills = 'agent-browser ck-testing writing-for-agents codebase-design';
const luna = 'openai-codex/gpt-6-luna';
const astra = 'openai-codex/gpt-6.3-astra';
export const parentModel = { provider: 'openai-codex', id: 'gpt-6.2-sol' };
export const alternateParent = { provider: 'openai-codex', id: 'gpt-6.3-astra' };

export const packages = {
  aft: '@cortexkit/aft-pi/dist/index.js',
  memory: '@cortexkit/pi-magic-context/dist/index.js',
  mcp: 'pi-mcp-adapter/index.ts',
  openai: '@cortexkit/pi-openai-auth/dist/index.js',
  anthropic: '@cortexkit/pi-anthropic-auth/dist/index.js',
  web: 'pi-web-access/dist/index.js',
};

const roles = {
  scout: [luna, 'low', `${shell} write`, ''],
  worker: [luna, 'max', `${shell} write ${mutation}`, executionSkills],
  delegate: [luna, 'max', `${shell} write ${mutation}`, executionSkills],
  reviewer: [`${parentModel.provider}/${parentModel.id}`, 'max', 'watchdog_diff', reviewSkills],
  oracle: [astra, 'high', `${shell} ${web} web_enable`, reviewSkills],
  researcher: [astra, 'high', `write ${web} web_enable`, ''],
  'evidence-auditor': [astra, 'high', `${web} web_enable`, ''],
  'second-opinion': ['github-copilot/mai-code-2-flash', 'high', `watchdog_diff ${web}`, 'codebase-design'],
  consultant: ['anthropic/claude-sonnet-5-5', 'medium', `watchdog_diff ${web}`, 'codebase-design'],
};

export function policy(agentDir, home, packageRoot) {
  const modulePath = name => path.join(agentDir, 'npm/node_modules', packages[name]);
  const common = ['aft', 'memory', 'mcp', 'openai', 'anthropic'].map(modulePath);
  return new Map(Object.entries(roles).map(([name, [model, thinking, tools, skills]]) => {
    const custom = ['second-opinion', 'consultant'].includes(name);
    return [name, {
      source: custom ? 'user' : 'builtin',
      filePath: path.join(custom ? agentDir : packageRoot, 'agents', `${name}.md`),
      model, thinking,
      context: name === 'oracle' ? 'fork' : 'fresh',
      promptMode: name === 'delegate' ? 'append' : 'replace',
      tools: `${base} ${tools}`.split(' '),
      skills: `${skills} ck-repowise`.trim().split(' ').map(skill => ({ name: skill, path: path.join(
        skill.startsWith('ck-') ? path.join(agentDir, 'skills') : path.join(home, '.agents/skills'), skill, 'SKILL.md'),
      })),
      extensions: tools.includes('web_search') ? [...common, modulePath('web')] : common,
    }];
  }));
}

export function compare(findings, field, actual, expected) {
  if (actual !== expected) findings.push({ field, expected, actual: actual ?? null });
}

export function compareSet(findings, field, actual, expected) {
  const extra = [...new Set(actual)].filter(key => !expected.includes(key)).sort();
  const missing = [...new Set(expected)].filter(key => !actual.includes(key)).sort();
  if (missing.length || extra.length) findings.push({ field, missing, extra });
}
