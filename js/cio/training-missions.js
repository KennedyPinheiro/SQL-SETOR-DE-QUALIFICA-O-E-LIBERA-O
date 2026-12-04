/* Configuração declarativa do Nível 1; as três missões consultam a mesma base fictícia. */
(() => {
  const schema = {
    pessoal: {
      columns: ["id_doc", "nome", "patente", "setor", "situacao", "alojamento"],
      description: "Efetivo instrucional cadastrado no SIGA"
    }
  };
  const seed = {
    pessoal: [
      ["SIGA-4101", "Helena Duarte", "Sargento", "Logística", "Ativo", "201"],
      ["SIGA-4102", "Caio Mendes", "Cabo", "Manutenção", "Ativo", "302"],
      ["SIGA-4103", "Joana Reis", "Tenente", "Suprimentos", "Ativo", "203"],
      ["SIGA-4104", "Diego Costa", "Soldado", "Logística", "Afastado", "104"],
      ["SIGA-4105", "Samira Nunes", "Major", "Segurança", "Ativo", "303"]
    ]
  };
  const expectedAll = seed.pessoal.map(([id_doc, nome, patente, setor, situacao, alojamento]) => ({ id_doc, nome, patente, setor, situacao, alojamento }));
  const expectedIdentity = expectedAll.map(({ id_doc, nome, patente }) => ({ id_doc, nome, patente }));
  const investigationSchema = {
    pessoal_investigacao: {
      columns: ["id_doc", "nome", "patente", "setor", "situacao", "alojamento"],
      description: "Efetivo separado para ordens do Controle Interno"
    }
  };
  const investigationSeed = {
    pessoal_investigacao: [
      ["SIGA-5201", "Alana Freitas", "Sargento", "Logística", "Ativo", "401"],
      ["SIGA-5202", "Bruno Leal", "Cabo", "Logística", "Afastado", "402"],
      ["SIGA-5203", "Clara Motta", "Cabo", "Segurança", "Ativo", "403"],
      ["SIGA-5204", "Davi Nobre", "Sargento", "Segurança", "Ativo", "404"],
      ["SIGA-5205", "Enzo Vidal", "Tenente", "Logística", "Ativo", "405"],
      ["SIGA-5206", "Fátima Luz", "Subtenente", "Manutenção", "Afastado", "406"]
    ]
  };
  const expectedInvestigation = investigationSeed.pessoal_investigacao.map(([id_doc, nome, patente, setor, situacao, alojamento]) => ({ id_doc, nome, patente, setor, situacao, alojamento }));
  const expectedInvestigationIdentity = expectedInvestigation.map(({ id_doc, nome, patente }) => ({ id_doc, nome, patente }));
  const missionDefaults = {
    databaseName: "sql_cio_training_level_1",
    schema,
    seed,
    allowedMutations: [],
    initialSql: ""
  };

  const missions = {
    reconhecimento: {
      ...missionDefaults,
      id: "reconhecimento",
      level: 1,
      levelTitle: "NÍVEL 1 · RECONHECIMENTO DO BANCO",
      order: 1,
      code: "N1 · 01",
      navLabel: "01 · RECONHECIMENTO",
      title: "RECONHECIMENTO DO EFETIVO",
      narrative: "INSTRUÇÃO DO POSTO · SIGA",
      description: "Operador, confirme os registros disponíveis na base de pessoal antes da liberação do Portão Norte.",
      objective: "Exiba todos os registros existentes na tabela pessoal.",
      evaluation: {
        type: "query-result",
        sourceTable: "pessoal",
        expectedColumns: schema.pessoal.columns,
        expectedRows: expectedAll,
        requireWildcard: true,
        rowOrderMatters: false
      },
      feedback: {
        complete: "Registro confirmado. O efetivo disponível foi reconhecido; prossiga para a identificação documental.",
        incorrect: "Os registros retornados não correspondem ao conteúdo integral da base de pessoal.",
        incomplete: "Retorno parcial. A ordem solicita todos os registros e todos os campos.",
        missingFilter: "Esta ordem não exige filtro. Confirme a tabela e recupere o conjunto completo."
      },
      hints: [
        "Comece observando o explorador: ele informa o nome da tabela e os campos disponíveis.",
        "SELECT * solicita todos os campos. A consulta também precisa indicar de onde vêm os registros.",
        "Use a tabela pessoal depois de FROM; compare a saída com as seis colunas listadas no explorador."
      ]
    },
    identificacao: {
      ...missionDefaults,
      id: "identificacao",
      level: 1,
      levelTitle: "NÍVEL 1 · RECONHECIMENTO DO BANCO",
      order: 2,
      code: "N1 · 02",
      navLabel: "02 · IDENTIFICAÇÃO",
      title: "IDENTIFICAÇÃO DOCUMENTAL",
      narrative: "SOLICITAÇÃO · SALA DE CONTROLE",
      description: "O operador precisa conferir identidade e patente. Apresente somente os três campos solicitados para cada militar.",
      objective: "Apresente id_doc, nome e patente de todos os registros.",
      evaluation: {
        type: "query-result",
        sourceTable: "pessoal",
        expectedColumns: ["id_doc", "nome", "patente"],
        expectedRows: expectedIdentity,
        rowOrderMatters: false,
        aliases: "aceitos se os nomes e a ordem final das colunas forem id_doc, nome, patente"
      },
      feedback: {
        complete: "Identificação conferida. Somente os campos operacionais necessários foram apresentados.",
        incorrect: "A identificação retornada não corresponde aos registros solicitados.",
        incomplete: "Faltam campos ou registros. Confira os três cabeçalhos pedidos na ordem de serviço.",
        missingFilter: "Esta ordem solicita a lista completa. Selecione os campos necessários sem acrescentar filtros."
      },
      hints: [
        "A ordem pede três campos específicos, não a ficha completa do explorador.",
        "Depois de SELECT, informe os nomes das colunas separados por vírgulas.",
        "Os cabeçalhos exatos são id_doc, nome e patente; mantenha essa ordem na saída."
      ]
    },
    localizacao: {
      ...missionDefaults,
      id: "localizacao",
      level: 1,
      levelTitle: "NÍVEL 1 · RECONHECIMENTO DO BANCO",
      order: 3,
      code: "N1 · 03",
      navLabel: "03 · LOCALIZAÇÃO",
      title: "LOCALIZAÇÃO DE REGISTRO",
      narrative: "ORDEM DE VERIFICAÇÃO · ACESSO NORTE",
      description: "Uma solicitação de conferência chegou ao posto. Localize o registro SIGA-4103 e confirme sua identificação e patente.",
      objective: "Retorne somente id_doc, nome e patente do registro SIGA-4103.",
      evaluation: {
        type: "query-result",
        sourceTable: "pessoal",
        expectedColumns: ["id_doc", "nome", "patente"],
        expectedRows: [expectedIdentity[2]],
        requiredFilters: [{ column: "id_doc", value: "SIGA-4103" }],
        rowOrderMatters: true
      },
      feedback: {
        complete: "Registro SIGA localizado. A identificação corresponde à solicitação do posto.",
        incorrect: "O registro localizado não corresponde à ordem de verificação.",
        incomplete: "A saída precisa conter somente o registro solicitado e todos os campos de identificação.",
        missingFilter: "A consulta ainda não localiza um registro específico. Use WHERE para comparar um campo com o identificador solicitado."
      },
      hints: [
        "Para localizar uma pessoa específica, limite a busca por uma condição.",
        "WHERE aplica uma condição; o operador de igualdade compara um campo com um valor.",
        "O campo é id_doc. A ordem de verificação traz SIGA-4103 como identificador."
      ]
    },
    triagem: {
      databaseName: missionDefaults.databaseName,
      schema: investigationSchema,
      seed: investigationSeed,
      allowedMutations: [],
      initialSql: "",
      id: "triagem",
      level: 2,
      levelTitle: "NÍVEL 2 · FILTRAGEM E INVESTIGAÇÃO",
      order: 4,
      code: "N2 · 01",
      navLabel: "01 · TRIAGEM",
      title: "TRIAGEM POR PATENTE",
      narrative: "COMUNICADO · CONTROLE INTERNO",
      description: "Localize no registro de investigação somente militares com patente de Sargento.",
      objective: "Apresente id_doc, nome e patente dos Sargentos registrados.",
      evaluation: {
        type: "query-result",
        sourceTable: "pessoal_investigacao",
        expectedColumns: ["id_doc", "nome", "patente"],
        expectedRows: expectedInvestigationIdentity.filter(row => row.patente === "Sargento"),
        requiredFilters: [{ column: "patente", value: "Sargento" }],
        rowOrderMatters: false
      },
      feedback: {
        complete: "Triagem confirmada. Os registros da patente solicitada foram isolados.",
        incorrect: "Os registros retornados não correspondem à triagem solicitada.",
        incomplete: "Retorno parcial. Confira os campos e todos os militares que atendem à ordem.",
        missingFilter: "A lista ainda não está filtrada pela patente Sargento.",
        logicIncorrect: "Use uma condição de igualdade para selecionar a patente solicitada."
      },
      hints: [
        "A triagem pede uma patente específica; filtre os registros em vez de percorrer a lista inteira.",
        "A cláusula WHERE pode comparar uma coluna com um valor usando o operador =.",
        "Use a coluna patente e o valor Sargento. Confira os nomes dos campos no explorador."
      ]
    },
    dupla_condicao: {
      databaseName: missionDefaults.databaseName,
      schema: investigationSchema,
      seed: investigationSeed,
      allowedMutations: [],
      initialSql: "",
      id: "dupla_condicao",
      level: 2,
      levelTitle: "NÍVEL 2 · FILTRAGEM E INVESTIGAÇÃO",
      order: 5,
      code: "N2 · 02",
      navLabel: "02 · DUPLA CONDIÇÃO",
      title: "DUPLA CONDIÇÃO",
      narrative: "ORDEM DE BUSCA · CONTROLE INTERNO",
      description: "Cruze setor e situação: a ordem solicita somente pessoal da Logística que esteja Ativo.",
      objective: "Apresente id_doc, nome e patente de quem atende aos dois critérios.",
      evaluation: {
        type: "query-result",
        sourceTable: "pessoal_investigacao",
        expectedColumns: ["id_doc", "nome", "patente"],
        expectedRows: expectedInvestigationIdentity.filter((row, index) => investigationSeed.pessoal_investigacao[index][3] === "Logística" && investigationSeed.pessoal_investigacao[index][4] === "Ativo"),
        requiredFilters: [{ column: "setor", value: "Logística" }, { column: "situacao", value: "Ativo" }],
        logic: { requireOperators: ["AND"], forbidOperators: ["OR"] },
        rowOrderMatters: false
      },
      feedback: {
        complete: "Busca confirmada. Todos os registros atendem simultaneamente aos dois critérios.",
        incorrect: "O resultado não corresponde à interseção entre setor e situação.",
        incomplete: "Faltam registros ou campos. Confira se os dois critérios foram aplicados.",
        missingFilter: "A ordem exige os dois critérios: setor Logística e situação Ativo.",
        logicIncorrect: "Esta ordem exige AND: cada registro precisa atender aos dois critérios."
      },
      hints: [
        "Cada registro precisa satisfazer tanto o setor quanto a situação descritos na ordem.",
        "AND combina condições obrigatórias dentro da cláusula WHERE.",
        "Combine setor = Logística e situacao = Ativo com AND; OR amplia a busca."
      ]
    },
    investigacao_alternativa: {
      databaseName: missionDefaults.databaseName,
      schema: investigationSchema,
      seed: investigationSeed,
      allowedMutations: [],
      initialSql: "",
      id: "investigacao_alternativa",
      level: 2,
      levelTitle: "NÍVEL 2 · FILTRAGEM E INVESTIGAÇÃO",
      order: 6,
      code: "N2 · 03",
      navLabel: "03 · ALTERNATIVA",
      title: "INVESTIGAÇÃO ALTERNATIVA",
      narrative: "SOLICITAÇÃO · CENTRAL DE ANÁLISE",
      description: "Localize Sargentos ou militares lotados na Logística. Basta atender a uma das condições.",
      objective: "Apresente id_doc, nome e patente dos registros que atendam a pelo menos um critério.",
      evaluation: {
        type: "query-result",
        sourceTable: "pessoal_investigacao",
        expectedColumns: ["id_doc", "nome", "patente"],
        expectedRows: expectedInvestigationIdentity.filter((row, index) => row.patente === "Sargento" || investigationSeed.pessoal_investigacao[index][3] === "Logística"),
        requiredFilters: [{ column: "patente", value: "Sargento" }, { column: "setor", value: "Logística" }],
        logic: { requireOperators: ["OR"], forbidOperators: ["AND"] },
        rowOrderMatters: false
      },
      feedback: {
        complete: "Investigação confirmada. A busca incluiu os registros que atendem a qualquer uma das condições.",
        incorrect: "Os registros retornados não correspondem às alternativas da ordem.",
        incomplete: "A saída não inclui todos os registros que atendem a pelo menos uma condição.",
        missingFilter: "A consulta precisa considerar Sargentos e pessoal da Logística.",
        logicIncorrect: "Esta ordem exige OR: cada registro pode atender a uma condição ou à outra."
      },
      hints: [
        "Desta vez, o registro pode atender a uma condição ou à outra.",
        "OR representa alternativas dentro da cláusula WHERE.",
        "Combine patente = Sargento com setor = Logística usando OR."
      ]
    },
    cruzamento_criterios: {
      databaseName: missionDefaults.databaseName,
      schema: investigationSchema,
      seed: investigationSeed,
      allowedMutations: [],
      initialSql: "",
      id: "cruzamento_criterios",
      level: 2,
      levelTitle: "NÍVEL 2 · FILTRAGEM E INVESTIGAÇÃO",
      order: 7,
      code: "N2 · 04",
      navLabel: "04 · CRUZAMENTO",
      title: "CRUZAMENTO DE CRITÉRIOS",
      narrative: "ORDEM RESERVADA · CONTROLE INTERNO",
      description: "Confirme militares Ativos que sejam Sargentos ou pertençam à Logística. A condição de situação vale para os dois caminhos.",
      objective: "Retorne id_doc, nome e patente com a condição comum agrupada às alternativas.",
      evaluation: {
        type: "query-result",
        sourceTable: "pessoal_investigacao",
        expectedColumns: ["id_doc", "nome", "patente"],
        expectedRows: expectedInvestigationIdentity.filter((row, index) => investigationSeed.pessoal_investigacao[index][4] === "Ativo" && (row.patente === "Sargento" || investigationSeed.pessoal_investigacao[index][3] === "Logística")),
        requiredFilters: [{ column: "situacao", value: "Ativo" }, { column: "patente", value: "Sargento" }, { column: "setor", value: "Logística" }],
        logic: {
          requiredShape: {
            operator: "AND",
            children: [
              { predicate: { column: "situacao", value: "Ativo" } },
              { operator: "OR", children: [
                { predicate: { column: "patente", value: "Sargento" } },
                { predicate: { column: "setor", value: "Logística" } }
              ] }
            ]
          }
        },
        rowOrderMatters: false
      },
      feedback: {
        complete: "Cruzamento confirmado. A condição comum foi aplicada aos dois caminhos alternativos.",
        incorrect: "O conjunto localizado não corresponde ao agrupamento solicitado.",
        incomplete: "A saída não contém todos os registros do cruzamento solicitado.",
        missingFilter: "A ordem exige situação Ativo e uma das alternativas de patente ou setor.",
        logicIncorrect: "Agrupe as alternativas entre parênteses e aplique a situação Ativo ao grupo inteiro."
      },
      hints: [
        "Há uma condição obrigatória e duas alternativas. Defina primeiro quais critérios pertencem ao grupo.",
        "Use AND para a situação obrigatória, OR entre as alternativas e parênteses para agrupá-las.",
        "A situação Ativo deve combinar com o grupo (patente Sargento OR setor Logística)."
      ]
    }
  };

  Object.values(schema).forEach(table => {
    Object.freeze(table.columns);
    Object.freeze(table);
  });
  Object.freeze(schema);
  Object.values(investigationSchema).forEach(table => {
    Object.freeze(table.columns);
    Object.freeze(table);
  });
  Object.freeze(investigationSchema);
  seed.pessoal.forEach(Object.freeze);
  Object.freeze(seed.pessoal);
  Object.freeze(seed);
  Object.values(investigationSeed).forEach(rows => rows.forEach(Object.freeze));
  Object.values(investigationSeed).forEach(Object.freeze);
  Object.freeze(investigationSeed);
  function freezeDeep(value) {
    if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
    Object.values(value).forEach(freezeDeep);
    return Object.freeze(value);
  }
  Object.values(missions).forEach(freezeDeep);

  window.CIOTrainingMissions = Object.freeze(missions);
})();
