# rea.tools (REA, "Reverse Engineer Anything")

## 1. What is rea.tools, who makes it, licence, pricing, maturity?

### Takeaway
rea.tools is the website of REA, an MIT-licensed open-source MCP server plus CLI (npm package `rea-agents`, GitHub `morluto/rea`) that gives a coding agent tools to inspect software it has no source for. It is young (repository created April 2026) but popular and frequently released. It analyses code and runtime behaviour; it is not a visual design or UI-teardown tool.

### Cited Findings

**Research access note.** WebFetch failed on rea.tools (tool error "Command failed with no output"). The site answered ordinary read requests (HTTP 200) and its robots.txt allows all agents, so pages were read as text with curl. All English pages in the sitemap were downloaded; the main guides, home, setup, FAQ, showcase index, Aegis and Notion case studies and the models essay were read in full; the remaining pages (CTF, TH04, DX-Ball, Touhou essay, contributors, dino lab) were only partly read or keyword-searched. Translated copies were not read. No llms.txt exists (404). Nothing was installed or executed. — [robots.txt](https://rea.tools/robots.txt), [sitemap](https://rea.tools/sitemap.xml)

**What it is**
- Home page pitch: "Reverse engineering, with your coding agent. Find out how software works. Ask your coding agent about an app, a game or a website. REA gives it the tools to inspect the code behind the answer." — [rea.tools](https://rea.tools/)
- README: "One MCP for reverse engineering across binaries, applications, and runtime behavior." and "See a feature in an app that you want in your own product? Ask your agent to investigate it with REA. It can inspect the app without its source code, explain how the feature works, show the evidence, and build a version for your project." — [README](https://github.com/morluto/rea/blob/main/README.md)
- Division of labour: REA returns code, references and unknowns; the user's own agent interprets, explains, implements and tests. CLI and MCP use the same workflows. — [README](https://github.com/morluto/rea/blob/main/README.md)
- Targets include native binaries (via Hopper, Ghidra, IDA or Kuna), JavaScript/Electron apps, websites, .NET, Android APKs and devices, Flutter apps, firmware, saved network captures, SQLite databases, packet captures and process behaviour, among others. — [Supported targets](https://github.com/morluto/rea/blob/main/docs/reference/supported-targets.md)
- Per-target output: websites yield "page structure, scripts, network observations and requested screenshots"; Android APKs yield "manifest declarations, classes, decompiled methods and references"; Android resources yield "decoded manifest, string tables, locales and version facts". — [Supported targets](https://github.com/morluto/rea/blob/main/docs/reference/supported-targets.md)
- A second use case: turning a recorded web app session into a local environment for training/testing AI agents (AgentEnv + Docker). — [RL environments guide](https://rea.tools/guides/rl-environments/)

**Who makes it**
- Maintained under the GitHub account `morluto`, who is also the npm maintainer. — [npm registry record](https://registry.npmjs.org/rea-agents/latest), [repository](https://github.com/morluto/rea)
- A third-party write-up reports morluto as main contributor (1,953 commits as of October 2026) and N0zoM1z0 second (592 commits). — [dsebastien.net](https://www.dsebastien.net/rea-reverse-engineer-anything/)
- Community channels: Discord (README claims "over 50,000" members) and X @reatools. — [README](https://github.com/morluto/rea/blob/main/README.md)

**Licence and pricing**
- REA-authored code is MIT; third-party material keeps its own licences. Commercial tools (IDA Pro/Hex-Rays, Hopper, JEB) must be legally obtained separately; REA grants no licence or key. — [README](https://github.com/morluto/rea/blob/main/README.md), [DISCLAIMER](https://github.com/morluto/rea/blob/main/DISCLAIMER.md)
- Ghidra is described as free; Hopper is commercial with a limited demo. — [Native guide](https://rea.tools/guides/native/), [Get started](https://rea.tools/get-started/)
- A coding agent is also needed, with its own account (e.g. Claude Code "uses an eligible Claude subscription or a configured API account"). — [Get started](https://rea.tools/get-started/)

**Maturity (as of 29 Nov 2026)**
- GitHub API: repository created 14 Apr 2026, last push 29 Nov 2026, not archived, MIT, 482,563 stars, 117,118 forks, 1,807 watchers, `open_issues_count` 1,118 (this field includes pull requests). — [GitHub API](https://api.github.com/repos/morluto/rea)
- Latest release `rea-agents-6.10.1` (20 Nov 2026); 6.10.0 same day, 6.9.0 12 Nov, 6.8.0 25 Oct, 6.7.0 18 Oct. — [Releases API](https://api.github.com/repos/morluto/rea/releases)
- Star growth was extremely fast: a review reports under 10,000 in early October, over 100,000 by 12 Oct and over 248,000 on 14 Oct 2026, and suggests some stars may come from people who never install it. — [AgentConn](https://agentconn.com/blog/rea-reverse-engineering-agent); another post gives about 170,000 on 13 Oct, which does not fit neatly with that series — [explainx.ai](https://explainx.ai/blog/rea-reverse-engineering-mcp-server-agent-security-2026)
- Security fixes are provided only for the latest published version. — [SECURITY.md](https://github.com/morluto/rea/blob/main/SECURITY.md)
- Some platform support is limited: Ghidra on Windows is "experimental"; many targets need caller-supplied external tools, several Linux-only. — [Get started](https://rea.tools/get-started/), [Supported targets](https://github.com/morluto/rea/blob/main/docs/reference/supported-targets.md)

**Independent assessment**
- AgentConn (14 Oct 2026) relays third-party tests: on an Electron app with known source (REA 6.4.0), file-and-line citations were correct but coverage was incomplete (missed all 8 reply-back locations, found 1 of 8 windows, missed all 4 nodeIntegration settings); in another test a plain agent finished a Mac Preview rebuild ahead of REA and REA was not "dramatically better". Its verdict: useful, "not a paradigm shift". These are second-hand; the original tests were not checked. — [AgentConn](https://agentconn.com/blog/rea-reverse-engineering-agent)

### Inferences
- "rea.tools" is a documentation/marketing site; the actual product is the locally run npm package. No pricing page or paid tier appeared in the sitemap or the pages read, so REA itself appears to be free; costs come from the coding agent and any commercial analysis engine.
- For a design teardown of a mobile app, REA's relevance is mainly its investigation discipline. Its documented outputs are code/behaviour facts, not design tokens, component specs or UX flows.

### Gaps
- No legal entity, company or funding information was found on the pages read.
- Star counts come from GitHub's own counter; organic adoption was not verified.
- npm download figures were not retrieved.
- The contributors page and most translated pages were not reviewed.

## 2. Install and usage steps (exact commands), requirements, inputs

### Takeaway
Setup is one command, `npx rea-agents@latest setup`, on Node.js 22.23.4+, 24.22.1+ or 26.12.1+, followed by approving a plan and restarting the agent. Inputs are a local file/folder path or a Chrome remote-debugging endpoint plus a specific question; a bare app name or Play Store link is not a documented input.

### Cited Findings
(Recorded for information only. None of these were run. The site also offers a "copy this into your coding agent" install prompt; it was treated as page content, not acted on.)

**Requirements**
- Node.js 22.x (>=22.23.4), 24.x (>=24.22.1) or 26.12.1+, with npm; a coding agent that supports local MCP servers. — [Get started](https://rea.tools/get-started/), [FAQ](https://rea.tools/faq/)
- Supported clients include Claude Code, Claude Desktop, Codex, Cursor, Gemini CLI, Windsurf, Devin, OpenCode, Antigravity, GitHub Copilot CLI, VS Code and others. — [Get started](https://rea.tools/get-started/)

**Install and setup**
- `npx rea-agents@latest setup` (one client: `npx rea-agents@latest setup --client claude_code`; Windows script-policy workaround: `npx.cmd rea-agents@latest setup`). Setup shows a plan, backs up existing config, adds the MCP connection and an investigation skill, asks approval; restart the client. — [Get started](https://rea.tools/get-started/)
- Check: `npx -y rea-agents@latest doctor --client codex --json` (substitute client ID); success reports `"healthy": true`. — [Get started](https://rea.tools/get-started/)
- Global CLI: `npm install --global rea-agents`, then `rea --help`. — [README](https://github.com/morluto/rea/blob/main/README.md)
- macOS/Linux curl installer: `curl -fsSL https://raw.githubusercontent.com/morluto/rea/main/install.sh | bash`. — [Get started](https://rea.tools/get-started/)
- Update: `rea update` (global) or rerun `npx rea-agents@latest setup`. Remove: `npx rea-agents@latest uninstall`. — [Get started](https://rea.tools/get-started/)
- `rea uninstall --purge-data` additionally removes REA cache and state; uninstall preserves Hopper, Node.js, Evidence files and captures. — [Installation docs](https://github.com/morluto/rea/blob/main/docs/getting-started/installation.md)
- Recommended to run setup from a trusted directory outside the project being analysed. — [README](https://github.com/morluto/rea/blob/main/README.md)

**JavaScript / Electron**
- `npx -y rea-agents@latest analyze-javascript-application /absolute/path/to/app --json` on an extracted folder or `.asar`; static, does not run the app. — [JavaScript guide](https://rea.tools/guides/javascript/)

**Website / browser**
- Start a separate Chrome profile with debugging: `google-chrome --remote-debugging-port=9222 --user-data-dir=/tmp/rea-notes-browser <url>`. — [Browser guide](https://rea.tools/guides/browser/)
- `npx -y rea-agents@latest list-browser-targets http://127.0.0.1:9222 --json`, then `npx -y rea-agents@latest inspect-web-page http://127.0.0.1:9222 TARGET_ID --observation-ms 10000 --include-accessibility-text --include-json-body-shapes --json`; add `--include-script-sources` to read scripts. Capture starts before the user's click; earlier requests are not included. — [Browser guide](https://rea.tools/guides/browser/)
- Screenshots: `rea capture-web-screenshot http://127.0.0.1:9222 TARGET_ID` returns the visible viewport as PNG; `compare_web_screenshots` does local pixel comparison. DOM snapshots retain node types, node names, value lengths and attribute names, but not text or attribute values. — [Browser observation docs](https://github.com/morluto/rea/blob/main/docs/guides/web/browser-observation.md)
- Offline: HAR (1.2) or Fiddler SAZ captures can be imported. — [Browser guide](https://rea.tools/guides/browser/)

**Android**
- Needs a separately supplied headless JADX MCP JAR (0.8.0) and a JDK 17+; `REA_JADX_MCP_JAR` points to the JAR. REA does not install them. The APK is never launched and no emulator is required. Tools: `inspect_android_package`, `search_android_classes`, `inspect_android_class`, `inspect_android_method`, `trace_android_references`. — [Android skill reference](https://github.com/morluto/rea/blob/main/.agents/skills/reverse-engineer-anything/references/android-applications.md)
- Worked command: `REA_JADX_MCP_JAR="$PWD/jadx-headless-mcp-0.8.0-all.jar" npx rea-agents@latest inspect-android-package ./aegis-v3.4.3.apk --format json --full-output`. — [Aegis case study](https://rea.tools/showcase/aegis/)
- Resources need a caller-supplied Apktool 2.7.0+ (`REA_APKTOOL_COMMAND`) and Java. — [Apktool guide](https://github.com/morluto/rea/blob/main/docs/guides/android/apktool-resource-analysis.md)

**Native**
- `npx -y rea-agents@latest function "/absolute/path/to/program" main --provider ghidra --json`; Ghidra route needs Ghidra 12.2 and JDK 25+ (`GHIDRA_INSTALL_DIR`, `JAVA_HOME`). — [Get started](https://rea.tools/get-started/)

**RL environment**
- `npx -y rea-agents@latest environment-build ./session.har ./my-env --name my-env --json`, then `agent-env run ./my-env`. Needs a running test instance where the agent may create, edit and delete data, plus AgentEnv and Docker. — [RL environments guide](https://rea.tools/guides/rl-environments/)

### Inferences
- For Khatabook, the documented routes would be (a) an APK file the user supplies (static code/resource analysis) or (b) a Khatabook web page open in a debug-enabled Chrome. Both go beyond a design teardown and raise the permission questions in section 4. Neither is needed to study screens and flows.
- An APK analysis yields Java/Kotlin-level decompilation and strings, which would not translate into React Native screens by itself; the UI still has to be designed and written separately.

### Gaps
- No mention of React Native bundle or Hermes bytecode analysis was found in the README, supported-targets table, skill file, Android guide, CLI or installation docs searched ("Hermes" there refers to a coding-agent client). This is not proof the capability is absent; not all docs were read.
- iOS IPA appears as an archive that can be inventoried ([skill file](https://github.com/morluto/rea/blob/main/.agents/skills/reverse-engineer-anything/SKILL.md)); no iOS app UI or decompilation walkthrough was reviewed.
- No documentation of computed CSS, colour, typography or design-token extraction was found in the browser guide, skill file or Apktool guide searched.
- It is unknown what technology Khatabook is built with; REA research did not cover it.

## 3. Recommended workflow and output format; what can be applied manually

### Takeaway
REA's method is: ask about one behaviour, get a small overview, trace it from entry point to result, tie every conclusion to evidence while separating observation, inference and unknown, then rebuild and check. That discipline transfers well to a manual, public-information design teardown of Khatabook with no installation.

### Cited Findings

**Core loop**
- "1. Ask about one feature. Give your agent a program or page and a question. 2. Inspect the program... 3. Explain it, then try a change." — [rea.tools](https://rea.tools/)
- Examples follow question, then recovered rule, then small rebuild, then check: the dinosaur-game speed rule was rebuilt in a mini-game, with the page stating that drawing, jumping and collision code are "a small teaching implementation" (new, not recovered). — [rea.tools](https://rea.tools/)
- Aegis case: locate the feature (3,077 classes narrowed to generating methods), read the calculation, rebuild and check (133 test cases plus six RFC 6238 reference cases); the page credits decompiled excerpts to Aegis (GPL-3.0) and marks diagram, summary and browser demo as new material. — [Aegis case study](https://rea.tools/showcase/aegis/)
- Notion case: trace one action as a chain of layers (page API, preload wrapper, main-process handler, system clipboard), showing code at each step and stating which results came from separate module probes rather than a captured UI session. — [Notion case study](https://rea.tools/showcase/notion/)
- DX-Ball case: reconstruction checked two ways, 3,205 behaviour cases against the original and 63 matching compiled bytes. — [DX-Ball case study](https://rea.tools/showcase/dx-ball/)

**Staged workflow for broad investigations (the skill REA installs)**
- (1) Turn the request into a checklist of questions and the evidence each needs; (2) reuse existing evidence; (3) start with the smallest useful overview/inventory and follow each question from entry point through data and state changes to result, expanding only on a concrete gap; (4) inspect resources and configuration, and "do not infer behavior from filenames, strings, or layout alone"; (5) corroborate with the evidence type required, using runtime observation only when static evidence cannot answer; (6) split independent questions; (7) keep a finding ledger linking each conclusion to evidence IDs, confidence/evidence type, search boundary and remaining unknowns. Finally mark each question answered, partially answered or unresolved. — [SKILL.md](https://github.com/morluto/rea/blob/main/.agents/skills/reverse-engineer-anything/SKILL.md)
- "Every conclusion must distinguish observations, inferences, and unknowns." When building: "use normal coding tools and separate observed behavior from design choices." — [SKILL.md](https://github.com/morluto/rea/blob/main/.agents/skills/reverse-engineer-anything/SKILL.md)
- Guided prompts include `investigate_feature`, `compare_application_versions`, `verify_reconstruction`, `trace_crash`, `audit_residual_unknowns`, `prepare_bounded_process_capture`. — [MCP prompts](https://github.com/morluto/rea/blob/main/docs/getting-started/mcp-prompts.md)

**Output format**
- Tools return a complete "Evidence" record as MCP `structuredContent` / CLI JSON, with `normalized_result`, `evidence_id`, authority, limitations, coverage and residual unknowns; unresolved questions are tracked with `record_unknown` / `update_unknown`; bundles can be exported. A missing match in partial evidence does not establish absence. — [Evidence workflows](https://github.com/morluto/rea/blob/main/.agents/skills/reverse-engineer-anything/references/evidence-workflows.md)

**Method essays**
- Touhou essay takeaways: give agents a clear goal and acceptance criteria; use the repository and Git as working memory; let evidence decide what is claimed ("Unknown" is a valid answer); test the oracle (the checker) too. — [Reconstruction essay](https://rea.tools/blog/touhou-reconstruction/)
- A check only covers what it checks: some exact-matching functions had wrong constants the comparator never examined; test checks with deliberate failures. — [Models essay](https://rea.tools/blog/reverse-engineering-models/)

**Validation limits**
- A passing startup test, an agent completing a task, and matching the original app are separate checks. — [RL environments guide](https://rea.tools/guides/rl-environments/)
- AI-assisted analysis and reconstruction "may be incomplete or incorrect"; verify consequential conclusions. — [DISCLAIMER](https://github.com/morluto/rea/blob/main/DISCLAIMER.md)

### Inferences
The following is a proposed adaptation by this researcher, not a documented REA design-teardown method. It uses public information and normal use of the app, with nothing installed.

1. Question checklist first, e.g. "What happens, screen by screen, when a shopkeeper records a credit entry?", "How is a customer balance calculated and shown?", "How is a payment reminder sent?", "What does onboarding ask for?" For each, name the evidence needed.
2. Inventory (smallest overview): list features and screens visible from khatabook.com, store listings and screenshots, help articles, public videos, and the user's own ordinary use of the app with test data.
3. Trace one feature end to end, mirroring the layer-by-layer trace: user action, screen, input fields and validation, state change, resulting display, notification or share output.
4. Finding ledger with columns: ID, question, finding, evidence (URL or own screenshot, with date and app version), type (Observed / Inferred / Unknown), confidence, status (answered / partial / unresolved).
5. Treat server-side logic, data model, sync and APIs as Inferred or Unknown unless publicly documented; do not read behaviour off a screenshot or label alone.
6. Rebuild in React Native as an original design: turn observed behaviour into a spec (flows, states, rules), then choose own name, logo, colours, type, icons, illustrations and copy. Record each item as "behaviour observed" or "our design choice".
7. Verify with explicit acceptance tests (e.g. balance after a sequence of credit and debit entries, including edits, deletes, zero, large and decimal amounts, offline use), include cases that should fail, and report what was not tested. Compare versions if the app changes.
8. Keep ledger, spec and decisions in the Git repository as working memory.

Not transferable or unnecessary for this goal: decompilation, byte matching, IPC tracing, process capture, traffic recording and RL environment building.

### Gaps
- No page read describes a UI/UX or visual-design teardown method (information architecture, design system extraction, heuristic review), or a React Native rebuild. That method must come from other sources.
- No mention of Khatabook was found in the downloaded pages.
- REA publishes no human-readable report template beyond the case-study style and the ledger description.

## 4. Legal/ethical limits and risks of running it

### Takeaway
REA's disclaimer expressly refuses support for "copying proprietary software or reproducing its protected code and assets" and puts responsibility for authorisation, licences and terms of service on the user. Running it executes software with the user's account permissions, is not sandboxed, and sends results to the agent's model provider.

### Cited Findings

**Stated legal limits**
- Intended for lawful security research, malware and incident analysis, vulnerability research, CTFs and education, interoperability, preservation, and debugging/auditing software you own or are authorised to examine. — [DISCLAIMER](https://github.com/morluto/rea/blob/main/DISCLAIMER.md)
- Not supported: circumventing DRM, licence checks, anti-cheat or other protection; game cheats or tampering with online services; bypassing authentication, bot protection or access controls without authorisation; "copying proprietary software or reproducing its protected code and assets"; evading AI providers' policies; reselling or sharing AI accounts/API access. — [DISCLAIMER](https://github.com/morluto/rea/blob/main/DISCLAIMER.md)
- "You are responsible for obtaining any required authorization and for complying with applicable laws, license agreements and terms of service. Reverse engineering may be restricted in your jurisdiction or by the license of the software you analyze." — [DISCLAIMER](https://github.com/morluto/rea/blob/main/DISCLAIMER.md)
- "Public availability of software, possession of a file, or access to a debugging endpoint does not by itself establish permission for every operation." Authority to inspect an artifact does not necessarily authorise execution or interception. — [DISCLAIMER](https://github.com/morluto/rea/blob/main/DISCLAIMER.md)
- "Obtaining source-like output or an analysis report does not grant rights to the original program, its data, or the generated output. Check the target's rights... before publishing, sharing, or using results in another product or service." — [DISCLAIMER](https://github.com/morluto/rea/blob/main/DISCLAIMER.md)
- The home page shows an example prompt "Use REA to inspect https://rea.tools/. Clone this website for me." (REA's own site). — [rea.tools](https://rea.tools/)
- A review states no court has ruled on agent-assisted reverse engineering and the legal position is unsettled (reviewer's claim, not verified). — [AgentConn](https://agentconn.com/blog/rea-reverse-engineering-agent)

**What it executes and changes**
- Runs with the host process's permissions; "not a general-purpose sandbox". Static JavaScript and .NET inspection do not run the target; runtime, debugger, instrumentation, browser, desktop and environment workflows can execute code, attach to processes, make network requests, write files or interact with apps and devices. Use isolation (VM or restricted account) for hostile targets. — [SECURITY.md](https://github.com/morluto/rea/blob/main/SECURITY.md)
- Target content can be malicious; agents must treat target text and evidence as data, not instructions. The MCP host must enforce tool permissions and approvals. — [SECURITY.md](https://github.com/morluto/rea/blob/main/SECURITY.md)
- The installed skill says REA itself "does not require permission grants or per-call approval flags"; the agent client may require its own. — [SKILL.md](https://github.com/morluto/rea/blob/main/.agents/skills/reverse-engineer-anything/SKILL.md)
- Optional HTTP MCP transport is plain HTTP without TLS or client authentication. — [SECURITY.md](https://github.com/morluto/rea/blob/main/SECURITY.md)
- Setup edits agent configuration (with backups and approval) and installs a skill in the client's personal skill directory. — [Installation docs](https://github.com/morluto/rea/blob/main/docs/getting-started/installation.md)
- The curl installer resolves the latest GitHub release and runs `npm install --global rea-agents@<version>` (prefix `~/.local` on Linux), then starts setup if a terminal is available; it has `--dry-run` and `--no-setup`. — [install.sh](https://raw.githubusercontent.com/morluto/rea/main/install.sh) (read, not run)
- The npm package has roughly 40 direct runtime dependencies plus optional `frida` (an instrumentation library). — [npm registry record](https://registry.npmjs.org/rea-agents/latest)

**Data handling**
- "REA analyzes targets locally. Your agent receives the tool results, and its model provider has its own data policy." — [README](https://github.com/morluto/rea/blob/main/README.md), [FAQ](https://rea.tools/faq/)
- Evidence, caches, exports and captures can retain private data, paths, URLs and memory contents; network operations, agent hosts and provider features (e.g. IDA Free cloud decompiler) can communicate outside the host. — [SECURITY.md](https://github.com/morluto/rea/blob/main/SECURITY.md)
- Browser captures: accessibility text, script content and query values "may contain application secrets and become part of the returned Evidence"; storage values stay redacted. — [Browser observation docs](https://github.com/morluto/rea/blob/main/docs/guides/web/browser-observation.md)
- Exported environments retain response bodies and local paths; custom headers, query values and body tokens can remain. — [RL environments guide](https://rea.tools/guides/rl-environments/)

**Third-party risk notes**
- Impersonation: install only from `morluto/rea`, rea.tools or the `rea-agents` npm package. — [README](https://github.com/morluto/rea/blob/main/README.md); a lookalike repo was reported soon after it trended — [AgentConn](https://agentconn.com/blog/rea-reverse-engineering-agent). Search results also surfaced many gitee.com mirrors under similar names — [example](https://gitee.com/raeglt/rea).
- explainx.ai (no code audit) flags broader agent permissions, prompt injection from untrusted artifact strings, ADB device access, and unpinned `npx` resolving to whatever is latest. It also says the Hopper installer check uses SHA-1, not a signature — [explainx.ai](https://explainx.ai/blog/rea-reverse-engineering-mcp-server-agent-security-2026); the current security policy says approved Linux Hopper installation authenticates a detached PGP signature (the post may refer to an older release or another path) — [SECURITY.md](https://github.com/morluto/rea/blob/main/SECURITY.md)
- AI model providers apply their own safeguards, which can block some reverse-engineering requests. — [dsebastien.net](https://www.dsebastien.net/rea-reverse-engineer-anything/)

### Inferences
- Khatabook is third-party proprietary software, so decompiling it or capturing its traffic is not clearly covered by REA's stated intended uses without authorisation. Copying its code, assets or branding falls squarely in the unsupported category. A clean, original design based on observed public behaviour is the safer route; this is not legal advice, and Khatabook's terms and applicable law should be checked.
- A ledger app holds third parties' names, phone numbers and debts. Any screenshots or captures used in a teardown should use dummy data and not be sent to a model provider with real customer data.
- The README's "build a version for your project" wording and the "clone this website" example are broader in tone than the disclaimer; the disclaimer is the more precise statement of limits.
- Installation is not needed for the user's design teardown. If the user chooses to use REA anyway, that should be their explicit decision, on a target they are authorised to analyse.

### Gaps
- No explicit statement either way about telemetry or analytics from REA itself was found in the pages read or by keyword search of the installation, CLI and security docs; the "analyzes locally" statement is not a verified no-telemetry guarantee. No source-code audit was done.
- Whether the rea.tools website itself collects visitor data was not examined (response headers show Cloudflare network error logging).
- Khatabook's terms of service on reverse engineering were outside this research scope.
- THIRD_PARTY_NOTICES.md was not read.
