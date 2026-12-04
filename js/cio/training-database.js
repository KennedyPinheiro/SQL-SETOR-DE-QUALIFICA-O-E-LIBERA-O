/* Banco e dados efêmeros do protótipo C.I.O.; não usa o banco global do jogo/L.A.D. */
(() => {
  const schemas = Object.freeze({
    pessoal: Object.freeze({
      columns: Object.freeze(["matricula", "nome", "setor", "situacao", "alojamento"]),
      description: "Efetivo cadastrado no SIGA"
    }),
    autorizacoes: Object.freeze({
      columns: Object.freeze(["id_autorizacao", "matricula", "setor_autorizado", "validade", "situacao"]),
      description: "Permissões de acesso vigentes"
    }),
    acessos: Object.freeze({
      columns: Object.freeze(["id_registro", "matricula", "portao", "decisao", "data"]),
      description: "Registros recentes do Portão Norte"
    })
  });

  const seeds = Object.freeze({
    pessoal: Object.freeze([
      Object.freeze(["M-101", "Helena Duarte", "Logística", "Ativo", "201"]),
      Object.freeze(["M-102", "Caio Mendes", "Manutenção", "Ativo", "302"]),
      Object.freeze(["M-103", "Joana Reis", "Suprimentos", "Ativo", "203"]),
      Object.freeze(["M-104", "Diego Costa", "Logística", "Afastado", "104"]),
      Object.freeze(["M-105", "Samira Nunes", "Segurança", "Ativo", "303"])
    ]),
    autorizacoes: Object.freeze([
      Object.freeze(["AU-701", "M-101", "Logística", "2026-12-31", "Válida"]),
      Object.freeze(["AU-702", "M-102", "Manutenção", "2026-12-31", "Válida"]),
      Object.freeze(["AU-703", "M-103", "Suprimentos", "2026-11-30", "Expirada"]),
      Object.freeze(["AU-704", "M-105", "Segurança", "2026-12-31", "Válida"])
    ]),
    acessos: Object.freeze([
      Object.freeze(["AC-001", "M-101", "Norte", "Autorizado", "2026-11-20"]),
      Object.freeze(["AC-002", "M-102", "Norte", "Pendente", "2026-11-20"]),
      Object.freeze(["AC-003", "M-103", "Norte", "Encaminhado", "2026-11-21"]),
      Object.freeze(["AC-004", "M-104", "Norte", "Pendente", "2026-11-21"]),
      Object.freeze(["AC-005", "M-105", "Leste", "Autorizado", "2026-11-22"])
    ])
  });

  const missionIds = ["consulta", "alteracao"];
  const databases = new Map();
  const tableLimit = 40;

  function createDatabase(missionId) {
    const database = new window.alasql.Database(`sql_cio_prototype_${missionId}`);
    databases.set(missionId, database);
    return database;
  }

  function databaseFor(missionId) {
    if (!missionIds.includes(missionId)) throw new Error("Missão de treinamento inválida.");
    return databases.get(missionId) || createDatabase(missionId);
  }

  function resetMission(missionId) {
    const database = databaseFor(missionId);
    Object.keys(database.tables || {}).forEach(tableName => {
      if (/^[a-z_][a-z0-9_]*$/i.test(tableName)) {
        database.exec(`DROP TABLE IF EXISTS [${tableName}]`);
      }
    });

    database.exec("CREATE TABLE pessoal (matricula STRING, nome STRING, setor STRING, situacao STRING, alojamento STRING)");
    database.exec("CREATE TABLE autorizacoes (id_autorizacao STRING, matricula STRING, setor_autorizado STRING, validade STRING, situacao STRING)");
    database.exec("CREATE TABLE acessos (id_registro STRING, matricula STRING, portao STRING, decisao STRING, data STRING)");

    Object.entries(seeds).forEach(([tableName, rows]) => {
      const placeholders = rows[0].map(() => "?").join(", ");
      rows.forEach(row => database.exec(`INSERT INTO ${tableName} VALUES (${placeholders})`, [...row]));
    });
    return database;
  }

  function resetAll() {
    missionIds.forEach(resetMission);
  }

  function getTableMetadata(missionId) {
    const database = databaseFor(missionId);
    return Object.entries(schemas).map(([name, schema]) => ({
      name,
      columns: [...schema.columns],
      description: schema.description,
      rows: database.tables[name]?.data?.length ?? 0,
      sample: database.exec(`SELECT * FROM ${name} LIMIT 3`).map(row => ({ ...row }))
    }));
  }

  function getSnapshot(missionId, tableName) {
    const database = databaseFor(missionId);
    if (!Object.hasOwn(schemas, tableName)) throw new Error("Tabela de treinamento inválida.");
    return database.exec(`SELECT * FROM ${tableName}`).map(row => ({ ...row }));
  }

  function getDatabase(missionId) {
    return databaseFor(missionId);
  }

  function getTableLimit() {
    return tableLimit;
  }

  resetAll();

  window.CIOPrototypeDatabase = Object.freeze({
    schemas,
    missionIds: Object.freeze([...missionIds]),
    getDatabase,
    getSnapshot,
    getTableLimit,
    getTableMetadata,
    resetAll,
    resetMission
  });
})();
