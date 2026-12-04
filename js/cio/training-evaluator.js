/* Avaliação das missões técnicas do C.I.O., sem acoplamento à interface. */
(() => {
  const missions = Object.freeze({
    consulta: Object.freeze({
      id: "consulta",
      title: "MISSÃO A · VERIFICAÇÃO DE EFETIVO",
      description: "Localize a matrícula, o nome e o setor de militares ativos da Logística. A consulta deve usar pessoal e filtrar os dois critérios; a ordem dos resultados não faz parte do objetivo.",
      expected: Object.freeze([
        Object.freeze({ matricula: "M-101", nome: "Helena Duarte", setor: "Logística" })
      ])
    }),
    alteracao: Object.freeze({
      id: "alteracao",
      title: "MISSÃO B · REGULARIZAÇÃO DE REGISTRO",
      description: "No registro AC-004, altere a decisão de Pendente para Negado. Preserve todos os demais campos e registros.",
      target: "AC-004",
      expectedDecision: "Negado"
    })
  });

  const allowedTables = Object.freeze({
    pessoal: new Set(["matricula", "nome", "setor", "situacao", "alojamento"]),
    autorizacoes: new Set(["id_autorizacao", "matricula", "setor_autorizado", "validade", "situacao"]),
    acessos: new Set(["id_registro", "matricula", "portao", "decisao", "data"])
  });
  const allowedOperators = new Set(["=", "!=", "<>", ">", ">=", "<", "<=", "AND", "OR", "NOT", "IN", "NOT IN", "LIKE", "NOT LIKE", "IS", "IS NOT", "+", "-", "*", "/", "%"]);
  const allowedAstKeys = new Set([
    "columns", "distinct", "from", "where", "order", "limit", "offset", "group", "having", "joins",
    "table", "as", "tableid", "joinmode", "on", "expression", "columnid", "tableid", "aggregatorid", "over",
    "left", "op", "right", "value", "direction", "into", "values", "databaseid", "columns", "column"
  ]);
  const maxSqlLength = 1200;
  const maxOutputRows = 40;
  const maxTableRows = 40;

  function fail(message, status = "blocked") {
    return { allowed: false, status, message };
  }

  function inspectTree(node, depth = 0) {
    if (depth > 30) throw new Error("A consulta excede a profundidade permitida.");
    if (Array.isArray(node)) {
      if (node.length > 200) throw new Error("A consulta excede o limite de elementos.");
      node.forEach(item => inspectTree(item, depth + 1));
      return;
    }
    if (!node || typeof node !== "object") return;
    Object.keys(node).forEach(key => {
      if (!allowedAstKeys.has(key)) throw new Error(`Estrutura SQL não permitida pelo protótipo: ${key}.`);
      if (key === "databaseid") throw new Error("Acesso a bancos externos está bloqueado.");
      if (key === "over" && node[key] !== undefined) throw new Error("Funções de janela não são permitidas neste protótipo.");
      if (key === "op" && !allowedOperators.has(String(node[key]).toUpperCase())) {
        throw new Error(`Operador não permitido: ${node[key]}.`);
      }
      inspectTree(node[key], depth + 1);
    });
  }

  function tableReference(ref) {
    const tableName = String(ref?.tableid || "").toLowerCase();
    if (!Object.hasOwn(allowedTables, tableName) || ref?.databaseid) throw new Error("A consulta referencia uma tabela fora do banco de treinamento.");
    return { name: tableName, alias: String(ref.as || tableName).toLowerCase() };
  }

  function validateColumnReferences(node, sources, aliases = new Set()) {
    if (Array.isArray(node)) {
      node.forEach(item => validateColumnReferences(item, sources, aliases));
      return;
    }
    if (!node || typeof node !== "object") return;
    if (Object.hasOwn(node, "columnid")) {
      const column = String(node.columnid).toLowerCase();
      if (column === "*" || aliases.has(column)) return;
      const tableAlias = node.tableid && String(node.tableid).toLowerCase();
      const candidates = tableAlias ? sources.filter(source => source.alias === tableAlias) : sources;
      if (!candidates.length || !candidates.some(source => allowedTables[source.name].has(column))) {
        throw new Error(`Coluna não permitida ou inexistente: ${node.tableid ? `${node.tableid}.` : ""}${node.columnid}.`);
      }
    }
    Object.values(node).forEach(value => validateColumnReferences(value, sources, aliases));
  }

  function validateStatement(statement, missionId) {
    inspectTree(statement);
    const isSelect = Array.isArray(statement.columns) && Array.isArray(statement.from);
    const isUpdate = statement.table && Array.isArray(statement.columns) && statement.columns.every(item => item.column && item.expression);
    const isDelete = statement.table && Object.hasOwn(statement, "where") && !statement.columns;
    const isInsert = statement.into && Array.isArray(statement.values);

    if (isSelect) {
      const rootAllowed = new Set(["columns", "distinct", "from", "where", "order", "limit", "offset", "group", "having", "joins"]);
      if (Object.keys(statement).some(key => !rootAllowed.has(key))) throw new Error("Estrutura de consulta SELECT não permitida.");
      if (statement.from.length !== 1 || (statement.joins?.length || 0) > 2) throw new Error("Use uma tabela principal e no máximo duas junções.");
      const sources = statement.from.map(tableReference);
      (statement.joins || []).forEach(join => {
        if (!["INNER", "LEFT"].includes(String(join.joinmode).toUpperCase())) throw new Error("Apenas INNER JOIN e LEFT JOIN são permitidos.");
        const joinedSource = tableReference(join.table);
        joinedSource.alias = String(join.as || joinedSource.name).toLowerCase();
        sources.push(joinedSource);
        if (!join.on) throw new Error("Toda junção precisa declarar a condição ON.");
      });
      if (statement.limit && Number(statement.limit.value) > maxOutputRows) throw new Error(`LIMIT máximo: ${maxOutputRows} registros.`);
      const implicitLimit = !statement.limit;
      if (implicitLimit) statement.limit = { value: maxOutputRows };
      const aliases = new Set(statement.columns.map(column => String(column.as || "").toLowerCase()).filter(Boolean));
      validateColumnReferences(statement, sources, aliases);
      return { kind: "SELECT", statement, sources, implicitLimit };
    }

    if (isUpdate) {
      if (Object.keys(statement).some(key => !["table", "columns", "where"].includes(key))) throw new Error("Estrutura UPDATE não permitida.");
      if (!statement.where) throw new Error("UPDATE precisa de WHERE neste ambiente.");
      const source = tableReference(statement.table);
      statement.columns.forEach(item => {
        const column = String(item.column.columnid || "").toLowerCase();
        if (!allowedTables[source.name].has(column)) throw new Error(`Coluna UPDATE não permitida: ${column}.`);
        validateColumnReferences(item.expression, [source]);
      });
      validateColumnReferences(statement.where, [source]);
      return { kind: "UPDATE", statement, sources: [source] };
    }

    if (isDelete) {
      if (Object.keys(statement).some(key => !["table", "where"].includes(key))) throw new Error("Estrutura DELETE não permitida.");
      if (!statement.where) throw new Error("DELETE precisa de WHERE neste ambiente.");
      const source = tableReference(statement.table);
      validateColumnReferences(statement.where, [source]);
      return { kind: "DELETE", statement, sources: [source] };
    }

    if (isInsert) {
      if (Object.keys(statement).some(key => !["into", "columns", "values"].includes(key))) throw new Error("Estrutura INSERT não permitida.");
      const source = tableReference(statement.into);
      if (!Array.isArray(statement.columns) || !statement.columns.length || !statement.values.length || statement.values.length > maxTableRows) {
        throw new Error(`INSERT precisa indicar colunas e pode incluir no máximo ${maxTableRows} linhas.`);
      }
      if (statement.values.some(row => row.some(value => !value || typeof value !== "object" || !Object.hasOwn(value, "value") || Object.keys(value).length !== 1))) {
        throw new Error("INSERT aceita somente valores literais neste protótipo.");
      }
      const seen = new Set();
      statement.columns.forEach(column => {
        const name = String(column.columnid || "").toLowerCase();
        if (!allowedTables[source.name].has(name) || seen.has(name)) throw new Error(`Coluna INSERT não permitida: ${name}.`);
        seen.add(name);
      });
      if (statement.values.some(row => !Array.isArray(row) || row.length !== statement.columns.length)) throw new Error("Cada linha INSERT deve corresponder às colunas informadas.");
      if (statement.values.length + window.CIOPrototypeDatabase.getSnapshot(missionId, source.name).length > maxTableRows) {
        throw new Error(`A tabela não pode ultrapassar ${maxTableRows} registros.`);
      }
      return { kind: "INSERT", statement, sources: [source] };
    }

    throw new Error("Comando não permitido. Use SELECT, INSERT, UPDATE ou DELETE.");
  }

  function validate(sql, missionId) {
    const normalized = String(sql || "").trim();
    if (!normalized) return fail("Digite uma instrução SQL.");
    if (normalized.length > maxSqlLength) return fail(`A instrução excede ${maxSqlLength} caracteres.`);
    try {
      const parsed = window.alasql.parse(normalized);
      if (!Array.isArray(parsed.statements) || parsed.statements.length !== 1) return fail("Execute apenas uma instrução por vez.");
      const checked = validateStatement(parsed.statements[0], missionId);
      checked.missionId = missionId;
      return { allowed: true, ...checked };
    } catch (error) {
      return fail(error.message || "Não foi possível validar a instrução SQL.");
    }
  }

  function canonicalRows(rows, columns) {
    return rows.map(row => columns.map(column => String(row[column] ?? "").trim().toLocaleLowerCase("pt-BR")).join("\u001f")).sort();
  }

  function hasMissionFilters(where) {
    const root = where?.expression || where;
    const conjuncts = [];
    function flatten(node) {
      if (String(node?.op || "").toUpperCase() === "AND") {
        flatten(node.left);
        flatten(node.right);
      } else if (node) conjuncts.push(node);
    }
    flatten(root);
    const hasEquality = (columnName, value) => conjuncts.some(node => {
      if (String(node.op || "").toUpperCase() !== "=") return false;
      const matches = (column, literal) => column?.columnid?.toLowerCase() === columnName
        && String(literal?.value ?? "").toLocaleLowerCase("pt-BR") === value.toLocaleLowerCase("pt-BR");
      return matches(node.left, node.right) || matches(node.right, node.left);
    });
    return hasEquality("setor", "Logística") && hasEquality("situacao", "Ativo");
  }

  function evaluate(missionId, validated, result, before, after) {
    if (missionId === "consulta") {
      if (validated.kind !== "SELECT") return { status: "not_reached", message: "Consulta válida, mas a missão exige uma busca SELECT." };
      if (!hasMissionFilters(validated.statement.where)) return { status: "incorrect", message: "A consulta precisa filtrar por setor Logística e situação Ativo usando WHERE." };
      const expected = missions.consulta.expected;
      const columns = ["matricula", "nome", "setor"];
      const hasRequiredColumns = expected.every(row => columns.every(column => Object.hasOwn(row, column)));
      const actual = (Array.isArray(result) ? result : []).filter(row => row && typeof row === "object");
      const exactColumns = actual.every(row => columns.every(column => Object.hasOwn(row, column)));
      const exactRows = canonicalRows(actual, columns).join("\n") === canonicalRows(expected, columns).join("\n");
      if (hasRequiredColumns && exactColumns && exactRows) return { status: "complete", message: "Missão concluída. Os registros e campos solicitados foram localizados." };
      return { status: "incorrect", message: "Resultado incorreto. Confira os filtros e inclua matrícula, nome e setor." };
    }

    if (missionId === "alteracao") {
      if (validated.kind !== "UPDATE") return { status: "not_reached", message: "Comando válido, mas o objetivo exige UPDATE." };
      const expected = [
        { id_registro: "AC-001", matricula: "M-101", portao: "Norte", decisao: "Autorizado", data: "2026-11-20" },
        { id_registro: "AC-002", matricula: "M-102", portao: "Norte", decisao: "Pendente", data: "2026-11-20" },
        { id_registro: "AC-003", matricula: "M-103", portao: "Norte", decisao: "Encaminhado", data: "2026-11-21" },
        { id_registro: "AC-004", matricula: "M-104", portao: "Norte", decisao: "Negado", data: "2026-11-21" },
        { id_registro: "AC-005", matricula: "M-105", portao: "Leste", decisao: "Autorizado", data: "2026-11-22" }
      ];
      const sameState = JSON.stringify(after.acessos) === JSON.stringify(expected);
      if (sameState) return { status: "complete", message: "Missão concluída. O registro indicado foi atualizado e os demais permaneceram intactos." };
      const target = after.acessos.find(row => row.id_registro === missions.alteracao.target);
      if (target?.decisao === missions.alteracao.expectedDecision) return { status: "incorrect", message: "O registro-alvo foi alterado, mas outros dados também foram modificados." };
      return { status: "incorrect", message: "Estado incorreto. Confira o identificador do registro e preserve as demais linhas." };
    }
    return { status: "not_reached", message: "Selecione uma missão válida." };
  }

  window.CIOPrototypeEvaluator = Object.freeze({ missions, validate, evaluate });
})();
