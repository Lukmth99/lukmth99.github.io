const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ---------- Relógio e ano ---------- */
const clock = document.getElementById("clock");
if (clock) {
  const tick = () => {
    clock.textContent = new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo" });
  };
  tick();
  setInterval(tick, 1000);
}
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

/* ---------- Nome letra por letra ---------- */
const name = document.getElementById("name");
let c = 0;
if (name) name.innerHTML = name.innerHTML
  .split(/<br\s*\/?>/i)
  .map((line) =>
    `<span class="ln">${[...line.trim()]
      .map((ch) => (ch === " " ? " " : `<span class="ch" style="--c:${c++}">${ch}</span>`))
      .join("")}</span>`
  )
  .join("<br>");

/* ---------- Títulos com máscara ---------- */
document.querySelectorAll("[data-split]").forEach((h) => {
  let w = 0;
  h.innerHTML = h.innerHTML
    .split(/<br\s*\/?>/i)
    .map((line) =>
      line.trim().split(/\s+/)
        .map((word) => `<span class="w"><span style="--w:${w++}">${word}</span></span>`)
        .join(" ")
    )
    .join("<br>");
});

/* ---------- Índices de cascata ---------- */
document.querySelectorAll(".reveal-group").forEach((g) =>
  [...g.children].forEach((el, k) => el.style.setProperty("--k", k))
);
document.querySelectorAll(".stack__card").forEach((card) =>
  card.querySelectorAll("li").forEach((li, k) => li.style.setProperty("--k", k))
);

/* ---------- Loader (uma vez por sessão) ---------- */
const loader = document.querySelector(".loader");
const start = () => document.body.classList.add("ready");
if (!loader) {
  requestAnimationFrame(start);
} else if (reduceMotion || sessionStorage.getItem("booted")) {
  loader.remove();
  requestAnimationFrame(start);
} else {
  document.body.classList.add("loading");
  setTimeout(() => {
    loader.classList.add("done");
    document.body.classList.remove("loading");
    sessionStorage.setItem("booted", "1");
    setTimeout(start, 250);
    setTimeout(() => loader.remove(), 900);
  }, 1500);
}

/* ---------- Digitação do cargo ---------- */
const roles = ["Data Specialist", "Data Engineering", "Software Development", "Healthcare Technology"];
const typed = document.getElementById("typed");
if (!typed) {
  // página sem digitação
} else if (reduceMotion) {
  typed.textContent = roles.join(" | ");
} else {
  let r = 0, i = 0, deleting = false;
  const type = () => {
    const word = roles[r];
    typed.textContent = word.slice(0, i);
    if (!deleting && i < word.length) { i++; setTimeout(type, 70); }
    else if (!deleting) { deleting = true; setTimeout(type, 1600); }
    else if (i > 0) { i--; setTimeout(type, 35); }
    else { deleting = false; r = (r + 1) % roles.length; setTimeout(type, 300); }
  };
  setTimeout(type, reduceMotion ? 0 : 1800);
}

/* ---------- Revelar ao rolar ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  });
}, { threshold: 0.15 });
document
  .querySelectorAll(".reveal, [data-split], .reveal-group, .stack__card, .job, .shot")
  .forEach((el) => io.observe(el));

/* ---------- Scroll: progresso, régua, timeline, cards empilhados ---------- */
const nav = document.querySelector(".nav");
const rulers = document.querySelectorAll(".ruler");
const timeline = document.getElementById("timeline");
const projects = [...document.querySelectorAll(".project")];

let ticking = false;
const onScroll = () => {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  nav.style.setProperty("--p", max > 0 ? y / max : 0);

  if (!reduceMotion) {
    rulers.forEach((r) => r.style.setProperty("--rx", `${-y * 0.4}px`));

    if (timeline) {
      const tr = timeline.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (innerHeight * 0.75 - tr.top) / tr.height));
      timeline.style.setProperty("--t", t);
    }

    // cada card encolhe um pouco quando o próximo passa por cima
    projects.forEach((card, idx) => {
      const next = projects[idx + 1];
      if (!next) return;
      const top = card.getBoundingClientRect().top;
      const nextTop = next.getBoundingClientRect().top;
      const overlap = Math.min(1, Math.max(0, 1 - (nextTop - top) / innerHeight));
      card.style.transform = `scale(${1 - overlap * 0.06})`;
      card.style.filter = `brightness(${1 - overlap * 0.25})`;
    });
  }
  ticking = false;
};
addEventListener("scroll", () => {
  if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
}, { passive: true });
onScroll();

/* ---------- Parallax das formas ---------- */
if (!reduceMotion && finePointer) {
  const shapes = document.querySelectorAll(".shape");
  addEventListener("mousemove", (e) => {
    const x = e.clientX / innerWidth - 0.5;
    const y = e.clientY / innerHeight - 0.5;
    shapes.forEach((s) => {
      const d = +s.dataset.depth;
      s.style.translate = `${x * d}px ${y * d}px`;
    });
  });
}

/* ---------- Adesivos arrastáveis ---------- */
document.querySelectorAll("[data-drag]").forEach((el) => {
  let sx, sy, ox = 0, oy = 0;
  el.addEventListener("pointerdown", (e) => {
    el.setPointerCapture(e.pointerId);
    el.classList.add("dragging");
    document.body.classList.add("is-dragging");
    sx = e.clientX - ox; sy = e.clientY - oy;
  });
  el.addEventListener("pointermove", (e) => {
    if (!el.classList.contains("dragging")) return;
    ox = e.clientX - sx; oy = e.clientY - sy;
    el.style.translate = `${ox}px ${oy}px`;
  });
  const end = () => {
    el.classList.remove("dragging");
    document.body.classList.remove("is-dragging");
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
});

/* ---------- Cursor personalizado ---------- */
if (finePointer && !reduceMotion) {
  const cur = document.querySelector(".cursor");
  let mx = 0, my = 0, cx = 0, cy = 0;
  addEventListener("mousemove", (e) => { mx = e.clientX; my = e.clientY; cur.classList.add("on"); });
  document.addEventListener("mouseleave", () => cur.classList.remove("on"));
  const loop = () => {
    cx += (mx - cx) * 0.2; cy += (my - cy) * 0.2;
    cur.style.transform = `translate(${cx}px, ${cy}px)`;
    requestAnimationFrame(loop);
  };
  loop();
  document.addEventListener("mouseover", (e) => {
    const drag = e.target.closest("[data-drag]");
    const link = e.target.closest("a, button");
    cur.classList.toggle("drag", !!drag);
    cur.classList.toggle("link", !!link && !drag);
  });
} else {
  document.querySelector(".cursor")?.remove();
}

/* ---------- Menu mobile ---------- */
const toggle = document.querySelector(".nav__toggle");
toggle?.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
document.querySelectorAll(".nav__links a").forEach((a) =>
  a.addEventListener("click", () => {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", false);
  })
);

/* ---------- Galeria de telas: arrastar para rolar ---------- */
document.querySelectorAll(".gallery").forEach((g) => {
  let down = false, sx = 0, sl = 0, moved = false;
  g.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") return;
    down = true; moved = false; sx = e.clientX; sl = g.scrollLeft;
    g.classList.add("grabbing");
  });
  addEventListener("pointermove", (e) => {
    if (!down) return;
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 4) moved = true;
    g.scrollLeft = sl - dx;
  });
  addEventListener("pointerup", () => { down = false; g.classList.remove("grabbing"); });
  g.addEventListener("click", (e) => { if (moved) e.preventDefault(); }, true);
  g.addEventListener("dragstart", (e) => e.preventDefault());
});

/* ---------- Ampliar tela (lightbox) ---------- */
const zoom = document.querySelector(".zoom");
if (zoom) {
  const zimg = zoom.querySelector("img");
  document.querySelectorAll("[data-zoom]").forEach((b) =>
    b.addEventListener("click", () => {
      zimg.src = b.dataset.zoom;
      zimg.alt = b.querySelector("img")?.alt || "";
      zoom.showModal();
      zoom.scrollTop = 0;
    })
  );
  zoom.querySelector(".zoom__close").addEventListener("click", () => zoom.close());
  zoom.addEventListener("click", (e) => { if (e.target === zoom) zoom.close(); });
}
