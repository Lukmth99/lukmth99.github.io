/* Desafio SQL: SQLite (sql.js) rodando fora da thread da página.
 * Gera um hospital fictício sempre igual (semente fixa) e executa cada consulta
 * numa cópia nova do banco: um DROP TABLE do visitante não estraga nada. */
const SQLJS = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/";
importScripts(SQLJS + "sql-wasm.js");

let SQL = null;
let base = null; // bytes do banco original

/* ---------- gerador determinístico ---------- */
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261130);
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const money = (a, b) => Math.round((a + rnd() * (b - a)) * 100) / 100;
const pad = (n) => String(n).padStart(2, "0");
const fmt = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
const day = (d) => fmt(d).slice(0, 10);
const AGORA = Date.UTC(2026, 10, 30, 18, 0); // 30/11/2026 18:00
const MIN = 60000, DIA = 86400000;

function gerar(db) {
  db.run(`
    CREATE TABLE setores (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, andar INTEGER, leitos INTEGER);
    CREATE TABLE pacientes (id INTEGER PRIMARY KEY, iniciais TEXT, nascimento TEXT, sexo TEXT);
    CREATE TABLE internacoes (id INTEGER PRIMARY KEY, paciente_id INTEGER REFERENCES pacientes(id),
      setor_id INTEGER REFERENCES setores(id), entrada TEXT, alta TEXT);
    CREATE TABLE exames (id INTEGER PRIMARY KEY, paciente_id INTEGER REFERENCES pacientes(id), tipo TEXT,
      pedido_em TEXT, realizado_em TEXT, laudado_em TEXT);
    CREATE TABLE consumo (id INTEGER PRIMARY KEY, setor_id INTEGER REFERENCES setores(id), dia TEXT,
      tipo TEXT, classe TEXT, valor REAL);
    CREATE TABLE metas (setor_id INTEGER REFERENCES setores(id), mes TEXT, valor REAL, PRIMARY KEY (setor_id, mes));
  `);

  const setores = [
    [1, "Centro Cirúrgico", 3, 0],
    [2, "UTI Adulto", 4, 20],
    [3, "Semi-intensiva", 5, 12],
    [4, "Internação Clínica", 6, 32],
    [5, "Internação Cirúrgica", 7, 30],
    [6, "Materno-infantil", 8, 24],
    [7, "Pediatria", 9, 18],
    [8, "Internação Especializada", 10, 22],
  ];
  const ins = (sql, rows) => { const st = db.prepare(sql); rows.forEach((r) => st.run(r)); st.free(); };
  ins("INSERT INTO setores VALUES (?,?,?,?)", setores);

  // pacientes
  const L = "ABCDEFGHIJLMNOPRSTV";
  const pacientes = [];
  for (let id = 1; id <= 420; id++) {
    const ini = `${pick(L)}.${pick(L)}.${pick(L)}.`;
    const nasc = `${int(1938, 2024)}-${pad(int(1, 12))}-${pad(int(1, 28))}`;
    pacientes.push([id, ini, nasc, pick(["F", "M"])]);
  }
  ins("INSERT INTO pacientes VALUES (?,?,?,?)", pacientes);

  // internações: ocupação atual entre 55% e 98% por setor + histórico com alta
  const intern = [];
  let iid = 1;
  for (const [sid, , , leitos] of setores) {
    if (!leitos) continue;
    const agora = Math.floor(leitos * (0.55 + rnd() * 0.43));
    for (let k = 0; k < agora; k++) {
      const ent = AGORA - int(2, 20 * 24 * 60) * MIN;
      intern.push([iid++, int(1, 420), sid, fmt(new Date(ent)), null]);
    }
    for (let k = 0; k < leitos * 3; k++) {
      const ent = AGORA - int(3 * 24 * 60, 60 * 24 * 60) * MIN;
      const alta = Math.min(ent + int(12 * 60, 15 * 24 * 60) * MIN, AGORA - 30 * MIN);
      intern.push([iid++, int(1, 420), sid, fmt(new Date(ent)), fmt(new Date(alta))]);
    }
  }
  ins("INSERT INTO internacoes VALUES (?,?,?,?,?)", intern);

  // exames de novembro
  const faixa = { RX: [15, 90], USG: [30, 160], TC: [40, 240], RM: [90, 480] };
  const exames = [];
  for (let id = 1; id <= 360; id++) {
    const tipo = pick(["RX", "RX", "USG", "TC", "TC", "RM"]);
    const ped = Date.UTC(2026, 10, int(1, 30), int(0, 23), int(0, 59));
    let real = null, laudo = null;
    if (rnd() > 0.08 && ped + 30 * MIN < AGORA) {
      real = ped + int(...faixa[tipo]) * MIN;
      if (rnd() > 0.1) laudo = real + int(20, 720) * MIN;
    }
    const cap = (t) => (t && t <= AGORA ? fmt(new Date(t)) : null);
    exames.push([id, int(1, 420), tipo, fmt(new Date(ped)), cap(real), real && real <= AGORA ? cap(laudo) : null]);
  }
  ins("INSERT INTO exames VALUES (?,?,?,?,?,?)", exames);

  // consumo diário: 25/10 a 30/11 (os dias de outubro testam o filtro de período)
  const base = { 1: 21000, 2: 9800, 3: 4200, 4: 5400, 5: 6100, 6: 3600, 7: 2900, 8: 4700 };
  const opme = new Set([1, 2, 5]);
  const cons = [];
  const metas = [];
  let cid = 1;
  for (const [sid] of setores) {
    let novembro = 0;
    for (let t = Date.UTC(2026, 9, 25); t <= Date.UTC(2026, 10, 30); t += DIA) {
      const d = day(new Date(t));
      const fim = new Date(t).getUTCDay() % 6 === 0 ? 0.7 : 1;
      const linhas = [["MAT", 0.38], ["MED", 0.47]];
      if (opme.has(sid)) linhas.push(["OPME", 0.35]);
      for (const [tipo, peso] of linhas) {
        const v = money(base[sid] * peso * fim * 0.7, base[sid] * peso * fim * 1.3);
        cons.push([cid++, sid, d, tipo, "CONSUMO", v]);
        if (d >= "2026-11-01") novembro += v;
        if (rnd() < 0.18) {
          const dv = money(80, v * 0.12);
          cons.push([cid++, sid, d, tipo, "DEVOLUCAO", dv]);
          if (d >= "2026-11-01") novembro -= dv;
        }
        if (rnd() < 0.07) cons.push([cid++, sid, d, tipo, "ESTORNO", money(50, v * 0.2)]);
      }
    }
    metas.push([sid, "2026-11", Math.round(novembro * (0.9 + rnd() * 0.2) / 100) * 100]);
  }
  ins("INSERT INTO consumo VALUES (?,?,?,?,?,?)", cons);
  ins("INSERT INTO metas VALUES (?,?,?)", metas);
}

/* ---------- execução ---------- */
function rodar(sql) {
  const db = new SQL.Database(base);
  try {
    const res = db.exec(sql);
    const ultimo = res.length ? res[res.length - 1] : { columns: [], values: [] };
    return { ok: true, columns: ultimo.columns, values: ultimo.values };
  } catch (e) {
    return { ok: false, erro: String(e.message || e) };
  } finally {
    db.close();
  }
}

self.onmessage = async (ev) => {
  const m = ev.data;
  if (m.type === "init") {
    try {
      SQL = await initSqlJs({ locateFile: (f) => SQLJS + f });
      const db = new SQL.Database();
      gerar(db);
      base = db.export();
      const schema = db.exec(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY rowid"
      )[0].values.map(([t]) => ({
        tabela: t,
        colunas: db.exec(`PRAGMA table_info(${t})`)[0].values.map((c) => [c[1], c[2]]),
        linhas: db.exec(`SELECT COUNT(*) FROM ${t}`)[0].values[0][0],
      }));
      db.close();
      const esperados = m.solucoes.map(rodar);
      self.postMessage({ type: "pronto", schema, esperados });
    } catch (e) {
      self.postMessage({ type: "falha", erro: String(e.message || e) });
    }
  } else if (m.type === "exec") {
    self.postMessage({ type: "resultado", id: m.id, ...rodar(m.sql) });
  }
};
