/* Conteúdo estático do C.I.O.; não representa progresso nem executa SQL. */
window.CIOTrainingLessons = Object.freeze([
  {
    title: "Fundamentos de Banco de Dados",
    subtitle: "NÍVEL 01 · ORGANIZAÇÃO DA INFORMAÇÃO",
    intro: "Antes de consultar registros, é útil entender onde os dados vivem e como são relacionados.",
    sections: [
      {
        title: "O banco e o SGBD",
        blocks: [
          { type: "p", text: "Um banco de dados reúne informações de forma organizada para que possam ser guardadas, consultadas e atualizadas. Um `SGBD` — Sistema Gerenciador de Banco de Dados — é o software que administra essa estrutura e oferece operações para trabalhar com ela." }
        ]
      },
      {
        title: "Como os dados se organizam",
        blocks: [
          { type: "list", items: [
            ["Tabela", "Conjunto de dados sobre um assunto, organizado em colunas e linhas."],
            ["Registro", "Uma linha da tabela: por exemplo, os dados de uma pessoa ou equipamento."],
            ["Atributo", "Uma coluna que descreve uma característica, como nome, setor ou situação."],
            ["Tipo de dado", "Define a forma esperada do valor, como texto, número ou data."]
          ] }
        ]
      },
      {
        title: "Chaves e relacionamentos",
        blocks: [
          { type: "p", text: "Uma `PRIMARY KEY` identifica cada registro sem ambiguidade. Uma `FOREIGN KEY` guarda uma referência à chave de outra tabela e expressa um relacionamento entre os dados." },
          { type: "callout", label: "NO ESQUEMA ATUAL DO L.A.D.", text: "As tabelas têm identificadores que podem ser cruzados, como `ordens_servico.matricula` e `pessoal.matricula`. O esquema criado pelo projeto não declara restrições formais de chave primária ou estrangeira. O próximo bloco é conceitual." },
          { type: "code", label: "SINTAXE · EXEMPLO CONCEITUAL — NÃO EXISTE NO L.A.D.", code: "-- Exemplo conceitual; as tabelas não existem no L.A.D.\nCREATE TABLE setores_exemplo (\n  id_setor INT PRIMARY KEY,\n  nome STRING\n);\n\nCREATE TABLE pessoal_exemplo (\n  matricula STRING PRIMARY KEY,\n  nome STRING,\n  id_setor INT,\n  FOREIGN KEY (id_setor)\n    REFERENCES setores_exemplo(id_setor)\n);", analysis: "A primeira tabela define uma chave própria. A segunda tem outra chave própria e uma referência à tabela de setores. Tipos e suporte a restrições podem variar entre SGBDs." }
        ]
      },
      {
        title: "Aplicação no CASN",
        blocks: [
          { type: "p", text: "No SIGA, uma matrícula distingue um registro de pessoal. Uma ordem de serviço pode guardar essa matrícula para indicar quem responde pela manutenção. O identificador permite relacionar os registros sem repetir todos os dados da pessoa em cada ordem." }
        ]
      }
    ],
    summary: "Tabelas organizam registros; colunas descrevem atributos; chaves identificam registros e expressam referências."
  },
  {
    title: "Consultas Básicas",
    subtitle: "NÍVEL 02 · LOCALIZAÇÃO DE REGISTROS",
    intro: "Uma consulta escolhe quais dados serão lidos e quais condições os registros precisam atender.",
    sections: [
      {
        title: "Introdução ao SQL",
        blocks: [
          { type: "p", text: "SQL é uma linguagem usada para descrever operações sobre dados relacionais. Em uma consulta, escolhemos colunas, indicamos de qual tabela elas vêm e, se necessário, filtramos as linhas retornadas." }
        ]
      },
      {
        title: "SELECT, FROM e alias",
        blocks: [
          { type: "p", text: "`SELECT` escolhe as colunas. `FROM` indica a tabela. Um alias criado com `AS` dá um nome curto à tabela ou altera o rótulo de uma coluna na saída." },
          { type: "code", label: "SINTAXE E EXEMPLO DO L.A.D.", code: "SELECT p.nome AS militar, p.patente\nFROM pessoal AS p;", analysis: "O alias `p` identifica a tabela `pessoal` nesta consulta. `militar` será o rótulo exibido para a coluna `nome`. As colunas e a tabela existem no banco inicial do L.A.D." }
        ]
      },
      {
        title: "WHERE e operadores",
        blocks: [
          { type: "p", text: "`WHERE` limita as linhas. Comparações comuns incluem `=`, `<>`, `>`, `<`, `>=` e `<=`. Combine condições com `AND` (todas precisam ser verdadeiras), `OR` (ao menos uma) e `NOT` (nega uma condição)." },
          { type: "code", label: "EXEMPLO · FILTRO DE PESSOAL", code: "SELECT p.nome AS militar, p.patente, p.setor\nFROM pessoal AS p\nWHERE (p.setor = 'Manutenção'\n       OR p.setor = 'Logística')\n  AND p.situacao = 'Ativo'\n  AND NOT p.alojamento = '105';", analysis: "A consulta inclui pessoal ativo da Manutenção ou Logística e exclui quem está no alojamento 105. Os nomes das tabelas e colunas vêm do esquema do L.A.D." }
        ]
      },
      {
        title: "Aplicação no CASN",
        blocks: [
          { type: "p", text: "Um filtro pode localizar militares de um setor e situação específicos antes de revisar uma ordem. Ele define o recorte dos dados; não altera os registros." }
        ]
      }
    ],
    summary: "SELECT escolhe colunas, FROM escolhe a tabela e WHERE filtra linhas; aliases e operadores tornam a consulta mais clara e específica."
  },
  {
    title: "Consultas Intermediárias",
    subtitle: "NÍVEL 03 · ORDENAÇÃO E RESUMO",
    intro: "Organize resultados, reduza a lista exibida e calcule resumos sobre conjuntos de dados.",
    sections: [
      {
        title: "Ordenar, limitar e remover repetições",
        blocks: [
          { type: "p", text: "`ORDER BY` organiza o resultado; `ASC` indica ordem crescente e `DESC`, decrescente. `LIMIT` restringe o número de linhas exibidas. `DISTINCT` retorna valores únicos da seleção." },
          { type: "code", label: "EXEMPLO · SETORES CADASTRADOS", code: "SELECT DISTINCT setor\nFROM pessoal\nORDER BY setor ASC\nLIMIT 5;", analysis: "A consulta mostra até cinco nomes de setor sem repetição, em ordem alfabética. Os cinco setores retornados existem nos dados iniciais do L.A.D." }
        ]
      },
      {
        title: "Funções de agregação",
        blocks: [
          { type: "p", text: "Agregações resumem várias linhas. `COUNT` conta, `SUM` soma, `AVG` calcula a média, e `MIN` e `MAX` encontram os menores e maiores valores." },
          { type: "code", label: "EXEMPLO · RESUMO DE ESTOQUE", code: "SELECT COUNT(*) AS itens,\n       SUM(quantidade) AS total,\n       AVG(quantidade) AS media,\n       MIN(quantidade) AS menor,\n       MAX(quantidade) AS maior\nFROM suprimentos;", analysis: "A tabela `suprimentos` contém oito linhas. A consulta calcula a contagem e resume a coluna numérica `quantidade`; ela não muda o estoque." }
        ]
      },
      {
        title: "Aplicação no CASN",
        blocks: [
          { type: "p", text: "Uma lista ordenada ajuda a revisar itens por categoria; uma agregação pode resumir quantidades antes de uma conferência. Interprete o resumo junto com os filtros e com a tabela consultada." }
        ]
      }
    ],
    summary: "ORDER BY e LIMIT organizam a saída; DISTINCT remove duplicidades; agregações resumem valores de várias linhas."
  },
  {
    title: "Relacionamentos e Análise de Dados",
    subtitle: "NÍVEL 04 · CRUZAMENTO DE FONTES",
    intro: "Quando a informação está distribuída, relacionar tabelas permite consultar o contexto em conjunto.",
    sections: [
      {
        title: "JOIN e chaves de relação",
        blocks: [
          { type: "p", text: "`JOIN` combina linhas de tabelas a partir de uma condição. `INNER JOIN` mantém correspondências encontradas nos dois lados. `LEFT JOIN` mantém todas as linhas da tabela à esquerda, mesmo quando não há correspondência à direita." },
          { type: "code", label: "EXEMPLO · ORDENS, PESSOAL E EQUIPAMENTOS", code: "SELECT p.nome AS responsavel,\n       os.id_ordem,\n       e.nome AS equipamento,\n       os.status\nFROM ordens_servico AS os\nINNER JOIN pessoal AS p\n  ON p.matricula = os.matricula\nINNER JOIN equipamentos AS e\n  ON e.id_equipamento = os.id_equipamento\nORDER BY os.abertura;", analysis: "As colunas de ligação existem nas tabelas do L.A.D. Cada resultado associa uma ordem ao registro de pessoal e ao equipamento correspondente." }
        ]
      },
      {
        title: "GROUP BY e HAVING",
        blocks: [
          { type: "p", text: "`GROUP BY` reúne linhas com valores iguais para calcular um resumo por grupo. `HAVING` filtra grupos depois das agregações. `WHERE`, por sua vez, filtra linhas antes do agrupamento." },
          { type: "code", label: "EXEMPLO · RESPONSÁVEIS COM MAIS DE UMA ORDEM", code: "SELECT matricula, COUNT(*) AS ordens\nFROM ordens_servico\nGROUP BY matricula\nHAVING COUNT(*) > 1\nORDER BY ordens DESC;", analysis: "O conjunto inicial inclui responsáveis com mais de uma ordem; o agrupamento permite identificar essa recorrência." },
          { type: "code", label: "EXEMPLO · LEFT JOIN", code: "SELECT p.nome, os.id_ordem\nFROM pessoal AS p\nLEFT JOIN ordens_servico AS os\n  ON os.matricula = p.matricula\nORDER BY p.nome;", analysis: "Pessoas sem ordem também permanecem no resultado. Para elas, `id_ordem` fica vazio." }
        ]
      },
      {
        title: "Aplicação no CASN",
        blocks: [
          { type: "p", text: "Uma ordem isolada não apresenta todo o contexto. Cruzá-la com pessoal e equipamento permite conferir responsável, item atendido e situação sem repetir todos esses dados em uma única tabela." }
        ]
      }
    ],
    summary: "JOIN combina fontes; GROUP BY forma grupos; HAVING filtra os grupos calculados; LEFT JOIN preserva todas as linhas da tabela à esquerda."
  },
  {
    title: "Manipulação e Estruturação de Dados",
    subtitle: "NÍVEL 05 · ALTERAÇÃO CONTROLADA",
    intro: "Comandos de escrita alteram o banco. Confira o alvo e a condição antes de executá-los.",
    sections: [
      {
        title: "INSERT, UPDATE e DELETE",
        blocks: [
          { type: "p", text: "`INSERT` adiciona linhas. `UPDATE` altera valores nas linhas selecionadas. `DELETE` remove as linhas que atendem à condição." },
          { type: "code", label: "EXEMPLO · INSERIR NO L.A.D.", code: "INSERT INTO equipamentos\n  (id_equipamento, nome, tipo, setor, condicao)\nVALUES\n  ('EQ-TREINO-01', 'Rádio de reserva',\n   'Comunicação', 'Comando', 'Operacional');", analysis: "Os nomes de tabela e colunas existem no L.A.D. O identificador EQ-TREINO-01 é um novo valor para este exemplo. O C.I.O. apenas apresenta o código; não o executa." },
          { type: "code", label: "EXEMPLO · ATUALIZAR UM EQUIPAMENTO", code: "UPDATE equipamentos\nSET condicao = 'Operacional'\nWHERE id_equipamento = 'EQ-102';", analysis: "EQ-102 identifica o gerador do conjunto inicial. `WHERE` limita a alteração a esse equipamento; sem o filtro, todas as linhas poderiam ser atualizadas." },
          { type: "code", label: "EXEMPLO · REMOVER O REGISTRO DE DEMONSTRAÇÃO", code: "DELETE FROM equipamentos\nWHERE id_equipamento = 'EQ-TREINO-01';", analysis: "Este comando remove o registro incluído no primeiro exemplo. Confirme o identificador e as referências antes de excluir dados." }
        ]
      },
      {
        title: "Integridade e estruturas reutilizáveis",
        blocks: [
          { type: "p", text: "Integridade significa manter dados coerentes: identificadores únicos, referências válidas e alterações feitas na linha correta. No esquema atual do L.A.D., as relações são consultadas por colunas correspondentes, mas não há restrições formais de chave declaradas nas tabelas." },
          { type: "p", text: "`CREATE TABLE` define uma estrutura. Uma `VIEW` nomeia uma consulta para reutilização; disponibilidade e sintaxe dependem do SGBD." },
          { type: "code", label: "VIEW · EXEMPLO CONCEITUAL, SUPORTE AINDA NÃO VALIDADO NO ALASQL", code: "CREATE VIEW ordens_abertas AS\nSELECT id_ordem, matricula, prioridade\nFROM ordens_servico\nWHERE status = 'Aberta';", analysis: "A view dá nome a uma consulta; não é uma cópia independente dos registros. Este exemplo é conceitual e não é executado pelo C.I.O." },
          { type: "callout", label: "CUIDADO COM ALTERAÇÕES", text: "Leia a condição, confira as linhas com SELECT e use as operações de escrita somente no banco experimental do L.A.D. O Serviço Operacional não é um ambiente de treino." }
        ]
      },
      {
        title: "Aplicação no CASN",
        blocks: [
          { type: "p", text: "O Laboratório de Análise de Dados é o local para experimentar alterações. No serviço operacional, os registros pertencem à partida e não devem ser modificados por atividades de instrução." }
        ]
      }
    ],
    summary: "INSERT inclui, UPDATE altera e DELETE remove. Condições precisas e referências coerentes ajudam a proteger a integridade dos dados."
  }
]);
