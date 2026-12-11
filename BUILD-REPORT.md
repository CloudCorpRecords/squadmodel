# BUILD REPORT — squadmodel

Clean-room rebuild of `com.fplcat/fpl-cat` v1.2.1
(remote-only MCP server at `https://fplcat.com/mcp`), regenerated
2026-12-10 as a forwarding client for Publish Wave 39 (the
original build tree was deleted by the 2026-11-27 storage
cleanup; this tree was regenerated from the surviving spec
and parity fixture). Package: `@reneturcios/squadmodel`
0.1.0, registry name `io.github.CloudCorpRecords/squadmodel`.

## Surface built

Kept captured surface: **14 tools built** (the fixture authority; any spec-omitted tools are absent).

| Tool | Required fields as served |
|------|---------------------------|
| `rate_team` | — |
| `my_team` | — |
| `captain_options` | — |
| `chip_plan` | — |
| `player_projection` | players |
| `find_players` | — |
| `best_team` | — |
| `injuries` | — |
| `fixture_difficulty` | — |
| `price_changes` | — |
| `set_piece_takers` | — |
| `deadline` | — |
| `live_bonus` | — |
| `gameweek_review` | — |

Each served tool carries exactly the keys
`description, inputSchema, name, title`, exactly as captured. The tool literals
were generated programmatically from
`harness/fixtures/fplcat-tools.json` by
`publish/wave39-work/gen_wave39.py` (parse + re-serialise,
template substitution into `src/forward.ts`) — never
retyped — and a post-generation check (the
registration-integrity test suite, plus the parity
harness) confirmed the served literals deep-equal the
fixture's 14 tool objects, in order. Tools are
registered via the MCP SDK low-level Server API
(`ListToolsRequestSchema` / `CallToolRequestSchema`
handlers), not McpServer+zod.

## Fixture conflicts

**None.** The spec and the fixture agree on the tools'
names, descriptions, required fields and property shapes.

## Labelled reconstructions (from the spec's Wire section)

- Upstream endpoint pinned: `https://fplcat.com/mcp`.
- Env override `SQUADMODEL_MCP_URL` — labelled reconstruction.
- The registry record declares NO headers on the remote:
  no auth header is ever sent, under any environment.
  Tests assert that no `Authorization` header (and no
  `X-API-Key` header) is sent with an empty environment,
  with a key-style variable present, and with
  `AUTHORIZATION` / `API_KEY` variables present.
- Error rendering `squadmodel error:` text for upstream
  failures — labelled reconstruction.
- Upstream results pass through verbatim, including
  `isError` and extra fields. tools/call is forwarded as
  streamable-HTTP JSON-RPC: initialize (protocolVersion
  `2025-03-26`) → notifications/initialized → tools/call,
  honouring `Mcp-Session-Id` when issued; plain-JSON and
  SSE replies are both parsed. The forwarding core takes
  an injectable fetch; tests stub the upstream — no live
  network calls in tests.

## Deviations

None beyond the regeneration itself: this tree was rebuilt from the surviving spec + fixture after the 2026-11-27 storage cleanup deleted the original build.

## Lockfile

- Route: generated clean from birth in the build dir with no
  `node_modules` and no pre-existing lockfile:
  `npm install --package-lock-only --ignore-scripts --offline`
  (Route 3), then node_modules populated with `npm ci`.
- Parses as JSON; `name` == `@reneturcios/squadmodel`.
- Package entries: **128**.
- sha256: `7ccb9a4d1eabcf38a0d2e84eb7cc8ca640f9205b0b0d330cbf24bdeff3bcf48b`.

## server.json

- Description exactly: "Fantasy football squad ratings, projections, fixtures and price-change reads, rebuilt." — **86 characters**.
- npm package entry carries `"version": "0.1.0"`; the OCI entry
  (`ghcr.io/cloudcorprecords/squadmodel:0.1.0`) carries **no**
  `version` field. Both entries carry packageArguments
  `[(type: positional, value: mcp)]` and transport stdio.
  Dockerfile (node:20-alpine, both stages) carries the label
  `io.modelcontextprotocol.server.name="io.github.CloudCorpRecords/squadmodel"`.
  Container workflow `IMAGE` is `ghcr.io/cloudcorprecords/squadmodel`
  and its smoke test asserts the server name `squadmodel`.

## Verification (all run 2026-12-10, Publish Wave 39 prep + gates)

1. `npx tsc --noEmit` → exit 0.
2. `npm run build` → exit 0; real `dist/` produced (cli, forward,
   index, mcp, types — .js, .d.ts, .js.map each).
3. `node dist/cli.js --version` → `0.1.0` (covered by the CLI test suite).
4. `npm test` (fixture present) → **53 tests, 53 pass,
   0 fail, 0 skipped** (registration-integrity suite deep-equals the
   served tools/list against the fixture's 14 tools; plus session
   handling/reuse, env override, the no-Authorization-header assertions
   under every environment, verbatim argument forwarding and result
   pass-through including upstream isError, SSE parsing, error
   rendering, MCP-layer validation, and CLI behaviour).
5. In-tree repro (the exact 20 publish files in a scratch tree,
   fixture absent) → 49 pass, 0 fail, exactly
   4 fixture-guard skips.
6. Parity: `python3 harness/parity.py --original harness/fixtures/fplcat-tools.json --rebuild "stdio:node builds/squadmodel/dist/cli.js mcp" --out builds/squadmodel/parity-out` -> **verdict PASS, parity 100.0** (14/14 identical, 0 missing, 0 extra). Output in `parity-out/`.
7. Fresh gates: mcpaudit PASS 100/100 grade
   A issues={'PARAMS_PARTIALLY_UNDESCRIBED': 2, 'SCHEMA_NO_PROPERTIES': 1} (info-only where present);
   mcpvet REVIEW risk 50
   findings ['CAP-ENV-NET', 'CAP-FS-NET'] — the standard pair
   ACCEPTED-WITH-RATIONALE under GATE-POLICY.md (network-API class:
   env evidence is the documented endpoint configuration read in
   src; filesystem and shell evidence solely in test files; network
   is workflow plumbing plus the src fetch to the documented
   upstream).

