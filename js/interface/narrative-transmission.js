/* ========================================
   INTERFACE DE TRANSMISSÕES NARRATIVAS
======================================== */

(() => {
  const modal = document.getElementById("narrative-transmission");
  if (!modal) return;

  const sender = document.getElementById("narrative-transmission-sender");
  const rank = document.getElementById("narrative-transmission-rank");
  const sector = document.getElementById("narrative-transmission-sector");
  const channel = document.getElementById("narrative-transmission-channel");
  const visibleText = document.getElementById("narrative-transmission-text");
  const accessibleText = document.getElementById("narrative-transmission-accessible");
  const counter = document.getElementById("narrative-transmission-counter");
  const advanceButton = modal.querySelector("[data-transmission-advance]");
  const speedButton = modal.querySelector("[data-transmission-speed]");
  const closeButtons = modal.querySelectorAll("[data-transmission-close]");
  const cursor = modal.querySelector(".transmission-cursor");

  const queue = [];
  let activeTransmission = null;
  let timerId = null;
  let characterIndex = 0;
  let fastText = false;
  let returnFocus = null;
  let isOpen = false;
  let closeCallbacks = [];

  function normalizeTransmission(input) {
    if (!input || typeof input !== "object") return null;
    const text = typeof input.text === "string" ? input.text.trim() : "";
    if (!text) return null;

    return {
      sender: String(input.sender || "COMANDO"),
      rank: String(input.rank || ""),
      sector: String(input.sector || "ORIGEM NÃO IDENTIFICADA"),
      channel: String(input.channel || "RÁDIO INTERNO · CANAL DE SEGURANÇA"),
      text,
      pace: Number.isFinite(input.pace) ? Math.max(8, Math.min(120, input.pace)) : 28
    };
  }

  function animationsEnabled() {
    if (document.body.classList.contains("reduce-motion")) return false;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
    return window.getSqlSettings?.().animations !== false;
  }

  function enqueue(transmissions, options = {}) {
    const items = Array.isArray(transmissions) ? transmissions : [transmissions];
    const validItems = items.map(normalizeTransmission).filter(Boolean);
    if (validItems.length && typeof options.onClose === "function") {
      closeCallbacks.push(options.onClose);
    }
    validItems.forEach(item => queue.push(item));
    if (!isOpen && queue.length) presentNext();
    else if (isOpen) {
      counter.textContent = `${queue.length + 1} MENSAGENS NA SEQUÊNCIA`;
      if (timerId === null) updateAdvanceLabel();
    }
    return validItems.length;
  }

  function presentNext() {
    stopTyping();
    activeTransmission = queue.shift() || null;
    if (!activeTransmission) {
      closeTransmission();
      return;
    }

    if (!isOpen) {
      returnFocus = document.activeElement;
      isOpen = true;
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
    }

    sender.textContent = activeTransmission.sender;
    rank.textContent = activeTransmission.rank || "COMUNICAÇÃO OFICIAL";
    sector.textContent = activeTransmission.sector;
    channel.textContent = activeTransmission.channel;
    visibleText.textContent = "";
    accessibleText.textContent = activeTransmission.text;
    characterIndex = 0;
    fastText = false;
    speedButton.textContent = "ACELERAR TEXTO";
    speedButton.disabled = false;
    counter.textContent = queue.length
      ? `${queue.length + 1} MENSAGENS NA SEQUÊNCIA`
      : "CANAL ABERTO";
    cursor.classList.remove("is-hidden");
    updateAdvanceLabel();
    advanceButton.focus();

    if (animationsEnabled()) typeNextCharacter();
    else revealAllText();
  }

  function typeNextCharacter() {
    if (!activeTransmission || !isOpen) return;
    const characters = Array.from(activeTransmission.text);
    if (characterIndex >= characters.length) {
      finishTyping();
      return;
    }

    visibleText.textContent += characters[characterIndex++];
    const display = modal.querySelector(".transmission-display");
    display.scrollTop = display.scrollHeight;
    timerId = window.setTimeout(typeNextCharacter, fastText ? 8 : activeTransmission.pace);
  }

  function revealAllText() {
    stopTyping();
    if (!activeTransmission) return;
    visibleText.textContent = activeTransmission.text;
    characterIndex = Array.from(activeTransmission.text).length;
    const display = modal.querySelector(".transmission-display");
    display.scrollTop = display.scrollHeight;
    finishTyping();
  }

  function finishTyping() {
    stopTyping();
    cursor.classList.add("is-hidden");
    speedButton.textContent = "TEXTO COMPLETO";
    speedButton.disabled = true;
    updateAdvanceLabel();
  }

  function updateAdvanceLabel() {
    if (timerId !== null) advanceButton.textContent = "AVANÇAR";
    else if (queue.length) advanceButton.textContent = "PRÓXIMA MENSAGEM";
    else advanceButton.textContent = "ENCERRAR CANAL";
  }

  function stopTyping() {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  }

  function advance() {
    if (!activeTransmission) return;
    if (timerId !== null) {
      revealAllText();
      return;
    }
    if (queue.length) {
      presentNext();
      return;
    }
    closeTransmission("completed");
  }

  function accelerate() {
    if (!activeTransmission || timerId === null || fastText) return;
    fastText = true;
    speedButton.textContent = "TEXTO ACELERADO";
    stopTyping();
    typeNextCharacter();
  }

  function closeTransmission(reason = "dismissed") {
    stopTyping();
    queue.length = 0;
    activeTransmission = null;
    isOpen = false;
    fastText = false;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    speedButton.disabled = false;
    if (returnFocus && typeof returnFocus.focus === "function") returnFocus.focus();
    returnFocus = null;

    const callbacks = closeCallbacks;
    closeCallbacks = [];
    callbacks.forEach(callback => {
      try {
        callback({ reason });
      } catch (error) {
        console.error("Falha ao concluir uma sequência de transmissão.", error);
      }
    });
  }

  advanceButton.addEventListener("click", advance);
  speedButton.addEventListener("click", accelerate);
  closeButtons.forEach(button => button.addEventListener("click", () => closeTransmission("dismissed")));

  modal.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      if (timerId !== null) revealAllText();
      else closeTransmission("dismissed");
      return;
    }

    if (event.key === "Tab") {
      const focusable = [...modal.querySelectorAll("button:not(:disabled)")];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  window.NarrativeTransmission = Object.freeze({
    show: enqueue,
    close: () => closeTransmission("dismissed"),
    isOpen: () => isOpen,
    pendingCount: () => queue.length
  });
})();
