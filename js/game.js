/* ========================================
   CONTROLE PRINCIPAL — S.Q.L.
======================================== */


/* ========================================
   FLUXO DE TURNOS
======================================== */

function nextTurn({ skipEventRoll = false } = {}) {
  if (gameState.gameOver) return;
  if (window.DayCycle?.isTransitioning()) return;
  window.DayCycle?.onTurnStarted(gameState.turn);

  updateEventDuration();

  const config = getActiveModeConfig();

  /* Cancela chamada pendente do interfone */

  cancelIntercomCall();

  /* Reinicia os dados da investigação */
  gameState.queriesRemaining = config.queries;
  gameState.requiredQueries = config.required;

  /* Mantém a exigência durante a Inspeção Surpresa */
  if (gameState.activeEvent === "surprise_inspection") {
    gameState.queriesRemaining++;
    gameState.requiredQueries++;
  }

  gameState.successfulQueries = 0;
  gameState.usedQueries = new Set();
  gameState.decisionLocked = false;

  /* Reinicia cronômetro */

  stopDecisionTimer();

  /* Atualiza controles */

  const callButton = document.getElementById("btn-call");
  const operationStatus = document.getElementById("operation-status");
  const intercomResult = document.getElementById("intercom-result");
  const destination = document.getElementById("intercom-destination");
  const resultArea = document.getElementById("sql-result-area");
  const resultStatus = document.getElementById("result-status");
  const approveButton = document.getElementById("btn-approve");
  const denyButton = document.getElementById("btn-deny");
  const referButton = document.getElementById("btn-refer");

  if (callButton) callButton.disabled = false;
  if (operationStatus && gameState.gameMode === "falha") {
    operationStatus.textContent = "FALHA DO SISTEMA • CONTÍNUA";
  } else if (operationStatus) {
    operationStatus.textContent = "POSTO OPERACIONAL";
  }

  if (intercomResult) {
    intercomResult.textContent =
      "Canal disponível. Nenhuma chamada realizada.";
  }

  if (destination) {
    destination.textContent = "ALOJ. ---";
  }

  if (resultArea) {
    resultArea.innerHTML = `
      <p class="empty-result">
        Nenhuma consulta executada nesta inspeção.
      </p>
    `;
  }

  if (resultStatus) {
    resultStatus.textContent = "AGUARDANDO COMANDO";
  }

  // Estado dos botões de decisão
  // Estado dos botões de decisão
  // Estado inicial dos botões de decisão
  if (approveButton) {
    approveButton.disabled = true;
  }

  if (denyButton) {
    denyButton.disabled = true;
  }
  if (referButton) {
    referButton.disabled = true;
  }
  /* Atualiza HUD */

  updateQueriesHUD();
  updateSqlProgress();

  /* Gera visitante */

  generateVisitor();
  window.NarrativeFlow?.onVisitor({
    ...gameState.currentVisitor,
    investigationCase: gameState.investigationCase
  });

  /* Sorteia evento aleatório */

  if (!skipEventRoll) {
    triggerRandomEvent();
  }
  window.NarrativeFlow?.onGameEvent(gameState.activeEvent);
  
  if (gameState.activeEvent === "priority_visitor") {
    startPriorityTimer();
  }

  // Mantém os botões liberados durante a Falha no Sistema
  if (gameState.activeEvent === "system_failure") {
    if (approveButton) approveButton.disabled = false;
    if (denyButton) denyButton.disabled = false;
    if (referButton) referButton.disabled = false;
  }


  /* Atualiza interface */

  renderVisitorUI();
  updateHUD();

  /* Animações de entrada */

  animateElement(
    document.querySelector(".visitor-panel"),
    "is-changing",
    650
  );

  animateElement(
    document.querySelector(".identity-card"),
    "is-revealing",
    500
  );
}

function continueAfterTurn() {
  if (window.DayCycle) {
    window.DayCycle.completeTurn(nextTurn);
    return;
  }
  nextTurn();
}


/* ========================================
   SELEÇÃO DE DIFICULDADE
======================================== */

function selectMode(mode) {
  if (gameState.modeConfig[mode]) {
    gameState.mode = mode;
  }
}


/* ========================================
   INICIALIZAÇÃO DA PARTIDA
======================================== */

function startGame() {
  window.DayCycle?.startNewGame();
  const config = getActiveModeConfig();

  if (typeof clearEventEffects === "function") clearEventEffects();
  const sqlInput = document.getElementById("sql-input");
  if (sqlInput) {
    sqlInput.disabled = false;
    sqlInput.placeholder = "Digite sua consulta SQL...";
  }
  clearPendingTimers();
  cancelIntercomCall();
  stopDecisionTimer();

  gameState.activeEvent = null;
  gameState.eventData = null;
  gameState.eventTurnsRemaining = 0;
  gameState.priorityTimerRemaining = 15;
  gameState.priorityTimerRunning = false;
  gameState.eventHistory = [];
  gameState.eventEffects = {
    extraVerification: false,
    priorityVisitor: false,
    restrictedQueries: false,
    alteredAuthorization: false
  };

  if (gameState.gameMode === "falha") {
    const failureEvent = RANDOM_EVENTS.find(event => event.id === "system_failure");
    gameState.activeEvent = "system_failure";
    gameState.eventData = { ...failureEvent };
    gameState.eventTurnsRemaining = Infinity;
    document.body.classList.add("event-system-failure");
    activateSystemFailure();
  }

  /* Reinicia estado geral */

  gameState.score = 0;
  gameState.lives = config.lives;
  gameState.maxLives = config.lives;
  gameState.turn = 1;

  gameState.queriesRemaining = config.queries;
  gameState.requiredQueries = config.required;

  gameState.successfulQueries = 0;
  gameState.usedQueries = new Set();

  gameState.currentVisitor = null;
  gameState.realNeighbor = null;
  gameState.isImpostor = false;
  gameState.requiresReferral = false;
  gameState.referralReason = "";
  gameState.visitorCase = null;
  gameState.impostorReason = "";
  gameState.neighborAlreadyInside = false;

  gameState.gameOver = false;
  gameState.decisionLocked = false;
  gameState.selectedApartment = null;

  /* Prepara banco de dados */

  setupDatabase();

  /* Atualiza interface */

  updateHUD();
  updateQueriesHUD();
  updateSqlProgress();

  /* Inicia primeiro turno */

  nextTurn({ skipEventRoll: true });
}


/* ========================================
   EVENTOS DO JOGO
======================================== */


/* ========================================
   EXECUTAR SQL COM CTRL + ENTER
======================================== */

const sqlInput = document.getElementById("sql-input");

if (sqlInput) {
  sqlInput.addEventListener("keydown", event => {
    if (event.ctrlKey && event.key === "Enter") {
      event.preventDefault();
      runPlayerQuery();
    }
  });
}


/* ========================================
   FECHAMENTO DE MODAIS
======================================== */

function registerModalOutsideClick(modalId, closeFunction) {
  const modal = document.getElementById(modalId);

  if (!modal) return;

  modal.addEventListener("click", event => {
    if (event.target === modal) {
      closeFunction();
    }
  });
}


registerModalOutsideClick(
  "building-modal",
  closeBuildingModal
);

registerModalOutsideClick(
  "rules-modal",
  closeRulesModal
);

registerModalOutsideClick(
  "menu-modal",
  closeMenuModal
);


/* ========================================
   TECLA ESCAPE
======================================== */

document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;

  const rulesModal = document.getElementById("rules-modal");
  const menuModal = document.getElementById("menu-modal");
  const buildingModal = document.getElementById("building-modal");

  /* Prioridade: regras */

  if (rulesModal?.classList.contains("open")) {
    closeRulesModal();
    return;
  }

  /* Menu */

  if (menuModal?.classList.contains("open")) {
    closeMenuModal();
    return;
  }

  /* Prédio */

  if (buildingModal?.classList.contains("open")) {
    closeBuildingModal();
  }
});


/* ========================================
   BOOT DO JOGO
======================================== */

const params = new URLSearchParams(window.location.search);
const requestedMode = params.get("mode");
const requestedDifficulty = params.get("difficulty");

if (requestedMode === "falha" || requestedMode === "classico") {
  gameState.gameMode = requestedMode;
  selectMode(
    gameState.modeConfig[requestedDifficulty]
      ? requestedDifficulty
      : "normal"
  );
} else {
  // Compatibilidade com links antigos: ?mode=facil|normal|dificil.
  gameState.gameMode = "classico";
  selectMode(gameState.modeConfig[requestedMode] ? requestedMode : "normal");
}

// Inicializa a campanha narrativa sem interferir no estado ou no fluxo do jogo.
window.NarrativeManager?.initialize();

/* Inicializa partida */

startGame();


/* ========================================
   ANIMAÇÃO INICIAL
======================================== */

if (animationsEnabled()) {
  document.body.classList.add("game-boot");

  setTimeout(() => {
    document.body.classList.remove("game-boot");
  }, 1200);
}


/* ========================================
   ABERTURA DAS REGRAS
======================================== */

openRulesModal(true);
