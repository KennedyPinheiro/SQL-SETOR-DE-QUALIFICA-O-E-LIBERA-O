/* Entrega sequencial de pistas por missão, sem persistência entre sessões. */
(() => {
  const missions = window.CIOTrainingMissions;
  const counters = new Map();

  function next(missionId) {
    const mission = missions[missionId];
    if (!mission) return null;
    const index = counters.get(missionId) || 0;
    if (index >= mission.hints.length) return null;
    counters.set(missionId, index + 1);
    return { text: mission.hints[index], used: index + 1, total: mission.hints.length };
  }

  function used(missionId) {
    return counters.get(missionId) || 0;
  }

  function reset(missionId) {
    counters.delete(missionId);
  }

  window.CIOTrainingHints = Object.freeze({ next, used, reset });
})();
