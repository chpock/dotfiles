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
  "provider": [
    "exa", "openai", "parallel-mcp", "degoog", "duckduckgo", "keenable", "anysearch",
    "tinyfish", "tavily", "querit", "firecrawl", "ollama", "linkup", "valyu", "parallel-rest", "serpapi"
  ],
  "openaiSearchProviders": ["openai"],
  "fetchRouting": {
    "providers": ["http", "jina"],
    "allowRemoteHostedProviders": true
  }
}
```

| Setting | Why it is set | If omitted |
| --- | --- | --- |
| `provider` | Search all 16 backends with a configured credential or a public endpoint that needs no local setup. This prioritizes source coverage without requiring the user to name a provider. | Without `searchRouting`, `auto` tries providers sequentially and returns the first nonempty result. |
| `openaiSearchProviders` | Use the ordinary Pi `openai` provider for the OpenAI search backend. This temporarily excludes `openai-codex` from the credential lookup because of the [local vault-mode incompatibility](#openai-search-authentication). | The extension looks up Pi credentials in the order `openai-codex`, then `openai`. It does not switch credentials after an HTTP error. |

Search defaults to `workflow: "none"`, so it does not open the curator or request a separate summary.
Browser-cookie access is enabled for the configured Chromium profile.

**Each search query that uses the default attempts every provider in `provider` in parallel.**
A `web_search` call containing several queries does this separately for each query; `source_check` uses the same provider selection.
An explicit per-call provider overrides the list. Passing `provider: "auto"` uses the configured default.
The extension waits for the provider calls to settle, combines successful results and deduplicates by URL.
If all providers fail, that query fails.
Compared with the sequential fallback used when no default or routing is configured, this can spend more quota and make the caller wait for a slower backend.
This route can spend account credits and incur charges, including Parallel Search API charges after its free allowance is used.
The provider list does not enforce a spending cap.

For broad research, run searches with different terms and read the strongest primary sources.
If the response is shortened, use `get_search_content` with its `responseId` to check additional results.
Searching multiple indexes improves coverage but cannot guarantee that every relevant page is found.

In the default `web_search` workflow, provider failures appear in the query's answer or error. The `source_check` response lists only whole-query failures as search errors. For partial failures, retrieve its `responseId` with `get_search_content` and look for `Provider errors` in the stored `summary`.

`searchRouting` is absent because this setup uses the fixed `provider` list, not a sequential fallback route.
Do not replace the list with `provider: "all"`: that mode only tries its built-in subset and omits some configured backends, including both custom providers.
See the installed [provider selection and fallback](../agent/npm/node_modules/pi-web-access/dist/index.js#L23137-L23205).

## Search credentials

Search API keys live in `~/.config/pi/web-search-secrets.yaml` under `<provider>.<KEY_NAME>`.
Keep that file private. Do not copy key values into `web-search.json` or export them for Pi startup.
Each configured credential runs `/usr/bin/yq -er` when the client needs it.
The `strings` filter and exit-status check reject missing or non-string fields rather than returning `null` as a key.

| YAML provider | `web-search.json` credential field | Behavior in the default list |
| --- | --- | --- |
| `exa`, `keenable`, `anysearch` | `exaApiKey`, `keenableApiKey`, `anysearchApiKey` | Use account quotas rather than the corresponding public quotas. |
| `tinyfish`, `tavily`, `querit`, `firecrawl`, `ollama`, `linkup`, `valyu` | The corresponding `<provider>ApiKey` field | Use the provider's API and account quota. |
| `parallel` | `customSearchProviders.parallel-rest.apiKey` | Uses the Search API account separately from the public `parallel-mcp` backend. |
| `serpapi` | `customSearchProviders.serpapi.apiKey` | Uses the [upstream SerpApi recipe](https://github.com/nicobailon/pi-web-access/blob/v0.49.0/docs/custom-providers.md#serpapi) for Google organic results. |

Firecrawl also requires `firecrawlBaseUrl`, set to `https://api.firecrawl.dev`.
API base URLs do not accept command credential syntax.
Set neither `FIRECRAWL_BASE_URL` nor numbered `TAVILY_API_KEY_1` through `TAVILY_API_KEY_20` environment variables if you want to preserve the configured Firecrawl endpoint and use only the YAML-sourced Tavily credential.

### Parallel: anonymous and account-backed search

The default list keeps `parallel-mcp` anonymous on the [public legacy MCP endpoint](https://docs.parallel.ai/integrations/mcp/search-mcp).
Leave both `parallelApiKey` and `PARALLEL_API_KEY` unset: the two built-in Parallel clients share that credential, and setting either source would authenticate the default MCP requests.

The default list also calls `parallel-rest` for every query.
The custom provider sends the key in the `x-api-key` header to `/v1/search`, uses `advanced` mode and caps the request at ten results to avoid per-result surcharges.
It returns URLs, titles and the first excerpt. It does not forward `objective` or `recencyFilter`.
Using both Parallel backends covers the public fast search and the account-backed advanced search without making the user select a provider.

## OpenAI search authentication

The `openai` search backend uses the API key already configured for Pi's `openai` provider.
This setting does not change the provider or model used for chat.
The extension selects a search model separately, preferring Luna-family models unless `openaiSearchModel` is set.
If Pi cannot supply credentials, the extension can use `OPENAI_API_KEY` or `openaiApiKey`; neither is needed here.
See the [installed credential selection](../agent/npm/node_modules/pi-web-access/openai-search.ts#L293-L374).

In this installation, `openai-codex` works for chat but fails in `pi-web-access` with HTTP 401 when CortexKit OpenAI Auth runs in vault mode.
CortexKit exposes a placeholder to Pi's model registry and supplies the real token when its request handler runs.
The extension sends its own Responses request with the registry value, bypassing that handler and sending the placeholder instead of the token.
Keep the explicit `openai` selection until [pi-web-access issue #788](https://github.com/nicobailon/pi-web-access/issues/788) is fixed and hosted search has been verified with this vault-backed setup.

## Page reading fallback

`fetchRouting.providers` tries direct HTTP, Jina Reader without a key, and then TinyFish with the configured `tinyfishApiKey`.
Each reader runs only if the preceding read fails in a way that allows another attempt.
The first successful read ends the route, even if it returned incomplete text without reporting an error.

`fetchRouting.allowRemoteHostedProviders: true` permits the extension to send the page URL to Jina or TinyFish so they can read it from their infrastructure.
Without this flag, the extension skips both for remote URLs.
Raw reads, authenticated reads, and same-origin-only reads do not use either hosted reader.
This route does not change search providers or the `none` workflow.
See the installed [fetch routing](../agent/npm/node_modules/pi-web-access/dist/index.js#L11824-L11942), [Jina Reader request](../agent/npm/node_modules/pi-web-access/dist/index.js#L11412-L11433), and [TinyFish extraction](../agent/npm/node_modules/pi-web-access/tinyfish.ts#L338-L372).

## Other search providers

The installed [provider list](../agent/npm/node_modules/pi-web-access/dist/index.js#L22492-L22493) is the source of truth for supported names.
Version 0.49.0 removed 14 built-in search providers, including SerpApi.
Most have [custom-provider recipes](https://github.com/nicobailon/pi-web-access/blob/v0.49.0/docs/custom-providers.md).
`auto` and `all` are selection modes, not backends.

The default `degoog` provider uses the [public Degoog JSON API](https://degoog-org.github.io/docs/api.html).
`duckduckgo` uses DuckDuckGo's public HTML search, which may rate-limit or block automated clients.
Both are subject to the service's availability and limits.

For other providers, see the [installed configuration reference](../agent/npm/node_modules/pi-web-access/README.md#configuration) for key fields and provider-specific settings.
For example, SearXNG needs an instance with the JSON search API enabled, and 9router needs a gateway with search configured.
Gemini Web requires browser-cookie access and a signed-in browser profile; Gemini API authentication is separate.
