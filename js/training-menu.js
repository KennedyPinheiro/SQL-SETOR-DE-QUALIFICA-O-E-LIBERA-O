/* Menu de navegação do C.I.O.; independente da navegação entre as lições. */
(() => {
  const trigger = document.getElementById("training-menu-trigger");
  const modal = document.getElementById("training-menu-modal");
  const closeButton = modal?.querySelector("[data-training-menu-close]");

  if (!trigger || !modal) return;

  function openMenu() {
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    closeButton?.focus();
  }

  function closeMenu(restoreFocus = true) {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    if (restoreFocus) trigger.focus();
  }

  trigger.addEventListener("click", openMenu);
  modal.addEventListener("click", event => {
    if (event.target === modal || event.target.closest("[data-training-menu-close]")) {
      closeMenu();
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && modal.classList.contains("open")) closeMenu();
  });
})();
