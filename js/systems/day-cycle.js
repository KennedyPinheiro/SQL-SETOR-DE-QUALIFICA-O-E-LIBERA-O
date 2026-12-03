/* ========================================
   CICLO DE DIAS DA PARTIDA — S.Q.L.

   O calendário e a contagem de turnos são temporários
   e independentes da progressão narrativa persistente.
======================================== */

(() => {
  const TURN_LIMITS = Object.freeze({ minimum: 5, maximum: 8 });
  const TRANSITION_ANIMATION_MS = 240;
  const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

  const dailyCommunications = Object.freeze({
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
  });

  const modal = document.getElementById("day-transition-modal");
  const title = document.getElementById("day-transition-title");
  const message = document.getElementById("day-transition-message");
  const nextDayLabel = document.getElementById("day-transition-next-day");
  const actionButton = document.getElementById("day-transition-action");

  let dayNumber = 1;
  let turnLimit = 0;
  let turnsCompletedToday = 0;
  let totalTurnsCompleted = 0;
  let activeTurnNumber = null;
  let lastCompletedTurnNumber = null;
  let transitionPending = false;
  let transitionPhase = "closed";
  let continueAfterTransition = null;
  let fallbackRandomState = (Date.now() ^ Math.floor((window.performance?.now?.() || 0) * 1000)) >>> 0;

  if (!fallbackRandomState) fallbackRandomState = 0x6d2b79f5;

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

    const dayLabel = `DIA ${String(dayNumber).padStart(2, "0")}`;
    indicator.textContent = dayLabel;
    indicator.title = `${turnsCompletedToday} de ${turnLimit} turnos concluídos neste dia`;
    indicator.setAttribute(
      "aria-label",
      `${dayLabel}, ${turnsCompletedToday} de ${turnLimit} turnos concluídos`
    );
  }

  function currentCommunication(nextDay) {
    if (dailyCommunications[nextDay]) return dailyCommunications[nextDay];
    return {
      sender: "Major Augusto Vasconcelos",
      rank: "Major",
      sector: "Supervisão de Segurança Interna · CASN",
      channel: `RÁDIO INTERNO · ABERTURA DO DIA ${String(nextDay).padStart(2, "0")}`,
      text: `Inicia-se o expediente do dia ${String(nextDay).padStart(2, "0")}. Mantenha os procedimentos de conferência, registre a origem das informações e encaminhe divergências sem presumir sua causa. O atendimento segue conforme a escala.`
    };
  }

  function openTransition() {
    transitionPending = true;
    transitionPhase = "closing";
    document.body.classList.add("day-transition-active");
    title.textContent = `DIA ${String(dayNumber).padStart(2, "0")} FINALIZADO`;
    message.textContent = "Os registros do expediente foram encaminhados para a central de comando.";
    nextDayLabel.textContent = `PRÓXIMO EXPEDIENTE · DIA ${String(dayNumber + 1).padStart(2, "0")}`;
    actionButton.textContent = "RECEBER COMUNICADO";
    actionButton.disabled = false;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    actionButton.focus();
  }

  function showReadyState() {
    transitionPhase = "ready";
    title.textContent = `NOVO EXPEDIENTE · DIA ${String(dayNumber).padStart(2, "0")}`;
    message.textContent = `Dia registrado. Limite operacional: ${turnLimit} turnos. Confirme quando estiver pronto para assumir o posto.`;
    nextDayLabel.textContent = "POSTO EM PREPARAÇÃO · AGUARDANDO OPERADOR";
    actionButton.textContent = "INICIAR TURNO";
    actionButton.disabled = false;
    actionButton.focus();
  }

  function beginNextDay() {
    dayNumber++;
    turnLimit = drawTurnLimit();
    turnsCompletedToday = 0;
    activeTurnNumber = null;
    updateHeader();
    title.textContent = `NOVO EXPEDIENTE · DIA ${String(dayNumber).padStart(2, "0")}`;
    message.textContent = "A nova escala foi registrada. Aguarde a comunicação da supervisão.";
    nextDayLabel.textContent = `LIMITE DO EXPEDIENTE · ${turnLimit} TURNOS`;
    actionButton.textContent = "AGUARDE COMUNICADO";
    actionButton.disabled = true;
    transitionPhase = "communication";

    const transmission = window.NarrativeTransmission;
    if (!transmission) {
      showReadyState();
      return;
    }

    transmission.show(currentCommunication(dayNumber), {
      onClose: showReadyState
    });
  }

  function finishTransition() {
    if (!transitionPending || transitionPhase !== "ready") return;
    transitionPhase = "fading";
    actionButton.disabled = true;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");

    const delay = animationsEnabled() ? TRANSITION_ANIMATION_MS : 0;
    window.setTimeout(() => {
      document.body.classList.remove("day-transition-active");
      if (delay) document.body.classList.add("day-transition-fading");

      window.setTimeout(() => {
        document.body.classList.remove("day-transition-fading");
        transitionPending = false;
        transitionPhase = "closed";
        const continueGame = continueAfterTransition;
        continueAfterTransition = null;
        if (typeof continueGame === "function") continueGame();
      }, delay);
    }, delay);
  }

  function handleAction() {
    if (!transitionPending || actionButton.disabled) return;
    if (transitionPhase === "closing") {
      beginNextDay();
      return;
    }
    if (transitionPhase === "ready") finishTransition();
  }

  function startNewGame() {
    dayNumber = 1;
    turnLimit = drawTurnLimit();
    turnsCompletedToday = 0;
    totalTurnsCompleted = 0;
    activeTurnNumber = null;
    lastCompletedTurnNumber = null;
    transitionPending = false;
    transitionPhase = "closed";
    continueAfterTransition = null;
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
    if (transitionPending || !Number.isFinite(turnNumber)) return false;
    activeTurnNumber = turnNumber;
    return true;
  }

  function completeTurn(continueGame) {
    if (transitionPending || !Number.isFinite(activeTurnNumber)) return false;
    if (activeTurnNumber === lastCompletedTurnNumber) return false;

    lastCompletedTurnNumber = activeTurnNumber;
    activeTurnNumber = null;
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
      transitionPending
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
    completeTurn,
    isTransitioning,
    updateHeader,
    getState
  });
})();
