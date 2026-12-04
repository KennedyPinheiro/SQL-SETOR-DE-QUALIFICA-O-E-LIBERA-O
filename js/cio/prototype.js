/* Controlador exclusivo da página cio-prototype.html. */
(() => {
  const database = window.CIOPrototypeDatabase;
  const evaluator = window.CIOPrototypeEvaluator;
  const progression = window.CIOTrainingProgression;
  const hints = window.CIOTrainingHints;
  const elements = {
    missionTabs: document.getElementById("cio-mission-tabs"),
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
    evaluationMessage: document.getElementById("cio-evaluation-message")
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
  let executionSequence = 0;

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

  function renderMissionNav() {
    elements.missionTabs.replaceChildren();
    let lastLevel = null;
    progression.orderedIds.forEach(missionId => {
      const mission = evaluator.missions[missionId];
      const state = progression.getState(missionId);
      if (mission.level !== lastLevel) {
        const heading = document.createElement("small");
        heading.className = "cio-mission-level-label";
        heading.textContent = mission.levelTitle;
        elements.missionTabs.append(heading);
        lastLevel = mission.level;
      }
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.mission = missionId;
      button.className = `cio-mission-tab${missionId === activeMission ? " is-active" : ""}${state === "complete" ? " is-complete" : ""}${state === "locked" ? " is-locked" : ""}`;
      button.setAttribute("aria-pressed", String(missionId === activeMission));
      button.disabled = state === "locked";
      button.textContent = `${mission.navLabel}${state === "complete" ? "  ✓" : state === "locked" ? "  · BLOQUEADA" : ""}`;
      button.addEventListener("click", () => setMission(missionId));
      button.addEventListener("keydown", event => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const available = progression.orderedIds.filter(id => progression.canAccess(id));
        const currentIndex = available.indexOf(missionId);
        const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? available.length - 1
          : (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + available.length) % available.length;
        const nextId = available[nextIndex];
        setMission(nextId);
        elements.missionTabs.querySelector(`[data-mission="${nextId}"]`)?.focus();
      });
      elements.missionTabs.append(button);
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
    renderMissionNav();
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
        renderMissionNav();
      }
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
    elements.runStatus.textContent = "ORDEM REINICIADA";
    elements.outputMeta.textContent = `Dados e progresso desta ordem e das etapas posteriores foram reiniciados.`;
  }

  elements.run.addEventListener("click", execute);
  elements.reset.addEventListener("click", reset);
  elements.hint.addEventListener("click", requestHint);
  elements.query.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      execute();
    }
  });

  setMission(activeMission);
  window.CIOPrototype = Object.freeze({ currentMissionId, execute, reset, requestHint, getProgress: progression.snapshot });
})();
