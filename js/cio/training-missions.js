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
  const analysisSchema = {
    pessoal_analise: {
      columns: ["id_doc", "nome", "patente", "setor", "situacao"],
      description: "Efetivo para levantamentos do Setor de Análise Operacional"
    }
  };
  const analysisSeed = {
    pessoal_analise: [
      ["SIGA-5304", "Davi Nobre", "Cabo", "Manutencao", "Ativo"],
      ["SIGA-5301", "Alana Freitas", "Sargento", "Logistica", "Ativo"],
      ["SIGA-5307", "Gustavo Paes", "Soldado", "Seguranca", "Ativo"],
      ["SIGA-5302", "Bruno Leal", "Cabo", "Logistica", "Ativo"],
      ["SIGA-5308", "Hugo Reis", "Tenente", "Logistica", "Afastado"],
      ["SIGA-5305", "Elisa Motta", "Sargento", "Logistica", "Ativo"],
      ["SIGA-5303", "Caio Mendes", "Soldado", "Manutencao", "Afastado"],
      ["SIGA-5306", "Fabiola Luz", "Tenente", "Suprimentos", "Ativo"]
    ]
  };
  const expectedAnalysis = analysisSeed.pessoal_analise.map(([id_doc, nome, patente, setor, situacao]) => ({ id_doc, nome, patente, setor, situacao }));
  const expectedAnalysisOrder = [...expectedAnalysis].sort((a, b) => a.setor.localeCompare(b.setor) || a.nome.localeCompare(b.nome));
  const expectedPriority = [...expectedAnalysis].sort((a, b) => b.id_doc.localeCompare(a.id_doc)).slice(0, 3).map(({ id_doc, nome, patente }) => ({ id_doc, nome, patente }));
  const expectedSectors = [...new Set(expectedAnalysis.map(row => row.setor))].sort().map(setor => ({ setor }));
  const sectorCounts = expectedAnalysis.reduce((counts, row) => counts.set(row.setor, (counts.get(row.setor) || 0) + 1), new Map());
  const expectedReport = [...sectorCounts].filter(([, quantidade]) => quantidade >= 2).sort(([a], [b]) => a.localeCompare(b)).map(([setor, quantidade]) => ({ setor, quantidade }));
  const relationalSchema = {
    setores: {
      columns: ["setor_id", "setor_nome"], primaryKey: "setor_id", foreignKeys: [],
      description: "Cadastro de setores da inteligência documental",
      createSql: "CREATE TABLE setores (setor_id INT PRIMARY KEY, setor_nome STRING)"
    },
    militares: {
      columns: ["militar_id", "id_doc", "nome", "patente", "setor_id"], primaryKey: "militar_id",
      foreignKeys: [{ column: "setor_id", table: "setores", targetColumn: "setor_id" }],
      description: "Cadastro relacional do efetivo auditado",
      createSql: "CREATE TABLE militares (militar_id INT PRIMARY KEY, id_doc STRING UNIQUE, nome STRING, patente STRING, setor_id INT, FOREIGN KEY (setor_id) REFERENCES setores(setor_id))"
    },
    movimentacoes: {
      columns: ["movimentacao_id", "militar_id", "data_hora", "registro"], primaryKey: "movimentacao_id",
      foreignKeys: [{ column: "militar_id", table: "militares", targetColumn: "militar_id" }],
      description: "Movimentações documentadas; nem todo militar possui registro",
      createSql: "CREATE TABLE movimentacoes (movimentacao_id INT PRIMARY KEY, militar_id INT, data_hora STRING, registro STRING, FOREIGN KEY (militar_id) REFERENCES militares(militar_id))"
    }
  };
  const relationalSeed = {
    setores: [[1, "Inteligencia"], [2, "Logistica"], [3, "Arquivo"]],
    militares: [
      [6101, "SIGA-6101", "Aline Prado", "Tenente", 1],
      [6102, "SIGA-6102", "Breno Lins", "Sargento", 1],
      [6103, "SIGA-6103", "Cecilia Moura", "Cabo", 1],
      [6104, "SIGA-6104", "Dario Alves", "Sargento", 2],
      [6105, "SIGA-6105", "Elisa Tavares", "Cabo", 3],
      [6106, "SIGA-6106", "Fabio Nunes", "Soldado", 3]
    ],
    movimentacoes: [
      [9101, 6101, "2026-11-03 08:15", "Entrada no Portao Norte"],
      [9102, 6101, "2026-11-03 12:40", "Retorno da vistoria"],
      [9103, 6102, "2026-11-03 09:05", "Consulta ao arquivo"],
      [9104, 6104, "2026-11-03 10:20", "Retirada de documento"]
    ]
  };
  const expectedRelational = {
    setores: relationalSeed.setores.map(([setor_id, setor_nome]) => ({ setor_id, setor_nome })),
    militares: relationalSeed.militares.map(([militar_id, id_doc, nome, patente, setor_id]) => ({ militar_id, id_doc, nome, patente, setor_id })),
    movimentacoes: relationalSeed.movimentacoes.map(([movimentacao_id, militar_id, data_hora, registro]) => ({ movimentacao_id, militar_id, data_hora, registro }))
  };
  const sectorById = new Map(expectedRelational.setores.map(row => [row.setor_id, row.setor_nome]));
  const militaryById = new Map(expectedRelational.militares.map(row => [row.militar_id, row]));
  const expectedConnection = expectedRelational.militares.map(row => ({ id_doc: row.id_doc, nome: row.nome, setor: sectorById.get(row.setor_id) }));
  const expectedMissing = expectedRelational.militares.filter(row => !expectedRelational.movimentacoes.some(movement => movement.militar_id === row.militar_id)).map(row => ({ id_doc: row.id_doc, nome: row.nome }));
  const expectedCross = expectedRelational.movimentacoes.map(movement => {
    const military = militaryById.get(movement.militar_id);
    return { movimentacao_id: movement.movimentacao_id, id_doc: military.id_doc, militar: military.nome, setor: sectorById.get(military.setor_id), registro: movement.registro };
  });
  const movementCounts = expectedRelational.setores.map(sector => ({ setor: sector.setor_nome,
    quantidade: expectedRelational.movimentacoes.filter(movement => {
      const military = militaryById.get(movement.militar_id);
      return military.setor_id === sector.setor_id;
    }).length
  })).sort((a, b) => b.quantidade - a.quantidade || a.setor.localeCompare(b.setor));
  const relationalDefaults = { databaseName: "sql_cio_training_level_4", schema: relationalSchema, seed: relationalSeed, allowedMutations: [], initialSql: "" };
  const reportTableSchema = {
    ...relationalSchema,
    arquivo_movimentacoes: {
      columns: ["movimentacao_id", "id_doc", "nome", "setor", "registro"], primaryKey: "movimentacao_id", foreignKeys: [],
      description: "Destino do arquivo consolidado desta missão",
      createSql: "CREATE TABLE arquivo_movimentacoes (movimentacao_id INT PRIMARY KEY, id_doc STRING, nome STRING, setor STRING, registro STRING)"
    }
  };
  const reportTableSeed = { ...relationalSeed, arquivo_movimentacoes: [] };
  const expectedNewMilitary = { militar_id: 6107, id_doc: "SIGA-6107", nome: "Gabriel Mota", patente: "Soldado", setor_id: 2 };
  const expectedArchiveRows = expectedCross.filter(row => row.setor === "Inteligencia").map(row => ({
    movimentacao_id: row.movimentacao_id, id_doc: row.id_doc, nome: row.militar, setor: row.setor, registro: row.registro
  }));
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
    },
    ordenacao: {
      databaseName: missionDefaults.databaseName,
      schema: analysisSchema,
      seed: analysisSeed,
      allowedMutations: [],
      initialSql: "",
      id: "ordenacao",
      level: 3,
      levelTitle: "NÍVEL 3 · ANÁLISE E ORGANIZAÇÃO DE DADOS",
      order: 8,
      code: "N3 · 01",
      navLabel: "01 · ORDENAÇÃO",
      title: "ORDENAÇÃO DO EFETIVO",
      narrative: "LEVANTAMENTO · SETOR DE ANÁLISE",
      description: "A equipe precisa comparar o efetivo por setor e localizar nomes dentro de cada grupo.",
      objective: "Apresente a ficha completa em ordem crescente de setor e, em cada setor, por nome.",
      evaluation: { type: "query-result", sourceTable: "pessoal_analise", expectedColumns: analysisSchema.pessoal_analise.columns, expectedRows: expectedAnalysisOrder, rowOrderMatters: true,
        structure: { orderBy: [{ column: "setor", direction: "ASC" }, { column: "nome", direction: "ASC" }] } },
      feedback: { complete: "Levantamento organizado. Os setores e os nomes seguem a ordem solicitada.", incorrect: "A sequência dos registros não corresponde à ordenação pedida.", incomplete: "A relação precisa incluir todos os campos e registros.", logicIncorrect: "Use ORDER BY setor ASC, nome ASC, nessa sequência." },
      hints: ["Ordenar muda a sequência da relação, sem remover registros.", "A cláusula ORDER BY aceita ASC para crescente.", "Ordene primeiro por setor e depois por nome: setor ASC, nome ASC."]
    },
    prioridade: {
      databaseName: missionDefaults.databaseName, schema: analysisSchema, seed: analysisSeed, allowedMutations: [], initialSql: "",
      id: "prioridade", level: 3, levelTitle: "NÍVEL 3 · ANÁLISE E ORGANIZAÇÃO DE DADOS", order: 9, code: "N3 · 02", navLabel: "02 · PRIORIDADE",
      title: "PRIORIDADE DE CONFERÊNCIA", narrative: "COMUNICAÇÃO INTERNA · ANÁLISE",
      description: "A conferência começa pelos três identificadores mais recentes do lote, mantendo a ficha resumida.",
      objective: "Retorne id_doc, nome e patente dos três maiores identificadores, em ordem decrescente.",
      evaluation: { type: "query-result", sourceTable: "pessoal_analise", expectedColumns: ["id_doc", "nome", "patente"], expectedRows: expectedPriority, rowOrderMatters: true,
        structure: { orderBy: [{ column: "id_doc", direction: "DESC" }], limit: 3 } },
      feedback: { complete: "Prioridade definida. A classificação foi aplicada antes do limite de três registros.", incorrect: "A seleção não corresponde aos três primeiros da classificação solicitada.", incomplete: "A saída deve conter exatamente três fichas resumidas.", logicIncorrect: "Combine ORDER BY id_doc DESC com LIMIT 3. LIMIT sozinho não classifica os registros." },
      hints: ["A quantidade de linhas e o critério de prioridade são coisas diferentes.", "ORDER BY define a classificação; LIMIT restringe quantas linhas retornam.", "Classifique id_doc em DESC e depois limite a saída a três registros."]
    },
    distincao: {
      databaseName: missionDefaults.databaseName, schema: analysisSchema, seed: analysisSeed, allowedMutations: [], initialSql: "",
      id: "distincao", level: 3, levelTitle: "NÍVEL 3 · ANÁLISE E ORGANIZAÇÃO DE DADOS", order: 10, code: "N3 · 03", navLabel: "03 · DISTINÇÃO",
      title: "CATEGORIAS EXISTENTES", narrative: "NOTA DE ANÁLISE · EFETIVO",
      description: "Prepare uma relação das categorias de setor existentes, sem repetir setores que aparecem em várias fichas.",
      objective: "Apresente somente cada valor distinto da coluna setor.",
      evaluation: { type: "query-result", sourceTable: "pessoal_analise", expectedColumns: ["setor"], expectedRows: expectedSectors, rowOrderMatters: false,
        structure: { distinct: true } },
      feedback: { complete: "Categorias consolidadas. Cada setor aparece uma única vez.", incorrect: "A lista de categorias não corresponde aos valores cadastrados.", incomplete: "A consulta deve retornar somente a coluna setor com todos os valores distintos.", logicIncorrect: "Use SELECT DISTINCT setor para eliminar as repetições da saída." },
      hints: ["A solicitação é por categorias, não por fichas completas.", "DISTINCT remove valores repetidos do conjunto retornado.", "Selecione apenas setor com DISTINCT; a tabela contém setores repetidos."]
    },
    relatorio: {
      databaseName: missionDefaults.databaseName, schema: analysisSchema, seed: analysisSeed, allowedMutations: [], initialSql: "",
      id: "relatorio", level: 3, levelTitle: "NÍVEL 3 · ANÁLISE E ORGANIZAÇÃO DE DADOS", order: 11, code: "N3 · 04", navLabel: "04 · RELATÓRIO",
      title: "EFETIVO POR SETOR", narrative: "RELATÓRIO · SETOR DE ANÁLISE OPERACIONAL",
      description: "Informe a quantidade de fichas em cada setor e apresente apenas os grupos com pelo menos dois registros.",
      objective: "Agrupe por setor, conte os registros e mantenha grupos cuja contagem seja maior ou igual a dois.",
      evaluation: { type: "query-result", sourceTable: "pessoal_analise", expectedColumns: ["setor", "quantidade"], expectedRows: expectedReport, rowOrderMatters: false,
        structure: { groupBy: ["setor"], countStar: true, having: { operator: ">=", children: [{ aggregate: "COUNT(*)" }, { anyValue: true }] } } },
      feedback: { complete: "Relatório conferido. Contagens e condição foram aplicadas aos grupos.", incorrect: "Os agrupamentos ou as contagens não correspondem às fichas da base.", incomplete: "O relatório precisa mostrar o setor e sua contagem para todos os grupos elegíveis.", logicIncorrect: "Use COUNT(*), GROUP BY setor e HAVING COUNT(*) >= 2. A condição quantitativa pertence a HAVING." },
      hints: ["Primeiro reúna as fichas por categoria; depois conte cada grupo.", "GROUP BY agrupa e COUNT(*) conta. HAVING filtra grupos pelo resultado agregado.", "Selecione setor e COUNT(*) AS quantidade, agrupe por setor e aplique HAVING COUNT(*) >= 2."]
    },
    conexao: {
      ...relationalDefaults,
      id: "conexao", level: 4, levelTitle: "NÍVEL 4 · RELACIONAMENTO ENTRE TABELAS", order: 12, code: "N4 · 01", navLabel: "01 · CONEXÃO",
      title: "CADASTRO POR SETOR", narrative: "ORDEM DE AUDITORIA · INTELIGÊNCIA DOCUMENTAL",
      description: "Reconstrua a lotação atual relacionando o cadastro de militares ao cadastro de setores.",
      objective: "Apresente id_doc, nome e setor_nome de cada militar com setor correspondente.",
      evaluation: { type: "query-result", sourceTable: "militares", expectedColumns: ["id_doc", "nome", "setor"], expectedRows: expectedConnection, rowOrderMatters: false,
        structure: { joinCount: 1, joins: [{ table: "setores", mode: "INNER", left: { table: "militares", column: "setor_id" }, right: { table: "setores", column: "setor_id" } }] } },
      feedback: { complete: "Cadastro relacionado. Os militares foram associados aos setores pelo identificador comum.", incorrect: "Os registros ou a lotação retornada não correspondem ao cadastro relacional.", incomplete: "A consulta precisa apresentar todos os militares e o setor relacionado.", logicIncorrect: "Relacione militares e setores com INNER JOIN e ON militares.setor_id = setores.setor_id." },
      hints: ["As tabelas guardam dados complementares e compartilham uma chave de setor.", "INNER JOIN combina linhas que satisfazem uma condição ON.", "Use militares.setor_id = setores.setor_id; selecione o identificador, o nome e o setor."]
    },
    registros_ausentes: {
      ...relationalDefaults,
      id: "registros_ausentes", level: 4, levelTitle: "NÍVEL 4 · RELACIONAMENTO ENTRE TABELAS", order: 13, code: "N4 · 02", navLabel: "02 · REGISTROS AUSENTES",
      title: "MILITARES SEM MOVIMENTAÇÃO", narrative: "NOTA DE CONFERÊNCIA · ARQUIVO CENTRAL",
      description: "A auditoria procura militares sem qualquer movimentação registrada no período documental.",
      objective: "Retorne id_doc e nome somente de militares sem correspondência em movimentacoes.",
      evaluation: { type: "query-result", sourceTable: "militares", expectedColumns: ["id_doc", "nome"], expectedRows: expectedMissing, rowOrderMatters: false,
        structure: { joinCount: 1, joins: [{ table: "movimentacoes", mode: "LEFT", left: { table: "militares", column: "militar_id" }, right: { table: "movimentacoes", column: "militar_id" } }], nullCheck: { table: "movimentacoes", column: "movimentacao_id" } } },
      feedback: { complete: "Conferência concluída. Os militares sem movimentações foram preservados e identificados por NULL.", incorrect: "A relação de ausentes não corresponde aos registros existentes.", incomplete: "A lista deve conter todos e somente os militares sem movimentação.", logicIncorrect: "Use LEFT JOIN de militares para movimentacoes e filtre movimentacoes.movimentacao_id IS NULL." },
      hints: ["A tabela principal precisa manter cada militar, mesmo quando não houver linha correspondente.", "LEFT JOIN preserva a tabela à esquerda; os campos sem correspondência ficam NULL.", "Relacione militar_id e selecione os casos em que movimentacao_id IS NULL."]
    },
    investigacao_cruzada: {
      ...relationalDefaults,
      id: "investigacao_cruzada", level: 4, levelTitle: "NÍVEL 4 · RELACIONAMENTO ENTRE TABELAS", order: 14, code: "N4 · 03", navLabel: "03 · INVESTIGAÇÃO CRUZADA",
      title: "RECONSTRUÇÃO DE MOVIMENTAÇÃO", narrative: "DOSSIÊ · INTELIGÊNCIA DOCUMENTAL",
      description: "Reconstrua cada movimentação com o documento do militar e seu setor de lotação.",
      objective: "Apresente movimentacao_id, id_doc, nome, setor_nome e registro de cada movimentação.",
      evaluation: { type: "query-result", sourceTable: "movimentacoes", expectedColumns: ["movimentacao_id", "id_doc", "militar", "setor", "registro"], expectedRows: expectedCross, rowOrderMatters: false,
        structure: { joinCount: 2, joins: [
          { table: "militares", mode: "INNER", left: { table: "movimentacoes", column: "militar_id" }, right: { table: "militares", column: "militar_id" } },
          { table: "setores", mode: "INNER", left: { table: "militares", column: "setor_id" }, right: { table: "setores", column: "setor_id" } }
        ] } },
      feedback: { complete: "Movimentações reconstruídas. Os dois relacionamentos encadeados foram aplicados.", incorrect: "As fichas reconstruídas não correspondem às movimentações e lotações cadastradas.", incomplete: "A saída precisa incluir todas as movimentações, militares e setores relacionados.", logicIncorrect: "Encadeie movimentacoes → militares por militar_id e militares → setores por setor_id." },
      hints: ["Cada movimentação aponta para um militar, e cada militar aponta para um setor.", "Use dois JOINs com aliases; qualifique colunas que aparecem em mais de uma tabela.", "Una movimentacoes.militar_id a militares.militar_id e militares.setor_id a setores.setor_id."]
    },
    relatorio_integrado: {
      ...relationalDefaults,
      id: "relatorio_integrado", level: 4, levelTitle: "NÍVEL 4 · RELACIONAMENTO ENTRE TABELAS", order: 15, code: "N4 · 04", navLabel: "04 · RELATÓRIO INTEGRADO",
      title: "MOVIMENTAÇÕES POR SETOR", narrative: "RELATÓRIO FINAL · INTELIGÊNCIA DOCUMENTAL",
      description: "Consolide o volume de movimentações por setor, inclusive setores sem nenhum registro.",
      objective: "Apresente setor e quantidade de movimentações em ordem decrescente de quantidade.",
      evaluation: { type: "query-result", sourceTable: "setores", expectedColumns: ["setor", "quantidade"], expectedRows: movementCounts, rowOrderMatters: true,
        structure: { joinCount: 2, joins: [
          { table: "militares", mode: "LEFT", left: { table: "setores", column: "setor_id" }, right: { table: "militares", column: "setor_id" } },
          { table: "movimentacoes", mode: "LEFT", left: { table: "militares", column: "militar_id" }, right: { table: "movimentacoes", column: "militar_id" } }
        ], groupBy: ["setor_nome"], countColumn: { table: "movimentacoes", column: "movimentacao_id" }, orderBy: [{ column: "quantidade", direction: "DESC" }] } },
      feedback: { complete: "Relatório integrado conferido. A contagem preserva setores sem movimentações e respeita a ordenação.", incorrect: "Os agrupamentos ou as quantidades não correspondem às movimentações relacionadas.", incomplete: "O relatório precisa exibir cada setor com sua contagem, inclusive zero.", logicIncorrect: "Relacione setores, militares e movimentacoes, agrupe por setor_nome e conte movimentacao_id em ordem decrescente." },
      hints: ["O relatório começa pelos setores para manter também categorias sem movimentações.", "Encadeie LEFT JOINs, use COUNT(coluna) e GROUP BY; ORDER BY organiza as contagens.", "Conte movimentacoes.movimentacao_id por setor_nome e ordene o alias quantidade em DESC."]
    },
    inclusao_registros: {
      databaseName: "sql_cio_training_level_5_insert",
      schema: relationalSchema,
      seed: relationalSeed,
      allowedMutations: [{ kind: "INSERT", table: "militares" }],
      initialSql: "",
      id: "inclusao_registros", level: 5, levelTitle: "NÍVEL 5 · MANIPULAÇÃO E INTEGRIDADE DE DADOS", order: 16, code: "N5 · 01", navLabel: "01 · INCLUSÃO",
      title: "CADASTRO AUTORIZADO", narrative: "ORDEM DE INCLUSÃO · INTELIGÊNCIA DOCUMENTAL",
      description: "Um novo integrante foi confirmado para o setor de Logística. Inclua o registro no cadastro instrucional.",
      objective: "Cadastre militar_id 6107, id_doc SIGA-6107, Gabriel Mota, patente Soldado e setor_id 2.",
      evaluation: { type: "mutation", mutation: { kind: "INSERT", table: "militares", columns: ["militar_id", "id_doc", "nome", "patente", "setor_id"], values: [6107, "SIGA-6107", "Gabriel Mota", "Soldado", 2] },
        change: { kind: "insert", table: "militares", rows: [expectedNewMilitary] } },
      feedback: { complete: "Inclusão conferida. O novo militar foi registrado sem alterar os cadastros existentes.", incorrect: "A mutação não corresponde exatamente à inclusão autorizada ou houve outra alteração nesta tentativa.", incomplete: "Informe todos os campos e valores solicitados para o novo cadastro.", logicIncorrect: "Use INSERT INTO militares com a lista de colunas na ordem indicada e um único conjunto VALUES." },
      hints: ["A inclusão cria uma nova linha e precisa respeitar os identificadores únicos e o setor existente.", "A forma desta ordem é INSERT INTO tabela (colunas) VALUES (valores).", "Use militares; informe militar_id, id_doc, nome, patente e setor_id nessa ordem."]
    },
    correcao_cadastral: {
      databaseName: "sql_cio_training_level_5_update",
      schema: relationalSchema,
      seed: relationalSeed,
      allowedMutations: [{ kind: "UPDATE", table: "militares" }],
      initialSql: "",
      id: "correcao_cadastral", level: 5, levelTitle: "NÍVEL 5 · MANIPULAÇÃO E INTEGRIDADE DE DADOS", order: 17, code: "N5 · 02", navLabel: "02 · CORREÇÃO",
      title: "CORREÇÃO CADASTRAL", narrative: "RETIFICAÇÃO · SEÇÃO DE PESSOAL",
      description: "A conferência documental confirmou a patente atualizada de Cecilia Moura.",
      objective: "Altere somente patente para Sargento no registro SIGA-6103.",
      evaluation: { type: "mutation", mutation: { kind: "UPDATE", table: "militares", columns: ["patente"], values: { patente: "Sargento" }, where: { table: "militares", column: "id_doc", value: "SIGA-6103" } },
        change: { kind: "update", table: "militares", key: { column: "id_doc", value: "SIGA-6103" }, values: { patente: "Sargento" } } },
      feedback: { complete: "Retificação aplicada somente ao campo e ao cadastro autorizados.", incorrect: "A alteração atingiu outro estado, registro ou coluna, ou houve operações adicionais.", incomplete: "A ordem solicita a correção de patente para um único militar.", logicIncorrect: "Use UPDATE militares SET patente = 'Sargento' e identifique o documento SIGA-6103 com WHERE." },
      hints: ["Uma correção altera uma linha já existente; identifique o cadastro antes de executar.", "UPDATE muda campos em SET e usa WHERE para selecionar as linhas.", "Apenas patente muda; use id_doc = 'SIGA-6103' na condição."]
    },
    remocao_autorizada: {
      databaseName: "sql_cio_training_level_5_delete",
      schema: relationalSchema,
      seed: relationalSeed,
      allowedMutations: [{ kind: "DELETE", table: "militares" }],
      initialSql: "",
      id: "remocao_autorizada", level: 5, levelTitle: "NÍVEL 5 · MANIPULAÇÃO E INTEGRIDADE DE DADOS", order: 18, code: "N5 · 03", navLabel: "03 · REMOÇÃO",
      title: "REMOÇÃO AUTORIZADA", narrative: "AUTORIZAÇÃO DE BAIXA · ARQUIVO CENTRAL",
      description: "O cadastro SIGA-6106 foi marcado como duplicado. A auditoria confirmou que não possui movimentações relacionadas.",
      objective: "Remova somente o registro cujo militar_id é 6106.",
      evaluation: { type: "mutation", mutation: { kind: "DELETE", table: "militares", where: { table: "militares", column: "militar_id", value: 6106 } },
        change: { kind: "delete", table: "militares", key: { column: "militar_id", value: 6106 } } },
      feedback: { complete: "Baixa conferida. Somente o cadastro autorizado foi removido.", incorrect: "A exclusão não corresponde ao único registro autorizado ou houve outras alterações.", incomplete: "A ordem autoriza remover um único cadastro por seu identificador.", logicIncorrect: "Use DELETE FROM militares com WHERE militar_id = 6106." },
      hints: ["DELETE remove linhas. Uma condição precisa identificar exatamente o cadastro autorizado.", "A estrutura é DELETE FROM tabela WHERE condição.", "A tabela é militares e a chave indicada na ordem é militar_id 6106."]
    },
    inclusao_por_consulta: {
      databaseName: "sql_cio_training_level_5_insert_select",
      schema: reportTableSchema,
      seed: reportTableSeed,
      allowedMutations: [{ kind: "INSERT_SELECT", table: "arquivo_movimentacoes" }],
      initialSql: "",
      id: "inclusao_por_consulta", level: 5, levelTitle: "NÍVEL 5 · MANIPULAÇÃO E INTEGRIDADE DE DADOS", order: 19, code: "N5 · 04", navLabel: "04 · INCLUSÃO POR CONSULTA",
      title: "ARQUIVO CONSOLIDADO", narrative: "ORDEM DE CONSOLIDAÇÃO · INTELIGÊNCIA DOCUMENTAL",
      description: "Transfira para o arquivo consolidado as movimentações vinculadas a militares do setor de Inteligência.",
      objective: "Insira movimentacao_id, id_doc, nome, setor e registro a partir das três tabelas relacionadas, filtrando setor_nome Inteligencia.",
      evaluation: { type: "mutation", mutation: {
        kind: "INSERT_SELECT", table: "arquivo_movimentacoes", columns: ["movimentacao_id", "id_doc", "nome", "setor", "registro"],
        selectStructure: { from: "movimentacoes", joinCount: 2, joins: [
          { table: "militares", mode: "INNER", left: { table: "movimentacoes", column: "militar_id" }, right: { table: "militares", column: "militar_id" } },
          { table: "setores", mode: "INNER", left: { table: "militares", column: "setor_id" }, right: { table: "setores", column: "setor_id" } }
        ] },
        selectColumns: [
          { table: "movimentacoes", column: "movimentacao_id" }, { table: "militares", column: "id_doc" },
          { table: "militares", column: "nome" }, { table: "setores", column: "setor_nome", alias: "setor" },
          { table: "movimentacoes", column: "registro" }
        ],
        where: { table: "setores", column: "setor_nome", value: "Inteligencia" }
      }, change: { kind: "insert", table: "arquivo_movimentacoes", rows: expectedArchiveRows } },
      feedback: { complete: "Arquivo consolidado. O INSERT recebeu somente o resultado da consulta relacional autorizada.", incorrect: "A carga alterou o destino de forma diferente do conjunto esperado ou houve outras mutações.", incomplete: "O arquivo precisa receber todas as movimentações elegíveis e apenas elas.", logicIncorrect: "Use INSERT INTO arquivo_movimentacoes (colunas) SELECT com os JOINs militares e setores e o filtro do setor." },
      hints: ["A origem dos novos registros pode ser uma consulta que reúna informações relacionadas.", "A forma é INSERT INTO destino (colunas) SELECT ... FROM ... JOIN ... WHERE ... .", "Relacione movimentacoes a militares por militar_id e a setores por setor_id; associe setor_nome ao campo setor e filtre Inteligencia."]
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
  Object.values(analysisSchema).forEach(table => { Object.freeze(table.columns); Object.freeze(table); });
  Object.freeze(analysisSchema);
  Object.values(relationalSchema).forEach(table => {
    Object.freeze(table.columns);
    table.foreignKeys.forEach(Object.freeze);
    Object.freeze(table.foreignKeys);
    Object.freeze(table);
  });
  Object.freeze(relationalSchema);
  Object.values(reportTableSchema).forEach(table => {
    if (!Object.isFrozen(table)) {
      Object.freeze(table.columns);
      Object.freeze(table.foreignKeys);
      Object.freeze(table);
    }
  });
  Object.freeze(reportTableSchema);
  seed.pessoal.forEach(Object.freeze);
  Object.freeze(seed.pessoal);
  Object.freeze(seed);
  Object.values(investigationSeed).forEach(rows => rows.forEach(Object.freeze));
  Object.values(investigationSeed).forEach(Object.freeze);
  Object.freeze(investigationSeed);
  Object.values(analysisSeed).forEach(rows => rows.forEach(Object.freeze));
  Object.values(analysisSeed).forEach(Object.freeze);
  Object.freeze(analysisSeed);
  Object.values(relationalSeed).forEach(rows => rows.forEach(Object.freeze));
  Object.values(relationalSeed).forEach(Object.freeze);
  Object.freeze(relationalSeed);
  Object.freeze(reportTableSeed.archivo_movimentacoes);
  Object.freeze(reportTableSeed);
  function freezeDeep(value) {
    if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
    Object.values(value).forEach(freezeDeep);
    return Object.freeze(value);
  }
  Object.values(missions).forEach(freezeDeep);

  window.CIOTrainingMissions = Object.freeze(missions);
})();
