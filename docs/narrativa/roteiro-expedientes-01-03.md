# S.Q.L. — Roteiro dos três primeiros expedientes

**Versão de referência:** 0.1  
**Documentos relacionados:** [Plano do universo narrativo](plano-universo.md) · [Personagens e comunicações](personagens-e-dialogos.md)

## Direção geral

Os expedientes representam três etapas da integração do jogador ao S.Q.L. e podem ser distribuídos por capítulos ou blocos narrativos. Cada expediente contém visitantes rotineiros; apenas alguns casos contribuem para a história maior. A narrativa não deve obrigar o jogador a tratar todo erro de cadastro como fraude.

O **Major Augusto Vasconcelos** é a voz de supervisão e comunicação principal. A **Capitã Joana Reis** conduz o procedimento local e pode esclarecer dúvidas práticas. As comunicações opcionais abaixo são condicionais de roteiro, não regras de jogo já implementadas.

Na integração inicial, cada expediente narrativo é encerrado após três decisões de visitantes. Essa contagem organiza briefings e relatórios sem alterar as regras de vida, pontuação, consultas ou temporizadores.

### Progressão de informação

| Expediente | O jogador aprende | O que permanece sem resposta |
| --- | --- | --- |
| Dia 01 — Integração | Como comparar identidade, autorização, lista e movimentações; por que registrar a origem das evidências. | Que os registros locais podem continuar ativos depois de uma desativação formal. |
| Dia 02 — Primeiras irregularidades | Uma divergência pode ser legítima; problemas de sincronização e cadastro afetam decisões reais. | Se as inconsistências são falhas independentes ou parte de um padrão. |
| Dia 03 — Registros comprometidos | Uma movimentação interna e um registro de portão não se conciliam, mesmo após uma explicação técnica inicial. | Quem ou o que produziu o registro e por que ele persiste. |

## DIA 01 — Integração

### 1. Introdução narrativa

O jogador chega ao Portão Norte para assumir o primeiro expediente no recém-organizado Setor de Qualificação e Liberação. A instalação está operacional, embora a equipe esteja ajustando os novos procedimentos após a migração para o SIGA. O posto é funcional e direto: terminal, documentos apresentados, interfone e acesso aos registros disponíveis.

O dia deve parecer uma rotina de trabalho com instruções novas. Não há visitante conspiratório nem falha dramática. A história ganha espaço por meio da forma como o posto documenta decisões.

### 2. Comunicação inicial do Major Vasconcelos

> **MAJ. VASCONCELOS:** Sentinela, Major Augusto Vasconcelos, Supervisão de Segurança Interna. Este é seu primeiro expediente no S.Q.L.
>
> Sua tarefa é conferir identidade, autorização e registros disponíveis antes de decidir. Autorize quando os dados forem consistentes, negue quando houver evidência suficiente de fraude e encaminhe divergências que precisem de confirmação.
>
> Não complete lacunas com suposição. Registre o que consultou e o que encontrou. Capitã Reis acompanha o procedimento local. Confirme recebimento.

### 3. Contextualização das atividades

A Capitã Joana Reis apresenta o fluxo no posto: observar o solicitante, conferir documento, usar o terminal no modo Clássico, consultar outros recursos quando necessário e decidir entre autorizar, negar ou encaminhar. Ela reforça que a consulta SQL é uma fonte de evidência e que uma resposta vazia também precisa ser interpretada no contexto.

O Major não repete toda a instrução. Sua contribuição é estabelecer o padrão de relatório: horário, fonte consultada, resultado relevante e ação tomada.

### 4. Acontecimentos durante o expediente

- Os primeiros atendimentos são comuns. O jogador vê uma identidade consistente e uma autorização válida, depois um caso simples de registro pendente que pode ser esclarecido por outra fonte.
- Uma comunicação curta de Augusto lembra que o objetivo da revisão é evitar liberações por hábito, não tornar o posto mais lento sem motivo.
- Um cabeçalho de relatório menciona que listas e autorizações podem atualizar em momentos diferentes. É apresentado como orientação administrativa, não como pista central.
- O jogador recebe uma tarefa de familiarização: confirmar os campos de identificação em `militares` e comparar com `lista_hoje` ou `logs_portao` quando o caso justificar.

### 5. Possíveis comunicações intermediárias

**Após investigação cuidadosa de um caso:**

> **MAJ. VASCONCELOS:** Bom registro. A decisão está acompanhada das fontes consultadas. Mantenha esse padrão nos próximos atendimentos.

**Se o jogador decide antes de cumprir o objetivo de investigação:**

> **MAJ. VASCONCELOS:** A decisão foi registrada. No próximo caso, confirme também se há autorização vigente. O terminal está disponível para isso.

**Se encaminha um caso regular sem divergência observável:**

> **CAP. REIS:** O encaminhamento está correto como procedimento quando há dúvida concreta. Neste caso, porém, os registros consultados estão consistentes. Anote quais sinais motivaram a dúvida para calibrarmos a revisão.

Essas mensagens não devem punir ou ridicularizar o jogador; servem para tornar explícita a relação entre evidência e decisão.

### 6. Ocorrências relacionadas aos visitantes

- A maioria dos visitantes é rotina e não deve voltar a aparecer como personagem central.
- Um visitante legítimo pode estar sem documento ou precisar de confirmação de alojamento; perguntas e arquivo do efetivo bastam para resolver o caso.
- Um caso didático pode apresentar uma autorização válida em `autorizacoes`, com setor, horário e responsável coerentes com o restante dos registros.
- Se houver um visitante com irregularidade, sua função é ensinar a diferença entre fraude e pendência administrativa. Não é ligado ao Anexo C.

### 7. Encerramento do expediente

Ao final, Joana recolhe o resumo de passagem. Augusto encerra o canal com uma orientação de rotina: a revisão de segurança continuará nos próximos dias, mas o jogador deve tratar cada atendimento por seus próprios dados.

> **MAJ. VASCONCELOS:** Primeiro expediente concluído. Não houve ocorrência que altere o protocolo. Continue registrando horário, fonte e decisão. Amanhã revisaremos divergências entre as listas de serviço.

### 8. Relatório final

**Assunto:** Integração do operador ao S.Q.L.  
**Resumo:** Procedimentos apresentados e primeiro ciclo de atendimentos realizado. Consultas e decisões registradas conforme disponibilidade do terminal.  
**Conclusão:** Nenhum indício novo de acesso não autorizado. A equipe recomenda manter a comparação entre cadastro, autorização e log de portão.  
**Observação narrativa:** a instituição aparenta estar retomando uma rotina controlada; o novo posto existe porque a confiança automática nos registros foi considerada insuficiente.

## DIA 02 — Primeiras irregularidades

### 1. Introdução narrativa

No segundo expediente, o Portão Norte recebe uma atualização: durante a migração do SIGA, cópias locais e listas de serviço podem ter sido atualizadas em horários diferentes. O aviso é específico o bastante para ser útil, mas não explica todas as divergências.

O dia inclui casos normais e um caso administrativo relevante. O visitante associado à irregularidade não precisa ser um impostor; a pergunta dramática é qual ação é proporcional aos dados encontrados.

### 2. Comunicação inicial do Major Vasconcelos

> **MAJ. VASCONCELOS:** Bom dia. A seção de Pessoal identificou diferenças entre uma cópia local e a lista de hoje. Isso pode ocorrer durante a sincronização.
>
> Para cada divergência, compare a identificação, a autorização e o log disponível. Se as fontes não fecharem, encaminhe para confirmação. Não classifique a causa antes da conferência.

### 3. Contextualização das atividades

O Major informa que o S.Q.L. está contribuindo para a revisão dos procedimentos, mas ainda não existe uma conclusão de auditoria. A Tenente Iara Monteiro pode explicar que os horários de registro e sincronização não são necessariamente iguais. O Major Celso Aranha confirma que algumas listas antigas foram mantidas em consulta durante a transição.

As consultas podem explorar `militares`, `lista_hoje`, `logs_portao`, `autorizacoes` e `movimentacoes`. Os campos existentes não registram necessariamente a origem técnica de cada linha; documentos e comunicações fornecem esse contexto externo.

### 4. Acontecimentos durante o expediente

- Um visitante apresenta documento válido, mas sua autorização não consta na lista do dia. A tabela `autorizacoes` pode mostrar uma permissão vigente; `lista_hoje` ainda pode indicar ausência ou estado divergente.
- Um segundo caso rotineiro apresenta o padrão oposto: a lista diz que a pessoa está autorizada, mas outra informação precisa ser conferida antes da liberação.
- A investigação pode revelar que o caso principal é uma atualização atrasada, sem evidência de tentativa deliberada de acesso.
- Em um relatório breve, Celso explica que a lista local foi gerada antes de uma mudança de escala. Não há ainda indício de que alguém tenha alterado o registro para enganar o posto.
- Ao fim da sequência, Augusto pede que o jogador preserve a distinção entre “não confirmado” e “negado”.

### 5. Possíveis comunicações intermediárias

**Se o jogador compara as fontes e encaminha a divergência sem acusar o visitante:**

> **MAJ. VASCONCELOS:** Adequado. A autorização aparece em uma fonte e não na lista operacional. Registre como divergência pendente até Pessoal confirmar a atualização.

**Se a apuração encontra um atraso de atualização:**

> **MAJ. ARANHA:** A alteração de escala foi aprovada antes da geração desta cópia. A lista local não recebeu a atualização a tempo. Vou anexar a versão assinada ao expediente.

**Se o jogador interpreta a divergência como fraude sem outra evidência:**

> **MAJ. VASCONCELOS:** A divergência foi identificada, mas a origem ainda não. Registre o fato observado e encaminhe a confirmação. Não atribua intenção ao visitante com base apenas na diferença entre listas.

**Se o jogador usa consultas direcionadas e registra o resultado:**

> **TEN. MONTEIRO:** Os horários são compatíveis com atraso de sincronização. Isso explica este registro. Não dá para aplicar a mesma conclusão aos demais sem comparar cada ocorrência.

### 6. Ocorrências relacionadas aos visitantes

- Um visitante com autorização atrasada é o caso principal do dia e deve ser resolvido como pendência administrativa quando as evidências apontarem nessa direção.
- Outros solicitantes aparecem apenas como rotina; não recebem falas ou documentos exclusivos.
- Uma irregularidade visual ou documental independente pode ocorrer como mecânica normal, sem relação com a atualização das listas.
- O roteiro não deve apresentar todos os resultados inconsistentes como parte de uma única cadeia causal.

### 7. Encerramento do expediente

O setor de Pessoal envia a versão assinada da alteração de escala. A explicação resolve a divergência principal, mas aumenta a consciência de que a lista usada no portão pode estar desatualizada.

> **MAJ. VASCONCELOS:** A pendência de hoje foi explicada por uma atualização tardia. Registre a confirmação junto ao caso. Isso encerra esta ocorrência; não encerra a revisão das listas.

O último enunciado indica continuidade institucional, não uma acusação velada.

### 8. Relatório final

**Assunto:** Divergência entre lista operacional e autorização  
**Resumo:** Uma autorização vigente não estava refletida na lista usada no início do expediente. A versão assinada da mudança de escala confirmou atraso de atualização.  
**Conclusão:** Ocorrência explicada como falha de sincronização/circulação documental. Nenhuma evidência suficiente de fraude neste caso.  
**Ação recomendada:** comparar a data e a fonte das listas antes de concluir sobre autorização.  
**Observação narrativa:** a falha de processo é real e tem consequência prática, mas não esclarece a origem dos incidentes anteriores.

## DIA 03 — Registros comprometidos

### 1. Introdução narrativa

O terceiro expediente começa com um aviso de manutenção de rotina no CASN. Um relatório de passagem contém uma diferença que não foi conciliada: uma movimentação registra um militar em determinado local, enquanto o log do portão indica um estado que parece incompatível com a entrada ou permanência esperada.

Não se declara que os registros foram adulterados. “Comprometidos” descreve a confiança abalada nos dados, não uma autoria já comprovada. A evidência aponta que pelo menos uma fonte não representa o que a equipe acredita ter ocorrido.

### 2. Comunicação inicial do Major Vasconcelos

> **MAJ. VASCONCELOS:** Antes do início do atendimento, preciso registrar uma divergência do turno anterior. Há uma movimentação associada a um militar e um log de portão que não se conciliam pelo horário informado.
>
> A Tenente Monteiro está verificando a sincronização. Até recebermos esse resultado, compare os registros sem presumir qual deles está correto. Preserve a consulta e o horário da conferência.

### 3. Contextualização das atividades

O jogador continua atendendo visitantes normalmente. A revisão dos registros acompanha o expediente como tarefa paralela, sem suspender o controle de acesso. Augusto informa que o relatório anterior foi produzido a partir das fontes disponíveis; a Tenente Iara ressalta que o terminal pode registrar operações localmente durante uma interrupção.

O caso investigável deve ser montado com campos existentes: identificador em `militares`, situação em `logs_portao` e local, horário ou atividade em `movimentacoes`. `autorizacoes` pode oferecer contexto de setor e horário. A consulta permite perceber a incompatibilidade, mas não identifica, sozinha, a origem do registro.

### 4. Acontecimentos durante o expediente

- A primeira verificação de Iara encontra uma janela de comunicação instável. Isso torna plausível um atraso, mas não confirma que a divergência foi causada por ele.
- Uma consulta direcionada mostra que a movimentação foi registrada em um horário que não combina com a interpretação simples do log de portão.
- Um visitante comum pode chegar nesse intervalo, mas não precisa estar ligado à ocorrência. Sua identidade e decisão devem ser avaliadas pelas próprias evidências.
- Ao revisar o caso com outra fonte, o jogador encontra que o registro não pode ser reconciliado apenas com o atraso já conhecido. Falta um documento de manutenção ou confirmação física do procedimento.
- Surge uma referência discreta a um código de setor antigo em uma movimentação. Não se explica seu significado, e o código não deve ser apresentado como prova de acesso ao Anexo C.

### 5. Possíveis comunicações intermediárias

**Após consulta que localiza a divergência entre movimentação e log:**

> **MAJ. VASCONCELOS:** Recebi os campos que você comparou. O horário não fecha com a interpretação do relatório. Mantenha o registro original e aguarde a confirmação de Comunicações.

**Se a consulta fica incompleta ou usa apenas uma fonte:**

> **MAJ. VASCONCELOS:** Ainda temos uma ocorrência sem conciliação. Compare o log do portão com a movimentação associada ao mesmo identificador. Uma linha isolada não estabelece a sequência.

**Resposta técnica de Iara:**

> **TEN. MONTEIRO:** Houve atraso no enlace, sim. Mas o horário desta movimentação é posterior à última sincronização conhecida. Isso pode ser uma fila local; preciso conferir o terminal de origem antes de afirmar.

**Se o jogador registra a incerteza e encaminha, em vez de declarar fraude:**

> **MAJ. VASCONCELOS:** Correto. O que temos é uma inconsistência entre registros. A hipótese de alteração continua em aberto, sem confirmação. Vou incluir a ocorrência na revisão interna.

**Se o jogador toma uma conclusão definitiva sem cruzar as fontes:**

> **MAJ. VASCONCELOS:** A conclusão não está sustentada pelo registro apresentado. Anote a divergência e indique qual dado falta. A investigação continua; não precisamos fechar a causa neste turno.

### 6. Ocorrências relacionadas aos visitantes

- Um dos visitantes do expediente pode ter autorização e identidade normais. Sua função é preservar a rotina e demonstrar que o mistério não toma conta de todos os atendimentos.
- Outro pode apresentar uma divergência cadastral independente, resolvida por encaminhamento. Não deve ser revelado como responsável pelo registro incompatível.
- A ocorrência principal envolve registros de uma pessoa que pode nem estar no posto durante o turno atual. Isso separa investigação institucional do julgamento de cada visitante.
- Se o jogo exigir que a anomalia apareça associada a um visitante, a apresentação deve deixar claro que a ligação é documental e ainda não prova participação dessa pessoa.

### 7. Encerramento do expediente

Ao fim do dia, Iara não consegue confirmar a origem da linha. Ela solicita inspeção do terminal e acesso à ordem de manutenção correspondente. Augusto não anuncia comprometimento deliberado nem tenta encerrar o caso como simples falha.

> **MAJ. VASCONCELOS:** A divergência permanece aberta. A instabilidade explica parte do contexto, mas ainda não explica este registro. A inspeção técnica será feita no próximo período. Até lá, trabalhe com os dados disponíveis e mantenha as fontes separadas no relatório.

O encerramento deixa uma pergunta concreta: por que a movimentação aparece depois da última sincronização conhecida?

### 8. Relatório final

**Assunto:** Divergência entre log de portão e registro de movimentação  
**Resumo:** Uma consulta cruzada identificou horários incompatíveis entre `logs_portao` e `movimentacoes`. Comunicações confirmou instabilidade no enlace, mas ainda não confirmou que ela explica o registro.  
**Conclusão:** Integridade e origem do dado não confirmadas. Não há base para atribuir autoria ou intenção.  
**Ação recomendada:** preservar as linhas consultadas, comparar com a ordem de manutenção e verificar o terminal de origem.  
**Observação narrativa:** pela primeira vez, o problema pode estar no registro produzido pelo sistema ou em seu processo de sincronização, não apenas no visitante ou na atualização administrativa.

## Comunicações condicionadas ao desempenho

As condições devem refletir comportamento observável no expediente, sem bloquear a história principal. Se o jogador não cumprir uma condição, a informação essencial pode chegar por relatório, por outro personagem ou no expediente seguinte.

| Condição narrativa | Comunicação opcional | Efeito de caracterização |
| --- | --- | --- |
| Dia 01: consulta campos relevantes e registra fonte | Augusto elogia a qualidade do registro, sem premiar uma conclusão específica. | Estabelece padrão profissional e confiança inicial. |
| Dia 01: toma decisão sem investigar a divergência apresentada | Joana recomenda comparar autorização e lista antes do próximo caso semelhante. | Orientação local, sem repreensão humilhante. |
| Dia 02: encaminha divergência administrativa sem acusar o visitante | Augusto confirma que o encaminhamento foi proporcional. | Reforça distinção entre falha cadastral e fraude. |
| Dia 02: encontra a versão assinada por consulta ou arquivo | Celso explica a atualização de escala. | Dá contexto de procedência e fecha apenas aquele caso. |
| Dia 03: cruza log e movimentação | Augusto pede preservação das duas fontes e passa a acompanhar pessoalmente o caso. | Mostra a primeira mudança sutil na atenção do Major. |
| Dia 03: identifica que a explicação de sincronização é incompleta | Iara admite que ainda não sabe a origem do registro e solicita inspeção técnica. | Aumenta o suspense sem confirmar adulteração. |

Uma condição pode usar conclusão de consulta, evidência descoberta, ação escolhida ou simples interação com um recurso. O roteiro não deve exigir uma pontuação específica para mostrar a pista central.

## Continuidade entre expedientes

- O Dia 01 estabelece procedimento e confiança operacional; o Dia 02 demonstra que dados divergentes podem ter explicação administrativa; o Dia 03 mostra uma incompatibilidade ainda sem explicação suficiente.
- Augusto mantém a mesma ética de registro e cautela nos três dias. Sua mudança está no volume de perguntas, no cuidado com a circulação de informações e no reconhecimento de premissas que precisam ser revistas.
- Joana continua responsável pelo procedimento local; Augusto supervisiona a segurança interna e conduz a revisão entre seções.
- Nenhum visitante dos três expedientes é identificado como responsável pelo mistério principal.
- O Anexo C não é explicado nem confirmado como origem dos registros. O código de setor antigo é apenas uma pista de contexto que pode ser entendida depois.
- As evidências SQL devem usar as tabelas atuais (`militares`, `lista_hoje`, `logs_portao`, `autorizacoes`, `movimentacoes`). Dados de origem técnica, versões de documentos e histórico de sincronização podem vir de comunicações ou relatórios, sem presumir campos inexistentes nessas tabelas.
- As decisões e mecânicas atuais permanecem independentes da progressão narrativa. O roteiro apresenta texto e contexto; não define alteração em vidas, pontuação, eventos aleatórios ou temporizadores.
