/* Desafio SQL: níveis, editor, correção e progresso (salvo no navegador). */
const NIVEIS = [
  {
    titulo: "Conheça o prédio",
    tema: "SELECT · ORDER BY",
    texto: "Liste o <b>nome</b> e o <b>andar</b> de todos os setores, do andar mais alto para o mais baixo.",
    dica: "ORDER BY coluna DESC ordena do maior para o menor.",
    inicial: "SELECT *\nFROM setores;",
    solucao: "SELECT nome, andar FROM setores ORDER BY andar DESC;",
    ordem: true,
  },
  {
    titulo: "Quem está internado",
    tema: "WHERE · COUNT",
    texto: "Quantos pacientes estão <b>internados agora</b>? Internado agora é quem ainda não recebeu alta.",
    dica: "Sem alta, a coluna alta fica vazia (NULL). Em SQL, NULL se testa com IS NULL, nunca com = NULL.",
    inicial: "SELECT COUNT(*)\nFROM internacoes\nWHERE ...;",
    solucao: "SELECT COUNT(*) FROM internacoes WHERE alta IS NULL;",
  },
  {
    titulo: "Censo por setor",
    tema: "JOIN · GROUP BY",
    texto: "Quantos pacientes estão internados agora <b>em cada setor</b>? Mostre o <b>nome do setor</b> e a <b>quantidade</b>.",
    dica: "Junte internacoes com setores pelo setor_id e agrupe pelo nome do setor.",
    inicial: "SELECT s.nome, COUNT(*)\nFROM internacoes i\nJOIN setores s ON ...\nWHERE ...\nGROUP BY ...;",
    solucao:
      "SELECT s.nome, COUNT(*) FROM internacoes i JOIN setores s ON s.id = i.setor_id WHERE i.alta IS NULL GROUP BY s.nome;",
  },
  {
    titulo: "Taxa de ocupação",
    tema: "LEFT JOIN · divisão",
    texto:
      "Calcule a <b>ocupação atual</b> de cada setor que tem leitos: internados agora ÷ leitos × 100, arredondada com <code>ROUND(x, 1)</code>. Mostre <b>setor</b> e <b>ocupação</b>.",
    dica: "Cuidado com duas armadilhas: o Centro Cirúrgico tem 0 leitos, e inteiro ÷ inteiro no SQLite descarta as casas decimais. Multiplique por 100.0.",
    inicial: "SELECT s.nome,\n       ROUND(... , 1) AS ocupacao\nFROM setores s\n...;",
    solucao:
      "SELECT s.nome, ROUND(COUNT(i.id) * 100.0 / s.leitos, 1) FROM setores s LEFT JOIN internacoes i ON i.setor_id = s.id AND i.alta IS NULL WHERE s.leitos > 0 GROUP BY s.id;",
  },
  {
    titulo: "Fila da tomografia",
    tema: "datas · AVG",
    texto:
      "Qual o <b>tempo médio, em minutos</b>, entre o pedido e a realização das <b>tomografias (TC)</b> já realizadas? Arredonde para minutos inteiros com <code>ROUND(x)</code>.",
    dica: "julianday(fim) - julianday(inicio) dá a diferença em dias. Um dia tem 1440 minutos.",
    inicial: "SELECT ROUND(AVG( ... ))\nFROM exames\nWHERE tipo = 'TC' ...;",
    solucao:
      "SELECT ROUND(AVG((julianday(realizado_em) - julianday(pedido_em)) * 1440)) FROM exames WHERE tipo = 'TC' AND realizado_em IS NOT NULL;",
    tol: 0.51,
  },
  {
    titulo: "O que é consumo",
    tema: "CASE · regra de negócio",
    texto:
      "Calcule o <b>consumo de novembro de 2026</b> por setor. A regra: <b>CONSUMO</b> soma, <b>DEVOLUCAO</b> subtrai e <b>ESTORNO</b> fica de fora. Mostre <b>setor</b> e <b>consumo</b> com <code>ROUND(x, 2)</code>.",
    dica: "SUM(CASE classe WHEN 'CONSUMO' THEN valor WHEN 'DEVOLUCAO' THEN -valor ELSE 0 END). E a tabela tem dias de outubro também.",
    inicial: "SELECT s.nome,\n       ROUND(SUM(CASE ... END), 2)\nFROM consumo c\nJOIN setores s ON s.id = c.setor_id\nWHERE ...\nGROUP BY s.nome;",
    solucao:
      "SELECT s.nome, ROUND(SUM(CASE c.classe WHEN 'CONSUMO' THEN c.valor WHEN 'DEVOLUCAO' THEN -c.valor ELSE 0 END), 2) FROM consumo c JOIN setores s ON s.id = c.setor_id WHERE c.dia BETWEEN '2026-11-01' AND '2026-11-30' GROUP BY s.nome;",
  },
  {
    titulo: "Quem estourou a meta",
    tema: "CTE · comparação",
    texto:
      "Quais setores <b>passaram da meta</b> de novembro (<code>mes = '2026-11'</code>)? Use a regra de consumo do nível anterior e mostre <b>setor</b>, <b>consumo</b> e <b>meta</b>.",
    dica: "Guarde o consumo por setor num WITH e depois junte com metas pelo setor_id.",
    inicial: "WITH c AS (\n  SELECT setor_id, SUM(...) AS consumo\n  FROM consumo\n  WHERE ...\n  GROUP BY setor_id\n)\nSELECT ...\nFROM c\nJOIN metas m ON ...\nWHERE ...;",
    solucao:
      "WITH c AS (SELECT setor_id, SUM(CASE classe WHEN 'CONSUMO' THEN valor WHEN 'DEVOLUCAO' THEN -valor ELSE 0 END) AS consumo FROM consumo WHERE dia BETWEEN '2026-11-01' AND '2026-11-30' GROUP BY setor_id) SELECT s.nome, ROUND(c.consumo, 2), m.valor FROM c JOIN metas m ON m.setor_id = c.setor_id AND m.mes = '2026-11' JOIN setores s ON s.id = c.setor_id WHERE c.consumo > m.valor;",
  },
  {
    titulo: "O pior dia",
    tema: "window function",
    texto:
      "Para cada setor, qual foi o <b>dia de novembro com o maior consumo</b> (mesma regra)? Mostre <b>setor</b>, <b>dia</b> e o <b>consumo do dia</b> com <code>ROUND(x, 2)</code>.",
    dica: "Some por setor e dia, depois use ROW_NUMBER() OVER (PARTITION BY setor ORDER BY consumo DESC) e fique com a linha 1.",
    inicial: "WITH d AS (\n  SELECT setor_id, dia, SUM(...) AS liq\n  FROM consumo\n  WHERE ...\n  GROUP BY setor_id, dia\n)\nSELECT ...;",
    solucao:
      "WITH d AS (SELECT setor_id, dia, SUM(CASE classe WHEN 'CONSUMO' THEN valor WHEN 'DEVOLUCAO' THEN -valor ELSE 0 END) AS liq FROM consumo WHERE dia BETWEEN '2026-11-01' AND '2026-11-30' GROUP BY setor_id, dia), r AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY setor_id ORDER BY liq DESC) AS rn FROM d) SELECT s.nome, r.dia, ROUND(r.liq, 2) FROM r JOIN setores s ON s.id = r.setor_id WHERE r.rn = 1;",
  },
];

const CHAVE = "desafio-sql-v1";
const $ = (s) => document.querySelector(s);
// ajuda: níveis em que a solução foi aberta antes de serem resolvidos
const estado = Object.assign({ atual: 0, feitos: [], ajuda: [], rascunhos: {} }, JSON.parse(localStorage.getItem(CHAVE) || "{}"));
const salvar = () => localStorage.setItem(CHAVE, JSON.stringify(estado));
let esperados = [];
let worker = null;
let pendente = null;
let seq = 0;

/* ---------- worker com limite de tempo ---------- */
function iniciarWorker() {
  return new Promise((ok, falha) => {
    worker = new Worker("worker.js");
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === "pronto") { esperados = m.esperados; ok(m.schema); }
      else if (m.type === "falha") falha(new Error(m.erro));
      else if (m.type === "resultado" && pendente && pendente.id === m.id) { clearTimeout(pendente.t); pendente.ok(m); pendente = null; }
    };
    worker.onerror = (e) => falha(e);
    worker.postMessage({ type: "init", solucoes: NIVEIS.map((n) => n.solucao) });
  });
}

function executar(sql) {
  return new Promise((ok) => {
    const id = ++seq;
    const t = setTimeout(async () => {
      pendente = null;
      worker.terminate();
      ok({ ok: false, erro: "A consulta passou de 4 segundos e foi interrompida. Será um loop ou um JOIN sem condição?" });
      await iniciarWorker();
    }, 4000);
    pendente = { id, ok, t };
    worker.postMessage({ type: "exec", id, sql });
  });
}

/* ---------- correção ---------- */
const ehNum = (v) => v !== null && v !== "" && !isNaN(Number(v));
function chave(v) {
  if (v === null) return "∅";
  return ehNum(v) ? Number(v).toFixed(1) : String(v).trim().toLowerCase();
}
function igual(a, b, tol) {
  if (a === null || b === null) return a === b;
  if (ehNum(a) && ehNum(b)) return Math.abs(Number(a) - Number(b)) <= tol;
  return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
}
function corrigir(nivel, res, esp) {
  if (!res.ok) return { certo: false, msg: "Erro no SQL: " + res.erro };
  if (!res.columns.length) return { certo: false, msg: "A consulta não devolveu nenhum resultado. O último comando precisa ser um SELECT." };
  if (res.columns.length !== esp.columns.length)
    return { certo: false, msg: `Esperava ${esp.columns.length} coluna(s), veio ${res.columns.length}. Confira o que o enunciado pede para mostrar.` };
  if (res.values.length !== esp.values.length)
    return { certo: false, msg: `Esperava ${esp.values.length} linha(s), veio ${res.values.length}. Confira os filtros.` };
  const tol = nivel.tol ?? 0.006;
  const ord = (rows) => nivel.ordem ? rows : [...rows].sort((x, y) => x.map(chave).join("|").localeCompare(y.map(chave).join("|")));
  const a = ord(res.values), b = ord(esp.values);
  for (let i = 0; i < a.length; i++)
    for (let j = 0; j < a[i].length; j++)
      if (!igual(a[i][j], b[i][j], tol))
        return { certo: false, msg: nivel.ordem ? "Os valores não batem, ou estão em outra ordem." : "Quase: as linhas e colunas batem, mas algum valor não. Confira a regra e o arredondamento." };
  return { certo: true, msg: "Correto!" };
}

/* ---------- interface ---------- */
const editor = $("#editor");
// o editor cresce com o texto: sem barra de rolagem nem alça de redimensionar
function ajustar() {
  editor.style.height = "auto";
  editor.style.height = editor.scrollHeight + 2 + "px";
}
addEventListener("resize", ajustar);
function tabela(res) {
  if (!res.ok) return `<p class="sql-erro mono">${esc(res.erro)}</p>`;
  if (!res.columns.length) return `<p class="sql-vazio mono">comando executado, sem linhas para mostrar</p>`;
  const lim = res.values.slice(0, 200);
  return `<div class="sql-tabela"><table><thead><tr>${res.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${lim
    .map((r) => `<tr>${r.map((v) => `<td class="${ehNum(v) ? "n" : ""}">${v === null ? '<i>NULL</i>' : esc(fmtv(v))}</td>`).join("")}</tr>`)
    .join("")}</tbody></table></div><p class="sql-conta mono">${res.values.length} linha(s)${res.values.length > 200 ? " · mostrando 200" : ""}</p>`;
}
const fmtv = (v) => (typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function montarNiveis() {
  $("#niveis").innerHTML = NIVEIS.map(
    (n, i) => {
      const feito = estado.feitos.includes(i), ajuda = feito && estado.ajuda.includes(i);
      return `<li><button class="nivel ${i === estado.atual ? "on" : ""} ${feito ? "feito" : ""} ${ajuda ? "ajuda" : ""}" data-i="${i}"${ajuda ? ' title="resolvido com a solução aberta"' : ""}>
      <span class="mono">${String(i + 1).padStart(2, "0")}</span><b>${n.titulo}</b><small class="mono">${ajuda ? "com ajuda" : n.tema}</small></button></li>`;
    }
  ).join("");
  $("#placar").textContent = `${estado.feitos.length}/${NIVEIS.length}`;
  $("#barra").style.width = `${(estado.feitos.length / NIVEIS.length) * 100}%`;
  document.querySelectorAll(".nivel").forEach((b) => b.addEventListener("click", () => abrir(Number(b.dataset.i))));
  montarFim();
}

/* ---------- bloco final: muda conforme o progresso ---------- */
const nn = (i) => String(i + 1).padStart(2, "0");
const CONTATO = `<a href="mailto:lukmth2@gmail.com?subject=Desafio%20SQL" class="btn btn--lime">lukmth2@gmail.com ↗</a>
  <a href="https://www.linkedin.com/in/lucas-matheus-lopes/" target="_blank" rel="noopener" class="btn btn--light">LinkedIn ↗</a>`;
function montarFim() {
  const total = NIVEIS.length;
  const feitos = estado.feitos.length;
  const comAjuda = estado.feitos.filter((i) => estado.ajuda.includes(i));
  const falta = NIVEIS.findIndex((_, i) => !estado.feitos.includes(i));
  let tag, titulo, texto, links;

  if (feitos === 0) {
    tag = `0/${total} · ainda não começou`;
    titulo = "Bora<br>começar?";
    texto = "Nenhum nível resolvido ainda. O primeiro é só um SELECT e leva um minuto.";
    links = `<button class="btn btn--lime" data-ir="0">começar pelo nível 01 ↑</button>`;
  } else if (feitos < total) {
    const resta = total - feitos;
    tag = `${feitos}/${total} · em andamento`;
    titulo = `Falta${resta > 1 ? "m" : ""}<br>${resta} ${resta > 1 ? "níveis" : "nível"}.`;
    texto = `Você já resolveu ${feitos} de ${total}${comAjuda.length ? ` (${comAjuda.length} com a solução aberta)` : ""}. O progresso fica salvo neste navegador: dá para continuar de onde parou quando quiser.`;
    links = `<button class="btn btn--lime" data-ir="${falta}">continuar no nível ${nn(falta)} ↑</button>`;
  } else if (comAjuda.length) {
    tag = `${total}/${total} · ${comAjuda.length} com ajuda`;
    titulo = "Chegou<br>ao fim.";
    texto = `Todos os níveis resolvidos, mas ${comAjuda.length === 1 ? "um deles" : comAjuda.length + " deles"} com a solução aberta (${comAjuda.map(nn).join(", ")}). Encara de novo sem ajuda?`;
    links = `<button class="btn btn--lime" data-refazer>refazer sem ajuda ↑</button>`;
  } else {
    tag = `${total}/${total} · desafio completo`;
    titulo = "Manda bem<br>em SQL.";
    texto = "Você passou por filtros, joins, regras de negócio e window functions, sem olhar a solução. Bora trocar uma ideia?";
    links = CONTATO;
  }

  $("#fim").classList.toggle("desafio__fim--ok", feitos === total && !comAjuda.length);
  $("#fim-tag").textContent = tag;
  $("#fim-titulo").innerHTML = titulo;
  $("#fim-texto").textContent = texto;
  $("#fim-links").innerHTML = links;
  $("#fim-links [data-ir]")?.addEventListener("click", (e) => { abrir(Number(e.currentTarget.dataset.ir)); irParaJogo(); });
  $("#fim-links [data-refazer]")?.addEventListener("click", refazerSemAjuda);
}
const irParaJogo = () => $("#jogar").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

async function refazerSemAjuda() {
  const lista = estado.feitos.filter((i) => estado.ajuda.includes(i));
  const ok = await confirmar({
    tag: "refazer sem ajuda",
    titulo: "Sem colar dessa vez?",
    texto: lista.length === 1
      ? `O nível ${nn(lista[0])} volta a ficar em aberto e o rascunho dele é apagado. Os outros continuam resolvidos.`
      : `Os níveis ${lista.map(nn).join(", ")} voltam a ficar em aberto e o rascunho deles é apagado. Os outros continuam resolvidos.`,
    sim: "refazer", nao: "agora não",
  });
  if (!ok) return;
  estado.feitos = estado.feitos.filter((i) => !lista.includes(i));
  estado.ajuda = [];
  lista.forEach((i) => delete estado.rascunhos[i]);
  salvar();
  abrir(lista[0]);
  irParaJogo();
}

/* ---------- confirmação no estilo do site ---------- */
function confirmar({ tag, titulo, texto, sim, nao }) {
  const d = $("#aviso");
  $("#aviso-tag").textContent = tag;
  $("#aviso-titulo").textContent = titulo;
  $("#aviso-texto").textContent = texto;
  $("#aviso-sim").textContent = sim;
  $("#aviso-nao").textContent = nao;
  d.returnValue = "";
  d.showModal();
  $("#aviso-nao").focus();
  return new Promise((ok) => d.addEventListener("close", () => ok(d.returnValue === "sim"), { once: true }));
}
$("#aviso").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });

function abrir(i) {
  estado.atual = i;
  salvar();
  const n = NIVEIS[i];
  $("#n-num").textContent = `nível ${String(i + 1).padStart(2, "0")} / ${String(NIVEIS.length).padStart(2, "0")} · ${n.tema}`;
  $("#n-titulo").textContent = n.titulo;
  $("#n-texto").innerHTML = n.texto;
  $("#dica").hidden = true;
  $("#dica").textContent = n.dica;
  editor.value = estado.rascunhos[i] ?? n.inicial; ajustar();
  $("#saida").innerHTML = "";
  $("#feedback").className = "feedback";
  $("#feedback").textContent = !estado.feitos.includes(i) ? ""
    : estado.ajuda.includes(i) ? "✓ você resolveu este nível com a solução aberta" : "✓ você já resolveu este nível";
  $("#proximo").hidden = !estado.feitos.includes(i) || i === NIVEIS.length - 1;
  montarNiveis();
}

async function rodar() {
  const i = estado.atual;
  const btn = $("#rodar");
  btn.disabled = true;
  btn.textContent = "executando…";
  estado.rascunhos[i] = editor.value;
  const res = await executar(editor.value);
  btn.disabled = false;
  btn.textContent = "executar ▸";
  $("#saida").innerHTML = tabela(res);
  const c = corrigir(NIVEIS[i], res, esperados[i]);
  const fb = $("#feedback");
  fb.className = "feedback " + (c.certo ? "ok" : "erro");
  const ajuda = c.certo && estado.ajuda.includes(i) && !estado.feitos.includes(i);
  fb.textContent = (c.certo ? "✓ " : "✗ ") + c.msg + (ajuda ? " Como a solução foi aberta, conta como resolvido com ajuda." : "");
  if (c.certo && !estado.feitos.includes(i)) estado.feitos.push(i);
  salvar();
  montarNiveis();
  $("#proximo").hidden = !c.certo || i === NIVEIS.length - 1;
}

function montarSchema(schema) {
  $("#schema").innerHTML = schema
    .map(
      (t) => `<details ${["setores", "internacoes"].includes(t.tabela) ? "open" : ""}><summary class="mono"><b>${t.tabela}</b><span>${t.linhas} linhas</span></summary>
      <ul>${t.colunas.map(([c, tp]) => `<li class="mono"><button data-ins="${c}">${c}</button><span>${tp.toLowerCase()}</span></li>`).join("")}</ul></details>`
    )
    .join("");
  document.querySelectorAll("[data-ins]").forEach((b) =>
    b.addEventListener("click", () => {
      const { selectionStart: s, selectionEnd: e, value: v } = editor;
      editor.value = v.slice(0, s) + b.dataset.ins + v.slice(e); ajustar();
      editor.focus();
      editor.selectionStart = editor.selectionEnd = s + b.dataset.ins.length;
    })
  );
}

editor.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); rodar(); }
  if (e.key === "Tab") {
    e.preventDefault();
    const s = editor.selectionStart;
    editor.value = editor.value.slice(0, s) + "  " + editor.value.slice(editor.selectionEnd); ajustar();
    editor.selectionStart = editor.selectionEnd = s + 2;
  }
});
editor.addEventListener("input", () => { estado.rascunhos[estado.atual] = editor.value; salvar(); ajustar(); });
$("#rodar").addEventListener("click", rodar);
$("#ver-dica").addEventListener("click", () => ($("#dica").hidden = !$("#dica").hidden));
$("#ver-solucao").addEventListener("click", async () => {
  const i = estado.atual;
  const jaFeito = estado.feitos.includes(i);
  const ok = await confirmar({
    tag: `nível ${nn(i)} · solução`,
    titulo: jaFeito ? "Comparar com a solução?" : "Vai olhar a resposta?",
    texto: jaFeito
      ? "Você já resolveu este nível, então nada muda no placar. A solução substitui o que está no editor."
      : "A solução substitui o que está no editor, e o nível passa a contar como resolvido com ajuda. Que tal a dica antes?",
    sim: "ver solução", nao: jaFeito ? "cancelar" : "vou tentar mais",
  });
  if (!ok) return;
  if (!jaFeito && !estado.ajuda.includes(i)) estado.ajuda.push(i);
  editor.value = NIVEIS[estado.atual].solucao.replace(/ (FROM|LEFT JOIN|JOIN|WHERE|GROUP BY|ORDER BY|SELECT s|\), r AS)/g, "\n$1"); ajustar();
  estado.rascunhos[estado.atual] = editor.value;
  salvar();
});
$("#limpar").addEventListener("click", () => {
  editor.value = NIVEIS[estado.atual].inicial; ajustar();
  delete estado.rascunhos[estado.atual];
  salvar();
});
$("#proximo").addEventListener("click", () => abrir(Math.min(estado.atual + 1, NIVEIS.length - 1)));
$("#recomecar").addEventListener("click", async () => {
  const ok = await confirmar({
    tag: "recomeçar",
    titulo: "Apagar tudo?",
    texto: "Os níveis resolvidos e os rascunhos deste navegador são apagados e você volta ao nível 01.",
    sim: "apagar e recomeçar", nao: "cancelar",
  });
  if (!ok) return;
  localStorage.removeItem(CHAVE);
  Object.assign(estado, { atual: 0, feitos: [], ajuda: [], rascunhos: {} });
  abrir(0);
});

iniciarWorker()
  .then((schema) => {
    montarSchema(schema);
    $("#carregando").hidden = true;
    $("#rodar").disabled = false;
  })
  .catch(() => {
    $("#carregando").textContent = "Não foi possível carregar o banco. Verifique a conexão e recarregue a página.";
  });
abrir(Math.min(estado.atual, NIVEIS.length - 1));
