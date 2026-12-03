/* ========================================
   INTEGRAÇÃO NARRATIVA COM A PARTIDA

   Captura situações do jogo e apresenta comunicações
   somente entre decisões, sem alterar os sistemas-base.
======================================== */

(() => {
  const VISITORS_PER_EXPEDITION = 3;
  const STORY_CASES = new Set([
    "invalid_authorizer",
    "unauthorized_sector",
    "suspicious_time",
    "cross_reference",
    "multiple_inconsistencies"
  ]);

  const expeditionBriefings = {
    "dia-01": {
      sender: "Major Augusto Vasconcelos",
      rank: "Major",
      sector: "Supervisão de Segurança Interna · CASN",
      channel: "RÁDIO INTERNO · CANAL DE SEGURANÇA",
      text: "Sentinela, este é o Major Augusto Vasconcelos. Você assume hoje o posto do S.Q.L. Compare identidade, autorização e registros antes de decidir. Autorize quando os dados forem consistentes, negue diante de evidência suficiente de fraude e encaminhe divergências que precisem de confirmação. Uma inconsistência, sozinha, não prova fraude. Registre as fontes consultadas. Confirme recebimento."
    },
    "dia-02": {
      sender: "Major Augusto Vasconcelos",
      rank: "Major",
      sector: "Supervisão de Segurança Interna · CASN",
      channel: "RÁDIO INTERNO · CANAL DE SEGURANÇA",
      text: "Bom dia. Pessoal identificou diferenças entre uma cópia local e a lista de hoje. Isso pode ocorrer durante a sincronização. Compare a identificação, a autorização e o log disponível. Se as fontes não fecharem, encaminhe para confirmação. Não classifique a causa antes da conferência."
    },
    "dia-03": {
      sender: "Major Augusto Vasconcelos",
      rank: "Major",
      sector: "Supervisão de Segurança Interna · CASN",
      channel: "RÁDIO INTERNO · CANAL DE SEGURANÇA",
      text: "Antes do atendimento, registro uma divergência do turno anterior. Uma movimentação e um log de portão não se conciliam pelo horário informado. Comunicações está verificando a sincronização. Compare os registros sem presumir qual deles está correto e preserve a consulta realizada."
    }
  };

  const failureModeBriefings = {
    "dia-01": {
      sender: "Major Augusto Vasconcelos",
      rank: "Major",
      sector: "Supervisão de Segurança Interna · CASN",
      channel: "RÁDIO INTERNO · PROCEDIMENTO DE CONTINGÊNCIA",
      text: "Sentinela, este é o Major Augusto Vasconcelos. O terminal de consultas está indisponível neste modo; não tente executar SQL. Confira o documento apresentado, a identificação visual e as informações operacionais disponíveis. Se não puder confirmar uma autorização, encaminhe o caso conforme o protocolo de contingência e registre o que observou."
    },
    "dia-02": {
      sender: "Major Augusto Vasconcelos",
      rank: "Major",
      sector: "Supervisão de Segurança Interna · CASN",
      channel: "RÁDIO INTERNO · PROCEDIMENTO DE CONTINGÊNCIA",
      text: "Bom dia. O terminal de consultas permanece indisponível neste modo. Use os documentos, a conferência visual e o interfone quando disponíveis. Encaminhe divergências que não possam ser confirmadas por esses meios; não tente executar consultas SQL nem trate a indisponibilidade como prova sobre o solicitante."
    },
    "dia-03": {
      sender: "Major Augusto Vasconcelos",
      rank: "Major",
      sector: "Supervisão de Segurança Interna · CASN",
      channel: "RÁDIO INTERNO · PROCEDIMENTO DE CONTINGÊNCIA",
      text: "O terminal continua fora de serviço. Mantenha o atendimento com os recursos disponíveis, anote horário e origem dos documentos consultados e encaminhe os casos sem confirmação suficiente. A indisponibilidade não substitui a avaliação do solicitante."
    }
  };

  const endingReports = {
    "dia-01": "Expediente de integração encerrado. Os procedimentos foram apresentados e os atendimentos, registrados. Não há ocorrência nova que altere o protocolo. Mantenha no relatório o horário, a fonte consultada e a decisão tomada.",
    "dia-02": "Expediente encerrado. A divergência entre a autorização e a lista foi explicada por uma atualização tardia. A ocorrência está esclarecida; a revisão das listas continua. Não estenda esta conclusão a outros registros sem compará-los.",
    "dia-03": "Expediente encerrado. A divergência entre o log de portão e a movimentação permanece sem origem confirmada. A instabilidade do enlace é parte do contexto, mas não explica, por si só, o registro. As fontes foram preservadas para inspeção técnica."
  };

  let activeStoryVisitorCase = null;
  const briefingsShownThisRun = new Set();

  function manager() {
    return window.NarrativeManager || null;
  }

  function isFailureMode() {
    return typeof gameState !== "undefined" && gameState.gameMode === "falha";
  }

  function briefingFor(expeditionId) {
    const briefings = isFailureMode() ? failureModeBriefings : expeditionBriefings;
    return briefings[expeditionId] || expeditionBriefings[expeditionId] || null;
  }

  function currentExpeditionId() {
    return manager()?.getState().currentExpeditionId || null;
  }

  function statsKey(expeditionId) {
    return `narrative-stats:${expeditionId}`;
  }

  function readStats(expeditionId) {
    const value = manager()?.getState().flags?.[statsKey(expeditionId)];
    return {
      decisions: 0,
      errors: 0,
      authorizedEntries: 0,
      correctlyIdentifiedImpostors: 0,
      evidence: [],
      occurrences: [],
      systemFailureObserved: false,
      storyVisitorObserved: false,
      pendingMessages: [],
      ...(value && typeof value === "object" ? value : {})
    };
  }

  function saveStats(expeditionId, stats) {
    return manager()?.setFlag(statsKey(expeditionId), stats) ?? false;
  }

  function addOccurrence(stats, description) {
    if (!stats.occurrences.includes(description)) stats.occurrences.push(description);
  }

  function unlockDocument(id) {
    manager()?.unlockDocument(id);
  }

  function wasSignaled(key) {
    return manager()?.getState().flags?.[key] === true;
  }

  function signalOnce(key, message, pendingMessages) {
    if (wasSignaled(key)) return;
    manager()?.setFlag(key, true);
    pendingMessages.push(message);
  }

  function showSequence(messages, onClose) {
    const validMessages = messages.filter(Boolean);
    if (!validMessages.length || !window.NarrativeTransmission) {
      if (typeof onClose === "function") onClose();
      return false;
    }

    window.NarrativeTransmission.show(validMessages, { onClose });
    return true;
  }

  function onIntroClosed() {
    presentCurrentExpedition();
  }

  function onGameRestarted() {
    briefingsShownThisRun.clear();
    presentCurrentExpedition();
  }

  function presentCurrentExpedition() {
    const expeditionId = currentExpeditionId();
    if (!expeditionId) {
      const openingBriefing = briefingFor("dia-01");
      if (briefingsShownThisRun.has("dia-01")) return;
      briefingsShownThisRun.add("dia-01");
      showSequence([openingBriefing]);
      return;
    }

    const briefing = briefingFor(expeditionId);
    unlockDocument("ordem-sql");

    const stats = readStats(expeditionId);
    if (stats.decisions >= VISITORS_PER_EXPEDITION) {
      const messages = stats.pendingMessages.splice(0);
      saveStats(expeditionId, stats);
      appendExpeditionEnd(expeditionId, stats, messages);
      showSequence(messages, () => showNextBriefing());
      return;
    }

    if (!briefing || briefingsShownThisRun.has(expeditionId)) return;
    briefingsShownThisRun.add(expeditionId);
    showSequence([briefing]);
  }

  function onVisitor(visitor) {
    activeStoryVisitorCase = null;
    if (currentExpeditionId() !== "dia-02" || !visitor) return;

    const caseId = visitor.narrativeId || visitor.storyId || visitor.investigationCase;
    if (typeof caseId === "string" && STORY_CASES.has(caseId)) {
      activeStoryVisitorCase = caseId;
    }
  }

  function onGameEvent(eventId) {
    if (eventId !== "system_failure") return;
    const expeditionId = currentExpeditionId();
    if (!expeditionId) return;

    const stats = readStats(expeditionId);
    if (!stats.systemFailureObserved) {
      stats.systemFailureObserved = true;
      addOccurrence(stats, "Indisponibilidade temporária do terminal SQL.");
      saveStats(expeditionId, stats);
      unlockDocument("registro-falha-terminal");
    }
  }

  function recordDecision(outcome) {
    const expeditionId = currentExpeditionId();
    if (!expeditionId || !outcome) return;

    const stats = readStats(expeditionId);
    stats.decisions++;
    if (!outcome.correct) stats.errors++;
    if (outcome.authorized) stats.authorizedEntries++;
    if (outcome.correctlyIdentifiedImpostor) stats.correctlyIdentifiedImpostors++;
    stats.evidence = [...new Set([...stats.evidence, ...(outcome.evidence || [])])];
    if (activeStoryVisitorCase) stats.storyVisitorObserved = true;
    activeStoryVisitorCase = null;

    if (!outcome.correct) {
      addOccurrence(stats, "Decisão incorreta registrada e contabilizada no expediente.");
    }
    if (outcome.correctlyIdentifiedImpostor) {
      addOccurrence(stats, "Impostor identificado após conferência do visitante.");
    }

    const pending = stats.pendingMessages;

    if (outcome.correctlyIdentifiedImpostor) {
      signalOnce(`narrative-impostor:${expeditionId}`, {
        sender: "Major Augusto Vasconcelos",
        rank: "Major",
        sector: "Supervisão de Segurança Interna · CASN",
        channel: "RÁDIO INTERNO · CANAL DE SEGURANÇA",
        text: "Identificação confirmada. Registre quais evidências sustentaram a negativa; a conclusão precisa permanecer verificável no relatório."
      }, pending);
    }

    if (stats.systemFailureObserved && !isFailureMode()) {
      signalOnce(`narrative-system-failure:${expeditionId}`, {
        sender: "Major Augusto Vasconcelos",
        rank: "Major",
        sector: "Supervisão de Segurança Interna · CASN",
        channel: "COMUNICADO DO COMANDO · PRIORIDADE OPERACIONAL",
        text: "A falha do sistema foi registrada. Siga o procedimento de contingência e avalie o caso com os recursos disponíveis. A indisponibilidade do terminal não confirma nem invalida uma autorização."
      }, pending);
    }

    if (outcome.evidence?.includes("invalid_authorizer")) {
      addOccurrence(stats, "Responsável indicado em autorização não localizado no cadastro.");
      unlockDocument("registro-responsavel-inexistente");
      signalOnce("narrative-evidence:invalid-authorizer", {
        sender: "Major Augusto Vasconcelos",
        rank: "Major",
        sector: "Supervisão de Segurança Interna · CASN",
        channel: "RÁDIO INTERNO · CANAL DE SEGURANÇA",
        text: isFailureMode()
          ? "As informações disponíveis indicam um responsável que não consta no cadastro. Registre a divergência e encaminhe para Pessoal. O dado não identifica quem emitiu a autorização."
          : "A consulta encontrou um responsável que não consta no cadastro. Registre a divergência e encaminhe para Pessoal. O resultado não identifica quem emitiu a autorização."
      }, pending);
    }

    if (stats.storyVisitorObserved) {
      addOccurrence(stats, "Caso de autorização incluído na revisão administrativa.");
      unlockDocument("registro-atualizacao-listas");
      signalOnce("narrative-visitor:authorization-review", {
        sender: "Major Augusto Vasconcelos",
        rank: "Major",
        sector: "Supervisão de Segurança Interna · CASN",
        channel: "RÁDIO INTERNO · CANAL DE SEGURANÇA",
        text: "Este atendimento entrou na revisão de divergências de autorização. Preserve a distinção entre o caso do solicitante e a origem do dado. Pessoal ainda precisa confirmar a versão operacional."
      }, pending);
    }

    saveStats(expeditionId, stats);
  }

  function createReport(expeditionId, stats) {
    return {
      expeditionId,
      decisions: stats.decisions,
      visitorsAnalyzed: stats.decisions,
      authorizedEntries: stats.authorizedEntries,
      errors: stats.errors,
      correctlyIdentifiedImpostors: stats.correctlyIdentifiedImpostors,
      evidence: stats.evidence,
      occurrences: stats.occurrences,
      systemFailureObserved: stats.systemFailureObserved,
      storyVisitorObserved: stats.storyVisitorObserved,
      finalCommunication: endingReports[expeditionId]
    };
  }

  function appendExpeditionEnd(expeditionId, stats, messages) {
    const report = createReport(expeditionId, stats);
    manager()?.completeExpedition(report);
    unlockDocument(`relatorio-${expeditionId}`);

    if (expeditionId === "dia-01") unlockDocument("perfil-major-augusto");
    if (expeditionId === "dia-02") unlockDocument("investigacao-sincronizacao");
    if (expeditionId === "dia-03") unlockDocument("referencia-setor-antigo");

    messages.push({
      sender: "Major Augusto Vasconcelos",
      rank: "Major",
      sector: "Supervisão de Segurança Interna · CASN",
      channel: "RELATÓRIO DE ENCERRAMENTO · CASN",
      text: formatEndingReport(report)
    });
  }

  function formatEndingReport(report) {
    const occurrences = report.occurrences.length
      ? report.occurrences.map((item, index) => `${index + 1}. ${item}`).join("\n")
      : "Nenhuma ocorrência extraordinária registrada.";

    return [
      `RELATÓRIO DE ENCERRAMENTO · ${report.expeditionId.toUpperCase()}`,
      `Visitantes analisados: ${report.visitorsAnalyzed}`,
      `Entradas autorizadas: ${report.authorizedEntries}`,
      `Impostores identificados: ${report.correctlyIdentifiedImpostors}`,
      `Decisões incorretas: ${report.errors}`,
      "Ocorrências relevantes:",
      occurrences,
      "",
      "COMUNICAÇÃO FINAL · MAJ. AUGUSTO VASCONCELOS",
      report.finalCommunication
    ].join("\n");
  }

  function showNextBriefing(continueGame) {
    const nextExpeditionId = currentExpeditionId();
    const briefing = briefingFor(nextExpeditionId);
    if (briefing && !briefingsShownThisRun.has(nextExpeditionId)) {
      briefingsShownThisRun.add(nextExpeditionId);
      showSequence([briefing], continueGame);
      return;
    }
    if (typeof continueGame === "function") continueGame();
  }

  function afterDecision(continueGame) {
    const expeditionId = currentExpeditionId();
    if (!expeditionId) {
      continueGame?.();
      return;
    }

    const stats = readStats(expeditionId);
    const messages = stats.pendingMessages.splice(0);
    saveStats(expeditionId, stats);

    if (stats.decisions >= VISITORS_PER_EXPEDITION) {
      appendExpeditionEnd(expeditionId, stats, messages);
    }

    if (messages.length) showSequence(messages, () => showNextBriefing(continueGame));
    else showNextBriefing(continueGame);
  }

  window.NarrativeFlow = Object.freeze({
    onIntroClosed,
    onGameRestarted,
    onVisitor,
    onGameEvent,
    recordDecision,
    afterDecision
  });
})();
