/* Controlador exclusivo da página cio-prototype.html. */
(() => {
  const database = window.CIOPrototypeDatabase;
  const evaluator = window.CIOPrototypeEvaluator;
  const progression = window.CIOTrainingProgression;
  const hints = window.CIOTrainingHints;
  const elements = {
    centralView: document.getElementById("cio-central-view"),
    levelView: document.getElementById("cio-level-view"),
    referenceView: document.getElementById("cio-reference-view"),
    missionView: document.getElementById("cio-mission-view"),
    levelList: document.getElementById("cio-level-list"),
    levelRecord: document.getElementById("cio-level-record"),
    levelTitle: document.getElementById("cio-level-title"),
    levelDescription: document.getElementById("cio-level-description"),
    levelProgress: document.getElementById("cio-level-progress"),
    levelMissions: document.getElementById("cio-level-missions"),
    referenceFrame: document.getElementById("cio-reference-frame"),
    headerContext: document.getElementById("cio-header-context"),
    back: document.getElementById("cio-view-back"),
    referenceOpen: document.getElementById("cio-reference-open"),
    levelKicker: document.getElementById("cio-level-kicker"),
    narrative: document.getElementById("cio-mission-narrative"),
    missionCode: document.getElementById("cio-mission-code"),
    missionTitle: document.getElementById("cio-mission-title"),
    missionDescription: document.getElementById("cio-mission-description"),
    missionObjective: document.getElementById("cio-mission-objective"),
    tables: document.getElementById("cio-tables"),
    tableCount: document.getElementById("cio-table-count"),
    query: document.getElementById("cio-query"),
    run: document.getElementById("cio-run"),
    reset: document.getElementById("cio-reset"),
    hint: document.getElementById("cio-hint"),
    hintCount: document.getElementById("cio-hint-count"),
    hintOutput: document.getElementById("cio-hint-output"),
    runStatus: document.getElementById("cio-run-status"),
    outputMeta: document.getElementById("cio-output-meta"),
    output: document.getElementById("cio-output"),
    evaluation: document.getElementById("cio-evaluation"),
    evaluationTitle: document.getElementById("cio-evaluation-title"),
    evaluationMessage: document.getElementById("cio-evaluation-message"),
    completion: document.getElementById("cio-completion"),
    completionTitle: document.getElementById("cio-completion-title"),
    completionMessage: document.getElementById("cio-completion-message"),
    nextMission: document.getElementById("cio-next-mission"),
    completionMissions: document.getElementById("cio-completion-missions"),
    completionCentral: document.getElementById("cio-completion-central")
  };

  const labels = Object.freeze({
    complete: ["ORDEM CUMPRIDA", "✓"],
    incorrect: ["RESULTADO INCORRETO", "×"],
    incomplete: ["RETORNO INCOMPLETO", "·"],
    missing_filter: ["FILTRO NECESSÁRIO", "⌕"],
    logic_incorrect: ["LÓGICA INCOMPATÍVEL", "∧"],
    not_reached: ["OBJETIVO NÃO ATINGIDO", "·"],
    error: ["ERRO DE EXECUÇÃO", "!"],
    syntax_error: ["ERRO DE SINTAXE", "!"],
    blocked: ["COMANDO BLOQUEADO", "!"]
  });
  let activeMission = progression.orderedIds[0];
  let selectedLevel = null;
  let activeView = "central";
  let referenceReturnView = "central";
  let executionSequence = 0;
  const motionPreference = window.matchMedia?.("(prefers-reduced-motion: reduce)");

  function syncMotionPreference(settings = window.getSqlSettings?.()) {
    const reduceMotion = settings?.animations === false || Boolean(motionPreference?.matches);
    document.body.classList.toggle("reduce-motion", reduceMotion);
    if (reduceMotion) elements.centralView.classList.remove("is-entering");
  }

  function motionEnabled() {
    return !document.body.classList.contains("reduce-motion");
  }

  syncMotionPreference();
  window.addEventListener("sql-settings-changed", event => syncMotionPreference(event.detail));
  window.addEventListener("storage", event => {
    if (event.key !== "sql-settings") return;
    try { syncMotionPreference(JSON.parse(event.newValue || "{}")); }
    catch (_) { syncMotionPreference(); }
  });
  motionPreference?.addEventListener?.("change", () => syncMotionPreference());

  function currentMissionId() {
    return activeMission;
  }

  function setEvaluation(status, message) {
    const [title, stamp] = labels[status] || ["OBJETIVO NÃO AVALIADO", "!"];
    elements.evaluation.dataset.status = status || "idle";
    elements.evaluation.querySelector(".cio-evaluation-stamp").textContent = stamp;
    elements.evaluationTitle.textContent = title;
    elements.evaluationMessage.textContent = message;
  }

  const viewElements = {
    central: elements.centralView,
    level: elements.levelView,
    reference: elements.referenceView,
    mission: elements.missionView
  };

  function showView(view) {
    activeView = view;
    Object.entries(viewElements).forEach(([name, element]) => { element.hidden = name !== view; });
    elements.back.hidden = view === "central";
    elements.back.textContent = view === "mission" ? "← ORDENS" : view === "reference" && referenceReturnView === "mission" ? "← MISSÃO" : "← CENTRAL";
    elements.headerContext.textContent = view === "central" ? "CENTRAL DE INSTRUÇÃO"
      : view === "level" ? `NÍVEL ${String(selectedLevel).padStart(2, "0")} · ORDENS`
        : view === "mission" ? `${evaluator.missions[activeMission].code} · ${evaluator.missions[activeMission].title}` : "REFERÊNCIA SQL";
    elements.referenceOpen.hidden = view === "reference";
  }

  function levelRecords() {
    const groups = new Map();
    progression.orderedIds.forEach(id => {
      const mission = evaluator.missions[id];
      if (!groups.has(mission.level)) groups.set(mission.level, []);
      groups.get(mission.level).push(mission);
    });
    return [...groups].map(([number, missions]) => {
      const completed = missions.filter(mission => progression.getState(mission.id) === "complete").length;
      const firstState = progression.getState(missions[0].id);
      const state = completed === missions.length ? "complete" : firstState === "locked" ? "locked" : completed ? "in_progress" : "available";
      const summary = [...new Set(missions.map(mission => mission.objective.split(/[.!?]/)[0]))].slice(0, 2).join(" · ");
      return { number, missions, completed, state, title: missions[0].levelTitle.split("·").slice(1).join("·").trim(), summary };
    });
  }

  const progressLabels = Object.freeze({ available: "DISPONÍVEL", in_progress: "EM ANDAMENTO", complete: "CONCLUÍDO", locked: "BLOQUEADO" });

  function renderLevels() {
    elements.levelList.replaceChildren();
    levelRecords().forEach(level => {
      const button = document.createElement("button");
      button.type = "button";
      const stateClass = level.state.replace("_", "-");
      button.className = `cio-level-register is-${stateClass}`;
      button.dataset.level = String(level.number);
      button.setAttribute("aria-disabled", String(level.state === "locked"));
      button.setAttribute("aria-label", `Nível ${level.number}, ${level.title}. ${progressLabels[level.state]}. ${level.completed} de ${level.missions.length} missões concluídas.`);
      const top = document.createElement("div");
      top.className = "cio-level-register-top";
      const code = document.createElement("span");
      code.className = "cio-level-code";
      code.textContent = String(level.number).padStart(2, "0");
      const record = document.createElement("span");
      record.className = "cio-level-record-code";
      record.textContent = `INSTRUÇÃO ${String(level.number).padStart(2, "0")}`;
      const status = document.createElement("span");
      status.className = "cio-level-state";
      status.textContent = progressLabels[level.state];
      const identity = document.createElement("span");
      identity.className = "cio-level-identity";
      identity.append(code, record);
      top.append(identity, status);
      const title = document.createElement("strong");
      title.className = "cio-level-name";
      title.textContent = level.title;
      const summary = document.createElement("span");
      summary.className = "cio-level-summary";
      summary.textContent = level.summary;
      const progress = document.createElement("span");
      progress.className = "cio-level-progress-row";
      const progressName = document.createElement("span");
      progressName.textContent = "PROGRESSO DA INSTRUÇÃO";
      const progressCount = document.createElement("strong");
      progressCount.textContent = `${level.completed}/${level.missions.length}`;
      progress.append(progressName, progressCount);
      const track = document.createElement("span");
      track.className = "cio-progress-track";
      track.setAttribute("role", "progressbar");
      track.setAttribute("aria-valuemin", "0");
      track.setAttribute("aria-valuemax", String(level.missions.length));
      track.setAttribute("aria-valuenow", String(level.completed));
      track.setAttribute("aria-label", `${level.completed} de ${level.missions.length} missões concluídas`);
      const fill = document.createElement("span");
      fill.style.width = `${level.completed / level.missions.length * 100}%`;
      track.append(fill);
      const footer = document.createElement("span");
      footer.className = "cio-level-register-footer";
      const missionCount = document.createElement("span");
      missionCount.textContent = `${String(level.missions.length).padStart(2, "0")} MISSÕES`;
      const access = document.createElement("span");
      access.className = "cio-level-access";
      access.textContent = level.state === "locked" ? "ACESSO RESTRITO" : level.state === "complete" ? "REVER ORDENS" : "ACESSAR NÍVEL";
      footer.append(missionCount, access);
      button.append(top, title, summary, progress, track, footer);
      button.addEventListener("click", () => {
        if (level.state === "locked") {
          button.classList.remove("is-denied");
          void button.offsetWidth;
          button.classList.add("is-denied");
          window.setTimeout(() => button.classList.remove("is-denied"), motionEnabled() ? 260 : 0);
          return;
        }
        if (button.classList.contains("is-selecting")) return;
        button.classList.add("is-selecting");
        window.setTimeout(() => {
          button.classList.remove("is-selecting");
          selectLevel(level.number);
        }, motionEnabled() ? 110 : 0);
      });
      elements.levelList.append(button);
    });
  }

  function startCentralEntrance() {
    if (!motionEnabled()) return;
    elements.centralView.classList.add("is-entering");
    const finalCard = elements.levelList.lastElementChild;
    finalCard?.addEventListener("animationend", event => {
      if (event.animationName === "cio-card-enter") elements.centralView.classList.remove("is-entering");
    }, { once: true });
  }

  function selectLevel(levelNumber, switchView = true) {
    const level = levelRecords().find(record => record.number === levelNumber);
    if (!level) return;
    selectedLevel = level.number;
    elements.levelRecord.textContent = `REGISTRO DE INSTRUÇÃO · NÍVEL ${String(level.number).padStart(2, "0")}`;
    elements.levelTitle.textContent = level.title;
    elements.levelDescription.textContent = `${level.missions.length} ordens · ${[...new Set(level.missions.map(mission => mission.objective.split(/[.!?]/)[0]))].slice(0, 2).join(" · ")}.`;
    elements.levelProgress.textContent = `${progressLabels[level.state]} · ${level.completed}/${level.missions.length} CONCLUÍDAS`;
    renderLevelMissions();
    if (switchView) showView("level");
  }

  function renderLevelMissions() {
    elements.levelMissions.replaceChildren();
    const missions = progression.orderedIds.map(id => evaluator.missions[id]).filter(mission => mission.level === selectedLevel);
    missions.forEach(mission => {
      const state = progression.getState(mission.id);
      const button = document.createElement("button");
      button.type = "button";
      button.disabled = state === "locked";
      button.className = `cio-mission-register is-${state === "complete" ? "complete" : state === "locked" ? "locked" : "available"}`;
      button.dataset.mission = mission.id;
      const code = document.createElement("span");
      code.className = "cio-mission-register-code";
      code.textContent = mission.code;
      const content = document.createElement("span");
      content.className = "cio-mission-register-content";
      const title = document.createElement("strong");
      title.textContent = mission.title;
      const objective = document.createElement("small");
      objective.textContent = mission.objective;
      content.append(title, objective);
      const status = document.createElement("span");
      status.className = "cio-mission-register-state";
      status.textContent = state === "complete" ? "✓ CONCLUÍDA" : state === "locked" ? "BLOQUEADA" : "DISPONÍVEL";
      button.append(code, content, status);
      button.addEventListener("click", () => startMission(mission.id));
      elements.levelMissions.append(button);
    });
  }

  function renderProgressViews() {
    renderLevels();
    if (selectedLevel !== null) selectLevel(selectedLevel, false);
  }

  function openReference() {
    referenceReturnView = activeView;
    if (!elements.referenceFrame.dataset.loaded) {
      elements.referenceFrame.src = "training.html?embedded=1";
      elements.referenceFrame.dataset.loaded = "true";
    }
    showView("reference");
  }

  function goBack() {
    if (activeView === "level") showView("central");
    else if (activeView === "mission") selectLevel(evaluator.missions[activeMission].level);
    else if (activeView === "reference") showView(referenceReturnView);
  }

  function startMission(missionId) {
    if (!progression.canAccess(missionId)) return;
    selectedLevel = evaluator.missions[missionId].level;
    setMission(missionId);
    showView("mission");
  }

  function renderCompletion() {
    const mission = evaluator.missions[activeMission];
    const index = progression.orderedIds.indexOf(activeMission);
    const nextId = progression.orderedIds[index + 1];
    elements.completion.hidden = progression.getState(activeMission) !== "complete";
    if (elements.completion.hidden) return;
    elements.completionTitle.textContent = `${mission.code} · ORDEM CONCLUÍDA`;
    elements.completionMessage.textContent = "Resultado aprovado e registrado nesta sessão.";
    const canAdvance = Boolean(nextId && progression.canAccess(nextId));
    elements.nextMission.hidden = !canAdvance;
    elements.nextMission.textContent = nextId ? `PRÓXIMA ORDEM · ${evaluator.missions[nextId].code} →` : "INSTRUÇÃO CONCLUÍDA";
    elements.nextMission.disabled = !canAdvance;
  }

  function renderTables() {
    const metadata = database.getTableMetadata(activeMission);
    elements.tableCount.textContent = `${String(metadata.length).padStart(2, "0")} TABELA(S)`;
    elements.tables.replaceChildren();
    metadata.forEach(table => {
      const entry = document.createElement("article");
      entry.className = "cio-table-entry";
      const title = document.createElement("div");
      title.className = "cio-table-title";
      const name = document.createElement("strong");
      name.textContent = table.name;
      const count = document.createElement("span");
      count.textContent = `${String(table.rows).padStart(2, "0")} LINHAS`;
      title.append(name, count);
      const description = document.createElement("p");
      const relationships = [
        table.primaryKey ? `PK ${table.primaryKey}` : "",
        ...table.foreignKeys.map(key => `FK ${key.column} → ${key.table}.${key.targetColumn}`)
      ].filter(Boolean).join(" · ");
      description.textContent = relationships ? `${table.description} · ${relationships}` : table.description;
      const columns = document.createElement("div");
      columns.className = "cio-column-list";
      table.columns.forEach(columnName => {
        const chip = document.createElement("span");
        chip.className = "cio-column-chip";
        chip.textContent = columnName;
        columns.append(chip);
      });
      entry.append(title, description, columns);
      elements.tables.append(entry);
    });
  }

  function renderHint() {
    const mission = evaluator.missions[activeMission];
    const used = hints.used(activeMission);
    elements.hintCount.textContent = `PISTAS ${used}/${mission.hints.length}`;
    elements.hint.disabled = used >= mission.hints.length;
    if (used === 0) elements.hintOutput.textContent = "Aguardando solicitação do operador.";
  }

  function requestHint() {
    const hint = hints.next(activeMission);
    if (!hint) return;
    elements.hintOutput.textContent = hint.text;
    renderHint();
  }

  function setMission(missionId, resetStatus = true) {
    if (!evaluator.missions[missionId] || !progression.canAccess(missionId)) return;
    activeMission = missionId;
    const mission = evaluator.missions[missionId];
    elements.missionCode.textContent = mission.code;
    elements.levelKicker.textContent = mission.levelTitle;
    elements.missionTitle.textContent = mission.title;
    elements.narrative.textContent = mission.narrative;
    elements.missionDescription.textContent = mission.description;
    elements.missionObjective.textContent = mission.objective;
    elements.reset.textContent = `↺ REINICIAR ORDEM ${mission.code}`;
    elements.query.value = mission.initialSql;
    elements.completion.hidden = true;
    renderHint();
    elements.hintOutput.textContent = "Aguardando solicitação do operador.";
    elements.runStatus.textContent = progression.getState(missionId) === "complete" ? "ORDEM JÁ REGISTRADA" : "AGUARDANDO INSTRUÇÃO";
    elements.outputMeta.textContent = "A saída tabular ou a mensagem de execução aparecerá neste painel.";
    elements.output.replaceChildren();
    const empty = document.createElement("p");
    empty.className = "cio-empty";
    empty.textContent = "Nenhuma instrução executada nesta sessão.";
    elements.output.append(empty);
    if (resetStatus) {
      if (progression.getState(missionId) === "complete") setEvaluation("complete", "Etapa registrada nesta sessão. Você pode executá-la novamente.");
      else setEvaluation("idle", "Execute a instrução para verificar o resultado da ordem.");
    }
    renderTables();
    renderCompletion();
  }

  function renderResult(result) {
    elements.output.replaceChildren();
    if (!Array.isArray(result)) {
      const message = document.createElement("p");
      message.className = "cio-empty";
      message.textContent = result === 1 || result === 0 ? `Operação concluída. Retorno do banco: ${result}.` : "Operação concluída sem conjunto tabular.";
      elements.output.append(message);
      return;
    }
    const rows = result.slice(0, database.getTableLimit());
    if (!rows.length) {
      const empty = document.createElement("p");
      empty.className = "cio-empty";
      empty.textContent = "A consulta não retornou registros.";
      elements.output.append(empty);
      return;
    }
    const objectRows = rows.every(row => row && typeof row === "object" && !Array.isArray(row));
    const columns = objectRows ? [...new Set(rows.flatMap(row => Object.keys(row)))].slice(0, 30) : ["resultado"];
    const table = document.createElement("table");
    table.className = "cio-result-table";
    const head = document.createElement("thead");
    const headerRow = document.createElement("tr");
    columns.forEach(column => {
      const cell = document.createElement("th");
      cell.scope = "col";
      cell.textContent = column;
      headerRow.append(cell);
    });
    head.append(headerRow);
    const body = document.createElement("tbody");
    rows.forEach(row => {
      const tr = document.createElement("tr");
      columns.forEach(column => {
        const td = document.createElement("td");
        const value = objectRows ? row[column] : row;
        td.textContent = value == null ? "NULL" : typeof value === "object" ? JSON.stringify(value) : String(value);
        tr.append(td);
      });
      body.append(tr);
    });
    table.append(head, body);
    elements.output.append(table);
  }

  function execute() {
    const sequence = ++executionSequence;
    const validated = evaluator.validate(elements.query.value, activeMission);
    if (!validated.allowed) {
      elements.runStatus.textContent = "COMANDO RECUSADO";
      elements.outputMeta.textContent = validated.message;
      elements.output.replaceChildren();
      const message = document.createElement("p");
      message.className = "cio-empty";
      message.textContent = validated.message;
      elements.output.append(message);
      setEvaluation(validated.status, validated.message);
      return;
    }

    const db = database.getDatabase(activeMission);
    const before = database.getCurrentSnapshot(activeMission);
    try {
      elements.run.disabled = true;
      elements.runStatus.textContent = "EXECUTANDO";
      database.inspectIntegrity(activeMission, before);
      const result = db.exec(validated.sql);
      const after = database.getCurrentSnapshot(activeMission);
      if (validated.kind === "SELECT") database.inspectIntegrity(activeMission, after);
      else database.recordMutation(activeMission, validated, before, after);
      const integrityViolation = database.inspectIntegrity(activeMission, after);
      const assessment = evaluator.evaluate(activeMission, validated, result, {
        initial: database.getInitialSnapshot(activeMission), before, after, integrityViolation,
        mutationHistory: database.getMutationHistory(activeMission)
      });
      if (sequence !== executionSequence) return;
      elements.runStatus.textContent = `${validated.kind} · CONCLUÍDO`;
      elements.outputMeta.textContent = Array.isArray(result) ? `${result.length} registro(s) retornado(s).` : "Instrução aceita pelo banco de treinamento.";
      renderResult(result);
      setEvaluation(assessment.status, assessment.message);
      if (assessment.status === "complete") {
        progression.recordAssessment(activeMission, assessment.status);
        renderProgressViews();
      }
      renderCompletion();
      renderTables();
    } catch (error) {
      if (validated.allowed && validated.kind !== "SELECT") {
        try {
          const after = database.getCurrentSnapshot(activeMission);
          database.recordMutation(activeMission, validated, before, after, true);
        } catch (_) { /* Preserve the original SQL execution error for the operator. */ }
      }
      if (sequence !== executionSequence) return;
      elements.runStatus.textContent = "FALHA NA EXECUÇÃO";
      elements.outputMeta.textContent = "O AlaSQL recusou a instrução durante a execução.";
      elements.output.replaceChildren();
      const message = document.createElement("p");
      message.className = "cio-empty";
      message.textContent = error?.message || "Erro de execução SQL.";
      elements.output.append(message);
      setEvaluation("error", message.textContent);
    } finally {
      elements.run.disabled = false;
    }
  }

  function reset() {
    database.resetMission(activeMission);
    progression.resetFrom(activeMission);
    hints.reset(activeMission);
    executionSequence += 1;
    setMission(activeMission);
    renderProgressViews();
    elements.runStatus.textContent = "ORDEM REINICIADA";
    elements.outputMeta.textContent = `Dados e progresso desta ordem e das etapas posteriores foram reiniciados.`;
  }

  elements.run.addEventListener("click", execute);
  elements.reset.addEventListener("click", reset);
  elements.hint.addEventListener("click", requestHint);
  elements.back.addEventListener("click", goBack);
  elements.referenceOpen.addEventListener("click", openReference);
  elements.completionMissions.addEventListener("click", () => selectLevel(evaluator.missions[activeMission].level));
  elements.completionCentral.addEventListener("click", () => showView("central"));
  elements.nextMission.addEventListener("click", () => {
    const index = progression.orderedIds.indexOf(activeMission);
    const nextId = progression.orderedIds[index + 1];
    if (nextId && progression.canAccess(nextId)) startMission(nextId);
  });
  elements.query.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      execute();
    }
  });

  renderProgressViews();
  showView("central");
  startCentralEntrance();
  window.CIOPrototype = Object.freeze({ currentMissionId, execute, reset, requestHint, getProgress: progression.snapshot });
})();
