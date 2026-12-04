/* Validação estrutural e avaliação; definições de missão vivem em training-missions.js. */
(() => {
  const missions = window.CIOTrainingMissions;
  const allowedOperators = new Set(["=", "!=", "<>", ">", ">=", "<", "<=", "AND", "OR", "NOT", "IN", "NOT IN", "LIKE", "NOT LIKE", "IS", "IS NOT", "+", "-", "*", "/", "%"]);
  const allowedAstKeys = new Set([
    "columns", "distinct", "from", "where", "order", "limit", "offset", "group", "having", "joins",
    "table", "as", "tableid", "joinmode", "on", "expression", "columnid", "over", "aggregatorid",
    "left", "op", "right", "value", "direction", "into", "values", "select", "databaseid", "column"
  ]);
  const maxSqlLength = 1200;
  const maxOutputRows = 40;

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
      if (key === "op" && !allowedOperators.has(String(node[key]).toUpperCase())) throw new Error(`Operador não permitido: ${node[key]}.`);
      inspectTree(node[key], depth + 1);
    });
  }

  function schemaFor(missionId) {
    if (!missions[missionId]) throw new Error("Missão de treinamento inválida.");
    return missions[missionId].schema;
  }

  function tableReference(ref, schema) {
    const tableName = String(ref?.tableid || "").toLowerCase();
    if (!Object.hasOwn(schema, tableName) || ref?.databaseid) throw new Error("A consulta referencia uma tabela fora do banco de treinamento.");
    return { name: tableName, alias: String(ref.as || tableName).toLowerCase() };
  }

  function validateColumnReferences(node, sources, schema, aliases = new Set()) {
    if (Array.isArray(node)) return node.forEach(item => validateColumnReferences(item, sources, schema, aliases));
    if (!node || typeof node !== "object") return;
    if (Object.hasOwn(node, "columnid")) {
      const column = String(node.columnid).toLowerCase();
      if (column !== "*" && !aliases.has(column)) {
        const qualifier = node.tableid && String(node.tableid).toLowerCase();
        const candidates = qualifier ? sources.filter(source => source.alias === qualifier) : sources;
        if (!candidates.length || !candidates.some(source => schema[source.name].columns.includes(column))) {
          throw new Error(`Coluna não permitida ou inexistente: ${qualifier ? `${qualifier}.` : ""}${node.columnid}.`);
        }
      }
    }
    Object.values(node).forEach(value => validateColumnReferences(value, sources, schema, aliases));
  }

  function literalValue(node) {
    return node && typeof node === "object" && Object.keys(node).length === 1 && Object.hasOwn(node, "value") ? node.value : undefined;
  }

  function isLiteral(node) {
    return Boolean(node && typeof node === "object" && Object.keys(node).length === 1 && Object.hasOwn(node, "value"));
  }

  function mutationRule(mission, kind) {
    return (mission.allowedMutations || []).find(rule => rule.kind === kind);
  }

  function validateStatement(statement, missionId) {
    const schema = schemaFor(missionId);
    const mission = missions[missionId];
    inspectTree(statement);
    const isSelect = Array.isArray(statement.columns) && Array.isArray(statement.from);
    const isUpdate = statement.table && Array.isArray(statement.columns) && statement.columns.every(item => item.column && item.expression);
    const isDelete = statement.table && !statement.columns && Object.hasOwn(statement, "where");
    const isDeleteLike = statement.table && !statement.columns;
    const isInsert = statement.into && (Array.isArray(statement.values) || statement.select);

    function validateSelectStatement(select) {
      if (!Array.isArray(select.columns) || !Array.isArray(select.from)) throw new Error("A origem da operação precisa ser uma consulta SELECT válida.");
      const rootAllowed = new Set(["columns", "distinct", "from", "where", "order", "limit", "offset", "group", "having", "joins"]);
      if (Object.keys(select).some(key => !rootAllowed.has(key))) throw new Error("Estrutura de consulta SELECT não permitida.");
      if (select.from.length !== 1 || (select.joins?.length || 0) > 2) throw new Error("Use uma tabela principal e no máximo duas junções.");
      const sources = select.from.map(ref => tableReference(ref, schema));
      (select.joins || []).forEach(join => {
        if (!["INNER", "LEFT"].includes(String(join.joinmode).toUpperCase())) throw new Error("Apenas INNER JOIN e LEFT JOIN são permitidos.");
        const source = tableReference(join.table, schema);
        source.alias = String(join.as || source.name).toLowerCase();
        sources.push(source);
        if (!join.on) throw new Error("Toda junção precisa declarar a condição ON.");
      });
      if (select.limit && Number(select.limit.value) > maxOutputRows) throw new Error(`LIMIT máximo: ${maxOutputRows} registros.`);
      const aliases = new Set(select.columns.map(column => String(column.as || "").toLowerCase()).filter(Boolean));
      validateColumnReferences(select, sources, schema, aliases);
      return { kind: "SELECT", statement: select, sources };
    }

    if (isSelect) {
      return validateSelectStatement(statement);
    }

    if (isInsert) {
      const kind = statement.select ? "INSERT_SELECT" : "INSERT";
      const rule = mutationRule(mission, kind);
      if (!rule) throw new Error("INSERT não autorizado nesta missão.");
      if (Object.keys(statement).some(key => !["into", "columns", "values", "select"].includes(key))) throw new Error("Estrutura INSERT não permitida.");
      const target = tableReference(statement.into, schema);
      if (target.name !== rule.table) throw new Error("A missão não autoriza inserir nesta tabela.");
      if (!Array.isArray(statement.columns) || !statement.columns.length) throw new Error("Informe explicitamente as colunas de destino do INSERT.");
      const targetColumns = statement.columns.map(column => String(column.columnid || "").toLowerCase());
      if (new Set(targetColumns).size !== targetColumns.length || targetColumns.some(column => !schema[target.name].columns.includes(column))) {
        throw new Error("O INSERT contém uma coluna de destino inválida ou repetida.");
      }
      if (statement.values) {
        if (statement.values.length > maxOutputRows || statement.values.some(row => !Array.isArray(row) || row.length !== targetColumns.length || row.some(value => !isLiteral(value)))) {
          throw new Error("VALUES aceita até 40 linhas de valores literais compatíveis com as colunas declaradas.");
        }
        return { kind, statement, sources: [], target, targetColumns };
      }
      const source = validateSelectStatement(statement.select);
      if (source.statement.columns.length !== targetColumns.length) throw new Error("A quantidade de colunas do SELECT deve corresponder ao destino do INSERT.");
      return { kind, statement, sources: source.sources, target, targetColumns };
    }

    if (isUpdate) {
      if (Object.keys(statement).some(key => !["table", "columns", "where"].includes(key))) throw new Error("Estrutura UPDATE não permitida.");
      if (!statement.where) throw new Error("UPDATE precisa de WHERE neste ambiente.");
      const source = tableReference(statement.table, schema);
      const rule = mutationRule(mission, "UPDATE");
      if (!rule || source.name !== rule.table) throw new Error("UPDATE não autorizado nesta missão.");
      statement.columns.forEach(item => {
        const column = String(item.column.columnid || "").toLowerCase();
        if (!schema[source.name].columns.includes(column)) throw new Error(`Coluna UPDATE não permitida: ${column}.`);
        if (!isLiteral(item.expression)) throw new Error("Use valores literais simples nas atribuições UPDATE.");
      });
      validateColumnReferences(statement.where, [source], schema);
      return { kind: "UPDATE", statement, sources: [source] };
    }

    if (isDelete) {
      if (Object.keys(statement).some(key => !["table", "where"].includes(key))) throw new Error("Estrutura DELETE não permitida.");
      const rule = mutationRule(mission, "DELETE");
      const target = tableReference(statement.table, schema);
      if (!rule || target.name !== rule.table) throw new Error("DELETE não autorizado nesta missão.");
      validateColumnReferences(statement.where, [target], schema);
      return { kind: "DELETE", statement, sources: [target], target };
    }

    if (isDeleteLike) throw new Error("DELETE precisa de WHERE neste ambiente.");
    if (statement.into || isInsert) throw new Error("INSERT não autorizado nesta missão.");
    throw new Error("Comando não permitido. Use SELECT ou a alteração especificada pela missão.");
  }

  function validate(sql, missionId) {
    const normalized = String(sql || "").trim();
    if (!normalized) return fail("Digite uma instrução SQL.");
    if (normalized.length > maxSqlLength) return fail(`A instrução excede ${maxSqlLength} caracteres.`);
    try {
      let parsed;
      try {
        parsed = window.alasql.parse(normalized);
      } catch (error) {
        const detail = error.message ? ` (${error.message})` : "";
        return fail(`O terminal não conseguiu interpretar a instrução SQL${detail}.`, "syntax_error");
      }
      if (!Array.isArray(parsed.statements) || parsed.statements.length !== 1) return fail("Execute apenas uma instrução por vez.");
      const checked = validateStatement(parsed.statements[0], missionId);
      return { allowed: true, ...checked, missionId, sql: normalized };
    } catch (error) {
      return fail(error.message || "Não foi possível validar a instrução SQL.");
    }
  }

  function stableValue(value) {
    if (value === null) return ["null"];
    if (typeof value === "number") return ["number", value];
    if (typeof value === "string") return ["string", value];
    if (typeof value === "boolean") return ["boolean", value];
    return [typeof value, JSON.stringify(value)];
  }

  function rowKey(row, columns) {
    return JSON.stringify(columns.map(column => stableValue(row[column])));
  }

  function sameMultiset(actual, expected, columns) {
    const counts = rows => rows.reduce((map, row) => map.set(rowKey(row, columns), (map.get(rowKey(row, columns)) || 0) + 1), new Map());
    const left = counts(actual);
    const right = counts(expected);
    return left.size === right.size && [...left].every(([key, count]) => right.get(key) === count);
  }

  function hasMissionFilters(where, mission, sources) {
    const predicates = [];
    function collect(node) {
      if (!node || typeof node !== "object") return;
      if (node.op === "=") predicates.push(node);
      Object.values(node).forEach(collect);
    }
    collect(where?.expression || where);
    return mission.evaluation.requiredFilters.every(filter => predicates.some(node => {
      if (String(node.op || "").toUpperCase() !== "=") return false;
      const matches = (column, literal) => {
        if (column?.columnid?.toLowerCase() !== filter.column || literalValue(literal) !== filter.value) return false;
        const source = sources.find(item => item.name === mission.evaluation.sourceTable);
        if (!source) return false;
        if (column.tableid) return String(column.tableid).toLowerCase() === source.alias;
        return sources.filter(item => missions[mission.id].schema[item.name].columns.includes(filter.column)).length === 1;
      };
      return matches(node.left, node.right) || matches(node.right, node.left);
    }));
  }

  function unwrapGroup(node) {
    let current = node;
    while (current && typeof current === "object" && !current.op && Object.keys(current).length === 1
      && (Object.hasOwn(current, "left") || Object.hasOwn(current, "right"))) {
      current = current.left ?? current.right;
    }
    return current;
  }

  function containsOperator(node, operator) {
    const current = unwrapGroup(node);
    if (!current || typeof current !== "object") return false;
    if (String(current.op || "").toUpperCase() === operator) return true;
    return Object.values(current).some(value => containsOperator(value, operator));
  }

  function matchesPredicate(node, expected) {
    const current = unwrapGroup(node);
    if (String(current?.op || "").toUpperCase() !== "=") return false;
    const matches = (column, literal) => column?.columnid?.toLowerCase() === expected.column
      && literalValue(literal) === expected.value;
    return matches(current.left, current.right) || matches(current.right, current.left);
  }

  function matchesShape(node, shape) {
    const current = unwrapGroup(node);
    if (!current || typeof current !== "object") return false;
    if (shape.predicate) return matchesPredicate(current, shape.predicate);
    if (shape.aggregate === "COUNT(*)") return String(current.aggregatorid || "").toUpperCase() === "COUNT"
      && String(current.expression?.columnid || "") === "*";
    if (shape.anyValue) return literalValue(current) !== undefined;
    if (Object.hasOwn(shape, "value")) return literalValue(current) === shape.value;
    if (shape.column) return matchesColumn(current, shape.column);
    const operator = String(shape.operator || "").toUpperCase();
    if (String(current.op || "").toUpperCase() !== operator || !Array.isArray(shape.children) || shape.children.length !== 2) return false;
    return (matchesShape(current.left, shape.children[0]) && matchesShape(current.right, shape.children[1]))
      || (matchesShape(current.left, shape.children[1]) && matchesShape(current.right, shape.children[0]));
  }

  function containsShape(node, shape) {
    const current = unwrapGroup(node);
    if (!current || typeof current !== "object") return false;
    if (matchesShape(current, shape)) return true;
    return Object.values(current).some(value => containsShape(value, shape));
  }

  function matchesColumn(node, name) {
    const current = unwrapGroup(node);
    return String(current?.columnid || "").toLowerCase() === name;
  }

  function hasCountStar(columns) {
    return columns.some(column => String(column?.aggregatorid || "").toUpperCase() === "COUNT"
      && String(column.expression?.columnid || "") === "*");
  }

  function sourceTableForColumn(node, sources, schema) {
    const column = String(node?.columnid || "").toLowerCase();
    if (!column) return null;
    if (node.tableid) return sources.find(source => source.alias === String(node.tableid).toLowerCase())?.name || null;
    const matches = sources.filter(source => schema[source.name].columns.includes(column));
    return matches.length === 1 ? matches[0].name : null;
  }

  function matchesJoin(join, required, sources, schema) {
    if (String(join.joinmode || "").toUpperCase() !== required.mode
      || String(join.table?.tableid || "").toLowerCase() !== required.table) return false;
    const on = unwrapGroup(join.on);
    if (String(on?.op || "").toUpperCase() !== "=") return false;
    const matches = (node, expected) => sourceTableForColumn(node, sources, schema) === expected.table
      && String(node?.columnid || "").toLowerCase() === expected.column;
    return (matches(on.left, required.left) && matches(on.right, required.right))
      || (matches(on.left, required.right) && matches(on.right, required.left));
  }

  function hasNullCheck(node, table, column, sources, schema) {
    if (Array.isArray(node)) return node.some(item => hasNullCheck(item, table, column, sources, schema));
    if (!node || typeof node !== "object") return false;
    const current = unwrapGroup(node);
    if (String(current?.op || "").toUpperCase() === "IS") {
      const check = candidate => sourceTableForColumn(candidate, sources, schema) === table
        && String(candidate?.columnid || "").toLowerCase() === column;
      if ((check(current.left) && current.right && Object.hasOwn(current.right, "value") && current.right.value === undefined)
        || (check(current.right) && current.left && Object.hasOwn(current.left, "value") && current.left.value === undefined)) return true;
    }
    return Object.values(current || {}).some(value => hasNullCheck(value, table, column, sources, schema));
  }

  function structureMatches(statement, structure) {
    if (!structure) return true;
    if (structure.orderBy && (!Array.isArray(statement.order) || statement.order.length !== structure.orderBy.length
      || !structure.orderBy.every((expected, index) => matchesColumn(statement.order[index]?.expression, expected.column)
        && String(statement.order[index]?.direction || "ASC").toUpperCase() === expected.direction))) return false;
    if (structure.limit !== undefined && Number(statement.limit?.value) !== structure.limit) return false;
    if (structure.distinct && statement.distinct !== true) return false;
    if (structure.from && (statement.from?.length !== 1 || String(statement.from[0]?.tableid || "").toLowerCase() !== structure.from)) return false;
    if (structure.groupBy && (!Array.isArray(statement.group) || statement.group.length !== structure.groupBy.length
      || !structure.groupBy.every((column, index) => matchesColumn(statement.group[index], column)))) return false;
    if (structure.countStar && !hasCountStar(statement.columns)) return false;
    if (structure.countColumn && !statement.columns.some(column => String(column?.aggregatorid || "").toUpperCase() === "COUNT"
      && String(column.expression?.columnid || "").toLowerCase() === structure.countColumn.column
      && sourceTableForColumn(column.expression, structure.sources, structure.schema) === structure.countColumn.table)) return false;
    if (structure.having && (!statement.having || statement.where
      || !matchesShape(statement.having, structure.having))) return false;
    if (structure.joinCount !== undefined && (statement.joins || []).length !== structure.joinCount) return false;
    if (structure.joins && !structure.joins.every(required => (statement.joins || []).some(join => matchesJoin(join, required, structure.sources, structure.schema)))) return false;
    if (structure.nullCheck && !hasNullCheck(statement.where, structure.nullCheck.table, structure.nullCheck.column, structure.sources, structure.schema)) return false;
    return true;
  }

  function matchesWhere(whereNode, expected, sources, schema) {
    let matched = false;
    function visit(node) {
      if (!node || typeof node !== "object" || matched) return;
      const current = unwrapGroup(node);
      if (String(current?.op || "").toUpperCase() === "=" && expected.value !== undefined) {
        const check = (column, literal) => String(column?.columnid || "").toLowerCase() === expected.column
          && literalValue(literal) === expected.value
          && (!expected.table || sourceTableForColumn(column, sources, schema) === expected.table);
        if (check(current.left, current.right) || check(current.right, current.left)) matched = true;
      }
      Object.values(current || {}).forEach(visit);
    }
    visit(whereNode?.expression || whereNode);
    return matched;
  }

  function expectedMutationState(mission, initial) {
    const state = structuredClone(initial);
    const change = mission.evaluation.change;
    if (change.kind === "insert") state[change.table].push(...structuredClone(change.rows));
    if (change.kind === "update") {
      const row = state[change.table].find(item => item[change.key.column] === change.key.value);
      if (row) Object.assign(row, change.values);
    }
    if (change.kind === "delete") state[change.table] = state[change.table].filter(item => item[change.key.column] !== change.key.value);
    return state;
  }

  function mutationStateMatches(mission, actual, expected) {
    return Object.keys(mission.schema).every(table => sameMultiset(actual?.[table] || [], expected?.[table] || [], mission.schema[table].columns));
  }

  function mutationStructureMatches(mission, validated) {
    const spec = mission.evaluation.mutation;
    const statement = validated.statement;
    if (validated.kind !== spec.kind) return false;
    const table = spec.kind === "INSERT" || spec.kind === "INSERT_SELECT"
      ? String(statement.into?.tableid || "").toLowerCase()
      : String(statement.table?.tableid || "").toLowerCase();
    if (table !== spec.table) return false;

    if (spec.kind === "INSERT") {
      const columns = statement.columns.map(column => String(column.columnid || "").toLowerCase());
      return JSON.stringify(columns) === JSON.stringify(spec.columns)
        && statement.values?.length === 1
        && JSON.stringify(statement.values[0].map(literalValue)) === JSON.stringify(spec.values);
    }
    if (spec.kind === "UPDATE") {
      if (statement.columns.length !== spec.columns.length) return false;
      const assignments = new Map(statement.columns.map(item => [String(item.column?.columnid || "").toLowerCase(), literalValue(item.expression)]));
      if (spec.columns.some(column => !assignments.has(column) || assignments.get(column) !== spec.values[column])) return false;
      return matchesWhere(statement.where, spec.where, validated.sources, mission.schema);
    }
    if (spec.kind === "DELETE") return matchesWhere(statement.where, spec.where, validated.sources, mission.schema);

    const targetColumns = statement.columns.map(column => String(column.columnid || "").toLowerCase());
    if (JSON.stringify(targetColumns) !== JSON.stringify(spec.columns)) return false;
    const select = statement.select;
    const sourceStructure = {
      ...spec.selectStructure,
      sources: validated.sources,
      schema: mission.schema
    };
    if (!structureMatches(select, sourceStructure)) return false;
    if (select.columns.length !== spec.selectColumns.length || !spec.selectColumns.every((expected, index) => {
      const column = select.columns[index];
      return String(column.columnid || "").toLowerCase() === expected.column
        && String(column.as || "").toLowerCase() === String(expected.alias || "").toLowerCase()
        && sourceTableForColumn(column, validated.sources, mission.schema) === expected.table;
    })) return false;
    return matchesWhere(select.where, spec.where, validated.sources, mission.schema);
  }

  function evaluateMutation(missionId, validated, context) {
    const mission = missions[missionId];
    const evaluation = mission.evaluation;
    const history = context.mutationHistory || [];
    if (!validated.kind || validated.kind === "SELECT") return { status: "not_reached", message: mission.feedback.notReached || "Esta ordem exige uma operação de escrita." };
    if (history.length !== 1 || history[0].kind !== validated.kind || history[0].sql !== validated.sql || context.integrityViolation) {
      return { status: "incorrect", message: mission.feedback.incorrect };
    }
    if (!mutationStructureMatches(mission, validated)) return { status: "logic_incorrect", message: mission.feedback.logicIncorrect };
    const expected = expectedMutationState(mission, context.initial || {});
    if (!mutationStateMatches(mission, context.before, context.initial || {})
      || !mutationStateMatches(mission, context.after, expected)) {
      return { status: "incorrect", message: mission.feedback.incorrect };
    }
    return { status: "complete", message: mission.feedback.complete };
  }

  function evaluate(missionId, validated, result, context = {}) {
    const mission = missions[missionId];
    if (mission.evaluation.type === "mutation") return evaluateMutation(missionId, validated, context);
    if (mission.evaluation.type !== "query-result" || validated.kind !== "SELECT") {
      return { status: "not_reached", message: mission.feedback.notReached || "Esta ordem exige uma consulta SELECT." };
    }
    if (!validated.sources.some(source => source.name === mission.evaluation.sourceTable)) return { status: "incorrect", message: mission.feedback.incorrect };
    if (mission.evaluation.requireWildcard && !(validated.statement.columns.length === 1 && validated.statement.columns[0].columnid === "*")) {
      return { status: "incomplete", message: mission.feedback.incomplete };
    }
    if (mission.evaluation.requiredFilters?.length && !hasMissionFilters(validated.statement.where, mission, validated.sources)) {
      return { status: "missing_filter", message: mission.feedback.missingFilter };
    }

    const logic = mission.evaluation.logic;
    const expression = validated.statement.where?.expression || validated.statement.where;
    if (logic && (logic.requireOperators?.some(operator => !containsOperator(expression, operator))
      || logic.forbidOperators?.some(operator => containsOperator(expression, operator))
      || (logic.requiredShape && !containsShape(expression, logic.requiredShape)))) {
      return { status: "logic_incorrect", message: mission.feedback.logicIncorrect };
    }

    const structure = mission.evaluation.structure && {
      ...mission.evaluation.structure,
      sources: validated.sources,
      schema: mission.schema
    };
    if (!structureMatches(validated.statement, structure)) {
      return { status: "logic_incorrect", message: mission.feedback.logicIncorrect };
    }

    const expectedColumns = mission.evaluation.expectedColumns;
    const actual = Array.isArray(result) ? result.filter(row => row && typeof row === "object" && !Array.isArray(row)) : [];
    const actualColumns = actual.length ? Object.keys(actual[0]) : [];
    const columnsMatch = JSON.stringify(actualColumns) === JSON.stringify(expectedColumns)
      && actual.every(row => JSON.stringify(Object.keys(row)) === JSON.stringify(expectedColumns));
    const rowsMatch = mission.evaluation.rowOrderMatters
      ? JSON.stringify(actual.map(row => expectedColumns.map(column => stableValue(row[column]))) )
        === JSON.stringify(mission.evaluation.expectedRows.map(row => expectedColumns.map(column => stableValue(row[column]))))
      : sameMultiset(actual, mission.evaluation.expectedRows, expectedColumns);
    if (columnsMatch && rowsMatch) return { status: "complete", message: mission.feedback.complete };
    if (actual.length < mission.evaluation.expectedRows.length || !columnsMatch) return { status: "incomplete", message: mission.feedback.incomplete };
    return { status: "incorrect", message: mission.feedback.incorrect };
  }

  window.CIOPrototypeEvaluator = Object.freeze({ missions, validate, evaluate });
})();
