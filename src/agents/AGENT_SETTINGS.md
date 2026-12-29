# Agent settings (agent.json)

Generated from `src/agents/types.ts` by `pnpm agents:settings`. Do not edit by hand.

`[]` = each item of a list; `(kind: …)` = only for that section kind. Required = must be set (others have a default or are optional).

## All agents

| Setting | Values | Default | Required | What it does |
|---|---|---|---|---|
| `id` | text |  | yes | Unique agent id (lowercase, dashes); also its page URL /<id>. |
| `name` | text (max 80) |  | yes | Display name. |
| `description` | text (max 300) | `""` |  | Short description shown in agent lists. |
| `version` | text |  | yes | Settings version, e.g. 1.0.0. |
| `status` | "enabled" \| "disabled" \| "maintenance" | `"enabled"` |  | enabled = works; disabled = hidden and refused; maintenance = shown but refuses with a message. |
| `chat` | object |  | yes | Chat texts, input type, preset and suggestion buttons. |
| `chat.welcome` | text (max 500) |  | yes | First message in the chat. {agentName} = agent name, {userName} = logged-in user's first name. |
| `chat.placeholder` | text (max 120) |  |  | Hint text in the message box. |
| `chat.input` | "text" \| "file" | `"text"` |  | text = typed questions; file = the chat starts with a file upload. |
| `chat.accept` | list of text | `[]` |  | Allowed file types for input "file", e.g. [".pdf"]. |
| `chat.presets` | list (max 6) | `[]` |  | Fixed message buttons (up to 6). |
| `chat.presets[].label` | text (max 40) |  | yes | Button text. |
| `chat.presets[].message` | text (max 500) |  | yes | Message sent when the button is clicked. |
| `chat.suggestions` | object | `{"enabled":false,"count":3}` |  | AI follow-up suggestion buttons (internal AI agents only). |
| `chat.suggestions.enabled` | true / false | `false` |  | Show AI follow-up question buttons under the latest answer. |
| `chat.suggestions.count` | whole number 1–5 | `3` |  | How many follow-up buttons. |
| `ui` | object | `{"mode":"fixed","templates":[],"aiComponents":[],"motion":{"sectionGapMs":200,"fadeMs":200,"textPace":"normal","autoScroll":"follow"},"workspace":{"views":"chat","aiCharts":"chat","toolResults":"chat","files":"panel","autoOpen":true,"maxTabs":6}}` |  | How answers are drawn: fixed templates, AI-built visuals, or both. |
| `ui.mode` | "fixed" \| "ai" \| "both" | `"fixed"` |  | fixed = design-system templates only; ai = AI builds charts/tables from aiComponents; both = templates + AI. |
| `ui.templates` | list of text (max 20) | `[]` |  | Design-system templates the agent may show (agent-ui-templates names). |
| `ui.aiComponents` | list of text (max 20) | `[]` |  | Components the AI may use for visual answers, e.g. Table, BarChart, PieChart. |
| `ui.motion` | object | `{"sectionGapMs":200,"fadeMs":200,"textPace":"normal","autoScroll":"follow"}` |  | Chat motion: how fast content appears and how the chat scrolls. Devices set to reduced motion skip the animations. |
| `ui.motion.sectionGapMs` | whole number 0–2000 | `200` |  | Pause between sections appearing, in ms, so dashboards build up one by one even when the data is ready. |
| `ui.motion.fadeMs` | whole number 0–1000 | `200` |  | Fade/slide-in time for new cards and messages, in ms. |
| `ui.motion.textPace` | "off" \| "fast" \| "normal" \| "slow" | `"normal"` |  | Smoothing of streamed AI text: off = shown as it arrives; fast / normal / slow = steady word pace. |
| `ui.motion.autoScroll` | "follow" \| "question-top" \| "off" | `"follow"` |  | follow = keep new content in view while the user is at the bottom; question-top = pin the new question to the top while the answer streams below; off = no auto-scroll. |
| `ui.workspace` | object | `{"views":"chat","aiCharts":"chat","toolResults":"chat","files":"panel","autoOpen":true,"maxTabs":6}` |  | Agent workspace: which results open as named tabs in the right-side panel instead of the chat. |
| `ui.workspace.views` | "chat" \| "panel" | `"chat"` |  | Preset views (start message, view buttons): chat = inside the message; panel = a workspace tab, with a link card in chat. |
| `ui.workspace.aiCharts` | "chat" \| "panel" | `"chat"` |  | AI-built visuals (render_ui): chat or panel. |
| `ui.workspace.toolResults` | "chat" \| "panel" | `"chat"` |  | Tool result cards (e.g. Woo list orders): chat or panel. |
| `ui.workspace.files` | "chat" \| "panel" | `"panel"` |  | Files (uploaded or produced, e.g. PDF, Word): chat or panel. |
| `ui.workspace.autoOpen` | true / false | `true` |  | Open the newest panel tab automatically; on phones the Artifact tab is marked instead of switching away from the chat. |
| `ui.workspace.maxTabs` | whole number 1–12 | `6` |  | Most tabs kept open; the oldest closes first. |
| `layout` | object | `{"showAgentSwitcher":false,"showInSidebar":false}` |  | Where the agent appears in the app. |
| `layout.showAgentSwitcher` | true / false | `false` |  | Show the agent switcher on the agent's own page. |
| `layout.showInSidebar` | true / false | `false` |  | List the agent in the app's left menu (needs channels.link). |
| `channels` | object | `{"web":true,"link":false,"api":false,"slack":false,"telegram":false}` |  | Where the agent can be used. |
| `channels.web` | true / false | `true` |  | Available in AI Chat (the app chat page with the agent selector). |
| `channels.link` | true / false | `false` |  | Has its own page at /<agent id> (needed for showInSidebar). |
| `channels.api` | true / false | `false` |  | Callable through the agent API. |
| `channels.slack` | true / false | `false` |  | Available in Slack. |
| `channels.telegram` | true / false | `false` |  | Available in Telegram. |
| `limits` | object | `{"maxRunMinutes":10,"waitForUserHours":24,"maxFileMb":20}` |  | Time and size limits. |
| `limits.maxRunMinutes` | whole number 1–1440 | `10` |  | Longest a single run may take, in minutes. |
| `limits.waitForUserHours` | whole number 1–720 | `24` |  | How long a run waits for a user reply/approval, in hours. |
| `limits.maxFileMb` | number 0–100 | `20` |  | Largest upload, in MB (0 = no uploads). |
| `env` | list of text | `[]` |  | Env names the agent needs (names only, never values); requests are refused (503) while one is not set. |

## Only for internal agents

| Setting | Values | Default | Required | What it does |
|---|---|---|---|---|
| `type` | "internal" |  | yes | internal = code in src/agents/<id>; external = a remote AG-UI agent. |
| `internal` | object |  | yes | Which server code runs the agent. |
| `internal.workflow` | text |  | yes | Server code registered for this agent (its workflow name). |
| `ai` | object | `{"mode":"none","parallelToolCalls":false,"maxSteps":10,"timeZone":"UTC","models":[]}` |  | AI model settings. |
| `ai.mode` | "none" \| "model" |  | yes | none = fixed steps, no AI; model = an AI model answers. |
| `ai.provider` | "openrouter" |  |  | AI provider (needs its API key in env, e.g. OPENROUTER_API_KEY). |
| `ai.modelEnv` | text |  |  | Env name holding the model name (overrides defaultModel when set). |
| `ai.defaultModel` | text (max 120) |  |  | Model used when modelEnv is not set, e.g. qwen/qwen3.6-flash. |
| `ai.prompt` | text |  |  | System prompt file in the agent folder, e.g. prompts/system.md. |
| `ai.parallelToolCalls` | true / false | `false` |  | Let the model call several tools at once. |
| `ai.maxSteps` | whole number 1–25 | `10` |  | Most model steps (tool calls + answer) per question. |
| `ai.timeZone` | text (max 64) | `"UTC"` |  | Time zone for "today" in the AI's instructions; match the store's data (e.g. UTC). |
| `ai.models` | list (max 20) | `[]` |  | Models the user can pick under the message box (provider, then model); fixed after the first message of a chat. Empty = no picker. |
| `ai.models[].provider` | "openrouter" |  | yes | Provider of this model. |
| `ai.models[].model` | text (max 120) |  | yes | Model id at the provider, e.g. google/gemma-4-31b-it. |
| `ai.models[].label` | text (max 60) |  | yes | Name shown in the chat model picker, e.g. Gemma 4 31B. |
| `ai.models[].default` | true / false | `false` |  | Selected when a new chat opens (one model at most). |
| `mcp` | list (max 5) | `[]` |  | MCP servers (external APIs) the agent uses, with allowed tools. |
| `mcp[].name` | text |  | yes | Short server name; tools reach the AI as <name>_<tool>, e.g. woo_list_orders. |
| `mcp[].urlEnv` | text |  | yes | Env name holding the MCP URL. |
| `mcp[].tokenEnv` | text |  |  | Env name holding the MCP bearer token. |
| `mcp[].allow` | list of text (max 50) |  | yes | MCP tools this agent may use (others are hidden from the AI and refused). |
| `mcp[].timeoutMs` | whole number 1000–120000 | `30000` |  | Timeout per MCP call, in ms. |
| `mcp[].maxResultKb` | whole number 4–500 | `40` |  | Largest tool result sent to the AI, in KB; bigger lists are trimmed with a note to ask for less. |
| `skills` | list of text (max 30) | `[]` |  | Skill folders under skills/<name>/SKILL.md (Agent Skills format). |
| `scan` | object |  |  | OCR settings for file agents that scan documents. |
| `scan.provider` | "docling" |  | yes | OCR reader. |
| `scan.forceOcr` | true / false | `true` |  | OCR every page, even pages with a text layer. |
| `scan.languages` | list of text (max 10) | `["en"]` |  | Document languages, e.g. ["en"]. |
| `scan.preset` | text |  |  | Reader preset name, if the reader has presets. |
| `views` | list (max 6) | `[]` |  | Preset buttons that show API data in design-system templates, no AI. |
| `views[].id` | text |  | yes | Unique view id, e.g. top-orders. |
| `views[].label` | text (max 40) |  | yes | Button text that opens this view (also shown as the user's message). |
| `views[].sections` | list (max 6) |  | yes | What the view shows, in order: kpi, table or chart sections (1-6). |
| `views[].sections[].title` (kind: kpi) | text (max 80) |  | yes | Section title. |
| `views[].sections[].subtitle` (kind: kpi) | text (max 160) |  |  | Line under the title. |
| `views[].sections[].kind` (kind: kpi) | "kpi" |  | yes | Metric cards (template kpi-cards). |
| `views[].sections[].source` (kind: kpi) | object |  |  | Data source shared by the cards (a card can set its own). |
| `views[].sections[].source.server` (kind: kpi) | text |  | yes | MCP server name (one of mcp[].name). |
| `views[].sections[].source.tool` (kind: kpi) | text |  | yes | Tool to call (must be in that server's allow list). |
| `views[].sections[].source.args` (kind: kpi) | map | `{}` |  | Tool arguments, e.g. { "sort": "total", "limit": 10 }. |
| `views[].sections[].cards` (kind: kpi) | list (max 8) |  | yes | The cards (1-8). |
| `views[].sections[].cards[].label` (kind: kpi) | text (max 40) |  | yes | Card label, e.g. Pending. |
| `views[].sections[].cards[].description` (kind: kpi) | text (max 80) |  |  | Short text under the number, e.g. Awaiting payment. |
| `views[].sections[].cards[].source` (kind: kpi) | object |  |  | This card's own data source (else the section's). |
| `views[].sections[].cards[].source.server` (kind: kpi) | text |  | yes | MCP server name (one of mcp[].name). |
| `views[].sections[].cards[].source.tool` (kind: kpi) | text |  | yes | Tool to call (must be in that server's allow list). |
| `views[].sections[].cards[].source.args` (kind: kpi) | map | `{}` |  | Tool arguments, e.g. { "sort": "total", "limit": 10 }. |
| `views[].sections[].cards[].value` (kind: kpi) | text |  | yes | Path to the number, e.g. statuses.slug=pending.total. |
| `views[].sections[].cards[].format` (kind: kpi) | "text" \| "number" \| "money" \| "percent" \| "date" \| "datetime" | `"number"` |  | How to show the value. |
| `views[].sections[].cards[].prefix` (kind: kpi) | text (max 5) |  |  | Text before the value, e.g. $. |
| `views[].sections[].cards[].note` (kind: kpi) | text |  |  | Path to an extra value shown after the description, e.g. a percent. |
| `views[].sections[].cards[].noteFormat` (kind: kpi) | "text" \| "number" \| "money" \| "percent" \| "date" \| "datetime" | `"number"` |  | How to show the note value. |
| `views[].sections[].cards[].noteLabel` (kind: kpi) | text (max 30) |  |  | Text after the note value, e.g. " of total". |
| `views[].sections[].title` (kind: table) | text (max 80) |  | yes | Section title. |
| `views[].sections[].subtitle` (kind: table) | text (max 160) |  |  | Line under the title. |
| `views[].sections[].kind` (kind: table) | "table" |  | yes | A table (template data-table). |
| `views[].sections[].source` (kind: table) | object |  | yes | Data source. |
| `views[].sections[].source.server` (kind: table) | text |  | yes | MCP server name (one of mcp[].name). |
| `views[].sections[].source.tool` (kind: table) | text |  | yes | Tool to call (must be in that server's allow list). |
| `views[].sections[].source.args` (kind: table) | map | `{}` |  | Tool arguments, e.g. { "sort": "total", "limit": 10 }. |
| `views[].sections[].rows` (kind: table) | text |  | yes | Path to the list in the result, e.g. items. |
| `views[].sections[].limit` (kind: table) | whole number 1–50 | `10` |  | Most rows shown. |
| `views[].sections[].columns` (kind: table) | list (max 10) |  | yes | The columns (1-10). |
| `views[].sections[].columns[].label` (kind: table) | text (max 40) |  | yes | Column header. |
| `views[].sections[].columns[].fields` (kind: table) | list of text (max 3) |  | yes | Field path(s) per row; several are joined with a space (e.g. first + last name). |
| `views[].sections[].columns[].format` (kind: table) | "text" \| "number" \| "money" \| "percent" \| "date" \| "datetime" | `"text"` |  | How to show the value. |
| `views[].sections[].caption` (kind: table) | text (max 160) |  |  | Note under the table; {path} is filled from the result, e.g. "From {ordersRead} paid orders". |
| `views[].sections[].emptyText` (kind: table) | text (max 160) |  |  | Shown when there are no rows. |
| `views[].sections[].title` (kind: chart) | text (max 80) |  | yes | Section title. |
| `views[].sections[].subtitle` (kind: chart) | text (max 160) |  |  | Line under the title. |
| `views[].sections[].kind` (kind: chart) | "chart" |  | yes | A bar chart (template bar-chart). |
| `views[].sections[].source` (kind: chart) | object |  | yes | Data source. |
| `views[].sections[].source.server` (kind: chart) | text |  | yes | MCP server name (one of mcp[].name). |
| `views[].sections[].source.tool` (kind: chart) | text |  | yes | Tool to call (must be in that server's allow list). |
| `views[].sections[].source.args` (kind: chart) | map | `{}` |  | Tool arguments, e.g. { "sort": "total", "limit": 10 }. |
| `views[].sections[].rows` (kind: chart) | text |  | yes | Path to the list in the result, e.g. statuses. |
| `views[].sections[].category` (kind: chart) | text |  | yes | Field holding each bar's name. |
| `views[].sections[].value` (kind: chart) | text |  | yes | Field holding each bar's number. |
| `views[].sections[].valueLabel` (kind: chart) | text (max 40) |  | yes | Name of the value, e.g. Orders. |
| `views[].sections[].skipZero` (kind: chart) | true / false | `true` |  | Leave out bars with value 0. |
| `views[].sections[].limit` (kind: chart) | whole number 1–20 | `10` |  | Most bars shown. |
| `views[].sections[].emptyText` (kind: chart) | text (max 160) |  |  | Shown when there is no data. |
| `views[].followUps` | list (max 4) | `[]` |  | Buttons shown under the view (up to 4). |
| `views[].followUps[].label` | text (max 60) |  | yes | Button text. |
| `views[].followUps[].view` | text |  |  | View to show (API data + template, no AI). Set view or prompt. |
| `views[].followUps[].prompt` | text (max 500) |  |  | Question sent to the AI. Set view or prompt. |
| `startView` | text |  |  | View shown automatically when a chat opens (the start message); one of views[].id. |
| `envMap` | map | `{}` |  | Where keys come from, per item ("ai" = AI key and model env; "mcp.<name>" = that MCP's URL and token): app = shared env (e.g. WOO_MCP_URL); agent = the agent's own (e.g. COMMERCE_ANALYST__WOO_MCP_URL, else the shared one). Missing = app. |

## Only for external agents

| Setting | Values | Default | Required | What it does |
|---|---|---|---|---|
| `type` | "external" |  | yes | internal = code in src/agents/<id>; external = a remote AG-UI agent. |
| `external` | object |  | yes | Remote agent connection. |
| `external.protocol` | "agui" |  | yes | Protocol of the remote agent. |
| `external.urlEnv` | text |  | yes | Env name holding the remote agent URL. |
| `external.auth` | object | `{"type":"none"}` |  | Sign-in to the remote agent. |
| `external.auth.type` | "none" \| "basic" \| "bearer" |  | yes | How to sign in to the remote agent. |
| `external.auth.userEnv` | text |  |  | Env name of the user (basic auth). |
| `external.auth.passwordEnv` | text |  |  | Env name of the password (basic auth). |
| `external.auth.tokenEnv` | text |  |  | Env name of the token (bearer auth). |
