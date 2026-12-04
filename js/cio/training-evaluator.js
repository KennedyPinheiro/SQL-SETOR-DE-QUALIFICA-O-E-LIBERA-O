/* Validação estrutural e avaliação; definições de missão vivem em training-missions.js. */
(() => {
  const missions = window.CIOTrainingMissions;
  const allowedOperators = new Set(["=", "!=", "<>", ">", ">=", "<", "<=", "AND", "OR", "NOT", "IN", "NOT IN", "LIKE", "NOT LIKE", "IS", "IS NOT", "+", "-", "*", "/", "%"]);
  const allowedAstKeys = new Set([
    "columns", "distinct", "from", "where", "order", "limit", "offset", "group", "having", "joins",
    "table", "as", "tableid", "joinmode", "on", "expression", "columnid", "over", "aggregatorid",
    "left", "op", "right", "value", "direction", "into", "values", "databaseid", "column"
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

  function isExpectedMutation(statement, mission) {
    const allowed = mission.allowedMutations || [];
    if (allowed.length !== 1 || !statement || !statement.table || !Array.isArray(statement.columns)) return false;
    const rule = allowed[0];
    if (String(statement.table.tableid || "").toLowerCase() !== rule.table || statement.columns.length !== 1) return false;
    const assignment = statement.columns[0];
    if (String(assignment.column?.columnid || "").toLowerCase() !== Object.keys(rule.assignments)[0]) return false;
    const expectedValue = rule.assignments[Object.keys(rule.assignments)[0]].value;
    if (literalValue(assignment.expression) !== expectedValue) return false;
    const where = statement.where?.expression || statement.where;
    const leftMatches = where?.left?.columnid?.toLowerCase() === rule.where.column;
    const rightMatches = where?.right?.columnid?.toLowerCase() === rule.where.column;
    const leftLiteral = literalValue(where?.left);
    const rightLiteral = literalValue(where?.right);
    return String(where?.op).toUpperCase() === rule.where.operator
      && ((leftMatches && rightLiteral === rule.where.value) || (rightMatches && leftLiteral === rule.where.value));
  }

  function validateStatement(statement, missionId) {
    const schema = schemaFor(missionId);
    const mission = missions[missionId];
    inspectTree(statement);
    const isSelect = Array.isArray(statement.columns) && Array.isArray(statement.from);
    const isUpdate = statement.table && Array.isArray(statement.columns) && statement.columns.every(item => item.column && item.expression);
    const isDelete = statement.table && Object.hasOwn(statement, "where") && !statement.columns;
    const isInsert = statement.into && Array.isArray(statement.values);

    if (isSelect) {
      const rootAllowed = new Set(["columns", "distinct", "from", "where", "order", "limit", "offset", "group", "having", "joins"]);
      if (Object.keys(statement).some(key => !rootAllowed.has(key))) throw new Error("Estrutura de consulta SELECT não permitida.");
      if (statement.from.length !== 1 || (statement.joins?.length || 0) > 2) throw new Error("Use uma tabela principal e no máximo duas junções.");
      const sources = statement.from.map(ref => tableReference(ref, schema));
      (statement.joins || []).forEach(join => {
        if (!["INNER", "LEFT"].includes(String(join.joinmode).toUpperCase())) throw new Error("Apenas INNER JOIN e LEFT JOIN são permitidos.");
        const source = tableReference(join.table, schema);
        source.alias = String(join.as || source.name).toLowerCase();
        sources.push(source);
        if (!join.on) throw new Error("Toda junção precisa declarar a condição ON.");
      });
      if (statement.limit && Number(statement.limit.value) > maxOutputRows) throw new Error(`LIMIT máximo: ${maxOutputRows} registros.`);
      const aliases = new Set(statement.columns.map(column => String(column.as || "").toLowerCase()).filter(Boolean));
      validateColumnReferences(statement, sources, schema, aliases);
      return { kind: "SELECT", statement, sources };
    }

    if (isUpdate) {
      if (Object.keys(statement).some(key => !["table", "columns", "where"].includes(key))) throw new Error("Estrutura UPDATE não permitida.");
      if (!statement.where) throw new Error("UPDATE precisa de WHERE neste ambiente.");
      const source = tableReference(statement.table, schema);
      statement.columns.forEach(item => {
        const column = String(item.column.columnid || "").toLowerCase();
        if (!schema[source.name].columns.includes(column)) throw new Error(`Coluna UPDATE não permitida: ${column}.`);
        validateColumnReferences(item.expression, [source], schema);
      });
      validateColumnReferences(statement.where, [source], schema);
      if (!isExpectedMutation(statement, mission)) throw new Error("Esta missão só autoriza a alteração especificada no objetivo.");
      return { kind: "UPDATE", statement, sources: [source] };
    }

    if (isDelete || isInsert) throw new Error("INSERT e DELETE não são autorizados pelas missões atuais.");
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

  function evaluate(missionId, validated, result) {
    const mission = missions[missionId];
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
