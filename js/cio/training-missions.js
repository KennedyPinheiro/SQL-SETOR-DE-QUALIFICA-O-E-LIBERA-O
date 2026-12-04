/* Configuração declarativa das missões do protótipo C.I.O. */
(() => {
  const missions = {
    consulta: {
      id: "consulta",
      code: "CIO-A",
      title: "MISSÃO A · VERIFICAÇÃO DE EFETIVO",
      description: "Localize a matrícula, o nome e o setor de militares ativos da Logística. A ordem das linhas não faz parte do objetivo.",
      objective: "Entregar matrícula, nome e setor do efetivo ativo da Logística.",
      starterSql: "SELECT matricula, nome, setor\nFROM pessoal\nWHERE setor = 'Logística' AND situacao = 'Ativo';",
      databaseName: "sql_cio_prototype_consulta",
      schema: {
        pessoal: { columns: ["matricula", "nome", "setor", "situacao", "alojamento"], description: "Efetivo cadastrado no SIGA" },
        autorizacoes: { columns: ["id_autorizacao", "matricula", "setor_autorizado", "validade", "situacao"], description: "Permissões de acesso vigentes" },
        acessos: { columns: ["id_registro", "matricula", "portao", "decisao", "data"], description: "Registros recentes do Portão Norte" }
      },
      seed: {
        pessoal: [["M-101", "Helena Duarte", "Logística", "Ativo", "201"], ["M-102", "Caio Mendes", "Manutenção", "Ativo", "302"], ["M-103", "Joana Reis", "Suprimentos", "Ativo", "203"], ["M-104", "Diego Costa", "Logística", "Afastado", "104"], ["M-105", "Samira Nunes", "Segurança", "Ativo", "303"]],
        autorizacoes: [["AU-701", "M-101", "Logística", "2026-12-31", "Válida"], ["AU-702", "M-102", "Manutenção", "2026-12-31", "Válida"], ["AU-703", "M-103", "Suprimentos", "2026-11-30", "Expirada"], ["AU-704", "M-105", "Segurança", "2026-12-31", "Válida"]],
        acessos: [["AC-001", "M-101", "Norte", "Autorizado", "2026-11-20"], ["AC-002", "M-102", "Norte", "Pendente", "2026-11-20"], ["AC-003", "M-103", "Norte", "Encaminhado", "2026-11-21"], ["AC-004", "M-104", "Norte", "Pendente", "2026-11-21"], ["AC-005", "M-105", "Leste", "Autorizado", "2026-11-22"]]
      },
      evaluation: {
        type: "query-result",
        sourceTable: "pessoal",
        requiredFilters: [{ column: "setor", value: "Logística" }, { column: "situacao", value: "Ativo" }],
        expectedColumns: ["matricula", "nome", "setor"],
        expectedRows: [{ matricula: "M-101", nome: "Helena Duarte", setor: "Logística" }],
        caseSensitive: true,
        trimStrings: false,
        aliases: "aceitos se os nomes finais das colunas forem os exigidos",
        columnOrderMatters: true,
        rowOrderMatters: false,
        nulls: "distintos de strings vazias e valores literais",
        numericAndString: "tipos distintos",
        duplicates: "preservados e comparados"
      },
      allowedMutations: [],
      feedback: {
        complete: "Missão concluída. Os registros e campos solicitados foram localizados.",
        incorrect: "Resultado incorreto. Confira os filtros e inclua matrícula, nome e setor.",
        notReached: "Consulta válida, mas a missão exige uma busca SELECT."
      }
    },
    alteracao: {
      id: "alteracao",
      code: "CIO-B",
      title: "MISSÃO B · REGULARIZAÇÃO DE REGISTRO",
      description: "No registro AC-004, altere a decisão de Pendente para Negado. Preserve todos os demais campos e registros.",
      objective: "AC-004 deve ficar como Negado; os outros campos e registros devem permanecer iguais.",
      starterSql: "UPDATE acessos\nSET decisao = 'Negado'\nWHERE id_registro = 'AC-004';",
      databaseName: "sql_cio_prototype_alteracao",
      schema: {
        pessoal: { columns: ["matricula", "nome", "setor", "situacao", "alojamento"], description: "Efetivo cadastrado no SIGA" },
        autorizacoes: { columns: ["id_autorizacao", "matricula", "setor_autorizado", "validade", "situacao"], description: "Permissões de acesso vigentes" },
        acessos: { columns: ["id_registro", "matricula", "portao", "decisao", "data"], description: "Registros recentes do Portão Norte" }
      },
      seed: {
        pessoal: [["M-101", "Helena Duarte", "Logística", "Ativo", "201"], ["M-102", "Caio Mendes", "Manutenção", "Ativo", "302"], ["M-103", "Joana Reis", "Suprimentos", "Ativo", "203"], ["M-104", "Diego Costa", "Logística", "Afastado", "104"], ["M-105", "Samira Nunes", "Segurança", "Ativo", "303"]],
        autorizacoes: [["AU-701", "M-101", "Logística", "2026-12-31", "Válida"], ["AU-702", "M-102", "Manutenção", "2026-12-31", "Válida"], ["AU-703", "M-103", "Suprimentos", "2026-11-30", "Expirada"], ["AU-704", "M-105", "Segurança", "2026-12-31", "Válida"]],
        acessos: [["AC-001", "M-101", "Norte", "Autorizado", "2026-11-20"], ["AC-002", "M-102", "Norte", "Pendente", "2026-11-20"], ["AC-003", "M-103", "Norte", "Encaminhado", "2026-11-21"], ["AC-004", "M-104", "Norte", "Pendente", "2026-11-21"], ["AC-005", "M-105", "Leste", "Autorizado", "2026-11-22"]]
      },
      evaluation: { type: "state-change", targetTable: "acessos", targetKey: { column: "id_registro", value: "AC-004" }, targetColumn: "decisao", from: "Pendente", to: "Negado" },
      allowedMutations: [{ operation: "UPDATE", table: "acessos", assignments: { decisao: { type: "literal", value: "Negado" } }, where: { column: "id_registro", operator: "=", value: "AC-004" } }],
      feedback: {
        complete: "Missão concluída. O registro indicado foi atualizado e os demais permaneceram intactos.",
        incorrect: "Estado incorreto. Confira o identificador do registro e preserve todas as demais tabelas e linhas.",
        notReached: "Comando válido, mas o objetivo exige o UPDATE autorizado de AC-004."
      }
    }
  };

  Object.values(missions).forEach(mission => {
    Object.values(mission.schema).forEach(schema => {
      Object.freeze(schema.columns);
      Object.freeze(schema);
    });
    Object.freeze(mission.schema);
    Object.values(mission.seed).forEach(rows => rows.forEach(Object.freeze));
    Object.values(mission.seed).forEach(Object.freeze);
    Object.freeze(mission.seed);
    Object.freeze(mission.allowedMutations);
    Object.freeze(mission.feedback);
    Object.freeze(mission);
  });

  window.CIOTrainingMissions = Object.freeze(missions);
})();
