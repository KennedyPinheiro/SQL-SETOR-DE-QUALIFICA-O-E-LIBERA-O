/* Controlador exclusivo da página cio-prototype.html. */
(() => {
  const database = window.CIOPrototypeDatabase;
  const evaluator = window.CIOPrototypeEvaluator;
  const elements = {
    missionButtons: [...document.querySelectorAll("[data-mission]")],
    missionCode: document.getElementById("cio-mission-code"),
    missionTitle: document.getElementById("cio-mission-title"),
    missionDescription: document.getElementById("cio-mission-description"),
    missionObjective: document.getElementById("cio-mission-objective"),
    tables: document.getElementById("cio-tables"),
    query: document.getElementById("cio-query"),
    run: document.getElementById("cio-run"),
    reset: document.getElementById("cio-reset"),
    runStatus: document.getElementById("cio-run-status"),
    outputMeta: document.getElementById("cio-output-meta"),
    output: document.getElementById("cio-output"),
    evaluation: document.getElementById("cio-evaluation"),
    evaluationTitle: document.getElementById("cio-evaluation-title"),
    evaluationMessage: document.getElementById("cio-evaluation-message")
  };

  const templates = Object.freeze({
    consulta: "SELECT matricula, nome, setor\nFROM pessoal\nWHERE setor = 'Logística' AND situacao = 'Ativo';",
    alteracao: "UPDATE acessos\nSET decisao = 'Negado'\nWHERE id_registro = 'AC-004';"
  });
  const labels = Object.freeze({
    complete: ["MISSÃO CONCLUÍDA", "✓"],
    incorrect: ["RESULTADO INCORRETO", "×"],
    not_reached: ["OBJETIVO NÃO ATINGIDO", "·"],
    error: ["ERRO DE EXECUÇÃO", "!"],
    blocked: ["COMANDO BLOQUEADO", "!"]
  });
  let activeMission = "consulta";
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
      description.textContent = table.description;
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

  function setMission(missionId, resetStatus = true) {
    if (!evaluator.missions[missionId]) return;
    activeMission = missionId;
    const mission = evaluator.missions[missionId];
    elements.missionCode.textContent = missionId === "consulta" ? "CIO-A" : "CIO-B";
    elements.missionTitle.textContent = mission.title.split("·").slice(1).join("·").trim();
    elements.missionDescription.textContent = mission.description;
    elements.missionObjective.textContent = missionId === "consulta"
      ? "Entregar matrícula, nome e setor do efetivo ativo da Logística."
      : "AC-004 deve ficar como Negado; os outros campos e registros devem permanecer iguais.";
    elements.query.value = templates[missionId];
    elements.missionButtons.forEach(button => {
      const selected = button.dataset.mission === missionId;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-selected", String(selected));
    });
    elements.runStatus.textContent = "AGUARDANDO INSTRUÇÃO";
    elements.outputMeta.textContent = "A saída tabular ou a mensagem de execução aparecerá neste painel.";
    elements.output.replaceChildren();
    const empty = document.createElement("p");
    empty.className = "cio-empty";
    empty.textContent = "Nenhuma instrução executada nesta sessão.";
    elements.output.append(empty);
    if (resetStatus) setEvaluation("idle", "Execute uma consulta para verificar o resultado da missão.");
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
    const before = Object.fromEntries(Object.keys(database.schemas).map(name => [name, database.getSnapshot(activeMission, name)]));
    try {
      let sql = elements.query.value.trim().replace(/;+\s*$/, "");
      if (validated.kind === "SELECT" && validated.implicitLimit) sql += ` LIMIT ${database.getTableLimit()}`;
      elements.run.disabled = true;
      elements.runStatus.textContent = "EXECUTANDO";
      const result = db.exec(sql);
      const after = Object.fromEntries(Object.keys(database.schemas).map(name => [name, database.getSnapshot(activeMission, name)]));
      const assessment = evaluator.evaluate(activeMission, validated, result, before, after);
      if (sequence !== executionSequence) return;
      elements.runStatus.textContent = `${validated.kind} · CONCLUÍDO`;
      elements.outputMeta.textContent = Array.isArray(result) ? `${result.length} registro(s) retornado(s).` : "Instrução aceita pelo banco de treinamento.";
      renderResult(result);
      setEvaluation(assessment.status, assessment.message);
      renderTables();
    } catch (error) {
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
    database.resetAll();
    executionSequence += 1;
    setMission(activeMission);
    elements.runStatus.textContent = "AMBIENTE REINICIALIZADO";
    elements.outputMeta.textContent = "As bases locais das duas missões foram restauradas.";
  }

  elements.missionButtons.forEach(button => button.addEventListener("click", () => setMission(button.dataset.mission)));
  elements.run.addEventListener("click", execute);
  elements.reset.addEventListener("click", reset);
  elements.query.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      execute();
    }
  });

  setMission(activeMission);
  window.CIOPrototype = Object.freeze({ currentMissionId, execute, reset });
})();
