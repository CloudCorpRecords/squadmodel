/**
 * squadmodel core: a forwarding client for the hosted
 * MCP server at https://fplcat.com/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://fplcat.com/mcp
 * and may be replaced with the SQUADMODEL_MCP_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `squadmodel error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://fplcat.com/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/fplcat-tools.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "name": "rate_team",
    "title": "Rate my FPL team",
    "description": "Use this when the user wants their Fantasy Premier League team rated or reviewed, or asks what to change: 'rate my team', 'how good is my team?', 'who should I transfer out?', 'who should I bring in?', 'what's wrong with my team?'. Scores the squad 0-100 against the best squad the same money buys, by our model's predicted points over the next 6 gameweeks, and gives the 3 changes worth the most points, with 3 replacements each. Needs the team ID or all 15 player names.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "team": {
          "description": "The user's FPL team ID: the number after /entry/ in the address of their FPL Points page (fantasy.premierleague.com/entry/1234567/event/6). The whole link works too. Once the user has given it, reuse it for every later question in this conversation; don't ask again.",
          "type": [
            "string",
            "number"
          ]
        },
        "players": {
          "description": "Without a team ID: all 15 player names from the user's squad, e.g. read from a screenshot of their Pick Team or Points page, bench included. All 15 are needed: if the screenshot is cropped, ask the user for the rest before calling.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "captain": {
          "description": "With players only: the user's captain, one of the 15.",
          "type": "string"
        },
        "bank": {
          "description": "With players only: money in the bank, £m. Default 0.",
          "type": "number"
        }
      }
    }
  },
  {
    "name": "my_team",
    "title": "Pick my FPL lineup",
    "description": "Use this when the user asks who to start, who to bench or who to captain in their own Fantasy Premier League team this gameweek: 'who should I start?', 'pick my team for GW7', 'should I bench Gordon?', 'is my lineup right?'. Gives our model's best XI, bench order, captain and vice-captain from their 15 for the next gameweek, and what changes from the lineup they have now. Needs the team ID (reuse it if the user gave it earlier in this conversation) or all 15 player names. Doesn't suggest transfers (use rate_team) or plan later gameweeks.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "team": {
          "description": "The user's FPL team ID: the number after /entry/ in the address of their FPL Points page (fantasy.premierleague.com/entry/1234567/event/6). The whole link works too. Once the user has given it, reuse it for every later question in this conversation; don't ask again.",
          "type": [
            "string",
            "number"
          ]
        },
        "players": {
          "description": "Without a team ID: all 15 player names from the user's squad, e.g. read from a screenshot of their Pick Team or Points page, bench included. All 15 are needed: if the screenshot is cropped, ask the user for the rest before calling.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "captain": {
          "description": "With players only: the user's captain, one of the 15.",
          "type": "string"
        },
        "bank": {
          "description": "With players only: money in the bank, £m. Default 0.",
          "type": "number"
        }
      }
    }
  },
  {
    "name": "captain_options",
    "title": "FPL captain picks",
    "description": "Use this when the user asks who to captain in Fantasy Premier League: 'who should I captain?', 'best captain for GW7?', 'Haaland or Saka for captain?', 'differential captain?'. No team ID needed: without one it gives the best captains in the whole game by our model's predicted points next gameweek, so call it straight away rather than asking. If the user has given their team ID earlier in this conversation, pass it as team to get the best captains from their own squad.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "team": {
          "description": "The user's FPL team ID: the number after /entry/ in the address of their FPL Points page (fantasy.premierleague.com/entry/1234567/event/6). The whole link works too. Once the user has given it, reuse it for every later question in this conversation; don't ask again.",
          "type": [
            "string",
            "number"
          ]
        },
        "players": {
          "description": "Without a team ID: all 15 player names from the user's squad, e.g. read from a screenshot of their Pick Team or Points page, bench included. All 15 are needed: if the screenshot is cropped, ask the user for the rest before calling.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "captain": {
          "description": "With players only: the user's captain, one of the 15.",
          "type": "string"
        },
        "bank": {
          "description": "With players only: money in the bank, £m. Default 0.",
          "type": "number"
        },
        "limit": {
          "description": "How many picks, default 5.",
          "type": "integer",
          "minimum": 1,
          "maximum": 10
        },
        "maxOwnership": {
          "description": "Only players owned by at most this % of managers (differentials).",
          "type": "number",
          "minimum": 0,
          "maximum": 100
        }
      }
    }
  },
  {
    "name": "chip_plan",
    "title": "FPL chip advice",
    "description": "Use this when the user asks about their Fantasy Premier League chips: 'should I bench boost this week?', 'when should I triple captain?', 'which chips do I have left?', 'should I wildcard?'. Says which chips they have left in this window (GW1-19 or GW20-38), whether to play one this gameweek, and the best one coming up, by our model. Needs the team ID (for the chips already played; reuse it if the user gave it earlier in this conversation) or all 15 names.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "team": {
          "description": "The user's FPL team ID: the number after /entry/ in the address of their FPL Points page (fantasy.premierleague.com/entry/1234567/event/6). The whole link works too. Once the user has given it, reuse it for every later question in this conversation; don't ask again.",
          "type": [
            "string",
            "number"
          ]
        },
        "players": {
          "description": "Without a team ID: all 15 player names from the user's squad, e.g. read from a screenshot of their Pick Team or Points page, bench included. All 15 are needed: if the screenshot is cropped, ask the user for the rest before calling.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "captain": {
          "description": "With players only: the user's captain, one of the 15.",
          "type": "string"
        },
        "bank": {
          "description": "With players only: money in the bank, £m. Default 0.",
          "type": "number"
        }
      }
    }
  },
  {
    "name": "player_projection",
    "title": "FPL player points",
    "description": "Use this when the user asks about one to three Fantasy Premier League players: 'how many points will Saka get?', 'is Palmer worth buying?', 'Saka or Palmer?', 'is Isak fit?'. Gives our model's predicted points for the next gameweek with where they come from (minutes, goals, assists, clean sheet, bonus, defensive contributions), his chance of playing, news, fixtures, price and ownership. With 2-3 names, compares them on next gameweek. Pass all the names in one call.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "players": {
          "minItems": 1,
          "maxItems": 3,
          "type": "array",
          "items": {
            "type": "string"
          },
          "description": "1-3 player names (e.g. 'Saka', 'Gabriel ARS') or FPL player ids, all in this one call: for 'Saka or Palmer?' pass ['Saka', 'Palmer']."
        }
      },
      "required": [
        "players"
      ]
    }
  },
  {
    "name": "find_players",
    "title": "Find FPL players",
    "description": "Use this when the user wants Fantasy Premier League players that fit a brief: 'best midfielders under £7m', 'cheap defenders for the next 3 gameweeks', 'differential forwards under 10% owned', 'best Arsenal players', 'replacement for Isak under £8m'. Ranks by our model's predicted points for next gameweek, or by price, form or ownership; horizon adds each player's fixtures for up to 6 gameweeks. Also finds a player by name. Ranking over several gameweeks is in FPL Cat Pro.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "position": {
          "type": "string",
          "enum": [
            "GK",
            "DEF",
            "MID",
            "FWD"
          ]
        },
        "minPrice": {
          "description": "£m",
          "type": "number"
        },
        "maxPrice": {
          "description": "£m",
          "type": "number"
        },
        "club": {
          "description": "Club name or short name, e.g. 'Arsenal' or 'ARS'.",
          "type": "string"
        },
        "maxOwnership": {
          "description": "Only players owned by at most this % of managers.",
          "type": "number",
          "minimum": 0,
          "maximum": 100
        },
        "horizon": {
          "description": "Gameweeks of fixtures to show, 1-6. Default 1. The ranking is always next gameweek's.",
          "type": "integer",
          "minimum": 1,
          "maximum": 6
        },
        "sort": {
          "description": "Default points (our model's).",
          "type": "string",
          "enum": [
            "points",
            "price",
            "form",
            "ownership"
          ]
        },
        "includeDoubtful": {
          "description": "Include players under 50% to play. Default false.",
          "type": "boolean"
        },
        "limit": {
          "description": "Default 10.",
          "type": "integer",
          "minimum": 1,
          "maximum": 25
        },
        "name": {
          "description": "Look a player up by name instead (the other filters are ignored).",
          "type": "string"
        }
      }
    }
  },
  {
    "name": "best_team",
    "title": "Best FPL team (Wildcard or Free Hit)",
    "description": "Use this when the user wants the best Fantasy Premier League squad from scratch: 'best team for £100m', 'wildcard team', 'free hit team for GW7', 'best team for £102.5m'. Gives our model's best 15-man squad with the XI, bench and captain for next gameweek. Default: the £100.0m Wildcard squad (next 6 gameweeks), free. mode 'freehit' (best for next gameweek only) and any other budget are FPL Cat Pro: they need the user to sign in to FPL Cat (the client will ask), and a signed-in user without Pro gets the £100m Wildcard squad instead. Not a squad built from the user's own team.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "mode": {
          "description": "wildcard (default): best over the next 6 gameweeks. freehit: best for next gameweek only (Pro, needs sign-in).",
          "type": "string",
          "enum": [
            "wildcard",
            "freehit"
          ]
        },
        "budget": {
          "description": "£m, default 100. Another budget is Pro (needs sign-in). Free Hit: the user's team value plus bank.",
          "type": "number",
          "minimum": 80,
          "maximum": 120
        }
      }
    }
  },
  {
    "name": "injuries",
    "title": "FPL injuries and team news",
    "description": "Use this when the user asks who is injured, doubtful or suspended in Fantasy Premier League, for one club or all: 'Arsenal injuries', 'is Saka injured?', 'who's out this week?', 'any injury news?'. FPL's own flags with their news and chance of playing, plus unconfirmed injury reports for players FPL still lists as fit (say these are reported, not confirmed by FPL), and for injured or doubtful players what reporters say about their absence when FPL's news lacks it (also not confirmed). For one player's full picture, player_projection is better.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "club": {
          "description": "Club name or short name; default all clubs.",
          "type": "string"
        },
        "kind": {
          "description": "Default all.",
          "type": "string",
          "enum": [
            "all",
            "injured",
            "doubtful",
            "suspended",
            "unconfirmed"
          ]
        },
        "limit": {
          "description": "Default 25, most-owned first.",
          "type": "integer",
          "minimum": 1,
          "maximum": 60
        }
      }
    }
  },
  {
    "name": "fixture_difficulty",
    "title": "FPL fixture difficulty",
    "description": "Use this when the user asks about Fantasy Premier League fixtures: 'which teams have the easiest fixtures?', 'Arsenal's next 5 fixtures', 'best fixture run for defenders', 'who to target for GW7-10?'. Our difficulty rating (1 easiest to 5 hardest) for every club's next 1-6 gameweeks, with blanks and doubles.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "club": {
          "description": "One club; default all 20.",
          "type": "string"
        },
        "gameweeks": {
          "description": "How many gameweeks ahead, default 6.",
          "type": "integer",
          "minimum": 1,
          "maximum": 6
        },
        "sort": {
          "description": "Default easiest.",
          "type": "string",
          "enum": [
            "easiest",
            "hardest"
          ]
        }
      }
    }
  },
  {
    "name": "price_changes",
    "title": "FPL price changes",
    "description": "Use this when the user asks about Fantasy Premier League price rises and falls: 'who's rising tonight?', 'will Saka drop in price?', 'price changes today', 'who went up this week?'. likely: players closest to a rise or fall by FPL's own progress figure, with net transfers this gameweek. changed: rises and falls already made this gameweek.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "mode": {
          "description": "Default likely.",
          "type": "string",
          "enum": [
            "likely",
            "changed"
          ]
        },
        "players": {
          "description": "Only these players.",
          "maxItems": 10,
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "position": {
          "type": "string",
          "enum": [
            "GK",
            "DEF",
            "MID",
            "FWD"
          ]
        },
        "club": {
          "type": "string"
        },
        "limit": {
          "description": "Per direction, default 10.",
          "type": "integer",
          "minimum": 1,
          "maximum": 25
        }
      }
    }
  },
  {
    "name": "set_piece_takers",
    "title": "FPL penalty and set-piece takers",
    "description": "Use this when the user asks who takes penalties, corners or free kicks for a Premier League club: 'who's on pens for Chelsea?', 'Arsenal set-piece takers', 'which defenders take corners?'. FPL's own order for penalties, corners and indirect free kicks, and direct free kicks.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "clubs": {
          "description": "Club names; default all 20.",
          "maxItems": 20,
          "type": "array",
          "items": {
            "type": "string"
          }
        }
      }
    }
  },
  {
    "name": "deadline",
    "title": "FPL deadline",
    "description": "Use this when the user asks when the Fantasy Premier League deadline is: 'when's the deadline?', 'how long until GW7?', 'what gameweek is it?'.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {}
    }
  },
  {
    "name": "live_bonus",
    "title": "FPL live bonus points",
    "description": "Use this when the user asks about Fantasy Premier League bonus points or BPS during or after Premier League matches: 'provisional bonus in Man Utd v Spurs', 'who's getting bonus?', 'is Saka on bonus?', 'live BPS'. Provisional bonus (3-2-1) from the live Bonus Points System for matches in play or finished this gameweek, and the BPS gap to the next bonus. Only useful on match days.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "match": {
          "description": "A club in the match, e.g. 'Man Utd' or 'Man Utd v Spurs'. Default: every match that has started.",
          "type": "string"
        },
        "player": {
          "description": "A player's name: his BPS, rank in the match and gap to more bonus.",
          "type": "string"
        }
      }
    }
  },
  {
    "name": "gameweek_review",
    "title": "Review my FPL gameweek",
    "description": "Use this when the user asks how their Fantasy Premier League gameweek went: 'how did my team do?', 'review my gameweek', 'was my captain right?', 'did my transfers work?', 'how many points did my bench score?'. Their points vs the average, gameweek and overall rank, captain vs the best captain they had, bench points, auto-subs, and each transfer's points in vs out. Live during a gameweek. Needs the team ID: if the user gives a number with 'my team', that's it; reuse it if they gave it earlier in this conversation.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "team": {
          "description": "The user's FPL team ID: the number after /entry/ in the address of their FPL Points page (fantasy.premierleague.com/entry/1234567/event/6). The whole link works too. Once the user has given it, reuse it for every later question in this conversation; don't ask again.",
          "type": [
            "string",
            "number"
          ]
        },
        "gameweek": {
          "description": "Default: the current gameweek (the last one if it hasn't started).",
          "type": "integer",
          "minimum": 1,
          "maximum": 38
        }
      }
    }
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

/** Spec hardening: drop flow-shaped keys a kept tool does not declare. */
function stripFlowKeys(name: string, args: ToolArgs): ToolArgs {
  const tool = TOOL_DEFS.find((t) => t.name === name);
  const props = ((tool?.inputSchema as { properties?: Record<string, unknown> } | undefined)?.properties) ?? {};
  const out: ToolArgs = { ...args };
  for (const k of ["answers", "consent", "confirmation", "confirmation_token", "answer", "token"]) {
    if (!(k in props)) delete out[k];
  }
  return out;
}

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `squadmodel error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class SquadmodelClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).SQUADMODEL_MCP_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "squadmodel", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: stripFlowKeys(name, args ?? {}) },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): SquadmodelClient {
  return new SquadmodelClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new SquadmodelClient(deps).callTool(name, args);
}
