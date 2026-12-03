/* ========================================
   ARQUIVO DE DOCUMENTOS NARRATIVOS
======================================== */

(() => {
  const modal = document.getElementById("narrative-archive");
  if (!modal) return;

  const categoryNav = document.getElementById("narrative-archive-categories");
  const documentList = document.getElementById("narrative-archive-documents");
  const countLabel = document.getElementById("narrative-archive-count");
  const closeButtons = modal.querySelectorAll("[data-archive-close]");
  const categoryOrder = [
    "Relatórios diários",
    "Relatórios internos",
    "Comunicados militares",
    "Registros de ocorrências",
    "Personagens",
    "Investigações anteriores",
    "Mistério central"
  ];

  const documents = [
    {
      id: "ordem-sql",
      category: "Comunicados militares",
      title: "Diretriz de ativação do S.Q.L.",
      origin: "Supervisão de Segurança Interna · Major Augusto Vasconcelos",
      content: "O posto deve comparar identidade apresentada, autorização e registros disponíveis. Divergências devem ser registradas e encaminhadas quando exigirem confirmação. Uma inconsistência isolada não comprova fraude."
    },
    {
      id: "registro-falha-terminal",
      category: "Registros de ocorrências",
      title: "Registro de indisponibilidade do terminal",
      origin: "Supervisão de Segurança Interna · CASN",
      content: "Foi registrada uma indisponibilidade temporária do terminal SQL. A ocorrência não confirma nem invalida autorizações. A decisão de acesso deve seguir o procedimento de contingência e considerar as demais fontes disponíveis."
    },
    {
      id: "registro-responsavel-inexistente",
      category: "Registros de ocorrências",
      title: "Divergência de responsável em autorização",
      origin: "Encaminhamento para Pessoal · CASN",
      content: "A revisão identificou um responsável de autorização que não consta no cadastro militar disponível. A divergência foi encaminhada para confirmação. O registro não identifica quem emitiu a autorização nem determina a intenção do solicitante."
    },
    {
      id: "registro-atualizacao-listas",
      category: "Registros de ocorrências",
      title: "Divergência de autorização encaminhada",
      origin: "Pessoal e Administração · CASN",
      content: "Um atendimento com divergência entre autorização e registros foi encaminhado para revisão administrativa. A versão operacional e a origem da diferença permanecem pendentes de confirmação. Este registro não determina a intenção do solicitante nem comprova fraude."
    },
    {
      id: "perfil-major-augusto",
      category: "Personagens",
      title: "Ficha funcional · Major Augusto Vasconcelos",
      origin: "Diretório interno · CASN",
      content: "Chefe da Supervisão de Segurança Interna. Coordena protocolos de acesso, consolida relatórios e articula as seções de Segurança, Pessoal e Comunicações. Sua orientação operacional é registrar fatos verificáveis e separar divergência de intenção."
    },
    {
      id: "investigacao-sincronizacao",
      category: "Investigações anteriores",
      title: "Resumo de auditoria · divergência de sincronização",
      origin: "Comando Regional Norte · resumo arquivado",
      content: "Meses antes da criação do S.Q.L., uma equipe retornou de missão regional e encontrou horários incompatíveis entre uma autorização e o registro de acesso. A revisão atribuiu a diferença a sincronização incompleta entre cópias locais. O relatório recomendou consolidar os registros de entrada."
    },
    {
      id: "referencia-setor-antigo",
      category: "Mistério central",
      title: "Referência de setor fora do índice atual",
      origin: "Anexo a movimentações · CASN",
      content: "Uma movimentação contém um código de setor ausente do índice operacional atual. A referência disponível não apresenta legenda, responsável ou ordem associada. A origem permanece pendente de confirmação."
    }
  ];

  let activeCategory = null;
  let returnFocus = null;
  let returnToMenu = false;

  function narrativeState() {
    return window.NarrativeManager?.getState() || {
      unlockedDocumentIds: [],
      reports: {}
    };
  }

  function availableDocuments() {
    const state = narrativeState();
    const unlocked = new Set(state.unlockedDocumentIds || []);
    const found = documents.filter(item => unlocked.has(item.id));

    Object.entries(state.reports || {}).forEach(([expeditionId, saved]) => {
      const documentId = `relatorio-${expeditionId}`;
      if (!unlocked.has(documentId) || !saved?.data) return;
      found.push({
        id: documentId,
        category: "Relatórios internos",
        title: `Relatório de encerramento · ${expeditionLabel(expeditionId)}`,
        origin: "Supervisão de Segurança Interna · CASN",
        report: saved.data,
        completedAt: saved.completedAt
      });
    });

    (window.RunReports?.getAll() || []).forEach(report => {
      found.push({
        id: `relatorio-diario-${report.dayNumber}`,
        category: "Relatórios diários",
        title: `Relatório diário · Dia ${String(report.dayNumber).padStart(2, "0")}`,
        origin: "Arquivo da partida atual · CASN",
        dailyReport: report,
        completedAt: report.completedAt
      });
    });

    return found.sort((a, b) =>
      categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category)
    );
  }

  function expeditionLabel(id) {
    return ({
      "dia-01": "Dia 01",
      "dia-02": "Dia 02",
      "dia-03": "Dia 03"
    })[id] || id;
  }

  function pluralize(count, singular, plural) {
    return `${count} ${count === 1 ? singular : plural}`;
  }

  function formatReport(report, completedAt) {
    const occurrences = Array.isArray(report.occurrences) ? report.occurrences : [];
    const lines = [
      `EXPEDIENTE: ${expeditionLabel(report.expeditionId)}`,
      `VISITANTES ANALISADOS: ${report.visitorsAnalyzed ?? report.decisions ?? 0}`,
      `ENTRADAS AUTORIZADAS: ${report.authorizedEntries ?? 0}`,
      `IMPOSTORES IDENTIFICADOS: ${report.correctlyIdentifiedImpostors ?? 0}`,
      `DECISÕES INCORRETAS: ${report.errors ?? 0}`,
      "",
      "OCORRÊNCIAS RELEVANTES:"
    ];

    if (occurrences.length) {
      occurrences.forEach((occurrence, index) => lines.push(`${index + 1}. ${occurrence}`));
    } else {
      lines.push("Nenhuma ocorrência extraordinária registrada.");
    }

    if (completedAt) {
      const date = new Date(completedAt);
      if (!Number.isNaN(date.getTime())) {
        lines.push("", `REGISTRADO EM: ${new Intl.DateTimeFormat("pt-BR", {
          dateStyle: "short",
          timeStyle: "short"
        }).format(date)}`);
      }
    }

    lines.push("", "COMUNICAÇÃO FINAL DO SUPERIOR:", report.finalCommunication || "Expediente encerrado. Mantenha os registros disponíveis para revisão.");
    return lines.join("\n");
  }

  function createDocumentCard(item) {
    const details = document.createElement("details");
    details.className = "narrative-archive-document";

    const summary = document.createElement("summary");
    const title = document.createElement("strong");
    title.textContent = item.title;
    const origin = document.createElement("small");
    origin.textContent = item.origin;
    summary.append(title, origin);

    const content = document.createElement("div");
    content.className = "narrative-archive-document-content";
    const paragraph = document.createElement("p");
    paragraph.textContent = item.dailyReport
      ? formatDailyReport(item.dailyReport)
      : item.report
      ? formatReport(item.report, item.completedAt)
      : item.content;
    content.appendChild(paragraph);

    details.append(summary, content);
    return details;
  }

  function formatDailyReport(report) {
    const lines = [
      `DIA: ${String(report.dayNumber).padStart(2, "0")}`,
      `VISITANTES ANALISADOS: ${report.visitors || 0}`,
      `ENTRADAS AUTORIZADAS: ${report.authorizedEntries || 0}`,
      `IMPOSTORES IDENTIFICADOS: ${report.impostorsIdentified || 0}`,
      `DECISÕES CORRETAS: ${report.correctDecisions || 0}`,
      `DECISÕES INCORRETAS: ${report.incorrectDecisions || 0}`,
      `TURNOS CONCLUÍDOS: ${report.turnsCompleted || 0}`,
      "",
      "OCORRÊNCIAS RELEVANTES:"
    ];
    const occurrences = [...(report.incidents || []), ...(report.occurrences || [])];
    if (occurrences.length) occurrences.forEach((item, index) => lines.push(`${index + 1}. ${item}`));
    else lines.push("Nenhuma ocorrência excepcional registrada.");
    if (report.completedAt) {
      const date = new Date(report.completedAt);
      if (!Number.isNaN(date.getTime())) lines.push("", `ENCERRADO EM: ${new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date)}`);
    }
    return lines.join("\n");
  }

  function render() {
    const available = availableDocuments();
    const categories = categoryOrder.filter(category =>
      available.some(item => item.category === category)
    );

    if (!categories.includes(activeCategory)) activeCategory = categories[0] || null;
    categoryNav.replaceChildren();
    documentList.replaceChildren();

    categories.forEach(category => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "narrative-archive-category";
      button.classList.toggle("is-active", category === activeCategory);
      button.setAttribute("aria-pressed", String(category === activeCategory));
      button.textContent = category;
      button.addEventListener("click", () => {
        activeCategory = category;
        render();
      });
      categoryNav.appendChild(button);
    });

    const selectedDocuments = available.filter(item => item.category === activeCategory);
    selectedDocuments.forEach(item => documentList.appendChild(createDocumentCard(item)));

    if (!selectedDocuments.length) {
      const empty = document.createElement("p");
      empty.className = "narrative-archive-empty";
      empty.textContent = "Nenhum documento liberado nesta categoria.";
      documentList.appendChild(empty);
    }

    countLabel.textContent = `${available.length} ${available.length === 1 ? "DOCUMENTO" : "DOCUMENTOS"} DISPONÍVEIS`;
  }

  function openArchive(fromMenu = false) {
    returnFocus = document.activeElement;
    returnToMenu = fromMenu;
    render();
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    modal.querySelector("[data-archive-close]")?.focus();
  }

  function openFromMenu() {
    const menu = document.getElementById("menu-modal");
    if (menu?.classList.contains("open")) {
      menu.classList.remove("open");
      menu.setAttribute("aria-hidden", "true");
      openArchive(true);
      return;
    }
    openArchive(false);
  }

  function closeArchive() {
    if (!modal.classList.contains("open")) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");

    if (returnToMenu && typeof window.openMenuModal === "function") {
      returnToMenu = false;
      window.openMenuModal(true);
      return;
    }

    if (returnFocus && typeof returnFocus.focus === "function") returnFocus.focus();
    returnFocus = null;
  }

  closeButtons.forEach(button => button.addEventListener("click", closeArchive));
  modal.addEventListener("click", event => {
    if (event.target === modal) closeArchive();
  });
  modal.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeArchive();
      return;
    }

    if (event.key !== "Tab") return;
    const focusable = [...modal.querySelectorAll("button:not(:disabled), summary")];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  });

  window.openNarrativeArchive = () => openArchive(false);
  window.openNarrativeArchiveFromMenu = openFromMenu;
  window.closeNarrativeArchive = closeArchive;
})();
