/* Progressão efêmera e sequencial do nível ativo. */
(() => {
  const missions = window.CIOTrainingMissions;
  const orderedIds = Object.values(missions).sort((a, b) => a.order - b.order).map(mission => mission.id);
  const completed = new Set();

  function canAccess(missionId) {
    const index = orderedIds.indexOf(missionId);
    return index === 0 || (index > 0 && completed.has(orderedIds[index - 1]));
  }

  function markComplete(missionId) {
    if (!canAccess(missionId)) return false;
    completed.add(missionId);
    return true;
  }

  function recordAssessment(missionId, status) {
    return status === "complete" && markComplete(missionId);
  }

  function getState(missionId) {
    if (completed.has(missionId)) return "complete";
    return canAccess(missionId) ? "available" : "locked";
  }

  function resetFrom(missionId) {
    const index = orderedIds.indexOf(missionId);
    if (index < 0) return;
    orderedIds.slice(index).forEach(id => completed.delete(id));
  }

  function snapshot() {
    return orderedIds.map(id => ({ id, state: getState(id) }));
  }

  window.CIOTrainingProgression = Object.freeze({ orderedIds: Object.freeze(orderedIds), canAccess, markComplete, recordAssessment, getState, resetFrom, snapshot });
})();
