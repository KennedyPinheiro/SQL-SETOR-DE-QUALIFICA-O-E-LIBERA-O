/* Apresentação documental do universo narrativo na tela inicial. */
(() => {
  const modal = document.getElementById("installation-archive");
  const openButton = document.getElementById("open-installation-archive");
  if (!modal || !openButton) return;

  const slideContainer = document.getElementById("installation-archive-slide");
  const pageLabel = document.getElementById("installation-archive-page");
  const progress = document.getElementById("installation-archive-progress");
  const progressTrack = modal.querySelector('[role="progressbar"]');
  const previousButton = document.getElementById("installation-archive-previous");
  const nextButton = document.getElementById("installation-archive-next");
  const slides = [
    {
      classification: "CIRCULAÇÃO INTERNA · CASN",
      title: "Complexo de Apoio Serrado Norte",
      text: "O CASN mantém apoio logístico e de comunicações em uma região afastada dos principais centros. O acesso ao complexo passa pelo Portão Norte, onde cada entrada precisa corresponder a uma identidade e a uma autorização verificáveis.",
      visual: '<div class="archive-visual archive-map"><span class="map-grid"></span><span class="map-ring"></span><b>CASN</b><i>PORTÃO NORTE</i><small>ACESSO CONTROLADO · SETOR SERRADO</small></div>',
      note: "A operação segue. O posto registra cada passagem."
    },
    {
      classification: "DIRETRIZ OPERACIONAL · 01",
      title: "O protocolo",
      text: "A conferência combina documento apresentado, autorização vigente e registros disponíveis. Diferenças devem ser verificadas e encaminhadas. Uma divergência isolada pede atenção; por si só, não comprova fraude.",
      visual: '<div class="archive-visual archive-checklist"><b>CONFERÊNCIA DE ACESSO</b><span><i>01</i> IDENTIDADE</span><span><i>02</i> AUTORIZAÇÃO</span><span><i>03</i> REGISTRO DE MOVIMENTAÇÃO</span><em>SE AS FONTES DIVERGIREM: DOCUMENTAR E ENCAMINHAR</em></div>',
      note: "Procedimento uniforme. Registro claro. Decisão justificável."
    },
    {
      classification: "POSTO DE CONTROLE · PORTÃO NORTE",
      title: "O sentinela",
      text: "No S.Q.L., você analisa cada solicitante, confere os dados disponíveis e decide se autoriza, nega ou encaminha o caso. A responsabilidade é sua; quando houver dúvida, registre o que falta antes de concluir.",
      visual: '<div class="archive-visual archive-stamp"><span>RESPONSABILIDADE</span><b>DECISÃO<br>REGISTRADA</b><small>POSTO S.Q.L. · TURNO ATIVO</small></div>',
      note: "Não complete lacunas com suposições."
    },
    {
      classification: "NOTA DE CONSULTA · SISTEMA SIGA",
      title: "Os registros",
      text: "O terminal reúne fontes de pessoal, listas de serviço, autorizações e movimentações. Consultar e cruzar esses dados ajuda a reconstituir cada caso. A resposta do banco informa o que está registrado; o contexto ainda precisa ser avaliado.",
      visual: '<div class="archive-visual archive-query"><small>CONSULTA DE REFERÊNCIA</small><code>SELECT id_doc, nome, patente<br>FROM militares<br>WHERE id_doc = ?;</code><i>CRUZAR FONTES · CONFERIR CONTEXTO</i></div>',
      note: "Uma consulta é uma ferramenta de verificação, não uma conclusão automática."
    },
    {
      classification: "ROTINA DO POSTO · PASSAGEM DE TURNO",
      title: "Uma fila de casos, não uma única ocorrência",
      text: "O posto atende solicitações de rotina enquanto encaminhamentos aguardam resposta. Cada visitante deve ser avaliado pelos próprios dados. Na troca de turno, deixe claro o que foi concluído e o que ainda precisa de confirmação.",
      visual: '<div class="archive-visual archive-shift"><b>PASSAGEM DE SERVIÇO</b><span><i>CONCLUÍDO</i> Atendimento registrado</span><span><i>PENDENTE</i> Confirmação de autorização</span><span><i>PRÓXIMO TURNO</i> Retomar com a fonte indicada</span><em>CASOS AVALIADOS INDIVIDUALMENTE</em></div>',
      note: "A continuidade do posto depende de registros que outra equipe consiga retomar."
    },
    {
      classification: "CIRCULAÇÃO DE DADOS · SIGA",
      title: "Cópias e horários",
      text: "Listas operacionais e cópias locais podem refletir atualizações feitas em momentos diferentes. Uma autorização ausente de uma das fontes pode indicar atraso administrativo. Compare a origem e o horário disponíveis antes de atribuir uma causa.",
      visual: '<div class="archive-visual archive-version"><small>COMPARAÇÃO DE FONTES</small><div><b>LISTA OPERACIONAL</b><span>Versão consultada no posto</span></div><div><b>AUTORIZAÇÃO</b><span>Vigência a confirmar</span></div><i>DIFERENÇA OBSERVADA ≠ CAUSA CONFIRMADA</i></div>',
      note: "Algumas divergências se esclarecem. Outras continuam em revisão."
    },
    {
      classification: "REGISTRO DE PASSAGEM · REVISÃO EM CURSO",
      title: "As ocorrências",
      text: "Após a migração para o SIGA, foram observadas diferenças entre cópias locais e listas de serviço. Algumas têm explicação administrativa. Outras ainda aguardam conferência. Cada ocorrência deve ser avaliada pelas próprias evidências.",
      visual: '<div class="archive-visual archive-document"><small>ANEXO · CÓPIA DE SERVIÇO</small><b>HORÁRIOS NÃO CONCILIADOS</b><span>Origem: pendente de confirmação</span><span>Providência: comparar fontes disponíveis</span><i>SEM CONCLUSÃO DE AUTORIA</i></div>',
      note: "Nem todo dado divergente tem a mesma origem."
    },
    {
      classification: "CANAL OFICIAL · SUPERVISÃO INTERNA",
      title: "A cadeia de comando",
      text: "O Major Augusto Vasconcelos supervisiona a segurança interna e orienta o registro das ocorrências. A Capitã Joana Reis acompanha os procedimentos do posto; a Tenente Iara Monteiro responde por comunicações e sistemas. Orientações chegam pelos canais oficiais.",
      visual: '<div class="archive-visual archive-chain"><span>COMANDO CASN</span><b>MAJ. AUGUSTO VASCONCELOS</b><small>SUPERVISÃO DE SEGURANÇA INTERNA</small><div><i>CAP. JOANA REIS · POSTO</i><i>TEN. IARA MONTEIRO · COMUNICAÇÕES</i></div></div>',
      note: "Confirme o recebimento. Preserve a fonte e o horário."
    },
    {
      classification: "MODELO DE RELATÓRIO · SEGURANÇA INTERNA",
      title: "Registrar o que se sabe",
      text: "Um bom relatório separa o dado consultado da interpretação feita a partir dele. Indique as fontes, a decisão tomada e as dúvidas que permanecem. O comando pode encaminhar uma verificação, mas não deve receber uma hipótese como se fosse fato confirmado.",
      visual: '<div class="archive-visual archive-report"><small>RESUMO DE OCORRÊNCIA</small><b>FATO OBSERVADO</b><span>Fonte consultada e resultado</span><b>PENDENTE</b><span>Informação necessária para concluir</span><i>DESTINO · SUPERVISÃO DE SEGURANÇA INTERNA</i></div>',
      note: "O registro permite revisar a decisão sem depender da memória do operador."
    },
    {
      classification: "ÍNDICE INCOMPLETO · CIRCULAÇÃO RESTRITA",
      title: "O que não consta nos registros",
      text: "Os documentos disponíveis descrevem parte do que ocorreu. Nem sempre explicam por que duas fontes diferem, nem o que ficou fora do índice consultado. O trabalho começa com fatos verificáveis; as respostas, se existirem, precisam ser encontradas.",
      visual: '<div class="archive-visual archive-empty-record"><small>CAMPO DE ORIGEM</small><b>NÃO LOCALIZADO</b><span>Referência: verificar anexos e registros associados</span><i>ARQUIVO EM REVISÃO</i></div>',
      note: "O posto está pronto. Inicie o serviço quando receber a ordem."
    }
  ];

  let activeIndex = 0;
  let returnFocus = null;

  function render() {
    const slide = slides[activeIndex];
    const number = activeIndex + 1;
    document.getElementById("installation-archive-classification").textContent = slide.classification;
    pageLabel.textContent = `FOLHA ${String(number).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
    progress.style.width = `${(number / slides.length) * 100}%`;
    progressTrack.setAttribute("aria-valuemax", String(slides.length));
    progressTrack.setAttribute("aria-valuenow", String(number));
    slideContainer.innerHTML = `<div class="installation-archive-copy"><h3>${slide.title}</h3><p id="installation-archive-text">${slide.text}</p><small>${slide.note}</small></div>${slide.visual}`;
    previousButton.disabled = activeIndex === 0;
    nextButton.textContent = activeIndex === slides.length - 1 ? "ÚLTIMA FOLHA" : "PRÓXIMO →";
    nextButton.disabled = activeIndex === slides.length - 1;
  }

  function open() {
    activeIndex = 0;
    returnFocus = document.activeElement;
    render();
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    modal.querySelector("[data-insta llation-close]").focus();
  }

  function close() {
    if (!modal.classList.contains("open")) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    if (returnFocus?.focus) returnFocus.focus();
    returnFocus = null;
  }

  openButton.addEventListener("click", open);
  previousButton.addEventListener("click", () => {
    if (activeIndex > 0) { activeIndex--; render(); }
  });
  nextButton.addEventListener("click", () => {
    if (activeIndex < slides.length - 1) { activeIndex++; render(); }
  });
  modal.querySelectorAll("[data-installation-close]").forEach(button => button.addEventListener("click", close));
  modal.addEventListener("click", event => { if (event.target === modal) close(); });
  document.addEventListener("keydown", event => {
    if (!modal.classList.contains("open")) return;
    if (event.key === "Escape") { event.preventDefault(); close(); }
    else if (event.key === "ArrowRight" && activeIndex < slides.length - 1) { event.preventDefault(); activeIndex++; render(); }
    else if (event.key === "ArrowLeft" && activeIndex > 0) { event.preventDefault(); activeIndex--; render(); }
  });
})();
