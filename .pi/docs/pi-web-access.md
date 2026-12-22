# Local pi-web-access configuration

This guide describes the local `pi-web-access` configuration.
The search providers below are backends of the extension, not the model providers selected in Pi.
For tool visibility in child sessions, see [pi-subagents.md](pi-subagents.md#web-permissions-and-deferred-activation).

## Goal

Give the agent reliable web access so it can find relevant information efficiently and check important claims against the original sources. Judge configuration choices by whether they help the agent find and verify useful evidence, not by the number of providers, links or summaries they produce. Weigh wider coverage against latency, quota use and the amount of material the agent must sift through.

## Configuration file

Keep a single configuration file at `~/.config/pi/web-search.json`.
Pi starts with `XDG_CONFIG_HOME=~/.config` and without `PI_CODING_AGENT_DIR`.
In this environment the extension uses the XDG file if it exists.
It falls back to `~/.pi/web-search.json` only if the XDG file is absent, and never merges the two files.
If neither file exists, the extension uses defaults without creating a file and targets the XDG path when it later saves a setting.

The XDG location avoids a second config silently taking precedence over the intended settings.
Selecting a provider in the Curator saves it as the default.
For example, selecting **All** can replace the explicit `provider` list in the config; it is not just a choice for the current search.
For a one-off choice, pass `provider` to `web_search` instead.

If `PI_CODING_AGENT_DIR` has a non-empty value, the extension uses `web-search.json` in that directory instead.
If both `PI_CODING_AGENT_DIR` and `XDG_CONFIG_HOME` are unset or empty, it prefers an existing `~/.pi/agent/web-search.json` and falls back to an existing `~/.pi/web-search.json`.
If neither exists in that case, it saves new settings to `~/.pi/agent/web-search.json`.
Pi's own default agent directory does not populate `PI_CODING_AGENT_DIR`.
See the [installed path resolver](../agent/npm/node_modules/pi-web-access/utils.ts#L11-L37).

The extension parses strict JSON.
Leave settings at their defaults unless an override is needed.
Document each added setting here, including its effect and why it is set.
Restart Pi after moving the file or changing settings.
A running process can keep using the former path and may recreate the old file when it saves a setting.
The fetched-content cache defaults to `web-search-cache/` under the selected configuration directory unless `PI_WEB_ACCESS_CACHE_ROOT` overrides it.
A change of directory does not migrate cached fetch results.

## Selected settings

```json
{
  "provider": ["exa", "openai", "parallel-mcp", "degoog", "duckduckgo", "keenable", "anysearch"],
  "fetchRouting": {
    "providers": ["http", "jina"],
    "allowRemoteHostedProviders": true
  }
}
```

| Setting | Why it is set | If omitted |
| --- | --- | --- |
| `provider` | Collect results from every backend that needs no new local setup. The array includes the six anonymous backends and OpenAI using the existing Codex login. It is a default, not a restriction on explicit per-call choices. | Without `searchRouting`, `auto` tries providers sequentially and returns the first nonempty answer or result set. SearXNG comes first if configured. With active Codex (or `openai` with ChatGPT OAuth), OpenAI comes before Exa; with OpenCode Go/DeepSeek, Exa comes first. |

The workflow and browser options use the extension defaults. Ordinary search runs with `workflow: "none"`: it does not open the curator or request a separate summary. Browser-cookie access is off unless separately enabled via the environment. If you explicitly open the local curator, it normally opens the browser automatically.

**Each search query that uses the default attempts every provider in `provider` in parallel.** A `web_search` call containing several queries does this separately for each query; `source_check` uses the same provider selection. An explicit per-call `provider` overrides the list; `auto` uses the configured default. The extension waits for the provider calls to settle, combines successful results and deduplicates by URL. If all providers fail, that query fails. This sends the query to more services and can use more quota than `auto`; the response can also wait for a slower backend.

In the default `web_search` workflow, provider failures appear in the query's answer or error. The `source_check` response lists only whole-query failures as search errors. For partial failures, retrieve its `responseId` with `get_search_content` and look for `Provider errors` in the stored `summary`.

`searchRouting` is absent because a sequential fallback route is not the selected behavior. Removing only its `providers` field would make the configuration invalid: `searchRouting` requires that array and `fallbackOn`. Its `useCurrentModel` flag does not control OpenAI in the parallel list. Do not substitute `provider: "all"`: it uses an internal subset and omits the five explicit-only anonymous providers. See the installed [config parser](../agent/npm/node_modules/pi-web-access/dist/index.js#L24554-L24664), [parallel dispatch](../agent/npm/node_modules/pi-web-access/dist/index.js#L24999-L25074) and [`auto` order](../agent/npm/node_modules/pi-web-access/dist/index.js#L25146-L25212).

## Page reading fallback

`fetchRouting.providers` keeps direct HTTP first and Jina Reader as the only fallback in the ordinary page-reading route. The agent can read some public articles and discussions whose text is not available through direct extraction, without choosing a different tool or supplying an API key. A successful direct read ends the route; Jina is tried only after a recoverable failure. It does not run if direct extraction returns the wrong text without reporting an error.

`fetchRouting.allowRemoteHostedProviders: true` permits this fallback to send the page URL to Jina, which fetches the page from its own infrastructure. Without this flag, the extension skips Jina for remote URLs. The explicit two-entry list excludes all other hosted fallback services. Raw reads, authenticated reads, and same-origin-only reads do not use Jina. This route does not change search providers or the `none` workflow. See the installed [fetch routing](../agent/npm/node_modules/pi-web-access/dist/index.js#L11657-L11757) and [Jina Reader request](../agent/npm/node_modules/pi-web-access/dist/index.js#L11304-L11341).

## Provider availability

The tables cover all 48 search IDs accepted by version 0.48.0. `auto` and `all` are selection modes, not backends. The local availability snapshot is for **2026-11-26**. A selected provider has a supported access path without new setup; that does not guarantee that the remote service will return results from this network. Exa returned sources in ordinary research. The other selected providers were classified from the installed implementation, published provider contracts where available, and local credential metadata, not from live search results.

### Selected: no new setup

| ID | Why it is eligible | Limits |
| --- | --- | --- |
| `exa` | [Public Exa MCP](https://exa.ai/docs/get-started/exa-mcp) is used without an Exa API key. | The anonymous service is rate-limited. |
| `openai` | Uses the existing Pi `openai-codex` login and selects a search model separately from the active agent model. No new login or API key is needed. | Requires working Codex authorization, a search-capable model and available account quota. It can use Codex even while the agent runs DeepSeek through OpenCode Go. |
| `parallel-mcp` | [Public Parallel Search MCP](https://docs.parallel.ai/integrations/mcp/search-mcp) has anonymous access. Version 0.48.0 uses the legacy endpoint, which [Parallel still documents as running](https://docs.parallel.ai/integrations/mcp/quickstart#migration-from-the-search-mcp-and-task-mcp). | Rate-limited. The separate `parallel` REST provider requires a key. |
| `degoog` | The extension defaults to the public `https://degoog.org` instance and uses its [JSON search API](https://degoog-org.github.io/docs/api.html). No endpoint or key needs to be set locally. | Instance limits and engine availability apply. Other instances may enable authentication. |
| `duckduckgo` | Uses [DuckDuckGo's public HTML search](https://duckduckgo.com/duckduckgo-help-pages/features/non-javascript). | The extension spaces requests, caps their frequency and backs off after a bot check. An IP-level block can temporarily make it unavailable. |
| `keenable` | Uses Keenable's [public `/v1/search/public` endpoint](https://docs.keenable.ai/guides/keyless-access). | Anonymous requests share per-IP limits. |
| `anysearch` | [AnySearch supports anonymous `/v1/search` requests](https://www.anysearch.com/docs/auth.md). | Anonymous requests use per-IP limits and a daily free quota. |

In the independent OpenAI path, the extension looks for Pi credentials through `openai-codex` and then `openai`, unless `openaiSearchProviders` changes that order. If neither works as a credential source, it can use `OPENAI_API_KEY` or `openaiApiKey`. The active agent model is not used to choose a credential in this path. OpenAI's automatic search model selection prefers Luna-family models from the relevant Pi catalog, unless `openaiSearchModel` is set. See the [installed auth/model selection](../agent/npm/node_modules/pi-web-access/openai-search.ts#L293-L374).

### Not available locally: other prerequisites

| ID | Missing local prerequisite |
| --- | --- |
| `searxng` | A SearXNG JSON search endpoint (`searxngBaseUrl` or `SEARXNG_BASE_URL`). |
| `firecrawl` | A Firecrawl API base URL (`firecrawlBaseUrl` or `FIRECRAWL_BASE_URL`). A hosted or protected instance also needs credentials. |
| `ninerouter` | A 9router base URL (`ninerouterBaseUrl` or `NINEROUTER_BASE_URL`) with search configured; a protected gateway also needs a key. |
| `brightdata` | Both `BRIGHTDATA_API_KEY` and a SERP zone (`BRIGHTDATA_SERP_ZONE`), or their config equivalents. A Web Unlocker zone is not a SERP zone. |
| `cloudflare` | A Cloudflare account ID and API token with Workers AI Read and AI Gateway Read, plus access to a search backend through the gateway. |
| `gemini` | No Gemini API key, Google Application Default Credentials setup or authenticated Gemini gateway is configured. The separate Gemini Web path needs explicitly enabled browser cookies and an existing Gemini sign-in. |
| `kimi` | Pi authentication for a Kimi Code Plan (the package checks `kimi-coding` and `kimi-code`). |
| `xai` | Pi credentials for `xai`, or `XAI_API_KEY` / `xaiApiKey` for standalone search. |

### Not available locally: missing API credentials

None of these providers has its required search credential configured in this setup. The table gives the environment variable for each; the [installed configuration reference](../agent/npm/node_modules/pi-web-access/README.md#configuration) lists the corresponding JSON keys and provider-specific options.

| ID | Credential | ID | Credential |
| --- | --- | --- | --- |
| `autom` | `AUTOM_API_KEY` | `baizhi` | `BAIZHI_API_KEY` |
| `bocha` | `BOCHA_API_KEY` | `brave` | `BRAVE_API_KEY` |
| `ceramic` | `CERAMIC_API_KEY` | `cloro` | `CLORO_API_KEY` |
| `deepseek` | `DEEPSEEK_API_KEY`, not OpenCode Go credentials | `jina` | `JINA_API_KEY` for Search; Jina Reader is separate |
| `kagi` | `KAGI_API_KEY` | `linkup` | `LINKUP_API_KEY` |
| `mistral` | `MISTRAL_API_KEY` | `ollama` | `OLLAMA_API_KEY` for Ollama Cloud, not a local daemon |
| `outcrawl` | `OUTCRAWL_API_KEY` | `parallel` | `PARALLEL_API_KEY` for REST; `parallel-mcp` is separate |
| `perplexity` | `PERPLEXITY_API_KEY` | `querit` | `QUERIT_API_KEY` |
| `search1api` | `SEARCH1API_KEY` | `searchapi` | `SEARCHAPI_API_KEY` |
| `searchinfinity` | `SEARCHINFINITY_API_KEY` | `serpapi` | `SERPAPI_KEY` |
| `serpbase` | `SERPBASE_API_KEY` | `serpdive` | `SERPDIVE_API_KEY` |
| `serper` | `SERPER_API_KEY` | `serply` | `SERPLY_API_KEY` |
| `sofya` | `SOFYA_API_KEY` | `specstream` | `SPECSTREAM_API_KEY` |
| `tabstack` | `TABSTACK_API_KEY` | `tavily` | `TAVILY_API_KEY` or a numbered key (`TAVILY_API_KEY_1` … `TAVILY_API_KEY_20`) |
| `tinyfish` | `TINYFISH_API_KEY` | `valyu` | `VALYU_API_KEY` |
| `xcrawl` | `XCRAWL_API_KEY` | `you` | `YDC_API_KEY` |
| `zai` | `ZAI_API_KEY` for a GLM Coding Plan | | |

For updates, use the installed [search ID list](../agent/npm/node_modules/pi-web-access/dist/index.js#L24532-L24550) and [availability checks](../agent/npm/node_modules/pi-web-access/dist/index.js#L24891-L24942) as the source of truth. Fetch-only providers and PDF parsers are not part of the search list.
