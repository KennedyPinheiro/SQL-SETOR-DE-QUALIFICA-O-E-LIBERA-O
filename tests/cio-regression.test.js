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
  const db = database.getDatabase(missionId);
  const before = database.getCurrentSnapshot(missionId);
  let result;
  try {
    result = db.exec(validated.sql);
  } catch (error) {
    const after = database.getCurrentSnapshot(missionId);
    if (validated.kind !== "SELECT") database.recordMutation(missionId, validated, before, after, true);
    return { validated, error, before, after, assessment: { status: "error", message: error.message } };
  }
  const after = database.getCurrentSnapshot(missionId);
  if (validated.kind !== "SELECT") database.recordMutation(missionId, validated, before, after);
  const integrityViolation = database.inspectIntegrity(missionId, after);
  return { validated, result, before, after, assessment: evaluator.evaluate(missionId, validated, result, {
    initial: database.getInitialSnapshot(missionId), before, after, integrityViolation,
    mutationHistory: database.getMutationHistory(missionId)
  }) };
}

check("Nível 1 abre somente a missão 01", () => {
  assert.equal(progression.getState("reconhecimento"), "available");
  assert.equal(progression.getState("identificacao"), "locked");
  assert.equal(progression.getState("localizacao"), "locked");
  assert.equal(progression.getState("triagem"), "locked");
  assert.equal(progression.getState("ordenacao"), "locked");
  assert.equal(progression.getState("conexao"), "locked");
  assert.equal(progression.getState("inclusao_registros"), "locked");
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

check("N3 ordena em múltiplas colunas e rejeita a sequência errada", () => {
  const mission = missions.ordenacao;
  const sorted = runMission(mission.id, "SELECT * FROM pessoal_analise ORDER BY setor ASC, nome ASC");
  const descending = runMission(mission.id, "SELECT * FROM pessoal_analise ORDER BY setor DESC, nome DESC");
  assert.equal(sorted.assessment.status, "complete");
  assert.equal(descending.assessment.status, "logic_incorrect");
  assert.deepEqual(Array.from(sorted.result, row => row.id_doc), ["SIGA-5301", "SIGA-5302", "SIGA-5305", "SIGA-5308", "SIGA-5303", "SIGA-5304", "SIGA-5307", "SIGA-5306"]);
  progression.recordAssessment(mission.id, sorted.assessment.status);
  assert.equal(progression.getState("prioridade"), "available");
});

check("N3 limita após ordenar e distingue LIMIT de filtro", () => {
  const mission = missions.prioridade;
  const correct = runMission(mission.id, "SELECT id_doc, nome, patente FROM pessoal_analise ORDER BY id_doc DESC LIMIT 3");
  const noLimit = runMission(mission.id, "SELECT id_doc, nome, patente FROM pessoal_analise ORDER BY id_doc DESC");
  const onlyLimit = runMission(mission.id, "SELECT id_doc, nome, patente FROM pessoal_analise LIMIT 3");
  assert.equal(correct.assessment.status, "complete");
  assert.equal(correct.result.length, 3);
  assert.equal(noLimit.assessment.status, "logic_incorrect");
  assert.equal(onlyLimit.assessment.status, "logic_incorrect");
  progression.recordAssessment(mission.id, correct.assessment.status);
  assert.equal(progression.getState("distincao"), "available");
});

check("N3 DISTINCT retorna cada setor repetido uma vez", () => {
  const mission = missions.distincao;
  const correct = runMission(mission.id, "SELECT DISTINCT setor FROM pessoal_analise");
  const repeated = runMission(mission.id, "SELECT setor FROM pessoal_analise");
  assert.equal(correct.result.length, 4);
  assert.equal(correct.assessment.status, "complete");
  assert.equal(repeated.assessment.status, "logic_incorrect");
  progression.recordAssessment(mission.id, correct.assessment.status);
  assert.equal(progression.getState("relatorio"), "available");
});

check("N3 COUNT, GROUP BY e HAVING avaliam grupos e contagens", () => {
  const mission = missions.relatorio;
  const correct = runMission(mission.id, "SELECT setor, COUNT(*) AS quantidade FROM pessoal_analise GROUP BY setor HAVING COUNT(*) >= 2 ORDER BY setor");
  const equivalent = runMission(mission.id, "SELECT p.setor AS setor, COUNT(*) AS quantidade FROM pessoal_analise AS p GROUP BY p.setor HAVING COUNT(*) >= 2 ORDER BY p.setor ASC");
  const whereInstead = runMission(mission.id, "SELECT setor, COUNT(*) AS quantidade FROM pessoal_analise WHERE setor = 'Logistica' GROUP BY setor");
  const missingGroup = runMission(mission.id, "SELECT setor, COUNT(*) AS quantidade FROM pessoal_analise GROUP BY nome HAVING COUNT(*) >= 2");
  const wrongCounts = runMission(mission.id, "SELECT setor, COUNT(*) + 1 AS quantidade FROM pessoal_analise GROUP BY setor HAVING COUNT(*) >= 2");
  const wrongThreshold = runMission(mission.id, "SELECT setor, COUNT(*) AS quantidade FROM pessoal_analise GROUP BY setor HAVING COUNT(*) >= 1");
  assert.equal(correct.assessment.status, "complete");
  assert.equal(equivalent.assessment.status, "complete", "qualified columns and explicit aliases retain equivalent results");
  assert.deepEqual(Array.from(correct.result, row => [row.setor, row.quantidade]), [["Logistica", 4], ["Manutencao", 2]]);
  assert.equal(whereInstead.assessment.status, "logic_incorrect");
  assert.equal(missingGroup.assessment.status, "logic_incorrect");
  assert.equal(wrongCounts.assessment.status, "logic_incorrect");
  assert.equal(wrongThreshold.assessment.status, "incorrect");
  progression.recordAssessment(mission.id, correct.assessment.status);
  assert.equal(progression.getState("relatorio"), "complete");
});

check("N4-01 INNER JOIN relaciona militar e setor e rejeita chave errada", () => {
  const mission = missions.conexao;
  assert.equal(progression.getState(mission.id), "available");
  const correct = runMission(mission.id, "SELECT m.id_doc, m.nome, s.setor_nome AS setor FROM militares AS m INNER JOIN setores AS s ON m.setor_id = s.setor_id");
  const wrongRelationship = runMission(mission.id, "SELECT m.id_doc, m.nome, s.setor_nome AS setor FROM militares AS m INNER JOIN setores AS s ON m.militar_id = s.setor_id");
  assert.equal(correct.assessment.status, "complete");
  assert.equal(correct.result.length, 6);
  assert.equal(wrongRelationship.assessment.status, "logic_incorrect");
  progression.recordAssessment(mission.id, correct.assessment.status);
  assert.equal(progression.getState("registros_ausentes"), "available");
});

check("N4-02 LEFT JOIN encontra NULLs e rejeita INNER JOIN", () => {
  const mission = missions.registros_ausentes;
  const correct = runMission(mission.id, "SELECT m.id_doc, m.nome FROM militares m LEFT JOIN movimentacoes v ON m.militar_id = v.militar_id WHERE v.movimentacao_id IS NULL");
  const inner = runMission(mission.id, "SELECT m.id_doc, m.nome FROM militares m INNER JOIN movimentacoes v ON m.militar_id = v.militar_id WHERE v.movimentacao_id IS NULL");
  const noNullFilter = runMission(mission.id, "SELECT m.id_doc, m.nome FROM militares m LEFT JOIN movimentacoes v ON m.militar_id = v.militar_id");
  assert.equal(correct.assessment.status, "complete");
  assert.equal(correct.result.length, 3);
  assert.equal(inner.assessment.status, "logic_incorrect");
  assert.equal(inner.result.length, 0);
  assert.equal(noNullFilter.assessment.status, "logic_incorrect");
  progression.recordAssessment(mission.id, correct.assessment.status);
  assert.equal(progression.getState("investigacao_cruzada"), "available");
});

check("N4-03 encadeia três tabelas, aceita aliases e preserva duplicatas legítimas", () => {
  const mission = missions.investigacao_cruzada;
  const correct = runMission(mission.id, "SELECT v.movimentacao_id, m.id_doc, m.nome AS militar, s.setor_nome AS setor, v.registro FROM movimentacoes v INNER JOIN militares m ON v.militar_id = m.militar_id INNER JOIN setores s ON m.setor_id = s.setor_id");
  const missingSector = runMission(mission.id, "SELECT v.movimentacao_id, m.id_doc, m.nome AS militar, m.setor_id AS setor, v.registro FROM movimentacoes v INNER JOIN militares m ON v.militar_id = m.militar_id");
  assert.equal(correct.assessment.status, "complete");
  assert.equal(correct.result.length, 4);
  assert.equal(correct.result.filter(row => row.id_doc === "SIGA-6101").length, 2);
  assert.equal(missingSector.assessment.status, "logic_incorrect");
  progression.recordAssessment(mission.id, correct.assessment.status);
  assert.equal(progression.getState("relatorio_integrado"), "available");
});

check("N4-04 agrupa contagens de JOIN, ordena e inclui setores com zero", () => {
  const mission = missions.relatorio_integrado;
  const correct = runMission(mission.id, "SELECT s.setor_nome AS setor, COUNT(v.movimentacao_id) AS quantidade FROM setores s LEFT JOIN militares m ON s.setor_id = m.setor_id LEFT JOIN movimentacoes v ON m.militar_id = v.militar_id GROUP BY s.setor_nome ORDER BY quantidade DESC");
  const wrongCount = runMission(mission.id, "SELECT s.setor_nome AS setor, COUNT(*) AS quantidade FROM setores s LEFT JOIN militares m ON s.setor_id = m.setor_id LEFT JOIN movimentacoes v ON m.militar_id = v.militar_id GROUP BY s.setor_nome ORDER BY quantidade DESC");
  const omittedJoin = runMission(mission.id, "SELECT s.setor_nome AS setor, COUNT(v.movimentacao_id) AS quantidade FROM setores s LEFT JOIN militares m ON s.setor_id = m.setor_id LEFT JOIN movimentacoes v ON s.setor_id = v.movimentacao_id GROUP BY s.setor_nome ORDER BY quantidade DESC");
  assert.equal(correct.assessment.status, "complete");
  assert.deepEqual(Array.from(correct.result, row => [row.setor, row.quantidade]), [["Inteligencia", 3], ["Logistica", 1], ["Arquivo", 0]]);
  assert.equal(wrongCount.assessment.status, "logic_incorrect");
  assert.equal(omittedJoin.assessment.status, "logic_incorrect");
  progression.recordAssessment(mission.id, correct.assessment.status);
  assert.equal(progression.getState(mission.id), "complete");
});

check("AlaSQL 4.23.5 aplica chaves primárias e estrangeiras no banco N4", () => {
  const db = database.getDatabase("conexao");
  assert.notEqual(db, database.getDatabase("reconhecimento"), "the relational level has its own training database");
  assert.deepEqual(JSON.parse(JSON.stringify(database.getTableMetadata("conexao").map(table => [table.name, table.primaryKey]))), [
    ["setores", "setor_id"], ["militares", "militar_id"], ["movimentacoes", "movimentacao_id"]
  ]);
  assert.throws(() => db.exec("INSERT INTO militares VALUES (6199, 'SIGA-6199', 'Teste', 'Cabo', 999)"), /Foreign key/);
  assert.throws(() => db.exec("INSERT INTO movimentacoes VALUES (9199, 999, '2026-11-04 09:00', 'Teste')"), /Foreign key/);
  assert.throws(() => db.exec("INSERT INTO setores VALUES (1, 'Duplicado')"), /PRIMARY KEY|unique|already exists/i);
  db.exec("INSERT INTO militares VALUES (6198, 'SIGA-6198', 'Teste nulo', 'Cabo', NULL)");
  db.exec("DELETE FROM setores WHERE setor_id = 1");
  assert.equal(db.exec("SELECT * FROM militares WHERE setor_id = 1").length, 3, "AlaSQL permits deleting a referenced parent, so a foreign key is not a full referential-action engine");
  database.resetMission("conexao");
  assert.equal(database.getSnapshot("conexao", "militares").length, 6);
  assert.equal(progression.getState("conexao"), "complete", "resetting relational data does not erase prior mission completion");
});

check("N5-01 INSERT VALUES confere o registro e conserva o histórico de mutações", () => {
  const mission = missions.inclusao_registros;
  const correctSql = "INSERT INTO militares (militar_id, id_doc, nome, patente, setor_id) VALUES (6107, 'SIGA-6107', 'Gabriel Mota', 'Soldado', 2)";
  const wrong = runMission(mission.id, "INSERT INTO militares (militar_id, id_doc, nome, patente, setor_id) VALUES (6107, 'SIGA-6107', 'Gabriel Mota', 'Cabo', 2)");
  assert.equal(wrong.assessment.status, "incorrect");
  const correctedAttempt = runMission(mission.id, correctSql);
  assert.notEqual(correctedAttempt.assessment.status, "complete", "a later correct insert cannot erase the earlier wrong mutation");
  assert.equal(database.getMutationHistory(mission.id).length, 2);
  database.resetMission(mission.id);
  const multiple = runMission(mission.id, "INSERT INTO militares (militar_id, id_doc, nome, patente, setor_id) VALUES (6107, 'SIGA-6107', 'Gabriel Mota', 'Soldado', 2), (6108, 'SIGA-6108', 'Teste Extra', 'Cabo', 1)");
  assert.equal(multiple.assessment.status, "incorrect");
  database.resetMission(mission.id);
  const duplicate = runMission(mission.id, "INSERT INTO militares (militar_id, id_doc, nome, patente, setor_id) VALUES (6101, 'SIGA-6191', 'Duplicado', 'Cabo', 2)");
  assert.ok(duplicate.error, "duplicate primary keys are rejected by AlaSQL");
  assert.equal(runMission(mission.id, correctSql).assessment.status, "incorrect", "failed write attempts also remain in the mission history");
  database.resetMission(mission.id);
  assert.equal(evaluator.validate("INSERT INTO setores (setor_id, setor_nome) VALUES (4, 'Teste')", mission.id).allowed, false);
  assert.equal(runMission(mission.id, correctSql).assessment.status, "complete");
  progression.recordAssessment(mission.id, "complete");
  database.resetMission(mission.id);
  progression.resetFrom(mission.id);
  assert.equal(progression.getState("relatorio_integrado"), "complete", "N5 reset preserves all completed N1-N4 missions");
  assert.equal(progression.getState(mission.id), "available");
  assert.equal(progression.getState("correcao_cadastral"), "locked");
  assert.equal(runMission(mission.id, correctSql).assessment.status, "complete", "reset enables a clean replay");
  progression.recordAssessment(mission.id, "complete");
  assert.equal(progression.getState("correcao_cadastral"), "available");
});

check("N5-02 UPDATE exige WHERE e detecta colunas ou linhas indevidas", () => {
  const mission = missions.correcao_cadastral;
  assert.equal(evaluator.validate("UPDATE militares SET patente = 'Sargento'", mission.id).allowed, false);
  assert.equal(evaluator.validate("UPDATE setores SET setor_nome = 'X' WHERE setor_id = 2", mission.id).allowed, false);
  const wrongColumn = runMission(mission.id, "UPDATE militares SET nome = 'Nome alterado' WHERE id_doc = 'SIGA-6103'");
  assert.equal(wrongColumn.assessment.status, "incorrect");
  const validSql = "UPDATE militares SET patente = 'Sargento' WHERE id_doc = 'SIGA-6103'";
  assert.equal(runMission(mission.id, validSql).assessment.status, "incorrect", "the altered name and prior event cannot be corrected by a later UPDATE");
  database.resetMission(mission.id);
  const many = runMission(mission.id, "UPDATE militares SET patente = 'Sargento' WHERE setor_id = 1");
  assert.equal(many.assessment.status, "incorrect");
  database.resetMission(mission.id);
  const wrongRecord = runMission(mission.id, "UPDATE militares SET patente = 'Sargento' WHERE id_doc = 'SIGA-6102'");
  assert.equal(wrongRecord.assessment.status, "logic_incorrect");
  database.resetMission(mission.id);
  assert.equal(runMission(mission.id, validSql).assessment.status, "complete");
  progression.recordAssessment(mission.id, "complete");
  assert.equal(progression.getState("remocao_autorizada"), "available");
});

check("N5-03 DELETE protege a tabela autorizada e registra remoções excessivas", () => {
  const mission = missions.remocao_autorizada;
  assert.equal(evaluator.validate("DELETE FROM militares", mission.id).allowed, false);
  assert.equal(evaluator.validate("DELETE FROM setores WHERE setor_id = 2", mission.id).allowed, false);
  const many = runMission(mission.id, "DELETE FROM militares WHERE setor_id = 3");
  assert.equal(many.assessment.status, "incorrect");
  database.resetMission(mission.id);
  const related = runMission(mission.id, "DELETE FROM militares WHERE militar_id = 6101");
  assert.equal(related.assessment.status, "incorrect", "AlaSQL accepts this delete, but the evaluator flags its orphaned movement references");
  const correctSql = "DELETE FROM militares WHERE militar_id = 6106";
  assert.equal(runMission(mission.id, correctSql).assessment.status, "incorrect");
  database.resetMission(mission.id);
  assert.equal(runMission(mission.id, correctSql).assessment.status, "complete");
  progression.recordAssessment(mission.id, "complete");
  assert.equal(progression.getState("inclusao_por_consulta"), "available");
});

check("N5-04 INSERT SELECT verifica JOIN, filtro, duplicatas e estado das origens", () => {
  const mission = missions.inclusao_por_consulta;
  const correctSql = "INSERT INTO arquivo_movimentacoes (movimentacao_id, id_doc, nome, setor, registro) SELECT v.movimentacao_id, m.id_doc, m.nome, s.setor_nome AS setor, v.registro FROM movimentacoes v INNER JOIN militares m ON v.militar_id = m.militar_id INNER JOIN setores s ON m.setor_id = s.setor_id WHERE s.setor_nome = 'Inteligencia'";
  assert.equal(evaluator.validate("UPDATE militares SET nome='X' WHERE militar_id=6101", mission.id).allowed, false, "source tables are read-only for this mission");
  const wrongJoinSql = "INSERT INTO arquivo_movimentacoes (movimentacao_id, id_doc, nome, setor, registro) SELECT v.movimentacao_id, m.id_doc, m.nome, s.setor_nome, v.registro FROM movimentacoes v INNER JOIN militares m ON v.militar_id = m.setor_id INNER JOIN setores s ON m.setor_id = s.setor_id WHERE s.setor_nome = 'Inteligencia'";
  assert.equal(runMission(mission.id, wrongJoinSql).assessment.status, "logic_incorrect");
  assert.equal(runMission(mission.id, correctSql).assessment.status, "incorrect", "a correct retry cannot conceal an earlier wrong join");
  database.resetMission(mission.id);
  const wrongFilter = correctSql.replace("'Inteligencia'", "'Logistica'");
  assert.equal(runMission(mission.id, wrongFilter).assessment.status, "incorrect");
  database.resetMission(mission.id);
  const duplicateJoin = correctSql.replace("v.militar_id = m.militar_id", "v.militar_id = m.militar_id OR m.setor_id = 1");
  const duplicateAttempt = runMission(mission.id, duplicateJoin);
  assert.ok(duplicateAttempt.error || duplicateAttempt.assessment.status !== "complete");
  assert.equal(database.getMutationHistory(mission.id).length, 1, "even a failed partial INSERT SELECT is recorded");
  database.resetMission(mission.id);
  const result = runMission(mission.id, correctSql);
  assert.equal(result.assessment.status, "complete");
  assert.equal(result.after.arquivo_movimentacoes.length, 3);
  assert.deepEqual(JSON.parse(JSON.stringify(result.after.movimentacoes)), JSON.parse(JSON.stringify(result.before.movimentacoes)));
  progression.recordAssessment(mission.id, result.assessment.status);
  assert.equal(progression.getState(mission.id), "complete");
});

check("progressão, repetição e reinicialização preservam a sequência dos quatro níveis", () => {
  const states = () => Array.from(progression.snapshot(), item => item.state);
  assert.deepEqual(states(), Array(19).fill("complete"));
  assert.equal(progression.markComplete("reconhecimento"), true);
  assert.deepEqual(states(), Array(19).fill("complete"));
  progression.resetFrom("conexao");
  assert.deepEqual(states(), [...Array(11).fill("complete"), "available", ...Array(7).fill("locked")]);
  progression.resetFrom("investigacao_alternativa");
  assert.deepEqual(states(), ["complete", "complete", "complete", "complete", "complete", "available", ...Array(13).fill("locked")]);
  progression.resetFrom("identificacao");
  assert.deepEqual(states(), ["complete", "available", ...Array(17).fill("locked")]);
  assert.equal(progression.recordAssessment("triagem", "complete"), false);
});

check("dicas avançam gradualmente e param no limite", () => {
  ["localizacao", "triagem", "dupla_condicao", "investigacao_alternativa", "cruzamento_criterios", "ordenacao", "prioridade", "distincao", "relatorio", "conexao", "registros_ausentes", "investigacao_cruzada", "relatorio_integrado", "inclusao_registros", "correcao_cadastral", "remocao_autorizada", "inclusao_por_consulta"].forEach(missionId => {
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
  assert.equal(database.getSnapshot("ordenacao", "pessoal_analise").length, 8);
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
