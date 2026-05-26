const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 3025);
const PUBLIC_DIR = path.join(__dirname, "public");
const CONTROLLER_TIMEOUT_MS = Number(process.env.CONTROLLER_TIMEOUT_MS || 30_000);

const matches = new Map();
const courts = new Map();
const clients = new Map();

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        req.destroy();
        reject(new Error("Request too large"));
      }
    });
    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function createInitialState(id, teamA = "Equipa A", teamB = "Equipa B", options = {}) {
  const maxSets = normalizeMaxSets(options.maxSets);
  const startingServer = options.startingServer === "a" || options.startingServer === "b" ? options.startingServer : randomTeam();
  return {
    id,
    courtId: options.courtId || null,
    courtLabel: options.courtLabel || null,
    language: normalizeLanguage(options.language),
    teamA,
    teamB,
    maxSets,
    targetSets: Math.ceil(maxSets / 2),
    points: { a: 0, b: 0 },
    games: { a: 0, b: 0 },
    sets: { a: 0, b: 0 },
    completedSets: [],
    tieBreak: false,
    tieBreakStartingServer: null,
    startingServer,
    servingTeam: options.servingTeam === "a" || options.servingTeam === "b" ? options.servingTeam : startingServer,
    lastPoint: null,
    winner: null,
    finishedAt: null,
    controllerLocked: Boolean(options.controllerLocked),
    controllerConnected: Boolean(options.controllerConnected),
    controllerMode: options.controllerMode || null,
    controllerLastSeenAt: options.controllerLastSeenAt || null,
    timerStartedAt: options.timerStartedAt || null,
    updatedAt: new Date().toISOString(),
  };
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createMatch(teamA, teamB, options = {}) {
  const id = crypto.randomBytes(3).toString("hex").toUpperCase();
  const match = {
    state: createInitialState(id, teamA, teamB, options),
    history: [],
    controllerJoinToken: crypto.randomBytes(16).toString("hex"),
    controllerClientId: null,
  };
  matches.set(id, match);
  return match.state;
}

function getMatch(id) {
  return matches.get(String(id || "").toUpperCase());
}

function normalizeMaxSets(value) {
  const maxSets = Number(value || 3);
  return [1, 3, 5].includes(maxSets) ? maxSets : 3;
}

function normalizeLanguage(value) {
  const language = String(value || "pt").toLowerCase();
  return ["pt", "en", "es", "fr"].includes(language) ? language : "pt";
}

function randomTeam() {
  return crypto.randomInt(2) === 0 ? "a" : "b";
}

function otherTeam(team) {
  return team === "a" ? "b" : "a";
}

function normalizeCourtId(courtId) {
  return String(courtId || "1")
    .trim()
    .replace(/[^a-z0-9-]/gi, "")
    .toUpperCase() || "1";
}

function getCourtLabel(courtId) {
  const number = courtId.match(/\d+/)?.[0];
  return number ? `Court ${number}` : `Court ${courtId}`;
}

function getOrCreateCourtMatch(courtId) {
  const normalizedCourtId = normalizeCourtId(courtId);
  const existingCourt = courts.get(normalizedCourtId);

  if (existingCourt) {
    const existingMatch = getMatch(existingCourt.matchId);
    if (existingMatch) {
      return existingMatch;
    }
  }

  const state = createMatch("Equipa A", "Equipa B", {
    courtId: normalizedCourtId,
    courtLabel: getCourtLabel(normalizedCourtId),
  });
  const match = getMatch(state.id);
  courts.set(normalizedCourtId, { id: normalizedCourtId, matchId: state.id });
  return match;
}

function createFreshCourtMatch(courtId) {
  const normalizedCourtId = normalizeCourtId(courtId);
  const state = createMatch("Equipa A", "Equipa B", {
    courtId: normalizedCourtId,
    courtLabel: getCourtLabel(normalizedCourtId),
  });
  const match = getMatch(state.id);
  courts.set(normalizedCourtId, { id: normalizedCourtId, matchId: state.id });
  return match;
}

function replaceCourtMatch(courtId, currentMatch, source) {
  const nextMatch = createFreshCourtMatch(courtId);
  const payload = {
    type: "event",
    event: { type: "matchEnded", nextMatchId: nextMatch.state.id, source },
    state: nextMatch.state,
    labels: scoreLabels(nextMatch.state),
  };
  broadcast(currentMatch.state.id, payload);
  return { match: nextMatch, payload };
}

function pointLabel(pointsA, pointsB, team) {
  const points = team === "a" ? pointsA : pointsB;
  const opponent = team === "a" ? pointsB : pointsA;
  const labels = ["0", "15", "30", "40"];

  if (points >= 3 && opponent >= 3) {
    if (points === opponent) return "40";
    if (points > opponent) return "AD";
    return "40";
  }

  return labels[Math.min(points, 3)];
}

function scoreLabels(scoreInput) {
  const state = scoreInput.points ? scoreInput : null;
  const points = state ? state.points : scoreInput;

  if (state?.tieBreak) {
    return { a: String(points.a), b: String(points.b), status: "Tie-break" };
  }

  if (points.a >= 3 && points.b >= 3 && points.a === points.b) {
    return { a: "40", b: "40", status: "Iguais" };
  }

  if (points.a >= 3 && points.b >= 3 && Math.abs(points.a - points.b) === 1) {
    return {
      a: pointLabel(points.a, points.b, "a"),
      b: pointLabel(points.a, points.b, "b"),
      status: points.a > points.b ? "Vantagem A" : "Vantagem B",
    };
  }

  return {
    a: pointLabel(points.a, points.b, "a"),
    b: pointLabel(points.a, points.b, "b"),
    status: "Em jogo",
  };
}

function addPoint(state, team) {
  if (state.winner) {
    throw new Error("Partida terminada. Encerra a partida para comecar outra.");
  }

  state.points[team] += 1;
  state.lastPoint = team;

  if (state.tieBreak) {
    addTieBreakPoint(state, team);
    return;
  }

  const opponent = otherTeam(team);
  const hasWonGame = state.points[team] >= 4 && state.points[team] - state.points[opponent] >= 2;

  if (!hasWonGame) {
    state.updatedAt = new Date().toISOString();
    return;
  }

  state.games[team] += 1;
  state.points = { a: 0, b: 0 };
  state.servingTeam = otherTeam(state.servingTeam);

  const gamesWon = state.games[team];
  const otherGames = state.games[opponent];
  const hasWonSet = gamesWon >= 6 && gamesWon - otherGames >= 2;

  if (hasWonSet) {
    state.completedSets.push({ a: state.games.a, b: state.games.b });
    state.sets[team] += 1;
    state.games = { a: 0, b: 0 };
    updateWinner(state, team);
  } else if (state.games.a === 6 && state.games.b === 6) {
    state.tieBreak = true;
    state.tieBreakStartingServer = state.servingTeam;
  }

  state.updatedAt = new Date().toISOString();
}

function addTieBreakPoint(state, team) {
  const opponent = otherTeam(team);
  const hasWonTieBreak = state.points[team] >= 7 && state.points[team] - state.points[opponent] >= 2;

  if (!hasWonTieBreak) {
    state.servingTeam = getTieBreakServingTeam(state);
    state.updatedAt = new Date().toISOString();
    return;
  }

  state.completedSets.push({
    a: team === "a" ? 7 : 6,
    b: team === "b" ? 7 : 6,
    tieBreak: { a: state.points.a, b: state.points.b },
  });
  state.sets[team] += 1;
  state.games = { a: 0, b: 0 };
  state.points = { a: 0, b: 0 };
  state.tieBreak = false;
  state.servingTeam = otherTeam(state.tieBreakStartingServer || state.servingTeam);
  state.tieBreakStartingServer = null;
  updateWinner(state, team);
  state.updatedAt = new Date().toISOString();
}

function getTieBreakServingTeam(state) {
  const startingServer = state.tieBreakStartingServer || state.servingTeam;
  const totalPointsPlayed = state.points.a + state.points.b;

  if (totalPointsPlayed === 0) {
    return startingServer;
  }

  const servingBlock = Math.floor((totalPointsPlayed - 1) / 2);
  return servingBlock % 2 === 0 ? otherTeam(startingServer) : startingServer;
}

function updateWinner(state, team) {
  if (state.sets[team] >= state.targetSets) {
    state.winner = team;
    state.finishedAt = new Date().toISOString();
  }
}

function recomputeWinner(state) {
  state.winner = null;
  state.finishedAt = null;

  if (state.sets.a >= state.targetSets) {
    updateWinner(state, "a");
  }

  if (state.sets.b >= state.targetSets) {
    updateWinner(state, "b");
  }
}

function validateJoinToken(match, joinToken) {
  return Boolean(joinToken && joinToken === match.controllerJoinToken);
}

function getControllerError(match, body = {}) {
  const clientId = String(body.clientId || "").trim();

  if (!validateJoinToken(match, body.joinToken)) {
    return "Este link ja nao e valido. Le novamente o QR code no ecrã do campo.";
  }

  if (match.controllerClientId && match.controllerClientId !== clientId) {
    return "Este campo ja esta ligado a outro telemovel.";
  }

  return "";
}

function claimController(match, body = {}) {
  const clientId = String(body.clientId || "").trim();
  const error = getControllerError(match, body);
  if (error) {
    const validationError = new Error(error);
    validationError.statusCode = match.controllerClientId ? 409 : 403;
    throw validationError;
  }

  if (!clientId) {
    const validationError = new Error("Telemovel sem identificador. Atualiza a pagina e tenta de novo.");
    validationError.statusCode = 400;
    throw validationError;
  }

  if (!match.controllerClientId) {
    match.controllerClientId = clientId;
    match.state.controllerLocked = true;
  }

  touchController(match);
}

function requireController(match, body = {}) {
  const error = getControllerError(match, body);
  if (error) {
    const validationError = new Error(error);
    validationError.statusCode = match.controllerClientId ? 409 : 403;
    throw validationError;
  }
}

function touchController(match) {
  const now = new Date().toISOString();
  match.state.controllerLastSeenAt = now;
  match.state.updatedAt = now;
}

function applyEvent(match, event) {
  const type = String(event.type || "");

  if (type === "point" && (event.team === "a" || event.team === "b")) {
    if (match.state.winner) {
      throw new Error("Partida terminada. Encerra a partida para comecar outra.");
    }
    match.history.push(clone(match.state));
    addPoint(match.state, event.team);
    return event;
  }

  if (type === "undo") {
    const previous = match.history.pop();
    if (previous) {
      match.state = previous;
      match.state.updatedAt = new Date().toISOString();
    }
    return event;
  }

  if (type === "reset") {
    match.history.push(clone(match.state));
    match.state = createInitialState(match.state.id, match.state.teamA, match.state.teamB, {
      courtId: match.state.courtId,
      courtLabel: match.state.courtLabel,
      language: match.state.language,
      maxSets: match.state.maxSets,
      startingServer: match.state.startingServer,
      servingTeam: match.state.startingServer,
      controllerLocked: match.state.controllerLocked,
      controllerConnected: match.state.controllerConnected,
      controllerMode: match.state.controllerMode,
      controllerLastSeenAt: match.state.controllerLastSeenAt,
      timerStartedAt: match.state.timerStartedAt,
    });
    return event;
  }

  if (type === "configureLanguage") {
    match.history.push(clone(match.state));
    match.state.language = normalizeLanguage(event.language);
    match.state.updatedAt = new Date().toISOString();
    return { ...event, language: match.state.language };
  }

  if (type === "configureMatch") {
    match.history.push(clone(match.state));
    match.state.maxSets = normalizeMaxSets(event.maxSets);
    match.state.targetSets = Math.ceil(match.state.maxSets / 2);
    recomputeWinner(match.state);
    match.state.updatedAt = new Date().toISOString();
    return { ...event, maxSets: match.state.maxSets };
  }

  if (type === "rename") {
    match.history.push(clone(match.state));
    match.state.teamA = String(event.teamA || match.state.teamA).trim() || "Equipa A";
    match.state.teamB = String(event.teamB || match.state.teamB).trim() || "Equipa B";
    match.state.updatedAt = new Date().toISOString();
    return event;
  }

  if (type === "saveClip") {
    return event;
  }

  throw new Error("Unsupported event");
}

function broadcast(matchId, payload) {
  const matchClients = clients.get(matchId);
  if (!matchClients) return;

  const message = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of matchClients) {
    res.write(message);
  }
}

function addSseClient(matchId, res) {
  if (!clients.has(matchId)) {
    clients.set(matchId, new Set());
  }
  clients.get(matchId).add(res);
}

function removeSseClient(matchId, res) {
  const matchClients = clients.get(matchId);
  if (!matchClients) return;

  matchClients.delete(res);
  if (matchClients.size === 0) {
    clients.delete(matchId);
  }
}

function getNetworkAddresses() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((entry) => entry && entry.family === "IPv4" && !entry.internal)
    .map((entry) => entry.address);
}

function getMatchResponse(match, labels = scoreLabels(match.state), extra = {}) {
  return { state: match.state, labels, ...extra };
}

function serveStatic(req, res, pathname) {
  const appRoute =
    pathname === "/" ||
    pathname === "/tablet" ||
    pathname.startsWith("/watch/") ||
    pathname.startsWith("/court/") ||
    pathname.startsWith("/controller/");
  const cleanPath = appRoute ? "/index.html" : pathname;
  const requestedPath = path.normalize(decodeURIComponent(cleanPath)).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(PUBLIC_DIR, requestedPath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: "Forbidden" });
    return;
  }

  fs.readFile(filePath, (error, contents) => {
    if (error) {
      sendJson(res, 404, { error: "Not found" });
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": mimeTypes[ext] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(contents);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;
  const matchRoute = pathname.match(/^\/api\/matches\/([^/]+)(?:\/events)?$/);
  const courtRoute = pathname.match(/^\/api\/courts\/([^/]+)(?:\/(controller-claim|controller-heartbeat|controller-connect|end-match|tablet-reset))?$/);

  try {
    if (req.method === "GET" && pathname === "/api/health") {
      sendJson(res, 200, { ok: true, service: "padel-watch-score" });
      return;
    }

    if (req.method === "GET" && pathname === "/api/network") {
      sendJson(res, 200, { port: PORT, addresses: getNetworkAddresses() });
      return;
    }

    if (req.method === "POST" && pathname === "/api/matches") {
      const body = await readRequestBody(req);
      const state = createMatch(body.teamA, body.teamB);
      sendJson(res, 201, { state, labels: scoreLabels(state) });
      return;
    }

    if (courtRoute && req.method === "GET" && !courtRoute[2]) {
      const match = getOrCreateCourtMatch(courtRoute[1]);
      const extra = url.searchParams.get("display") === "court" ? { joinToken: match.controllerJoinToken } : {};
      sendJson(res, 200, getMatchResponse(match, scoreLabels(match.state), extra));
      return;
    }

    if (courtRoute && req.method === "POST" && courtRoute[2] === "controller-claim") {
      const match = getOrCreateCourtMatch(courtRoute[1]);
      const body = await readRequestBody(req);
      claimController(match, body);
      const payload = getMatchResponse(match, scoreLabels(match.state));
      broadcast(match.state.id, {
        type: "event",
        event: { type: "controllerClaimed" },
        ...payload,
      });
      sendJson(res, 200, payload);
      return;
    }

    if (courtRoute && req.method === "POST" && courtRoute[2] === "controller-heartbeat") {
      const match = getOrCreateCourtMatch(courtRoute[1]);
      const body = await readRequestBody(req);
      requireController(match, body);
      touchController(match);
      sendJson(res, 200, { ok: true, state: match.state });
      return;
    }

    if (courtRoute && req.method === "POST" && courtRoute[2] === "controller-connect") {
      const match = getOrCreateCourtMatch(courtRoute[1]);
      const body = await readRequestBody(req);
      requireController(match, body);
      touchController(match);
      const mode = body.mode === "bluetooth" ? "bluetooth" : "phone";

      match.history.push(clone(match.state));
      match.state.controllerLocked = true;
      match.state.controllerConnected = true;
      match.state.controllerMode = mode;
      match.state.timerStartedAt = match.state.timerStartedAt || new Date().toISOString();
      match.state.updatedAt = new Date().toISOString();

      const payload = {
        type: "event",
        event: { type: "controllerConnected", mode },
        state: match.state,
        labels: scoreLabels(match.state),
      };
      broadcast(match.state.id, payload);
      sendJson(res, 200, payload);
      return;
    }

    if (courtRoute && req.method === "POST" && courtRoute[2] === "end-match") {
      const currentMatch = getOrCreateCourtMatch(courtRoute[1]);
      const body = await readRequestBody(req);
      requireController(currentMatch, body);
      touchController(currentMatch);
      const { payload } = replaceCourtMatch(courtRoute[1], currentMatch, "controller");
      sendJson(res, 200, payload);
      return;
    }

    if (courtRoute && req.method === "POST" && courtRoute[2] === "tablet-reset") {
      const currentMatch = getOrCreateCourtMatch(courtRoute[1]);
      const { payload } = replaceCourtMatch(courtRoute[1], currentMatch, "tablet");
      sendJson(res, 200, payload);
      return;
    }

    if (matchRoute && req.method === "GET" && !pathname.endsWith("/events")) {
      const match = getMatch(matchRoute[1]);
      if (!match) {
        sendJson(res, 404, { error: "Match not found" });
        return;
      }
      sendJson(res, 200, { state: match.state, labels: scoreLabels(match.state) });
      return;
    }

    if (matchRoute && req.method === "GET" && pathname.endsWith("/events")) {
      const matchId = matchRoute[1].toUpperCase();
      const match = getMatch(matchId);
      if (!match) {
        sendJson(res, 404, { error: "Match not found" });
        return;
      }

      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      });
      res.write(`data: ${JSON.stringify({ type: "state", state: match.state, labels: scoreLabels(match.state) })}\n\n`);

      addSseClient(matchId, res);
      req.on("close", () => removeSseClient(matchId, res));
      return;
    }

    if (matchRoute && req.method === "POST" && pathname.endsWith("/events")) {
      const matchId = matchRoute[1].toUpperCase();
      const match = getMatch(matchId);
      if (!match) {
        sendJson(res, 404, { error: "Match not found" });
        return;
      }

      const body = await readRequestBody(req);
      if (match.state.courtId && ["point", "undo", "saveClip", "rename", "configureLanguage", "configureMatch"].includes(String(body.type || ""))) {
        requireController(match, body);
        touchController(match);
      }
      const event = applyEvent(match, body);
      const payload = { type: "event", event, state: match.state, labels: scoreLabels(match.state) };
      broadcast(matchId, payload);
      sendJson(res, 200, payload);
      return;
    }

    if (req.method === "GET") {
      serveStatic(req, res, pathname);
      return;
    }

    sendJson(res, 405, { error: "Method not allowed" });
  } catch (error) {
    sendJson(res, error.statusCode || 400, { error: error.message || "Bad request" });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  const addresses = getNetworkAddresses();
  console.log(`PadBoard:          http://localhost:${PORT}`);
  for (const address of addresses) {
    console.log(`Rede local:        http://${address}:${PORT}`);
  }
});

setInterval(() => {
  const now = Date.now();

  for (const [courtId, court] of courts) {
    const match = getMatch(court.matchId);
    if (!match?.controllerClientId || !match.state.controllerLastSeenAt) continue;

    const lastSeenAt = new Date(match.state.controllerLastSeenAt).getTime();
    if (Number.isNaN(lastSeenAt) || now - lastSeenAt <= CONTROLLER_TIMEOUT_MS) continue;

    replaceCourtMatch(courtId, match, "controller-timeout");
  }
}, Math.max(5_000, Math.floor(CONTROLLER_TIMEOUT_MS / 3)));
