/* Banco efêmero de cada missão do C.I.O., construído a partir da configuração declarativa. */
(() => {
  const missions = window.CIOTrainingMissions;
  const databases = new Map();
  const baselines = new Map();
  const integrityViolations = new Set();
  const tableLimit = 40;

  function missionConfig(missionId) {
    const mission = missions[missionId];
    if (!mission) throw new Error("Missão de treinamento inválida.");
    return mission;
  }

  function databaseFor(missionId) {
    const mission = missionConfig(missionId);
    if (!databases.has(mission.databaseName)) {
      databases.set(mission.databaseName, new window.alasql.Database(mission.databaseName));
    }
    return databases.get(mission.databaseName);
  }

  function databaseDefinition(missionId) {
    const mission = missionConfig(missionId);
    const related = Object.values(missions).filter(item => item.databaseName === mission.databaseName);
    return related.reduce((definition, item) => {
      Object.assign(definition.schema, item.schema);
      Object.assign(definition.seed, item.seed);
      return definition;
    }, { schema: {}, seed: {} });
  }

  function getSnapshot(missionId, tableName) {
    const mission = missionConfig(missionId);
    if (!Object.hasOwn(mission.schema, tableName)) throw new Error("Tabela de treinamento inválida.");
    return databaseFor(missionId).exec(`SELECT * FROM [${tableName}]`).map(row => ({ ...row }));
  }

  function takeSnapshot(missionId) {
    const mission = missionConfig(missionId);
    return Object.fromEntries(Object.keys(mission.schema).map(name => [name, getSnapshot(missionId, name)]));
  }

  function resetMission(missionId) {
    const mission = missionConfig(missionId);
    const definition = databaseDefinition(missionId);
    const database = databaseFor(missionId);
    Object.keys(database.tables || {}).forEach(tableName => {
      if (Object.hasOwn(definition.schema, tableName)) database.exec(`DROP TABLE IF EXISTS [${tableName}]`);
    });
    Object.entries(definition.schema).forEach(([tableName, schema]) => {
      const columns = schema.columns.map(column => `[${column}] STRING`).join(", ");
      database.exec(schema.createSql || `CREATE TABLE [${tableName}] (${columns})`);
      const placeholders = schema.columns.map(() => "?").join(", ");
      definition.seed[tableName].forEach(row => database.exec(`INSERT INTO [${tableName}] VALUES (${placeholders})`, [...row]));
    });
    Object.values(missions).filter(item => item.databaseName === mission.databaseName).forEach(item => {
      baselines.set(item.id, takeSnapshot(item.id));
      integrityViolations.delete(item.id);
    });
    return database;
  }

  function resetAll() {
    const databaseNames = [...new Set(Object.values(missions).map(mission => mission.databaseName))];
    databaseNames.forEach(databaseName => {
      const mission = Object.values(missions).find(item => item.databaseName === databaseName);
      resetMission(mission.id);
    });
  }

  function getTableMetadata(missionId) {
    const mission = missionConfig(missionId);
    const database = databaseFor(missionId);
    return Object.entries(mission.schema).map(([name, schema]) => ({
      name,
      columns: [...schema.columns],
      description: schema.description,
      primaryKey: schema.primaryKey || null,
      foreignKeys: (schema.foreignKeys || []).map(key => ({ ...key })),
      rows: database.tables[name]?.data?.length ?? 0,
      sample: getSnapshot(missionId, name).slice(0, 3)
    }));
  }

  function getInitialSnapshot(missionId) {
    if (!baselines.has(missionId)) resetMission(missionId);
    return structuredClone(baselines.get(missionId));
  }

  function getCurrentSnapshot(missionId) {
    return takeSnapshot(missionId);
  }

  function stateMatches(snapshot, expected, mission) {
    return Object.keys(mission.schema).every(tableName => {
      const columns = mission.schema[tableName].columns;
      const encode = row => JSON.stringify(columns.map(column => [typeof row[column], row[column]]));
      const counts = rows => rows.reduce((map, row) => map.set(encode(row), (map.get(encode(row)) || 0) + 1), new Map());
      const left = counts(snapshot[tableName] || []);
      const right = counts(expected[tableName] || []);
      return left.size === right.size && [...left].every(([key, count]) => right.get(key) === count);
    });
  }

  function inspectIntegrity(missionId, snapshot) {
    const mission = missionConfig(missionId);
    const baseline = getInitialSnapshot(missionId);
    let permittedState = baseline;
    if (mission.evaluation.type === "state-change") {
      permittedState = structuredClone(baseline);
      const criteria = mission.evaluation;
      const target = permittedState[criteria.targetTable].find(row => row[criteria.targetKey.column] === criteria.targetKey.value);
      if (target) target[criteria.targetColumn] = criteria.to;
    }
    if (!stateMatches(snapshot, baseline, mission) && !stateMatches(snapshot, permittedState, mission)) integrityViolations.add(missionId);
    return integrityViolations.has(missionId);
  }

  function getTableLimit() {
    return tableLimit;
  }

  resetAll();

  window.CIOPrototypeDatabase = Object.freeze({
    missions,
    getDatabase: databaseFor,
    getSnapshot,
    getInitialSnapshot,
    getCurrentSnapshot,
    inspectIntegrity,
    getTableLimit,
    getTableMetadata,
    resetAll,
    resetMission
  });
})();
