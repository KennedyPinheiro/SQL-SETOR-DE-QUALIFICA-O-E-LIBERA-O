const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const alasql = require("alasql");

assert.equal(alasql.version, "4.23.5", "suite must use the version loaded by cio-prototype.html");

const context = vm.createContext({ window: { alasql }, alasql, structuredClone });
for (const file of ["training-missions.js", "training-progression.js", "training-hints.js", "training-database.js", "training-evaluator.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", "cio", file), "utf8"), context, { filename: file });
}
const { CIOTrainingMissions: missions, CIOTrainingProgression: progression, CIOTrainingHints: hints,
  CIOPrototypeDatabase: database, CIOPrototypeEvaluator: evaluator } = context.window;
const report = [];
function check(name, fn) {
  fn();
  report.push(`PASS ${name}`);
}
function runMission(missionId, sql) {
  const validated = evaluator.validate(sql, missionId);
  assert.equal(validated.allowed, true, validated.message);
  const result = database.getDatabase(missionId).exec(validated.sql);
  return { validated, result, assessment: evaluator.evaluate(missionId, validated, result, {}) };
}

check("Nível 1 abre somente a missão 01", () => {
  assert.equal(progression.getState("reconhecimento"), "available");
  assert.equal(progression.getState("identificacao"), "locked");
  assert.equal(progression.getState("localizacao"), "locked");
  assert.equal(progression.getState("triagem"), "locked");
  assert.equal(missions.reconhecimento.initialSql, "", "the editor must not reveal the full answer");
  assert.equal(progression.markComplete("localizacao"), false);
});

check("missão 01 exige SELECT * e reconhece todos os registros", () => {
  const mission = missions.reconhecimento;
  const correct = runMission(mission.id, "SELECT * FROM pessoal");
  assert.equal(correct.result.length, 5);
  assert.equal(correct.assessment.status, "complete");
  assert.equal(progression.recordAssessment(mission.id, correct.assessment.status), true);
  assert.equal(progression.getState("identificacao"), "available");
  progression.recordAssessment(mission.id, "complete");
  assert.equal(progression.getState("localizacao"), "locked", "replaying mission 01 must not skip mission 02");
  assert.equal(progression.recordAssessment("identificacao", "incorrect"), false);
  assert.equal(progression.getState("localizacao"), "locked");
  const explicitColumns = evaluator.validate("SELECT id_doc, nome, patente, setor, situacao, alojamento FROM pessoal", mission.id);
  assert.equal(explicitColumns.allowed, true);
  const incomplete = database.getDatabase(mission.id).exec(explicitColumns.sql);
  assert.equal(evaluator.evaluate(mission.id, explicitColumns, incomplete, {}).status, "incomplete");
});

check("missão 02 exige campos e valores de identificação", () => {
  const mission = missions.identificacao;
  assert.equal(progression.getState(mission.id), "available");
  const correct = runMission(mission.id, "SELECT id_doc, nome, patente FROM pessoal");
  assert.equal(correct.assessment.status, "complete");
  const wrongColumns = runMission(mission.id, "SELECT nome, patente FROM pessoal");
  assert.equal(wrongColumns.assessment.status, "incomplete");
  const wrongData = runMission(mission.id, "SELECT id_doc, nome, setor AS patente FROM pessoal");
  assert.equal(wrongData.assessment.status, "incorrect");
  progression.recordAssessment(mission.id, correct.assessment.status);
});

check("missão 03 exige localização filtrada e aceita equivalência semântica", () => {
  const mission = missions.localizacao;
  assert.equal(progression.getState(mission.id), "available");
  const missingWhere = evaluator.validate("SELECT id_doc, nome, patente FROM pessoal", mission.id);
  assert.equal(missingWhere.allowed, true);
  const allRows = database.getDatabase(mission.id).exec(missingWhere.sql);
  assert.equal(evaluator.evaluate(mission.id, missingWhere, allRows, {}).status, "missing_filter");

  const equivalentSql = "SELECT p.id_doc, p.nome AS nome, p.patente FROM pessoal AS p WHERE 'SIGA-4103' = p.id_doc; -- conferência";
  const equivalent = runMission(mission.id, equivalentSql);
  assert.equal(equivalent.assessment.status, "complete");
  assert.equal(equivalent.result.length, 1);
  assert.equal(equivalent.result[0].nome, "Joana Reis");
  progression.recordAssessment(mission.id, equivalent.assessment.status);
});

check("missão N2-01 filtra por igualdade e exige WHERE", () => {
  assert.equal(progression.getState("triagem"), "available");
  const mission = missions.triagem;
  const correct = runMission(mission.id, "SELECT id_doc, nome, patente FROM pessoal_investigacao WHERE patente = 'Sargento'");
  assert.equal(correct.assessment.status, "complete");
  assert.deepEqual(Array.from(correct.result, row => row.id_doc), ["SIGA-5201", "SIGA-5204"]);
  const unfiltered = evaluator.validate("SELECT id_doc, nome, patente FROM pessoal_investigacao", mission.id);
  assert.equal(evaluator.evaluate(mission.id, unfiltered, database.getDatabase(mission.id).exec(unfiltered.sql), {}).status, "missing_filter");
  progression.recordAssessment(mission.id, correct.assessment.status);
  assert.equal(progression.getState("dupla_condicao"), "available");
});

check("missão N2-02 distingue AND de OR e confere ambos os critérios", () => {
  const mission = missions.dupla_condicao;
  const andResult = runMission(mission.id, "SELECT id_doc, nome, patente FROM pessoal_investigacao WHERE setor = 'Logística' AND situacao = 'Ativo'");
  const orResult = runMission(mission.id, "SELECT id_doc, nome, patente FROM pessoal_investigacao WHERE setor = 'Logística' OR situacao = 'Ativo'");
  assert.equal(andResult.result.length, 2);
  assert.equal(orResult.result.length, 5);
  assert.equal(andResult.assessment.status, "complete");
  assert.equal(orResult.assessment.status, "logic_incorrect");
  const oneCondition = runMission(mission.id, "SELECT id_doc, nome, patente FROM pessoal_investigacao WHERE setor = 'Logística'");
  assert.equal(oneCondition.assessment.status, "missing_filter");
  progression.recordAssessment(mission.id, andResult.assessment.status);
  assert.equal(progression.getState("investigacao_alternativa"), "available");
});

check("missão N2-03 exige OR e retorna a união das alternativas", () => {
  const mission = missions.investigacao_alternativa;
  const correct = runMission(mission.id, "SELECT id_doc, nome, patente FROM pessoal_investigacao WHERE patente = 'Sargento' OR setor = 'Logística'");
  const andResult = runMission(mission.id, "SELECT id_doc, nome, patente FROM pessoal_investigacao WHERE patente = 'Sargento' AND setor = 'Logística'");
  assert.equal(correct.result.length, 4);
  assert.equal(correct.assessment.status, "complete");
  assert.equal(andResult.assessment.status, "logic_incorrect");
  progression.recordAssessment(mission.id, correct.assessment.status);
  assert.equal(progression.getState("cruzamento_criterios"), "available");
});

check("missão N2-04 avalia precedência e exige agrupamento lógico", () => {
  const mission = missions.cruzamento_criterios;
  const grouped = runMission(mission.id, "SELECT p.id_doc, p.nome AS nome, p.patente FROM pessoal_investigacao AS p WHERE (p.patente = 'Sargento' OR p.setor = 'Logística') AND p.situacao = 'Ativo'");
  const ungrouped = runMission(mission.id, "SELECT id_doc, nome, patente FROM pessoal_investigacao WHERE situacao = 'Ativo' AND patente = 'Sargento' OR setor = 'Logística'");
  assert.equal(grouped.assessment.status, "complete");
  assert.equal(grouped.result.length, 3);
  assert.equal(ungrouped.result.length, 4);
  assert.equal(ungrouped.assessment.status, "logic_incorrect");
  progression.recordAssessment(mission.id, grouped.assessment.status);
  assert.equal(progression.getState("cruzamento_criterios"), "complete");
});

check("progressão e repetição não liberam etapas indevidas", () => {
  const states = () => Array.from(progression.snapshot(), item => item.state);
  assert.deepEqual(states(), ["complete", "complete", "complete", "complete", "complete", "complete", "complete"]);
  assert.equal(progression.markComplete("reconhecimento"), true);
  assert.deepEqual(states(), ["complete", "complete", "complete", "complete", "complete", "complete", "complete"]);
  progression.resetFrom("investigacao_alternativa");
  assert.deepEqual(states(), ["complete", "complete", "complete", "complete", "complete", "available", "locked"]);
  progression.resetFrom("identificacao");
  assert.deepEqual(states(), ["complete", "available", "locked", "locked", "locked", "locked", "locked"]);
  assert.equal(progression.recordAssessment("triagem", "complete"), false);
});

check("dicas avançam gradualmente e param no limite", () => {
  ["localizacao", "triagem", "dupla_condicao", "investigacao_alternativa", "cruzamento_criterios"].forEach(missionId => {
    hints.reset(missionId);
    assert.equal(hints.next(missionId).used, 1);
    assert.equal(hints.next(missionId).used, 2);
    assert.equal(hints.next(missionId).used, 3);
    assert.equal(hints.next(missionId), null);
    hints.reset(missionId);
    assert.equal(hints.used(missionId), 0);
  });
});

check("reiniciar a base restaura dados e mantém a base compartilhada entre as etapas", () => {
  const db1 = database.getDatabase("reconhecimento");
  const db2 = database.getDatabase("identificacao");
  const db3 = database.getDatabase("localizacao");
  const dbN2 = database.getDatabase("triagem");
  assert.equal(db1, db2);
  assert.equal(db2, db3);
  assert.equal(db3, dbN2, "Nível 2 reuses the training Database instance");
  db1.exec("UPDATE pessoal SET nome = 'Registro de teste' WHERE id_doc = 'SIGA-4101'");
  database.resetMission("reconhecimento");
  assert.equal(database.getSnapshot("identificacao", "pessoal")[0].nome, "Helena Duarte");
  assert.equal(database.getInitialSnapshot("localizacao").pessoal.length, 5);
  assert.equal(database.getSnapshot("triagem", "pessoal_investigacao").length, 6);
});

check("sintaxe quebrada, múltiplas instruções, subconsulta e tabela externa são recusadas", () => {
  const syntaxError = evaluator.validate("SELECT FROM", "reconhecimento");
  assert.equal(syntaxError.status, "syntax_error");
  assert.match(syntaxError.message, /não conseguiu interpretar/);
  assert.equal(evaluator.validate("SELECT * FROM pessoal; SELECT * FROM pessoal", "reconhecimento").allowed, false);
  assert.equal(evaluator.validate("SELECT id_doc FROM pessoal WHERE id_doc IN (SELECT id_doc FROM pessoal)", "localizacao").allowed, false);
  assert.equal(evaluator.validate("SELECT * FROM sql_cio_training_level_1.pessoal", "reconhecimento").allowed, false);
  assert.equal(evaluator.validate("SELECT UPPER(nome) FROM pessoal", "reconhecimento").allowed, false);
});

check("comentários, espaços, caixa e aliases não divergem entre validação e execução", () => {
  const sql = "  select p.id_doc AS id_doc, p.nome AS nome, p.patente AS patente FROM pessoal p WHERE p.id_doc = 'SIGA-4103' /* ordem */ ; -- fim  ";
  const validated = evaluator.validate(sql, "localizacao");
  assert.equal(validated.allowed, true, validated.message);
  assert.equal(validated.sql, sql.trim());
  assert.equal(database.getDatabase("localizacao").exec(validated.sql).length, 1);
  assert.equal(evaluator.validate("SELECT id_doc, nome, patente FROM pessoal WHERE id_doc = 'SIGA-4103' LIMIT 41", "localizacao").allowed, false);
});

console.log(report.join("\n"));
