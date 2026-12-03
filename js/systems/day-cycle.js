/* ========================================
   CICLO DE DIAS DA PARTIDA — S.Q.L.

   O calendário e os relatórios diários são temporários
   e independentes da progressão narrativa persistente.
======================================== */

(() => {
  const TURN_LIMITS = Object.freeze({ minimum: 5, maximum: 8 });
  const TRANSITION_ANIMATION_MS = 240;
  const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

  const dailyCommunications = Object.freeze({
    classico: Object.freeze({
      2: {
        sender: "Major Augusto Vasconcelos",
        rank: "Major",
        sector: "Supervisão de Segurança Interna · CASN",
        channel: "RÁDIO INTERNO · ABERTURA DE EXPEDIENTE",
        text: "Pessoal segue revisando as cópias locais e as listas de serviço. Para este expediente, mantenha o procedimento habitual e registre a fonte e o horário de cada conferência. Ainda não há uma causa única confirmada para as divergências."
      },
      3: {
        sender: "Major Augusto Vasconcelos",
        rank: "Major",
        sector: "Supervisão de Segurança Interna · CASN",
        channel: "RÁDIO INTERNO · ABERTURA DE EXPEDIENTE",
        text: "A revisão técnica do enlace continua. Uma diferença entre registros deve ser documentada com a origem de cada consulta; não atribua a causa ao terminal sem confirmação. O atendimento do portão segue normalmente."
      },
      4: {
        sender: "Tenente Iara Monteiro",
        rank: "Tenente · Comunicações e Sistemas",
        sector: "Oficina de Comunicações · CASN",
        channel: "RÁDIO INTERNO · NOTA TÉCNICA",
        text: "Os horários de atualização das cópias locais podem variar. Preserve o resultado consultado e indique o terminal de origem no registro. A equipe técnica informará o posto quando houver uma conclusão verificável."
      },
      5: {
        sender: "Major Augusto Vasconcelos",
        rank: "Major",
        sector: "Supervisão de Segurança Interna · CASN",
        channel: "RÁDIO INTERNO · ABERTURA DE EXPEDIENTE",
        text: "Sem nova orientação de acesso para este turno. Continue conferindo identidade, autorização e registros de forma independente. Se duas fontes divergirem, encaminhe o caso e preserve ambas as referências."
      },
      6: {
        sender: "Major Celso Aranha",
        rank: "Major · Pessoal e Administração",
        sector: "Pessoal e Administração · CASN",
        channel: "RÁDIO INTERNO · NOTA ADMINISTRATIVA",
        text: "As listas de serviço devem ser consultadas junto à autorização vigente. Se houver diferença, registre a versão e o horário apresentados no posto; a confirmação administrativa será encaminhada pela cadeia de serviço."
      },
      7: {
        sender: "Capitã Joana Reis",
        rank: "Capitã",
        sector: "Segurança e Controle de Acesso · CASN",
        channel: "RÁDIO INTERNO · PASSAGEM DE SERVIÇO",
        text: "Mantenha os encaminhamentos pendentes visíveis no registro de turno. A equipe seguinte precisa saber o que foi conferido e o que ainda aguarda confirmação. O procedimento de acesso permanece o mesmo."
      },
      8: {
        sender: "Coronel Helena Vilar",
        rank: "Coronel · Comandante do CASN",
        sector: "Comando do Complexo de Apoio Serrado Norte",
        channel: "COMUNICADO DO COMANDO · ROTINA OPERACIONAL",
        text: "Não há alteração nos protocolos de acesso para este expediente. Mantenham os registros completos e encaminhem divergências pelas seções responsáveis. A continuidade da operação depende de decisões que possam ser verificadas depois."
      }
    }),
    falha: Object.freeze({
      2: {
        sender: "Major Augusto Vasconcelos",
        rank: "Major",
        sector: "Supervisão de Segurança Interna · CASN",
        channel: "RÁDIO INTERNO · PROCEDIMENTO DE CONTINGÊNCIA",
        text: "O terminal de consultas continua indisponível. Não tente executar SQL. Use os documentos apresentados, a conferência visual e o interfone quando disponíveis. Encaminhe os casos cuja autorização não possa ser confirmada por esses meios."
      },
      3: {
        sender: "Major Augusto Vasconcelos",
        rank: "Major",
        sector: "Supervisão de Segurança Interna · CASN",
        channel: "RÁDIO INTERNO · PROCEDIMENTO DE CONTINGÊNCIA",
        text: "A indisponibilidade do terminal permanece. Registre horário, identificação observada e origem dos documentos. Se as informações disponíveis não forem suficientes, encaminhe o caso; a falha não deve ser interpretada como evidência contra o solicitante."
      },
      4: {
        sender: "Tenente Iara Monteiro",
        rank: "Tenente · Comunicações e Sistemas",
        sector: "Oficina de Comunicações · CASN",
        channel: "RÁDIO INTERNO · NOTA TÉCNICA",
        text: "O terminal de consultas segue fora de serviço. A equipe técnica ainda não confirmou a causa. Não repita tentativas de acesso; mantenha o protocolo de contingência e comunique divergências pelo canal operacional."
      },
      5: {
        sender: "Major Augusto Vasconcelos",
        rank: "Major",
        sector: "Supervisão de Segurança Interna · CASN",
        channel: "RÁDIO INTERNO · PROCEDIMENTO DE CONTINGÊNCIA",
        text: "Sem alteração no estado do terminal. Continue a inspeção com os meios disponíveis e encaminhe solicitações que não possam ser verificadas com segurança. A equipe do posto permanece responsável por registrar os fatos observados."
      },
      6: {
        sender: "Major Celso Aranha",
        rank: "Major · Pessoal e Administração",
        sector: "Pessoal e Administração · CASN",
        channel: "RÁDIO INTERNO · NOTA ADMINISTRATIVA",
        text: "Enquanto o terminal estiver indisponível, use os documentos de serviço e as confirmações recebidas pelo canal oficial. Não presuma que a ausência de uma informação confirma ou invalida uma autorização."
      },
      7: {
        sender: "Capitã Joana Reis",
        rank: "Capitã",
        sector: "Segurança e Controle de Acesso · CASN",
        channel: "RÁDIO INTERNO · PASSAGEM DE SERVIÇO",
        text: "Registre o que foi verificado visualmente, os documentos apresentados e os encaminhamentos pendentes. A equipe seguinte deve conseguir retomar cada caso sem depender de uma consulta que continua indisponível."
      },
      8: {
        sender: "Coronel Helena Vilar",
        rank: "Coronel · Comandante do CASN",
        sector: "Comando do Complexo de Apoio Serrado Norte",
        channel: "COMUNICADO DO COMANDO · CONTINGÊNCIA",
        text: "O protocolo de contingência permanece em vigor enquanto o terminal estiver fora de serviço. Não alterem os critérios de acesso por causa da falha. Registrem as verificações possíveis e encaminhem o que não puder ser confirmado."
      }
    })
  });

  const EVENT_LABELS = Object.freeze({
    security_alert: "Alerta de segurança durante o expediente.",
    system_failure: "Terminal de consultas indisponível durante o expediente.",
    surprise_inspection: "Inspeção surpresa realizada.",
    command_order: "Ordem do comando recebida.",
    priority_visitor: "Atendimento prioritário realizado."
  });

  const modal = document.getElementById("day-transition-modal");
  const title = document.getElementById("day-transition-title");
  const message = document.getElementById("day-transition-message");
  const reportSummary = document.getElementById("day-report-summary");
  const reportVisitors = document.getElementById("day-report-visitors");
  const reportCorrect = document.getElementById("day-report-correct");
  const reportIncorrect = document.getElementById("day-report-incorrect");
  const reportIncidents = document.getElementById("day-report-incidents");
  const occurrenceList = document.getElementById("day-report-occurrences");
  const reportSectionTitle = document.getElementById("day-transition-next-day");
  const actionButton = document.getElementById("day-transition-action");

  let dayNumber = 1;
  let turnLimit = 0;
  let turnsCompletedToday = 0;
  let totalTurnsCompleted = 0;
  let activeTurnNumber = null;
  let lastCompletedTurnNumber = null;
  let decisionRecordedThisTurn = false;
  let transitionPending = false;
  let transitionPhase = "closed";
  let continueAfterTransition = null;
  let dailyReport = createDailyReport();
  let fallbackRandomState = (Date.now() ^ Math.floor((window.performance?.now?.() || 0) * 1000)) >>> 0;

  if (!fallbackRandomState) fallbackRandomState = 0x6d2b79f5;

  function createDailyReport() {
    return {
      visitors: 0,
      authorizedEntries: 0,
      impostorsIdentified: 0,
      correctDecisions: 0,
      incorrectDecisions: 0,
      incidents: [],
      occurrences: []
    };
  }

  function isFailureMode() {
    return typeof gameState !== "undefined" && gameState.gameMode === "falha";
  }

  function animationsEnabled() {
    if (document.body.classList.contains("reduce-motion")) return false;
    if (window.matchMedia?.(REDUCED_MOTION_QUERY).matches) return false;
    return window.getSqlSettings?.().animations !== false;
  }

  function drawTurnLimit() {
    const minimum = Math.ceil(TURN_LIMITS.minimum);
    const maximum = Math.floor(TURN_LIMITS.maximum);
    const range = maximum - minimum + 1;
    let randomWord;

    if (window.crypto?.getRandomValues) {
      randomWord = window.crypto.getRandomValues(new Uint32Array(1))[0];
    } else {
      fallbackRandomState ^= fallbackRandomState << 13;
      fallbackRandomState ^= fallbackRandomState >>> 17;
      fallbackRandomState ^= fallbackRandomState << 5;
      randomWord = fallbackRandomState >>> 0;
    }

    return minimum + (randomWord % range);
  }

  function updateHeader() {
    const indicator = document.getElementById("hud-day");
    if (!indicator) return;

    const dayLabel = "DIA " + String(dayNumber).padStart(2, "0");
    indicator.textContent = dayLabel;
    indicator.title = turnsCompletedToday + " de " + turnLimit + " turnos concluídos neste dia";
    indicator.setAttribute(
      "aria-label",
      dayLabel + ", " + turnsCompletedToday + " de " + turnLimit + " turnos concluídos"
    );
  }

  function addUnique(list, item) {
    if (item && !list.includes(item)) list.push(item);
  }

  function recordDecision(outcome) {
    if (!outcome || transitionPending || !Number.isFinite(activeTurnNumber)) return false;
    if (decisionRecordedThisTurn || activeTurnNumber === lastCompletedTurnNumber) return false;

    decisionRecordedThisTurn = true;
    dailyReport.visitors++;
    if (outcome.authorized === true) dailyReport.authorizedEntries++;
    if (outcome.correctlyIdentifiedImpostor === true) dailyReport.impostorsIdentified++;
    if (outcome.correct === true) dailyReport.correctDecisions++;
    else dailyReport.incorrectDecisions++;

    if (outcome.correctlyIdentifiedImpostor) {
      addUnique(dailyReport.occurrences, "Impostor identificado após conferência.");
    }
    if (Array.isArray(outcome.evidence) && outcome.evidence.includes("invalid_authorizer")) {
      addUnique(dailyReport.occurrences, "Responsável indicado na autorização não localizado no cadastro.");
    }
    if (outcome.correct === false) {
      addUnique(dailyReport.occurrences, "Uma ou mais decisões incorretas foram registradas.");
    }

    if (typeof gameState !== "undefined" && gameState.activeEvent) {
      const incident = EVENT_LABELS[gameState.activeEvent] || gameState.eventData?.title;
      if (incident) addUnique(dailyReport.incidents, incident);
    }

    return true;
  }

  function currentCommunication(nextDay) {
    const mode = isFailureMode() ? "falha" : "classico";
    const messageForDay = dailyCommunications[mode][nextDay];
    if (messageForDay) return messageForDay;

    const dayLabel = String(nextDay).padStart(2, "0");
    const failureText = "O terminal de consultas continua indisponível no dia " + dayLabel +
      ". Não tente executar SQL; siga o protocolo de contingência, registre as verificações disponíveis e encaminhe divergências sem confirmação.";
    const standardText = "Inicia-se o expediente do dia " + dayLabel +
      ". Mantenha os procedimentos de conferência, registre a origem das informações e encaminhe divergências sem presumir sua causa. O atendimento segue conforme a escala.";

    return {
      sender: "Major Augusto Vasconcelos",
      rank: "Major",
      sector: "Supervisão de Segurança Interna · CASN",
      channel: "RÁDIO INTERNO · ABERTURA DO DIA " + dayLabel,
      text: mode === "falha" ? failureText : standardText
    };
  }

  function renderDailyReport() {
    title.textContent = "DIA " + String(dayNumber).padStart(2, "0") + " — ENCERRADO";
    message.textContent = "Limite previsto: " + turnLimit + " turnos. Turnos concluídos: " +
      turnsCompletedToday + ". Registros do expediente encaminhados para a central de comando.";
    reportSummary.textContent = dailyReport.incorrectDecisions === 0
      ? "Procedimentos registrados. Nenhuma decisão incorreta foi contabilizada neste dia."
      : dailyReport.incorrectDecisions + " decisão(ões) incorreta(s) registrada(s) durante o expediente.";
    reportVisitors.textContent = String(dailyReport.visitors);
    reportCorrect.textContent = String(dailyReport.correctDecisions);
    reportIncorrect.textContent = String(dailyReport.incorrectDecisions);
    reportIncidents.textContent = String(dailyReport.incidents.length);
    reportSectionTitle.textContent = "OCORRÊNCIAS RELEVANTES";
    occurrenceList.replaceChildren();

    const reportItems = [...dailyReport.incidents, ...dailyReport.occurrences];
    if (!reportItems.length) {
      const empty = document.createElement("li");
      empty.textContent = "Nenhuma ocorrência excepcional registrada.";
      occurrenceList.appendChild(empty);
      return;
    }

    reportItems.forEach(item => {
      const row = document.createElement("li");
      row.textContent = item;
      occurrenceList.appendChild(row);
    });
  }

  function openTransition() {
    transitionPending = true;
    transitionPhase = "report";
    document.body.classList.add("day-transition-active");
    actionButton.textContent = "PROSSEGUIR";
    actionButton.disabled = false;
    renderDailyReport();
    window.RunReports?.add({
      dayNumber,
      visitors: dailyReport.visitors,
      authorizedEntries: dailyReport.authorizedEntries,
      impostorsIdentified: dailyReport.impostorsIdentified,
      correctDecisions: dailyReport.correctDecisions,
      incorrectDecisions: dailyReport.incorrectDecisions,
      incidents: [...dailyReport.incidents],
      occurrences: [...dailyReport.occurrences],
      turnsCompleted: turnsCompletedToday
    });
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    actionButton.focus();
  }

  function finishAfterTransmission() {
    transitionPending = false;
    transitionPhase = "closed";
    const continueGame = continueAfterTransition;
    continueAfterTransition = null;
    if (typeof continueGame === "function") continueGame();
  }

  function presentNewDayTransmission() {
    transitionPhase = "communication";
    const transmission = window.NarrativeTransmission;
    if (!transmission) {
      finishAfterTransmission();
      return;
    }

    transmission.show(currentCommunication(dayNumber), {
      onClose: finishAfterTransmission
    });
  }

  function beginNextDay() {
    dayNumber++;
    turnLimit = drawTurnLimit();
    turnsCompletedToday = 0;
    activeTurnNumber = null;
    decisionRecordedThisTurn = false;
    dailyReport = createDailyReport();
    updateHeader();

    transitionPhase = "restoring";
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    actionButton.disabled = true;

    const delay = animationsEnabled() ? TRANSITION_ANIMATION_MS : 0;
    window.setTimeout(() => {
      document.body.classList.remove("day-transition-active");
      if (delay) document.body.classList.add("day-transition-fading");

      window.setTimeout(() => {
        document.body.classList.remove("day-transition-fading");
        presentNewDayTransmission();
      }, delay);
    }, delay);
  }

  function handleAction() {
    if (!transitionPending || transitionPhase !== "report" || actionButton.disabled) return;
    actionButton.disabled = true;
    beginNextDay();
  }

  function startNewGame() {
    // O módulo inicia também após reload; o arquivo persistido só é limpo
    // nos pontos explícitos de início de uma nova partida.
    dayNumber = 1;
    turnLimit = drawTurnLimit();
    turnsCompletedToday = 0;
    totalTurnsCompleted = 0;
    activeTurnNumber = null;
    lastCompletedTurnNumber = null;
    decisionRecordedThisTurn = false;
    transitionPending = false;
    transitionPhase = "closed";
    continueAfterTransition = null;
    dailyReport = createDailyReport();
    document.body.classList.remove("day-transition-active");
    document.body.classList.remove("day-transition-fading");
    if (modal) {
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
    }
    updateHeader();
    return getState();
  }

  function onTurnStarted(turnNumber) {
    if (transitionPending || !Number.isFinite(turnNumber) || activeTurnNumber === turnNumber) return false;
    activeTurnNumber = turnNumber;
    decisionRecordedThisTurn = false;
    return true;
  }

  function completeTurn(continueGame) {
    if (transitionPending || !Number.isFinite(activeTurnNumber) || !decisionRecordedThisTurn) return false;
    if (activeTurnNumber === lastCompletedTurnNumber) return false;

    lastCompletedTurnNumber = activeTurnNumber;
    activeTurnNumber = null;
    decisionRecordedThisTurn = false;
    turnsCompletedToday++;
    totalTurnsCompleted++;
    updateHeader();

    if (turnsCompletedToday < turnLimit) {
      if (typeof continueGame === "function") continueGame();
      return true;
    }

    continueAfterTransition = continueGame;
    openTransition();
    return true;
  }

  function isTransitioning() {
    return transitionPending;
  }

  function getState() {
    return {
      dayNumber,
      turnLimit,
      turnsCompletedToday,
      turnsRemainingToday: Math.max(0, turnLimit - turnsCompletedToday),
      totalTurnsCompleted,
      transitionPending,
      dailyReport: {
        ...dailyReport,
        incidents: [...dailyReport.incidents],
        occurrences: [...dailyReport.occurrences]
      }
    };
  }

  actionButton?.addEventListener("click", handleAction);
  modal?.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      actionButton.focus();
    }
  });

  window.DayCycle = Object.freeze({
    startNewGame,
    onTurnStarted,
    recordDecision,
    completeTurn,
    isTransitioning,
    updateHeader,
    getState
  });
})();
