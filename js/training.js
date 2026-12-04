/* Navegação estática das lições do C.I.O.; não registra progresso nem executa SQL. */
(() => {
  if (new URLSearchParams(window.location.search).has("embedded")) document.body.classList.add("training-embedded");
  const lessons = window.CIOTrainingLessons;
  const tabList = document.getElementById("training-level-tabs");
  const content = document.getElementById("training-lesson-content");
  const counter = document.getElementById("training-lesson-counter");
  const navigationCount = document.getElementById("training-navigation-count");
  const previousButton = document.getElementById("training-previous");
  const nextButton = document.getElementById("training-next");
  const mobileLevelNavigation = window.matchMedia?.("(max-width: 700px)");

  if (!Array.isArray(lessons) || lessons.length !== 5 || !tabList || !content) {
    if (content) content.textContent = "O conteúdo de instrução não pôde ser carregado.";
    return;
  }

  let activeIndex = 0;
  const tabs = [];
  const panels = [];

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function appendInlineText(parent, text) {
    const parts = String(text).split(/(`[^`]+`)/g);
    parts.forEach(part => {
      if (part.startsWith("`") && part.endsWith("`")) {
        parent.append(makeElement("code", "", part.slice(1, -1)));
      } else if (part) {
        parent.append(document.createTextNode(part));
      }
    });
  }

  function renderBlock(block, parent) {
    if (block.type === "p") {
      const paragraph = makeElement("p");
      appendInlineText(paragraph, block.text);
      parent.append(paragraph);
      return;
    }

    if (block.type === "list") {
      const list = makeElement("ul", "training-lesson-list");
      block.items.forEach(([label, description]) => {
        const item = makeElement("li");
        const strong = makeElement("strong", "", `${label} — `);
        item.append(strong, document.createTextNode(description));
        list.append(item);
      });
      parent.append(list);
      return;
    }

    if (block.type === "callout") {
      const callout = makeElement("aside", "training-callout");
      callout.append(makeElement("strong", "training-callout-label", block.label));
      callout.append(makeElement("p", "", block.text));
      parent.append(callout);
      return;
    }

    if (block.type === "code") {
      const card = makeElement("div", "training-code-card");
      card.append(makeElement("span", "training-code-label", block.label));
      const pre = makeElement("pre");
      pre.append(makeElement("code", "", block.code));
      card.append(pre);
      if (block.analysis) card.append(makeElement("p", "training-code-analysis", block.analysis));
      parent.append(card);
    }
  }

  function createLesson(lesson, index) {
    const panel = makeElement("article", "training-lesson-panel");
    panel.id = `training-panel-${index + 1}`;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", `training-tab-${index + 1}`);
    panel.tabIndex = 0;

    const header = makeElement("header", "training-lesson-header");
    header.append(makeElement("small", "", lesson.subtitle));
    header.append(makeElement("h2", "", lesson.title));
    header.append(makeElement("p", "", lesson.intro));
    panel.append(header);

    const sectionTabList = makeElement("div", "training-section-tabs");
    sectionTabList.setAttribute("role", "tablist");
    sectionTabList.setAttribute("aria-label", `Seções de ${lesson.title}`);
    const sectionArea = makeElement("div", "training-section-panel-area");
    const sectionTabs = [];
    const sectionPanels = [];

    function selectSection(sectionIndex, moveFocus = false) {
      sectionTabs.forEach((tab, tabIndex) => {
        const selected = tabIndex === sectionIndex;
        tab.setAttribute("aria-selected", String(selected));
        tab.tabIndex = selected ? 0 : -1;
        sectionPanels[tabIndex].hidden = !selected;
      });
      if (moveFocus) sectionTabs[sectionIndex].focus();
    }

    lesson.sections.forEach((sectionData, sectionIndex) => {
      const sectionTab = makeElement("button", "training-section-tab", sectionData.title);
      sectionTab.type = "button";
      sectionTab.id = `training-section-tab-${index + 1}-${sectionIndex + 1}`;
      sectionTab.setAttribute("role", "tab");
      sectionTab.setAttribute("aria-controls", `training-section-panel-${index + 1}-${sectionIndex + 1}`);
      sectionTab.setAttribute("aria-selected", "false");
      sectionTab.tabIndex = -1;
      sectionTab.addEventListener("click", () => selectSection(sectionIndex));
      sectionTabList.append(sectionTab);
      sectionTabs.push(sectionTab);

      const section = makeElement("section", "training-lesson-section");
      section.id = `training-section-panel-${index + 1}-${sectionIndex + 1}`;
      section.setAttribute("role", "tabpanel");
      section.setAttribute("aria-labelledby", sectionTab.id);
      section.tabIndex = 0;
      section.append(makeElement("h3", "", sectionData.title));
      sectionData.blocks.forEach(block => renderBlock(block, section));
      sectionArea.append(section);
      sectionPanels.push(section);
    });

    sectionTabList.addEventListener("keydown", event => {
      let targetIndex = null;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") targetIndex = (sectionTabs.findIndex(tab => tab.getAttribute("aria-selected") === "true") + 1) % sectionTabs.length;
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") targetIndex = (sectionTabs.findIndex(tab => tab.getAttribute("aria-selected") === "true") - 1 + sectionTabs.length) % sectionTabs.length;
      if (event.key === "Home") targetIndex = 0;
      if (event.key === "End") targetIndex = sectionTabs.length - 1;
      if (targetIndex !== null) {
        event.preventDefault();
        selectSection(targetIndex, true);
      }
    });
    selectSection(0);
    panel.append(sectionTabList, sectionArea);

    const summary = makeElement("div", "training-summary");
    summary.append(makeElement("strong", "", "SÍNTESE DO NÍVEL"));
    summary.append(document.createTextNode(lesson.summary));
    panel.append(summary);
    return panel;
  }

  lessons.forEach((lesson, index) => {
    const tab = makeElement("button", "training-level-tab");
    tab.type = "button";
    tab.id = `training-tab-${index + 1}`;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", `training-panel-${index + 1}`);
    tab.setAttribute("aria-selected", "false");
    tab.tabIndex = -1;
    tab.append(makeElement("span", "training-tab-number", String(index + 1).padStart(2, "0")));
    tab.append(makeElement("span", "training-tab-label", lesson.title));
    const topic = lesson.subtitle.split("·").slice(1).join("·").trim();
    tab.append(makeElement("span", "training-tab-summary", topic));
    tab.append(makeElement("span", "training-tab-state", "DISPONÍVEL"));
    tab.addEventListener("click", () => selectLesson(index));
    tabList.append(tab);
    tabs.push(tab);
    panels.push(createLesson(lesson, index));
  });

  function syncLevelTabOrientation() {
    tabList.setAttribute("aria-orientation", mobileLevelNavigation?.matches ? "horizontal" : "vertical");
  }
  syncLevelTabOrientation();
  mobileLevelNavigation?.addEventListener?.("change", syncLevelTabOrientation);

  function selectLesson(index, moveFocus = false) {
    activeIndex = Math.max(0, Math.min(lessons.length - 1, index));
    tabs.forEach((tab, tabIndex) => {
      const selected = tabIndex === activeIndex;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    panels.forEach((panel, panelIndex) => {
      panel.hidden = panelIndex !== activeIndex;
    });
    counter.textContent = `${lessons[activeIndex].subtitle} · CONTEÚDO DE CONSULTA`;
    navigationCount.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(lessons.length).padStart(2, "0")}`;
    previousButton.disabled = activeIndex === 0;
    nextButton.disabled = activeIndex === lessons.length - 1;
    if (moveFocus) tabs[activeIndex].focus();
  }

  tabList.addEventListener("keydown", event => {
    let targetIndex = null;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") targetIndex = (activeIndex + 1) % lessons.length;
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") targetIndex = (activeIndex - 1 + lessons.length) % lessons.length;
    if (event.key === "Home") targetIndex = 0;
    if (event.key === "End") targetIndex = lessons.length - 1;
    if (targetIndex !== null) {
      event.preventDefault();
      selectLesson(targetIndex, true);
    }
  });

  previousButton.addEventListener("click", () => selectLesson(activeIndex - 1));
  nextButton.addEventListener("click", () => selectLesson(activeIndex + 1));
  content.replaceChildren(...panels);
  selectLesson(0);
})();
