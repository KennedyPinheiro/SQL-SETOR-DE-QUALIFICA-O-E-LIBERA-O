/* Relatórios diários da partida atual, separados da campanha narrativa permanente. */
(() => {
  const STORAGE_KEY = "sql-current-run-reports";

  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(value) ? value.filter(item => item && Number.isFinite(item.dayNumber)) : [];
    } catch (error) {
      console.warn("Não foi possível ler os relatórios da partida atual.", error);
      return [];
    }
  }

  function persist(reports) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
      return true;
    } catch (error) {
      console.warn("Não foi possível salvar os relatórios da partida atual.", error);
      return false;
    }
  }

  window.RunReports = Object.freeze({
    beginNewRun() {
      return persist([]);
    },
    add(report) {
      if (!report || !Number.isFinite(report.dayNumber)) return false;
      const reports = read();
      const savedReport = { ...report, completedAt: report.completedAt || new Date().toISOString() };
      const existingIndex = reports.findIndex(item => item.dayNumber === report.dayNumber);
      if (existingIndex >= 0) reports[existingIndex] = savedReport;
      else reports.push(savedReport);
      return persist(reports);
    },
    getAll() {
      return read().map(report => ({
        ...report,
        incidents: Array.isArray(report.incidents) ? [...report.incidents] : [],
        occurrences: Array.isArray(report.occurrences) ? [...report.occurrences] : []
      }));
    }
  });
})();
