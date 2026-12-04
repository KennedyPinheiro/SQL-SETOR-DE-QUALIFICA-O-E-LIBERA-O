const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const alasql = require("alasql");

assert.equal(alasql.version, "4.23.5", "suite must run against the version used by the page");

const context = vm.createContext({ window: { alasql }, alasql, structuredClone });
for (const file of ["training-missions.js", "training-database.js", "training-evaluator.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", "cio", file), "utf8"), context, { filename: file });
}
const { CIOTrainingMissions: missions, CIOPrototypeDatabase: database, CIOPrototypeEvaluator: evaluator } = context.window;
const report = [];
function check(name, fn) {
  fn();
  report.push(`PASS ${name}`);
}

check("missão B rejeita alteração de tabela não autorizada", () => {
  database.resetMission("alteracao");
  const blocked = evaluator.validate("UPDATE pessoal SET nome = 'X' WHERE matricula = 'M-101'", "alteracao");
  assert.equal(blocked.allowed, false);
  const initial = database.getInitialSnapshot("alteracao");
  assert.equal(database.inspectIntegrity("alteracao", database.getCurrentSnapshot("alteracao")), false);
  assert.equal(initial.pessoal[0].nome, "Helena Duarte");
});

check("violação anterior não pode ser apagada por UPDATE correto posterior", () => {
  database.resetMission("alteracao");
  const db = database.getDatabase("alteracao");
  db.exec("UPDATE pessoal SET nome = 'Alterado' WHERE matricula = 'M-101'");
  const tampered = database.getCurrentSnapshot("alteracao");
  assert.equal(database.inspectIntegrity("alteracao", tampered), true);
  const validated = evaluator.validate(missions.alteracao.starterSql, "alteracao");
  assert.equal(validated.allowed, true);
  const before = database.getCurrentSnapshot("alteracao");
  const result = db.exec(validated.sql);
  const after = database.getCurrentSnapshot("alteracao");
  const assessment = evaluator.evaluate("alteracao", validated, result, {
    initial: database.getInitialSnapshot("alteracao"), before, after,
    integrityViolation: database.inspectIntegrity("alteracao", after)
  });
  assert.equal(assessment.status, "incorrect");
});

check("somente UPDATE autorizado conclui a missão B", () => {
  database.resetMission("alteracao");
  const validated = evaluator.validate(missions.alteracao.starterSql, "alteracao");
  assert.equal(validated.allowed, true);
  const before = database.getCurrentSnapshot("alteracao");
  const result = database.getDatabase("alteracao").exec(validated.sql);
  const after = database.getCurrentSnapshot("alteracao");
  const assessment = evaluator.evaluate("alteracao", validated, result, {
    initial: database.getInitialSnapshot("alteracao"), before, after,
    integrityViolation: database.inspectIntegrity("alteracao", after)
  });
  assert.equal(assessment.status, "complete");
  assert.equal(after.acessos.find(row => row.id_registro === "AC-004").decisao, "Negado");
  const followUp = evaluator.validate("SELECT * FROM acessos", "alteracao");
  const followUpRows = database.getDatabase("alteracao").exec(followUp.sql);
  assert.equal(evaluator.evaluate("alteracao", followUp, followUpRows, {
    initial: database.getInitialSnapshot("alteracao"), before: after, after,
    integrityViolation: database.inspectIntegrity("alteracao", after)
  }).status, "complete");
});

check("reset restaura todas as tabelas e não altera a outra missão", () => {
  database.resetMission("consulta");
  database.resetMission("alteracao");
  const other = database.getDatabase("consulta");
  other.exec("UPDATE pessoal SET nome = 'Consulta preservada' WHERE matricula = 'M-101'");
  const altered = database.getDatabase("alteracao");
  altered.exec("UPDATE acessos SET decisao = 'Negado' WHERE id_registro = 'AC-004'");
  database.resetMission("alteracao");
  assert.equal(database.getSnapshot("alteracao", "acessos").find(row => row.id_registro === "AC-004").decisao, "Pendente");
  assert.equal(database.getSnapshot("alteracao", "pessoal")[0].nome, "Helena Duarte");
  assert.equal(database.getSnapshot("consulta", "pessoal")[0].nome, "Consulta preservada");
});

check("múltiplas instruções e bancos qualificados são bloqueados", () => {
  assert.equal(evaluator.validate("SELECT * FROM pessoal; SELECT * FROM acessos", "consulta").allowed, false);
  assert.equal(evaluator.validate("SELECT * FROM sql_cio_prototype_alteracao.acessos", "consulta").allowed, false);
});

check("comentário SQL não muda o comando validado e executado", () => {
  database.resetMission("consulta");
  const sql = "SELECT matricula, nome, setor FROM pessoal WHERE setor = 'Logística' AND situacao = 'Ativo' /* instrução única */; -- fim";
  const validated = evaluator.validate(sql, "consulta");
  assert.equal(validated.allowed, true, validated.message);
  assert.equal(validated.sql, sql.trim());
  assert.equal(database.getDatabase("consulta").exec(validated.sql).length, 1);
});

check("subconsultas, funções não autorizadas e aliases qualificados são tratados", () => {
  assert.equal(evaluator.validate("SELECT matricula FROM pessoal WHERE matricula IN (SELECT matricula FROM acessos)", "consulta").allowed, false);
  assert.equal(evaluator.validate("SELECT UPPER(nome) AS nome FROM pessoal", "consulta").allowed, false);
  const qualified = evaluator.validate("SELECT p.matricula, p.nome AS nome, p.setor FROM pessoal AS p WHERE p.setor = 'Logística' AND p.situacao = 'Ativo'", "consulta");
  assert.equal(qualified.allowed, true, qualified.message);
  const aliasResult = database.getDatabase("consulta").exec(qualified.sql);
  assert.equal(evaluator.evaluate("consulta", qualified, aliasResult, {}).status, "complete");
  assert.equal(evaluator.validate("SELECT matricula, nome, setor FROM pessoal WHERE setor = 'Logística' AND situacao = 'Ativo' LIMIT 41", "consulta").allowed, false);
});

check("consulta correta conclui e consulta sem filtros recebe feedback incorreto", () => {
  database.resetMission("consulta");
  const correct = evaluator.validate(missions.consulta.starterSql, "consulta");
  const rows = database.getDatabase("consulta").exec(correct.sql);
  assert.equal(evaluator.evaluate("consulta", correct, rows, {}).status, "complete");
  const wrong = evaluator.validate("SELECT matricula, nome, setor FROM pessoal", "consulta");
  const wrongRows = database.getDatabase("consulta").exec(wrong.sql);
  assert.equal(evaluator.evaluate("consulta", wrong, wrongRows, {}).status, "incorrect");
});

console.log(report.join("\n"));
