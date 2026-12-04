/* ========================================
 *  HOME — S.Q.L.
 * ======================================== */

const modes = {
    classico: { label: "CLÁSSICO" },
    falha: { label: "FALHA DO SISTEMA" }
};

const difficultyDetails = {
    classico: {
        facil: "5 vidas · 5 consultas · meta 1",
        normal: "3 vidas · 4 consultas · meta 2",
        dificil: "1 vida · 4 consultas · meta 3"
    },
    falha: {
        facil: "5 vidas",
        normal: "3 vidas",
        dificil: "1 vida"
    }
};

let selectedMode = null;
let selectedDifficulty = null;
let startingGame = false;

const startScreen = document.getElementById("start-screen");
const serviceConfigTrigger = document.getElementById("open-service-config");
const serviceConfigModal = document.getElementById("service-config-modal");
const serviceConfigStart = document.getElementById("service-config-start");
const serviceModeButtons = [...document.querySelectorAll(".service-mode-choice")];
const difficultyButtons = [...document.querySelectorAll(".difficulty-card")];

function getHomeSettings() {
    return window.getSqlSettings?.() ?? {
        animations: true
    };
}

function animationsEnabled() {
    return getHomeSettings().animations !== false &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* Inicialização da interface */
if (startScreen && animationsEnabled()) {
    startScreen.classList.add("home-boot");
}

const finalIntroCard = startScreen?.querySelector(".mode-options > :last-child");
finalIntroCard?.addEventListener("animationend", event => {
    if (event.animationName === "card-enter") startScreen.classList.remove("home-boot");
}, { once: true });

window.addEventListener("sql-settings-changed", event => {
    if (event.detail?.animations === false) startScreen?.classList.remove("home-boot");
});

const motionPreference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
motionPreference?.addEventListener?.("change", event => {
    if (event.matches) startScreen?.classList.remove("home-boot");
});

/* Seleção explícita de modo e dificuldade no painel de configuração. */
function updateServiceConfig() {
    serviceModeButtons.forEach(button => {
        const selected = button.dataset.mode === selectedMode;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });

    difficultyButtons.forEach(button => {
        const selected = button.dataset.difficulty === selectedDifficulty;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
        const detail = difficultyDetails[selectedMode]?.[button.dataset.difficulty];
        const small = button.querySelector("small");
        if (small) small.textContent = detail || "Parâmetros conforme o modo selecionado";
    });

    if (serviceConfigStart) serviceConfigStart.disabled = !(selectedMode && selectedDifficulty);
}

function resetServiceConfig() {
    selectedMode = null;
    selectedDifficulty = null;
    updateServiceConfig();
}

function openServiceConfig() {
    if (!serviceConfigModal) return;
    resetServiceConfig();
    serviceConfigModal.classList.add("open");
    serviceConfigModal.setAttribute("aria-hidden", "false");
    serviceModeButtons[0]?.focus();
}

function closeServiceConfig(restoreFocus = true) {
    if (!serviceConfigModal) return;
    serviceConfigModal.classList.remove("open");
    serviceConfigModal.setAttribute("aria-hidden", "true");
    if (restoreFocus) serviceConfigTrigger?.focus();
}

function selectMode(mode) {
    if (!modes[mode]) return;
    selectedMode = mode;
    updateServiceConfig();
}

function selectDifficulty(difficulty) {
    if (!difficultyDetails.classico[difficulty]) return;
    selectedDifficulty = difficulty;
    updateServiceConfig();
}

/* Inicialização da partida */
function startGame() {
    if (startingGame || !selectedMode || !selectedDifficulty) return;

    startingGame = true;
    closeServiceConfig(false);

    window.RunReports?.beginNewRun();

    if (serviceConfigStart) serviceConfigStart.disabled = true;

    const destination = `game.html?mode=${selectedMode}&difficulty=${selectedDifficulty}`;

    if (!startScreen || !animationsEnabled()) {
        window.location.href = destination;
        return;
    }

    startScreen.classList.add("is-shutting-down");

    setTimeout(() => {
        window.location.href = destination;
    }, 650);
}

/* Eventos do painel de configuração */
serviceConfigTrigger?.addEventListener("click", openServiceConfig);
serviceModeButtons.forEach(button => {
    button.addEventListener("click", () => selectMode(button.dataset.mode));
});

difficultyButtons.forEach(button => {
    button.addEventListener("click", () => selectDifficulty(button.dataset.difficulty));
});

serviceConfigStart?.addEventListener("click", startGame);
serviceConfigModal?.addEventListener("click", event => {
    if (event.target === serviceConfigModal || event.target.closest("[data-service-config-close]")) {
        closeServiceConfig();
    }
});
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && serviceConfigModal?.classList.contains("open")) {
        closeServiceConfig();
    }
});
updateServiceConfig();

/* ========================================
 *  MODAL DE AJUDA
 * ======================================== */

function openHomeHelpModal() {
    const modal = document.getElementById('home-help-modal');

    if (!modal) return;

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
}

function closeHomeHelpModal() {
    const modal = document.getElementById('home-help-modal');

    if (!modal) return;

    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
}

/* Fechar ao clicar fora do conteúdo */
document.getElementById('home-help-modal')?.addEventListener('click', (event) => {
    if (event.target.id === 'home-help-modal') {
        closeHomeHelpModal();
    }
});
