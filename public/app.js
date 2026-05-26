const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

let currentMatchId = null;
let eventSource = null;
let activeStream = null;
let mediaRecorder = null;
let bufferedChunks = [];
let latestState = null;
let latestLabels = null;
let matchStartedAt = null;
let moments = [];
let currentCourtId = null;
let timerInterval = null;
let endMatchHoldTimer = null;
let endMatchHoldStartedAt = 0;
let currentCourtJoinToken = "";
let controllerJoinToken = "";
let controllerClientId = "";
let currentLanguage = "pt";
let tabletResetHoldTimer = null;
let controllerHeartbeatInterval = null;
let controllerCameraStream = null;
let controllerMediaRecorder = null;
let controllerBufferedChunks = [];
let controllerClipIndex = 0;

const DEFAULT_TEAM_NAMES = {
  teamA: ["Equipa A", "Team A", "Equipo A", "Equipe A"],
  teamB: ["Equipa B", "Team B", "Equipo B", "Equipe B"],
};

const translations = {
  pt: {
    scanQr: "Le o QR code para ligar o telemovel e preparar o marcador.",
    preparingCourt: "A preparar campo...",
    waitingPhone: "A espera do telemovel",
    phonePreparing: "Telemovel ligado. A preparar partida",
    scanAgainCourt: "Le de novo o QR code para comecar nova partida",
    games: "Jogos",
    sets: "Sets",
    status: "Estado",
    serve: "Serviço",
    serving: "Serviço",
    teamAShort: "Team A",
    teamBShort: "Team B",
    tieBreak: "Tie-break",
    inPlay: "Em jogo",
    deuce: "Iguais",
    advantageA: "Vantagem A",
    advantageB: "Vantagem B",
    matchFinished: "Partida terminada",
    replaySaved: "Replay guardado",
    controllerConnected: "Telemovel ligado",
    braceletConnected: "Pulseira ligada",
    languageTitle: "Idioma",
    languageSubtitle: "Escolhe o idioma da partida.",
    setupTitle: "Preparar partida",
    setupSubtitle: "Define as equipas e o formato antes de escolher o comando.",
    teamA: "Equipa A",
    teamB: "Equipa B",
    matchFormat: "Formato da partida",
    bestOfOne: "Melhor de 1 set",
    bestOfThree: "Melhor de 3 sets",
    bestOfFive: "Melhor de 5 sets",
    continue: "Continuar",
    controllerIntro: "Escolhe como queres controlar o marcador.",
    phoneControl: "Usar telemovel como comando",
    bluetoothControl: "Usar pulseira Bluetooth",
    setupSaving: "A guardar configuracao...",
    setupSaved: "Configuracao guardada.",
    pointSent: "Ponto enviado",
    pointA: "Ponto A",
    pointB: "Ponto B",
    replay: "Replay",
    undo: "Desfazer",
    lastPointUndone: "Ultimo ponto desfeito",
    replaySent: "Replay enviado",
    phoneMode: "Telemovel",
    bluetoothMode: "Pulseira Bluetooth",
    connected: "Ligado",
    braceletReady: "Pulseira pronta",
    bluetoothHelpTitle: "Pulseira em modo teste.",
    bluetoothHelpText: "Emparelha a pulseira nas definicoes Bluetooth do telemovel e usa botoes que enviem teclas/volume. A app tambem aceita os botoes abaixo.",
    holdEnd: "Pressionar 3s para encerrar partida",
    keepHolding: "Continua a pressionar...",
    holdToEnd: "Mantem pressionado para encerrar a partida.",
    endCancelled: "Encerramento cancelado.",
    ending: "A encerrar...",
    winnerController: "WINNER: {team}. Encerra a partida para comecar outra.",
    endedTitle: "Partida encerrada",
    endedMessage: "Le de novo o QR code no ecrã do campo se quiseres começar uma nova partida.",
    blockedTitle: "Acesso bloqueado",
    invalidLink: "Este link ja nao e valido. Le novamente o QR code no ecrã do campo.",
    alreadyConnected: "Este campo ja esta ligado a outro telemovel.",
    noClientId: "Telemovel sem identificador. Atualiza a pagina e tenta de novo.",
    bestOf: "Melhor de {sets}",
    wonStatus: "{team} ganhou",
  },
  en: {
    scanQr: "Scan the QR code to connect your phone and prepare the scoreboard.",
    preparingCourt: "Preparing court...",
    waitingPhone: "Waiting for phone",
    phonePreparing: "Phone connected. Preparing match",
    scanAgainCourt: "Scan the QR code again to start a new match",
    games: "Games",
    sets: "Sets",
    status: "Status",
    serve: "Serve",
    serving: "Serving",
    teamAShort: "Team A",
    teamBShort: "Team B",
    tieBreak: "Tie-break",
    inPlay: "In play",
    deuce: "Deuce",
    advantageA: "Advantage A",
    advantageB: "Advantage B",
    matchFinished: "Match finished",
    replaySaved: "Replay saved",
    controllerConnected: "Phone connected",
    braceletConnected: "Bracelet connected",
    languageTitle: "Language",
    languageSubtitle: "Choose the match language.",
    setupTitle: "Set up match",
    setupSubtitle: "Set the teams and format before choosing the controller.",
    teamA: "Team A",
    teamB: "Team B",
    matchFormat: "Match format",
    bestOfOne: "Best of 1 set",
    bestOfThree: "Best of 3 sets",
    bestOfFive: "Best of 5 sets",
    continue: "Continue",
    controllerIntro: "Choose how you want to control the scoreboard.",
    phoneControl: "Use phone as controller",
    bluetoothControl: "Use Bluetooth bracelet",
    setupSaving: "Saving setup...",
    setupSaved: "Setup saved.",
    pointSent: "Point sent",
    pointA: "Point A",
    pointB: "Point B",
    replay: "Replay",
    undo: "Undo",
    lastPointUndone: "Last point undone",
    replaySent: "Replay sent",
    phoneMode: "Phone",
    bluetoothMode: "Bluetooth bracelet",
    connected: "Connected",
    braceletReady: "Bracelet ready",
    bluetoothHelpTitle: "Bracelet test mode.",
    bluetoothHelpText: "Pair the bracelet in your phone Bluetooth settings and use buttons that send keys or volume commands. You can also use the buttons below.",
    holdEnd: "Hold 3s to end match",
    keepHolding: "Keep holding...",
    holdToEnd: "Keep pressing to end the match.",
    endCancelled: "End cancelled.",
    ending: "Ending...",
    winnerController: "WINNER: {team}. End the match to start another.",
    endedTitle: "Match ended",
    endedMessage: "Scan the QR code again on the court screen if you want to start a new match.",
    blockedTitle: "Access blocked",
    invalidLink: "This link is no longer valid. Scan the QR code again on the court screen.",
    alreadyConnected: "This court is already connected to another phone.",
    noClientId: "Phone has no identifier. Refresh the page and try again.",
    bestOf: "Best of {sets}",
    wonStatus: "{team} won",
  },
  es: {
    scanQr: "Escanea el QR para conectar el movil y preparar el marcador.",
    preparingCourt: "Preparando pista...",
    waitingPhone: "Esperando el movil",
    phonePreparing: "Movil conectado. Preparando partido",
    scanAgainCourt: "Escanea de nuevo el QR para empezar un nuevo partido",
    games: "Juegos",
    sets: "Sets",
    status: "Estado",
    serve: "Saque",
    serving: "Saque",
    teamAShort: "Team A",
    teamBShort: "Team B",
    tieBreak: "Tie-break",
    inPlay: "En juego",
    deuce: "Iguales",
    advantageA: "Ventaja A",
    advantageB: "Ventaja B",
    matchFinished: "Partido terminado",
    replaySaved: "Replay guardado",
    controllerConnected: "Movil conectado",
    braceletConnected: "Pulsera conectada",
    languageTitle: "Idioma",
    languageSubtitle: "Elige el idioma del partido.",
    setupTitle: "Preparar partido",
    setupSubtitle: "Define los equipos y el formato antes de elegir el control.",
    teamA: "Equipo A",
    teamB: "Equipo B",
    matchFormat: "Formato del partido",
    bestOfOne: "Mejor de 1 set",
    bestOfThree: "Mejor de 3 sets",
    bestOfFive: "Mejor de 5 sets",
    continue: "Continuar",
    controllerIntro: "Elige como quieres controlar el marcador.",
    phoneControl: "Usar movil como mando",
    bluetoothControl: "Usar pulsera Bluetooth",
    setupSaving: "Guardando configuracion...",
    setupSaved: "Configuracion guardada.",
    pointSent: "Punto enviado",
    pointA: "Punto A",
    pointB: "Punto B",
    replay: "Replay",
    undo: "Deshacer",
    lastPointUndone: "Ultimo punto deshecho",
    replaySent: "Replay enviado",
    phoneMode: "Movil",
    bluetoothMode: "Pulsera Bluetooth",
    connected: "Conectado",
    braceletReady: "Pulsera lista",
    bluetoothHelpTitle: "Pulsera en modo prueba.",
    bluetoothHelpText: "Empareja la pulsera en los ajustes Bluetooth del movil y usa botones que envien teclas o volumen. Tambien puedes usar los botones de abajo.",
    holdEnd: "Mantener 3s para terminar partido",
    keepHolding: "Sigue presionando...",
    holdToEnd: "Manten presionado para terminar el partido.",
    endCancelled: "Cierre cancelado.",
    ending: "Terminando...",
    winnerController: "WINNER: {team}. Termina el partido para empezar otro.",
    endedTitle: "Partido terminado",
    endedMessage: "Escanea de nuevo el QR en la pantalla de la pista si quieres empezar un nuevo partido.",
    blockedTitle: "Acceso bloqueado",
    invalidLink: "Este enlace ya no es valido. Escanea de nuevo el QR en la pantalla de la pista.",
    alreadyConnected: "Esta pista ya esta conectada a otro movil.",
    noClientId: "El movil no tiene identificador. Actualiza la pagina e intentalo de nuevo.",
    bestOf: "Mejor de {sets}",
    wonStatus: "{team} gano",
  },
  fr: {
    scanQr: "Scanne le QR code pour connecter le telephone et preparer le score.",
    preparingCourt: "Preparation du terrain...",
    waitingPhone: "En attente du telephone",
    phonePreparing: "Telephone connecte. Preparation du match",
    scanAgainCourt: "Scanne de nouveau le QR code pour commencer un nouveau match",
    games: "Jeux",
    sets: "Sets",
    status: "Statut",
    serve: "Service",
    serving: "Service",
    teamAShort: "Team A",
    teamBShort: "Team B",
    tieBreak: "Tie-break",
    inPlay: "En jeu",
    deuce: "Egalite",
    advantageA: "Avantage A",
    advantageB: "Avantage B",
    matchFinished: "Match termine",
    replaySaved: "Replay enregistre",
    controllerConnected: "Telephone connecte",
    braceletConnected: "Bracelet connecte",
    languageTitle: "Langue",
    languageSubtitle: "Choisis la langue du match.",
    setupTitle: "Preparer le match",
    setupSubtitle: "Definis les equipes et le format avant de choisir la commande.",
    teamA: "Equipe A",
    teamB: "Equipe B",
    matchFormat: "Format du match",
    bestOfOne: "Meilleur des 1 set",
    bestOfThree: "Meilleur des 3 sets",
    bestOfFive: "Meilleur des 5 sets",
    continue: "Continuer",
    controllerIntro: "Choisis comment controler le score.",
    phoneControl: "Utiliser le telephone comme commande",
    bluetoothControl: "Utiliser le bracelet Bluetooth",
    setupSaving: "Enregistrement...",
    setupSaved: "Configuration enregistree.",
    pointSent: "Point envoye",
    pointA: "Point A",
    pointB: "Point B",
    replay: "Replay",
    undo: "Annuler",
    lastPointUndone: "Dernier point annule",
    replaySent: "Replay envoye",
    phoneMode: "Telephone",
    bluetoothMode: "Bracelet Bluetooth",
    connected: "Connecte",
    braceletReady: "Bracelet pret",
    bluetoothHelpTitle: "Bracelet en mode test.",
    bluetoothHelpText: "Associe le bracelet dans les reglages Bluetooth du telephone et utilise les boutons qui envoient des touches ou le volume. Tu peux aussi utiliser les boutons ci-dessous.",
    holdEnd: "Maintenir 3s pour terminer",
    keepHolding: "Continue a maintenir...",
    holdToEnd: "Maintiens appuye pour terminer le match.",
    endCancelled: "Fin annulee.",
    ending: "Fin en cours...",
    winnerController: "WINNER: {team}. Termine le match pour en commencer un autre.",
    endedTitle: "Match termine",
    endedMessage: "Scanne de nouveau le QR code sur l'ecran du terrain pour commencer un nouveau match.",
    blockedTitle: "Acces bloque",
    invalidLink: "Ce lien n'est plus valide. Scanne de nouveau le QR code sur l'ecran du terrain.",
    alreadyConnected: "Ce terrain est deja connecte a un autre telephone.",
    noClientId: "Telephone sans identifiant. Actualise la page et reessaie.",
    bestOf: "Meilleur des {sets}",
    wonStatus: "{team} a gagne",
  },
};

const isWatchMode = location.pathname.startsWith("/watch/");
const isTabletMode = location.pathname === "/tablet";
const isCourtMode = location.pathname.startsWith("/court/");
const isControllerMode = location.pathname.startsWith("/controller/");

document.addEventListener("DOMContentLoaded", () => {
  if (isCourtMode) {
    initCourtView();
  } else if (isControllerMode) {
    initControllerView();
  } else if (isWatchMode) {
    initWatchView();
  } else {
    initScreenView();
  }
});

window.addEventListener("pagehide", () => {
  stopControllerHeartbeat();
});

function show(selector) {
  $(selector).classList.remove("hidden");
}

function hide(selector) {
  $(selector).classList.add("hidden");
}

function t(key, values = {}) {
  const template = translations[currentLanguage]?.[key] || translations.pt[key] || key;
  return Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, value), template);
}

function setText(selector, text) {
  const element = $(selector);
  if (element) {
    element.textContent = text;
  }
}

function applyTranslations() {
  setText("#court-waiting-subtitle", t("scanQr"));
  setText("#court-waiting-status", t("waitingPhone"));
  setText("#court-games-label", t("games"));
  setText("#court-sets-label", t("sets"));
  setText("#court-status-label", t("status"));
  setText("#court-replay-flash", t("replaySaved"));
  setText("#court-winner-title", t("matchFinished"));

  setText("#controller-language-eyebrow", t("languageTitle"));
  setText("#controller-language-subtitle", t("languageSubtitle"));
  setText("#controller-setup-eyebrow", t("setupTitle"));
  setText("#controller-setup-subtitle", t("setupSubtitle"));
  setText("#controller-team-a-label", t("teamA"));
  setText("#controller-team-b-label", t("teamB"));
  setText("#controller-format-label", t("matchFormat"));
  setText("#controller-continue-setup", t("continue"));
  setText('#controller-max-sets-select option[value="1"]', t("bestOfOne"));
  setText('#controller-max-sets-select option[value="3"]', t("bestOfThree"));
  setText('#controller-max-sets-select option[value="5"]', t("bestOfFive"));
  setText("#controller-intro", t("controllerIntro"));
  setText("#phone-control-button", t("phoneControl"));
  setText("#bluetooth-control-button", t("bluetoothControl"));
  setText("#controller-connection-status", t("connected"));
  setText("#bluetooth-help-title", t("bluetoothHelpTitle"));
  setText("#bluetooth-help-text", t("bluetoothHelpText"));
  setText('[data-controller-point="a"]', t("pointA"));
  setText('[data-controller-point="b"]', t("pointB"));
  setText("#controller-replay", t("replay"));
  setText("#controller-undo", t("undo"));
  setText("#controller-end-match", t("holdEnd"));
  setText("#controller-ended-title", t("endedTitle"));
  setText("#controller-ended-message", t("endedMessage"));
  setText("#controller-blocked-title", t("blockedTitle"));
}

function setLanguage(language) {
  currentLanguage = translations[language] ? language : "pt";
  document.documentElement.lang = currentLanguage;
  applyTranslations();
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Pedido falhou");
  }
  return data;
}

function getMatchIdFromPath() {
  return decodeURIComponent(location.pathname.split("/").filter(Boolean)[1] || "").toUpperCase();
}

function getRouteValueFromPath() {
  return decodeURIComponent(location.pathname.split("/").filter(Boolean)[1] || "1");
}

function connectToMatch(matchId, onMessage) {
  if (eventSource) {
    eventSource.close();
  }

  eventSource = new EventSource(`/api/matches/${matchId}/events`);
  eventSource.onopen = () => {
    const status = $("#connection-status");
    if (status) {
      status.textContent = "Ligado";
      status.classList.add("ok");
    }
  };
  eventSource.onerror = () => {
    const status = $("#connection-status");
    if (status) {
      status.textContent = "A reconectar...";
      status.classList.remove("ok");
    }
  };
  eventSource.onmessage = (message) => {
    onMessage(JSON.parse(message.data));
  };
}

async function postEvent(type, extra = {}) {
  if (!currentMatchId) return;
  const controllerAuth = isControllerMode || isWatchMode ? { joinToken: controllerJoinToken, clientId: controllerClientId } : {};
  return requestJson(`/api/matches/${currentMatchId}/events`, {
    method: "POST",
    body: JSON.stringify({ type, ...extra, ...controllerAuth }),
  });
}

async function initCourtView() {
  show("#court-view");
  document.body.classList.add("court-display");
  currentCourtId = getRouteValueFromPath();
  const courtLabel = formatCourtLabel(currentCourtId);

  $("#court-title").textContent = courtLabel;
  $("#court-score-label").textContent = courtLabel;
  setupTabletResetHold();

  const { state, labels, joinToken } = await requestJson(`/api/courts/${encodeURIComponent(currentCourtId)}?display=court`);
  currentCourtJoinToken = joinToken;
  currentMatchId = state.id;
  setLanguage(state.language);
  renderCourtScore(state, labels);
  await renderCourtQr(currentCourtId);

  connectCourtEvents(state.id);

  if (state.controllerConnected) {
    showCourtScoreboard(state.controllerMode);
  } else {
    $("#court-waiting-status").textContent = t("waitingPhone");
  }
}

function connectCourtEvents(matchId) {
  connectToMatch(matchId, (payload) => {
    if (payload.event?.type === "matchEnded") {
      handleCourtMatchEnded(payload.state, payload.labels);
      return;
    }

    renderCourtScore(payload.state, payload.labels);
    if (payload.event?.type === "controllerClaimed") {
      $("#court-waiting-status").textContent = t("phonePreparing");
    }
    if (payload.event?.type === "controllerConnected") {
      showCourtScoreboard(payload.state.controllerMode);
    }
    if (payload.event?.type === "saveClip") {
      triggerCourtReplay();
    }
  });
}

async function handleCourtMatchEnded(state, labels) {
  currentMatchId = state.id;
  currentCourtJoinToken = "";
  renderCourtScore(state, labels);
  await renderCourtQr(currentCourtId);
  showCourtWaiting();
  connectCourtEvents(state.id);
}

function setupTabletResetHold() {
  ["#court-waiting-logo", "#court-live-logo"].forEach((selector) => {
    const element = $(selector);
    element.addEventListener("pointerdown", startTabletResetHold);
    element.addEventListener("pointerup", cancelTabletResetHold);
    element.addEventListener("pointerleave", cancelTabletResetHold);
    element.addEventListener("pointercancel", cancelTabletResetHold);
  });
}

function startTabletResetHold(event) {
  event.preventDefault();
  getCourtResetStatusElement().textContent = t("keepHolding");

  tabletResetHoldTimer = window.setTimeout(async () => {
    tabletResetHoldTimer = null;
    await resetCourtFromTablet();
  }, 3000);
}

function cancelTabletResetHold() {
  if (!tabletResetHoldTimer) return;

  clearTimeout(tabletResetHoldTimer);
  tabletResetHoldTimer = null;

  if (!$("#court-waiting").classList.contains("hidden")) {
    $("#court-waiting-status").textContent = t("waitingPhone");
  }
}

async function resetCourtFromTablet() {
  const status = getCourtResetStatusElement();
  status.textContent = t("ending");

  try {
    const payload = await requestJson(`/api/courts/${encodeURIComponent(currentCourtId)}/tablet-reset`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    await handleCourtMatchEnded(payload.state, payload.labels);
  } catch (error) {
    status.textContent = error.message;
  }
}

function getCourtResetStatusElement() {
  return $("#court-waiting").classList.contains("hidden") ? $("#court-controller-status") : $("#court-waiting-status");
}

async function initControllerView() {
  show("#controller-view");
  currentCourtId = getRouteValueFromPath();
  controllerJoinToken = new URLSearchParams(location.search).get("join") || "";
  controllerClientId = getControllerClientId();
  const courtLabel = formatCourtLabel(currentCourtId);
  $("#controller-language-court-title").textContent = courtLabel;
  $("#controller-setup-court-title").textContent = courtLabel;
  $("#controller-court-title").textContent = courtLabel;

  $$("[data-language]").forEach((button) => {
    button.addEventListener("click", () => chooseControllerLanguage(button.dataset.language));
  });
  $("#phone-control-button").addEventListener("click", () => connectController("phone"));
  $("#bluetooth-control-button").addEventListener("click", () => connectController("bluetooth"));
  $("#controller-undo").addEventListener("click", () => controllerEvent("undo", {}, t("lastPointUndone")));
  $("#controller-replay").addEventListener("click", () => controllerEvent("saveClip", {}, t("replaySent")));
  $("#controller-start-camera").addEventListener("click", startControllerCamera);
  $("#controller-stop-camera").addEventListener("click", stopControllerCamera);
  $("#controller-continue-setup").addEventListener("click", saveControllerSetup);
  setupEndMatchHoldButton();
  $$("[data-controller-point]").forEach((button) => {
    button.addEventListener("click", () => controllerEvent("point", { team: button.dataset.controllerPoint }, t("pointSent")));
  });
  document.addEventListener("keydown", handleControllerRemoteKey);

  if (!controllerJoinToken) {
    showControllerBlocked(t("invalidLink"));
    return;
  }

  try {
    const { state, labels } = await requestJson(`/api/courts/${encodeURIComponent(currentCourtId)}/controller-claim`, {
      method: "POST",
      body: JSON.stringify({ joinToken: controllerJoinToken, clientId: controllerClientId }),
    });
    currentMatchId = state.id;
    setLanguage(state.language);
    renderControllerScore(state, labels);
    $("#controller-match-code").textContent = state.id;
    startControllerHeartbeat();
    connectControllerEvents(state.id);
  } catch (error) {
    showControllerBlocked(error.message);
  }
}

function startControllerHeartbeat() {
  stopControllerHeartbeat();
  sendControllerHeartbeat();
  controllerHeartbeatInterval = window.setInterval(sendControllerHeartbeat, 8_000);
}

function stopControllerHeartbeat() {
  if (!controllerHeartbeatInterval) return;
  window.clearInterval(controllerHeartbeatInterval);
  controllerHeartbeatInterval = null;
}

async function sendControllerHeartbeat() {
  if (!currentCourtId || !controllerJoinToken || !controllerClientId) return;

  try {
    await requestJson(`/api/courts/${encodeURIComponent(currentCourtId)}/controller-heartbeat`, {
      method: "POST",
      body: JSON.stringify({ joinToken: controllerJoinToken, clientId: controllerClientId }),
    });
  } catch {
    stopControllerHeartbeat();
  }
}

async function chooseControllerLanguage(language) {
  setLanguage(language);
  $("#controller-language-status").textContent = t("setupSaving");

  try {
    await postEvent("configureLanguage", { language });
    setDefaultTeamNamesForLanguage();
    $("#controller-language-status").textContent = "";
    hide("#controller-language");
    show("#controller-setup");
  } catch (error) {
    $("#controller-language-status").textContent = error.message;
  }
}

function setDefaultTeamNamesForLanguage() {
  const teamAInput = $("#controller-team-a-input");
  const teamBInput = $("#controller-team-b-input");

  if (teamAInput && DEFAULT_TEAM_NAMES.teamA.includes(teamAInput.value.trim())) {
    teamAInput.value = t("teamA");
  }

  if (teamBInput && DEFAULT_TEAM_NAMES.teamB.includes(teamBInput.value.trim())) {
    teamBInput.value = t("teamB");
  }
}

function connectControllerEvents(matchId) {
  connectToMatch(matchId, (payload) => {
    if (payload.event?.type === "matchEnded") {
      handleControllerMatchEnded(payload.state, payload.labels);
      return;
    }
    if (payload.event?.type === "saveClip") {
      saveControllerHighlight("replay");
    }
    renderControllerScore(payload.state, payload.labels);
  });
}

function getControllerClientId() {
  const storageKey = "padboard-controller-client-id";
  const existing = localStorage.getItem(storageKey);
  if (existing) return existing;

  const next = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  localStorage.setItem(storageKey, next);
  return next;
}

function showControllerBlocked(message) {
  hide("#controller-language");
  hide("#controller-setup");
  hide("#controller-choice");
  hide("#controller-pad");
  hide("#controller-ended");
  $("#controller-blocked-message").textContent = message;
  show("#controller-blocked");
}

async function connectController(mode) {
  $("#controller-choice-status").textContent = mode === "bluetooth" ? t("braceletReady") : t("controllerConnected");

  try {
    const payload = await requestJson(`/api/courts/${encodeURIComponent(currentCourtId)}/controller-connect`, {
      method: "POST",
      body: JSON.stringify({ mode, joinToken: controllerJoinToken, clientId: controllerClientId }),
    });
    renderControllerScore(payload.state, payload.labels);
    $("#controller-mode-label").textContent = mode === "bluetooth" ? t("bluetoothMode") : t("phoneMode");
    $("#controller-connection-status").textContent = mode === "bluetooth" ? t("braceletReady") : t("connected");
    $("#bluetooth-help").classList.toggle("hidden", mode !== "bluetooth");
    hide("#controller-setup");
    hide("#controller-choice");
    show("#controller-pad");
    navigator.vibrate?.(45);
  } catch (error) {
    $("#controller-choice-status").textContent = error.message;
  }
}

async function controllerEvent(type, extra, feedback) {
  try {
    await postEvent(type, extra);
    $("#controller-feedback").textContent = feedback;
    navigator.vibrate?.(35);
  } catch (error) {
    $("#controller-feedback").textContent = error.message;
  }
}

async function startControllerCamera() {
  const status = $("#controller-camera-status");
  const preview = $("#controller-camera-preview");

  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    status.textContent = "Browser sem suporte de gravacao.";
    return;
  }

  stopControllerCamera();
  status.textContent = "A pedir permissao...";

  const video = {
    facingMode: { ideal: "environment" },
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 30, max: 30 },
  };

  try {
    try {
      controllerCameraStream = await navigator.mediaDevices.getUserMedia({ video, audio: true });
    } catch {
      controllerCameraStream = await navigator.mediaDevices.getUserMedia({ video, audio: false });
    }

    preview.srcObject = controllerCameraStream;
    controllerBufferedChunks = [];
    const mimeType = chooseMimeType();
    controllerMediaRecorder = new MediaRecorder(controllerCameraStream, mimeType ? { mimeType } : undefined);
    controllerMediaRecorder.ondataavailable = (event) => {
      if (!event.data || event.data.size === 0) return;

      const now = Date.now();
      controllerBufferedChunks.push({ blob: event.data, createdAt: now });
      controllerBufferedChunks = controllerBufferedChunks.filter((chunk) => now - chunk.createdAt <= 20_000);
      status.textContent = `A gravar buffer: ${Math.min(15, controllerBufferedChunks.length)}s`;
    };
    controllerMediaRecorder.onstop = () => {
      if (controllerCameraStream) return;
      status.textContent = "Camara desligada";
    };
    controllerMediaRecorder.start(1000);
    status.textContent = "A gravar buffer...";
    document.body.classList.add("controller-recording");
  } catch {
    status.textContent = "Nao foi possivel ligar a camara.";
  }
}

function stopControllerCamera() {
  if (controllerMediaRecorder && controllerMediaRecorder.state !== "inactive") {
    controllerMediaRecorder.stop();
  }
  controllerMediaRecorder = null;

  if (controllerCameraStream) {
    controllerCameraStream.getTracks().forEach((track) => track.stop());
  }
  controllerCameraStream = null;
  controllerBufferedChunks = [];

  const preview = $("#controller-camera-preview");
  if (preview) {
    preview.srcObject = null;
  }
  document.body.classList.remove("controller-recording");
}

function saveControllerHighlight(source) {
  const status = $("#controller-camera-status");

  if (!controllerMediaRecorder || controllerMediaRecorder.state !== "recording" || controllerBufferedChunks.length === 0) {
    if (status) {
      status.textContent = "Replay recebido, mas a camara nao esta a gravar.";
    }
    return;
  }

  const now = Date.now();
  const recentChunks = controllerBufferedChunks.filter((chunk) => now - chunk.createdAt <= 15_000);
  if (recentChunks.length === 0) {
    status.textContent = "Sem video suficiente para guardar.";
    return;
  }

  controllerClipIndex += 1;
  const type = recentChunks[0]?.blob.type || controllerMediaRecorder.mimeType || "video/webm";
  const extension = type.includes("mp4") ? "mp4" : "webm";
  const blob = new Blob(recentChunks.map((chunk) => chunk.blob), { type });
  const url = URL.createObjectURL(blob);
  const fileName = `padboard-highlight-${currentMatchId}-${String(controllerClipIndex).padStart(2, "0")}.${extension}`;

  addControllerHighlightLink(url, fileName, source);
  triggerDownload(url, fileName);
  status.textContent = `Highlight ${controllerClipIndex} guardado (15s).`;
  navigator.vibrate?.(80);
}

function addControllerHighlightLink(url, fileName, source) {
  const list = $("#controller-highlight-list");
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.textContent = `${fileName} (${source})`;
  list.prepend(link);
}

function triggerDownload(url, fileName) {
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
}

async function saveControllerSetup() {
  const teamA = $("#controller-team-a-input").value.trim() || t("teamA");
  const teamB = $("#controller-team-b-input").value.trim() || t("teamB");
  const maxSets = Number($("#controller-max-sets-select").value || 3);

  $("#controller-setup-status").textContent = t("setupSaving");

  try {
    await postEvent("rename", { teamA, teamB });
    await postEvent("configureMatch", { maxSets });
    $("#controller-choice-status").textContent = t("setupSaved");
    hide("#controller-setup");
    show("#controller-choice");
  } catch (error) {
    $("#controller-setup-status").textContent = error.message;
  }
}

function setupEndMatchHoldButton() {
  const button = $("#controller-end-match");
  button.addEventListener("pointerdown", startEndMatchHold);
  button.addEventListener("pointerup", cancelEndMatchHold);
  button.addEventListener("pointerleave", cancelEndMatchHold);
  button.addEventListener("pointercancel", cancelEndMatchHold);
}

function startEndMatchHold(event) {
  event.preventDefault();
  const button = $("#controller-end-match");
  endMatchHoldStartedAt = Date.now();
  button.classList.add("holding");
  button.textContent = t("keepHolding");
  $("#controller-feedback").textContent = t("holdToEnd");

  endMatchHoldTimer = window.setTimeout(() => {
    endMatchHoldTimer = null;
    endMatch();
  }, 3000);
}

function cancelEndMatchHold() {
  const button = $("#controller-end-match");
  const wasHolding = Boolean(endMatchHoldTimer);

  if (!wasHolding) return;

  if (endMatchHoldTimer) {
    clearTimeout(endMatchHoldTimer);
    endMatchHoldTimer = null;
  }

  button.classList.remove("holding");
  button.textContent = t("holdEnd");

  if (wasHolding && Date.now() - endMatchHoldStartedAt < 3000) {
    $("#controller-feedback").textContent = t("endCancelled");
  }
}

async function endMatch() {
  const button = $("#controller-end-match");
  button.classList.remove("holding");
  button.disabled = true;
  button.textContent = t("ending");

  try {
    const payload = await requestJson(`/api/courts/${encodeURIComponent(currentCourtId)}/end-match`, {
      method: "POST",
      body: JSON.stringify({ joinToken: controllerJoinToken, clientId: controllerClientId }),
    });
    handleControllerMatchEnded(payload.state, payload.labels);
  } catch (error) {
    button.disabled = false;
    button.textContent = t("holdEnd");
    $("#controller-feedback").textContent = error.message;
  }
}

function handleControllerMatchEnded(state, labels) {
  stopControllerHeartbeat();
  stopControllerCamera();
  currentMatchId = state.id;
  renderControllerScore(state, labels);
  hide("#controller-pad");
  hide("#controller-choice");
  hide("#controller-setup");
  hide("#controller-language");
  hide("#controller-blocked");
  show("#controller-ended");
  $("#controller-match-code").textContent = state.id;
  resetEndMatchButton();
}

function resetEndMatchButton() {
  const button = $("#controller-end-match");
  if (!button) return;
  button.disabled = false;
  button.classList.remove("holding");
  button.textContent = t("holdEnd");
}

function handleControllerRemoteKey(event) {
  if (!currentMatchId || event.repeat || isTypingTarget(event.target) || latestState?.winner) return;

  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  const action = getRemoteAction(key, event.code);
  if (!action) return;

  event.preventDefault();

  if (action === "pointA") {
    controllerEvent("point", { team: "a" }, `${t("bluetoothMode")}: ${t("pointA")}`);
  }

  if (action === "pointB") {
    controllerEvent("point", { team: "b" }, `${t("bluetoothMode")}: ${t("pointB")}`);
  }

  if (action === "saveMoment") {
    controllerEvent("saveClip", {}, `${t("bluetoothMode")}: ${t("replay")}`);
  }

  if (action === "undo") {
    controllerEvent("undo", {}, `${t("bluetoothMode")}: ${t("undo")}`);
  }
}

function formatCourtLabel(courtId) {
  const number = String(courtId || "1").match(/\d+/)?.[0];
  return number ? `Court ${number}` : `Court ${courtId}`;
}

async function renderCourtQr(courtId) {
  const qrCode = $("#court-qr-code");
  if (!currentCourtJoinToken) {
    const court = await requestJson(`/api/courts/${encodeURIComponent(courtId)}?display=court`);
    currentCourtJoinToken = court.joinToken;
  }
  const controllerPath = `/controller/${encodeURIComponent(courtId)}`;
  let controllerUrl = new URL(controllerPath, location.origin).toString();

  if (isLocalHost(location.hostname)) {
    try {
      const network = await requestJson("/api/network");
      const address = (network.addresses || [])[0];
      if (address) {
        controllerUrl = `http://${address}:${network.port}${controllerPath}`;
      }
    } catch {
      // The current URL still works when both devices can reach this host.
    }
  }

  controllerUrl = `${controllerUrl}?join=${encodeURIComponent(currentCourtJoinToken)}`;
  qrCode.src = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(controllerUrl)}`;
}

function isLocalHost(hostname) {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

function showCourtScoreboard(mode) {
  hide("#court-waiting");
  show("#court-scoreboard");
  $("#court-controller-status").textContent = mode === "bluetooth" ? t("braceletConnected") : t("controllerConnected");
}

function showCourtWaiting() {
  hide("#court-scoreboard");
  show("#court-waiting");
  $("#court-waiting-status").textContent = t("scanAgainCourt");
}

function renderCourtScore(state, labels = fallbackLabels(state.points)) {
  setLanguage(state.language || currentLanguage);
  latestState = state;
  latestLabels = labels;
  $("#court-match-code").textContent = state.id;
  $("#court-score-label").textContent = state.courtLabel || formatCourtLabel(currentCourtId);
  $("#court-team-a-name").textContent = state.teamA;
  $("#court-team-b-name").textContent = state.teamB;
  $("#court-score-a").textContent = labels.a;
  $("#court-score-b").textContent = labels.b;
  $("#court-games-score").textContent = `${state.games.a} - ${state.games.b}`;
  $("#court-sets-score").textContent = `${state.sets.a} - ${state.sets.b}`;
  $("#court-game-status").textContent = getMatchStatus(state, labels);
  renderCourtServingHighlight(state);
  renderCourtWinner(state);
  syncTimer(state.timerStartedAt);
}

function renderControllerScore(state, labels = fallbackLabels(state.points)) {
  setLanguage(state.language || currentLanguage);
  latestState = state;
  latestLabels = labels;
  $("#controller-match-code").textContent = state.id;
  $("#controller-score-summary").textContent =
    `${state.teamA} ${labels.a} - ${labels.b} ${state.teamB} | ${t("games")} ${state.games.a}-${state.games.b} | ${t("sets")} ${state.sets.a}-${state.sets.b} | ${t("serving")}: ${getServingName(state)} | ${getMatchFormatLabel(state)}`;
  renderWatchCommandLink(state);
  syncControllerTeamInputs(state);
  renderControllerWinner(state);
}

function renderWatchCommandLink(state) {
  const link = $("#apple-watch-link");
  const qr = $("#apple-watch-qr");
  if (!link || !qr || !controllerJoinToken || !controllerClientId) return;

  const watchUrl = new URL(`/watch/${state.id}`, location.href);
  watchUrl.searchParams.set("court", currentCourtId);
  watchUrl.searchParams.set("join", controllerJoinToken);
  watchUrl.searchParams.set("client", controllerClientId);

  link.href = watchUrl.toString();
  link.textContent = watchUrl.toString();
  qr.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(watchUrl.toString())}`;
}

function syncControllerTeamInputs(state) {
  const teamAInput = $("#controller-team-a-input");
  const teamBInput = $("#controller-team-b-input");
  const maxSetsSelect = $("#controller-max-sets-select");

  if (teamAInput && document.activeElement !== teamAInput) {
    teamAInput.value = state.teamA;
  }

  if (teamBInput && document.activeElement !== teamBInput) {
    teamBInput.value = state.teamB;
  }

  if (maxSetsSelect && document.activeElement !== maxSetsSelect) {
    maxSetsSelect.value = String(state.maxSets || 3);
  }
}

function getMatchStatus(state, labels = latestLabels) {
  if (state.winner) {
    return t("wonStatus", { team: getWinnerName(state) });
  }

  return getTranslatedPointStatus(state) || labels?.status || t("inPlay");
}

function getTranslatedPointStatus(state) {
  if (state.tieBreak) {
    return t("tieBreak");
  }

  const points = state.points || { a: 0, b: 0 };
  if (points.a >= 3 && points.b >= 3 && points.a === points.b) {
    return t("deuce");
  }

  if (points.a >= 3 && points.b >= 3 && Math.abs(points.a - points.b) === 1) {
    return points.a > points.b ? t("advantageA") : t("advantageB");
  }

  return t("inPlay");
}

function getWinnerName(state) {
  if (state.winner === "a") return state.teamA;
  if (state.winner === "b") return state.teamB;
  return "";
}

function getServingName(state) {
  if (state.servingTeam === "a") return state.teamA;
  if (state.servingTeam === "b") return state.teamB;
  return "-";
}

function renderCourtServingHighlight(state) {
  $("#court-team-a-card").classList.toggle("serving", state.servingTeam === "a");
  $("#court-team-b-card").classList.toggle("serving", state.servingTeam === "b");
}

function getMatchFormatLabel(state) {
  const maxSets = state.maxSets || 3;
  return t("bestOf", { sets: maxSets });
}

function renderCourtWinner(state) {
  const banner = $("#court-winner-banner");
  if (!banner) return;

  if (!state.winner) {
    banner.classList.add("hidden");
    return;
  }

  $("#court-winner-name").textContent = getWinnerName(state);
  $("#court-winner-score").textContent = `${t("sets")} ${state.sets.a} - ${state.sets.b} | ${getMatchFormatLabel(state)}`;
  banner.classList.remove("hidden");
}

function renderControllerWinner(state) {
  const message = $("#controller-winner-message");
  if (!message) return;

  if (!state.winner) {
    message.classList.add("hidden");
    message.textContent = "";
    setControllerPointButtonsDisabled(false);
    return;
  }

  message.textContent = t("winnerController", { team: getWinnerName(state) });
  message.classList.remove("hidden");
  setControllerPointButtonsDisabled(true);
}

function setControllerPointButtonsDisabled(disabled) {
  $$("[data-controller-point]").forEach((button) => {
    button.disabled = disabled;
  });
}

function syncTimer(timerStartedAt) {
  renderTimer(timerStartedAt);

  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  if (!timerStartedAt) return;
  timerInterval = setInterval(() => renderTimer(timerStartedAt), 1000);
}

function renderTimer(timerStartedAt) {
  const timer = $("#court-timer");
  if (!timer) return;
  timer.textContent = timerStartedAt ? formatDuration(getElapsedSeconds(timerStartedAt)) : "00:00";
}

function getElapsedSeconds(timerStartedAt) {
  const startedAt = new Date(timerStartedAt).getTime();
  if (Number.isNaN(startedAt)) return 0;
  return Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
}

function triggerCourtReplay() {
  const flash = $("#court-replay-flash");
  flash.classList.remove("hidden");
  window.setTimeout(() => flash.classList.add("hidden"), 1800);
}

function initScreenView() {
  show("#screen-view");
  document.body.classList.toggle("tablet-mode", isTabletMode);
  configureScreenMode();

  $("#create-match-button").addEventListener("click", createMatch);
  $("#undo-button").addEventListener("click", () => postEvent("undo"));
  $("#reset-button").addEventListener("click", () => {
    if (confirm("Reiniciar a pontuacao desta partida?")) {
      postEvent("reset");
    }
  });
  $("#save-clip-button").addEventListener("click", () => saveHighlight("botao"));
  $("#refresh-cameras-button").addEventListener("click", loadCameras);
  $("#start-camera-button").addEventListener("click", startCamera);
  $("#stop-camera-button").addEventListener("click", stopCamera);
  $("#save-moment-button").addEventListener("click", () => saveMoment("botao"));
  $("#export-moments-button").addEventListener("click", exportMomentsCsv);
  $("#presentation-toggle-button").addEventListener("click", togglePresentationMode);
  document.addEventListener("fullscreenchange", syncPresentationModeWithFullscreen);
  document.addEventListener("keydown", handleRemoteKey);

  $$("[data-point]").forEach((button) => {
    button.addEventListener("click", () => postEvent("point", { team: button.dataset.point }));
  });

  loadCameras();
}

function configureScreenMode() {
  if (!isTabletMode) return;

  $("#hero-title").textContent = "Modo tablet para colocar junto ao campo";
  $("#hero-subtitle").textContent =
    "Usa o tablet como marcador e comando. A GoPro pode gravar o jogo todo enquanto a app guarda os momentos para cortar depois.";
  $("#create-match-button").textContent = "Criar partida no tablet";
  $("#tablet-mode-link").classList.add("hidden");
}

async function togglePresentationMode() {
  const nextMode = !document.body.classList.contains("presentation-mode");
  await setPresentationMode(nextMode);
}

async function setPresentationMode(enabled) {
  document.body.classList.toggle("presentation-mode", enabled);
  $("#presentation-toggle-button").textContent = enabled ? "Sair" : "Modo jogo";

  try {
    if (enabled && !document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }

    if (!enabled && document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch {
    // Some browsers block fullscreen; the enlarged scoreboard mode still works.
  }
}

function syncPresentationModeWithFullscreen() {
  if (!document.fullscreenElement && document.body.classList.contains("presentation-mode")) {
    document.body.classList.remove("presentation-mode");
    $("#presentation-toggle-button").textContent = "Modo jogo";
  }
}

async function createMatch() {
  const teamA = $("#team-a-input").value.trim() || "Equipa A";
  const teamB = $("#team-b-input").value.trim() || "Equipa B";
  const { state, labels } = await requestJson("/api/matches", {
    method: "POST",
    body: JSON.stringify({ teamA, teamB }),
  });

  currentMatchId = state.id;
  matchStartedAt = Date.now();
  moments = [];
  renderMoments();
  show("#match-area");
  renderScore(state, labels);
  if (!isTabletMode) {
    renderWatchLinks(state.id);
  }

  connectToMatch(state.id, (payload) => {
    renderScore(payload.state, payload.labels);
    if (payload.event?.type === "saveClip") {
      saveHighlight("smartwatch");
    }
  });
}

function renderScore(state, labels = fallbackLabels(state.points)) {
  latestState = state;
  latestLabels = labels;
  $("#match-code").textContent = state.id;
  $("#team-a-name").textContent = state.teamA;
  $("#team-b-name").textContent = state.teamB;
  $("#score-a").textContent = labels.a;
  $("#score-b").textContent = labels.b;
  $("#games-score").textContent = `${state.games.a} - ${state.games.b}`;
  $("#sets-score").textContent = `${state.sets.a} - ${state.sets.b}`;
  $("#game-status").textContent = labels.status || "Em jogo";

  const completedSets = state.completedSets
    .map((set, index) => `Set ${index + 1}: ${set.a}-${set.b}`)
    .join(" | ");
  $("#completed-sets").textContent = completedSets ? `Sets terminados: ${completedSets}` : "";
}

function fallbackLabels(points) {
  const labels = ["0", "15", "30", "40"];
  if (points.a >= 3 && points.b >= 3) {
    if (points.a === points.b) return { a: "40", b: "40", status: "Iguais" };
    return {
      a: points.a > points.b ? "AD" : "40",
      b: points.b > points.a ? "AD" : "40",
      status: points.a > points.b ? "Vantagem A" : "Vantagem B",
    };
  }
  return { a: labels[Math.min(points.a, 3)], b: labels[Math.min(points.b, 3)], status: "Em jogo" };
}

async function renderWatchLinks(matchId) {
  const container = $("#watch-links");
  container.innerHTML = "";

  const currentUrl = new URL(`/watch/${matchId}`, location.href).toString();
  const links = [{ label: "Link atual", url: currentUrl }];

  try {
    const network = await requestJson("/api/network");
    for (const address of network.addresses || []) {
      links.push({ label: "Rede local", url: `http://${address}:${network.port}/watch/${matchId}` });
    }
  } catch {
    // The current link still works when both devices can reach this host.
  }

  for (const link of links) {
    const item = document.createElement("a");
    item.href = link.url;
    item.textContent = `${link.label}: ${link.url}`;
    item.target = "_blank";
    item.rel = "noreferrer";
    container.appendChild(item);
  }

  const qrCode = $("#qr-code");
  const qrTarget = currentUrl;
  qrCode.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(qrTarget)}`;
  qrCode.classList.remove("hidden");
}

async function loadCameras() {
  const select = $("#camera-select");
  if (!navigator.mediaDevices?.enumerateDevices) {
    select.innerHTML = "<option>Browser sem suporte de camera</option>";
    updateVideoStatus("Sem suporte de camera");
    return;
  }

  const devices = await navigator.mediaDevices.enumerateDevices();
  const cameras = devices.filter((device) => device.kind === "videoinput");
  select.innerHTML = "";

  if (cameras.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Sem camera reconhecida";
    select.appendChild(option);
    updateVideoStatus("Sem camera reconhecida");
    return;
  }

  cameras.forEach((camera, index) => {
    const option = document.createElement("option");
    option.value = camera.deviceId;
    option.textContent = camera.label || `Camara ${index + 1}`;
    select.appendChild(option);
  });
}

async function startCamera() {
  stopCamera();
  updateVideoStatus("A pedir permissao...");

  if (!navigator.mediaDevices?.getUserMedia) {
    updateVideoStatus("Camera indisponivel neste browser");
    updateMomentStatus("Sem camera: a app vai guardar apenas tempos.");
    return;
  }

  if (!window.MediaRecorder) {
    updateVideoStatus("Browser sem suporte de gravacao");
    updateMomentStatus("Sem gravacao de camera: a app vai guardar apenas tempos.");
    return;
  }

  const deviceId = $("#camera-select").value;
  const video = deviceId ? { deviceId: { exact: deviceId } } : true;

  try {
    activeStream = await navigator.mediaDevices.getUserMedia({ video, audio: true });
  } catch {
    try {
      activeStream = await navigator.mediaDevices.getUserMedia({ video, audio: false });
    } catch {
      updateVideoStatus("Nao foi possivel ligar camera");
      updateMomentStatus("Sem camera ativa: usa Guardar destaque para gravar apenas o tempo.");
      return;
    }
  }

  $("#camera-preview").srcObject = activeStream;
  await loadCameras();
  startRollingRecorder(activeStream);
}

function chooseMimeType() {
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

function startRollingRecorder(stream) {
  bufferedChunks = [];
  const mimeType = chooseMimeType();
  mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

  mediaRecorder.ondataavailable = (event) => {
    if (!event.data || event.data.size === 0) return;

    const now = Date.now();
    bufferedChunks.push({ blob: event.data, createdAt: now });
    bufferedChunks = bufferedChunks.filter((chunk) => now - chunk.createdAt <= 35_000);
    updateVideoStatus(`A gravar buffer: ${Math.min(bufferedChunks.length, 30)}s`);
  };

  mediaRecorder.onstop = () => updateVideoStatus("Camara parada");
  mediaRecorder.start(1000);
  updateVideoStatus("A gravar buffer...");
}

function stopCamera() {
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  }
  mediaRecorder = null;

  if (activeStream) {
    activeStream.getTracks().forEach((track) => track.stop());
  }
  activeStream = null;

  const preview = $("#camera-preview");
  if (preview) {
    preview.srcObject = null;
  }
}

function updateVideoStatus(text) {
  const status = $("#video-status");
  status.textContent = text;
  status.classList.toggle("ok", text.includes("gravar"));
}

function handleRemoteKey(event) {
  if (!currentMatchId || event.repeat || isTypingTarget(event.target)) return;

  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  const code = event.code;
  const action = getRemoteAction(key, code);
  if (!action) return;

  event.preventDefault();

  if (action === "pointA") {
    postEvent("point", { team: "a" });
    updateMomentStatus("Comando: ponto A");
  }

  if (action === "pointB") {
    postEvent("point", { team: "b" });
    updateMomentStatus("Comando: ponto B");
  }

  if (action === "saveMoment") {
    saveHighlight("comando bluetooth");
  }

  if (action === "undo") {
    postEvent("undo");
    updateMomentStatus("Comando: desfazer");
  }
}

function isTypingTarget(target) {
  return ["INPUT", "SELECT", "TEXTAREA"].includes(target?.tagName);
}

function getRemoteAction(key, code) {
  const pointAKeys = new Set(["1", "a", "ArrowLeft", "ArrowUp", "PageUp", "AudioVolumeUp", "VolumeUp"]);
  const pointBKeys = new Set(["2", "b", "ArrowRight", "ArrowDown", "PageDown", "AudioVolumeDown", "VolumeDown"]);
  const momentKeys = new Set(["3", "m", "Enter", " ", "Spacebar", "MediaPlayPause", "MediaTrackNext"]);
  const undoKeys = new Set(["0", "u", "Backspace", "Delete", "MediaTrackPrevious"]);

  if (pointAKeys.has(key) || code === "KeyA" || code === "Digit1") return "pointA";
  if (pointBKeys.has(key) || code === "KeyB" || code === "Digit2") return "pointB";
  if (momentKeys.has(key) || code === "KeyM" || code === "Digit3" || code === "Space") return "saveMoment";
  if (undoKeys.has(key) || code === "KeyU" || code === "Digit0") return "undo";
  return null;
}

function saveMoment(source) {
  if (!latestState || !latestLabels) {
    updateMomentStatus("Cria uma partida antes de guardar momentos.");
    return;
  }

  const now = new Date();
  const elapsedSeconds = matchStartedAt ? Math.max(0, Math.round((Date.now() - matchStartedAt) / 1000)) : 0;
  const clipStartSeconds = Math.max(0, elapsedSeconds - 30);
  const moment = {
    index: moments.length + 1,
    source,
    realTime: now.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    elapsed: formatDuration(elapsedSeconds),
    clipStart: formatDuration(clipStartSeconds),
    clipEnd: formatDuration(elapsedSeconds),
    teamA: latestState.teamA,
    teamB: latestState.teamB,
    points: `${latestLabels.a}-${latestLabels.b}`,
    games: `${latestState.games.a}-${latestState.games.b}`,
    sets: `${latestState.sets.a}-${latestState.sets.b}`,
    status: latestLabels.status || "Em jogo",
  };

  moments.push(moment);
  renderMoments();
  updateMomentStatus(`Momento ${moment.index} guardado: cortar GoPro de ${moment.clipStart} ate ${moment.clipEnd}`);
  navigator.vibrate?.(35);
}

function renderMoments() {
  const list = $("#moment-list");
  if (!list) return;

  if (moments.length === 0) {
    list.innerHTML = '<p class="hint">Ainda nao ha momentos guardados.</p>';
    return;
  }

  list.innerHTML = "";
  for (const moment of moments.slice().reverse()) {
    const item = document.createElement("article");
    item.className = "moment-item";
    item.innerHTML = `
      <strong>#${moment.index} | ${moment.realTime} | ${moment.teamA} ${moment.points} ${moment.teamB}</strong>
      <span>GoPro: cortar de ${moment.clipStart} ate ${moment.clipEnd} | Jogos ${moment.games} | Sets ${moment.sets} | ${moment.status}</span>
    `;
    list.appendChild(item);
  }
}

function updateMomentStatus(text) {
  const status = $("#moment-status");
  if (status) {
    status.textContent = text;
  }
}

function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function exportMomentsCsv() {
  if (moments.length === 0) {
    updateMomentStatus("Sem momentos para exportar.");
    return;
  }

  const headers = ["#", "hora", "tempo_jogo", "cortar_de", "cortar_ate", "equipa_a", "equipa_b", "pontos", "jogos", "sets", "estado", "origem"];
  const rows = moments.map((moment) => [
    moment.index,
    moment.realTime,
    moment.elapsed,
    moment.clipStart,
    moment.clipEnd,
    moment.teamA,
    moment.teamB,
    moment.points,
    moment.games,
    moment.sets,
    moment.status,
    moment.source,
  ]);
  const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `padel-momentos-${currentMatchId}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  updateMomentStatus("CSV exportado.");
}

function escapeCsv(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function saveHighlight(source) {
  if (hasBufferedVideo()) {
    saveMoment(`${source} + camera`);
    saveBufferedClip(source);
    updateMomentStatus("Destaque guardado: clip da camera + tempo.");
    return;
  }

  saveMoment(`${source} sem camera`);
  updateVideoStatus("Sem camera ativa: tempo guardado");
}

function hasBufferedVideo() {
  return mediaRecorder && mediaRecorder.state === "recording" && bufferedChunks.length > 0;
}

function saveBufferedClip(source) {
  if (bufferedChunks.length === 0) {
    updateVideoStatus("Sem video no buffer: tempo guardado");
    return;
  }

  const recentChunks = bufferedChunks.filter((chunk) => Date.now() - chunk.createdAt <= 30_000);
  const type = recentChunks[0]?.blob.type || mediaRecorder?.mimeType || "video/webm";
  const blob = new Blob(recentChunks.map((chunk) => chunk.blob), { type });
  const url = URL.createObjectURL(blob);
  const fileName = `padel-clip-${new Date().toISOString().replace(/[:.]/g, "-")}.webm`;

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.textContent = `${fileName} (${source})`;
  link.click();

  const listItem = document.createElement("a");
  listItem.href = url;
  listItem.download = fileName;
  listItem.textContent = `Descarregar ${fileName} (${source})`;
  $("#clip-list").prepend(listItem);
  updateVideoStatus("Clip guardado");
}

function initWatchView() {
  show("#watch-view");
  currentMatchId = getMatchIdFromPath();
  currentCourtId = new URLSearchParams(location.search).get("court") || "";
  controllerJoinToken = new URLSearchParams(location.search).get("join") || "";
  controllerClientId = new URLSearchParams(location.search).get("client") || getControllerClientId();
  $("#watch-match-code").textContent = currentMatchId || "Sem partida";

  if (!currentMatchId) {
    $("#watch-score").textContent = "Abre o link da partida no smartwatch.";
    return;
  }

  if (!controllerJoinToken || !controllerClientId) {
    $("#watch-score").textContent = "Link invalido. Abre o comando a partir do telemovel.";
    return;
  }

  $$("[data-watch-point]").forEach((button) => {
    button.addEventListener("click", () => watchEvent("point", { team: button.dataset.watchPoint }, "Ponto enviado"));
  });
  $("#watch-save-clip").addEventListener("click", () => watchEvent("saveClip", {}, "Replay"));
  $("#watch-undo").addEventListener("click", () => watchEvent("undo", {}, "Undo"));

  if (currentCourtId) {
    startControllerHeartbeat();
  }
  connectToMatch(currentMatchId, (payload) => renderWatchScore(payload.state, payload.labels));
}

async function watchEvent(type, extra, feedback) {
  try {
    await postEvent(type, extra);
    $("#watch-feedback").textContent = feedback;
    navigator.vibrate?.(35);
  } catch (error) {
    $("#watch-feedback").textContent = error.message;
  }
}

function renderWatchScore(state, labels = fallbackLabels(state.points)) {
  $("#watch-score").textContent = `${labels.a}-${labels.b} | G ${state.games.a}-${state.games.b} | S ${state.sets.a}-${state.sets.b}`;
}
