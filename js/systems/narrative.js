/* ========================================
   GERENCIADOR NARRATIVO — S.Q.L.

   Mantém progressão e conteúdo desbloqueado fora
   das regras de investigação, decisão e eventos de jogo.
======================================== */

(() => {
  const STORAGE_KEY = "sql-narrative-progress";
  const STORAGE_VERSION = 1;

  // IDs de expediente seguem a documentação narrativa. Não contêm falas.
  const EXPEDITIONS = Object.freeze([
    Object.freeze({ id: "dia-01", title: "Integração" }),
    Object.freeze({ id: "dia-02", title: "Primeiras irregularidades" }),
    Object.freeze({ id: "dia-03", title: "Registros comprometidos" })
  ]);

  const eventDefinitions = new Map();
  let initialized = false;
  let state = createInitialState();

  function createInitialState() {
    return {
      version: STORAGE_VERSION,
      currentExpeditionId: null,
      completedExpeditionIds: [],
      unlockedDocumentIds: [],
      flags: {},
      triggeredEventIds: [],
      reports: {}
    };
  }

  function readStoredState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || saved.version !== STORAGE_VERSION) {
        return createInitialState();
      }

      return {
        ...createInitialState(),
        currentExpeditionId: isKnownExpedition(saved.currentExpeditionId)
          ? saved.currentExpeditionId
          : null,
        completedExpeditionIds: cleanKnownIds(saved.completedExpeditionIds),
        unlockedDocumentIds: cleanIds(saved.unlockedDocumentIds),
        flags: isPlainObject(saved.flags) ? saved.flags : {},
        triggeredEventIds: cleanIds(saved.triggeredEventIds),
        reports: isPlainObject(saved.reports) ? saved.reports : {}
      };
    } catch (error) {
      console.warn("Não foi possível ler a progressão narrativa.", error);
      return createInitialState();
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.warn("Não foi possível salvar a progressão narrativa.", error);
      return false;
    }
  }

  function isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function cleanIds(value) {
    return Array.isArray(value)
      ? [...new Set(value.filter(id => typeof id === "string" && id.trim()))]
      : [];
  }

  function cleanKnownIds(value) {
    const knownIds = new Set(EXPEDITIONS.map(expedition => expedition.id));
    return cleanIds(value).filter(id => knownIds.has(id));
  }

  function isKnownExpedition(id) {
    return typeof id === "string" && EXPEDITIONS.some(expedition => expedition.id === id);
  }

  function getExpedition(id) {
    return EXPEDITIONS.find(expedition => expedition.id === id) || null;
  }

  function getNextExpedition() {
    return EXPEDITIONS.find(expedition =>
      !state.completedExpeditionIds.includes(expedition.id)
    ) || null;
  }

  function getState() {
    return JSON.parse(JSON.stringify(state));
  }

  function initialize() {
    if (initialized) return getState();

    state = readStoredState();
    initialized = true;

    // Uma campanha nova começa no primeiro expediente; reiniciar a partida
    // não redefine o progresso já salvo.
    if (!state.currentExpeditionId && !state.completedExpeditionIds.length) {
      state.currentExpeditionId = EXPEDITIONS[0].id;
      persist();
    } else if (!state.currentExpeditionId) {
      state.currentExpeditionId = getNextExpedition()?.id ?? null;
      persist();
    }

    return getState();
  }

  function beginExpedition(id) {
    ensureInitialized();
    if (!isKnownExpedition(id) || state.completedExpeditionIds.includes(id)) return false;

    const next = getNextExpedition();
    if (!next || next.id !== id) return false;

    state.currentExpeditionId = id;
    persist();
    return true;
  }

  function completeExpedition(report = null) {
    ensureInitialized();
    const id = state.currentExpeditionId;
    if (!id || state.completedExpeditionIds.includes(id)) return false;

    state.completedExpeditionIds.push(id);
    if (report !== null && report !== undefined) {
      state.reports[id] = {
        data: report,
        completedAt: new Date().toISOString()
      };
    }

    state.currentExpeditionId = getNextExpedition()?.id ?? null;
    persist();
    return true;
  }

  function setFlag(key, value = true) {
    ensureInitialized();
    if (typeof key !== "string" || !key.trim()) return false;
    state.flags[key] = value;
    persist();
    return true;
  }

  function unlockDocument(id) {
    ensureInitialized();
    if (typeof id !== "string" || !id.trim()) return false;
    if (!state.unlockedDocumentIds.includes(id)) {
      state.unlockedDocumentIds.push(id);
      persist();
    }
    return true;
  }

  function registerEvent(definition) {
    if (!definition || typeof definition.id !== "string" ||
        typeof definition.condition !== "function") return false;

    eventDefinitions.set(definition.id, {
      once: definition.once !== false,
      condition: definition.condition,
      payload: definition.payload ?? null
    });
    return true;
  }

  function evaluateEvents(context = {}) {
    ensureInitialized();
    const triggered = [];

    eventDefinitions.forEach((definition, id) => {
      if (definition.once && state.triggeredEventIds.includes(id)) return;

      try {
        if (!definition.condition(context, getState())) return;
        triggered.push({ id, payload: definition.payload });
        if (definition.once) state.triggeredEventIds.push(id);
      } catch (error) {
        console.error(`Falha ao avaliar evento narrativo "${id}".`, error);
      }
    });

    if (triggered.some(event => eventDefinitions.get(event.id)?.once)) persist();
    return triggered;
  }

  function resetProgress() {
    state = createInitialState();
    initialized = true;
    state.currentExpeditionId = EXPEDITIONS[0].id;
    persist();
    return getState();
  }

  function ensureInitialized() {
    if (!initialized) initialize();
  }

  window.NarrativeManager = Object.freeze({
    initialize,
    getState,
    getExpeditions: () => EXPEDITIONS.map(expedition => ({ ...expedition })),
    beginExpedition,
    completeExpedition,
    setFlag,
    unlockDocument,
    registerEvent,
    evaluateEvents,
    resetProgress
  });
})();
