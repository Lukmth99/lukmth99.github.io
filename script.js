// Relógio ao vivo
const clock = document.getElementById("clock");
const tick = () => {
  clock.textContent = new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo" });
};
tick();
setInterval(tick, 1000);

// Ano no rodapé
document.getElementById("year").textContent = new Date().getFullYear();

// Efeito de digitação no cargo
const roles = [
  "Data Specialist",
  "Data Engineering",
  "Software Development",
  "Healthcare Technology",
];
const typed = document.getElementById("typed");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (reduceMotion) {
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
  type();
}

// Revelar elementos ao rolar
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

// Menu mobile
const nav = document.querySelector(".nav");
const toggle = document.querySelector(".nav__toggle");
toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
document.querySelectorAll(".nav__links a").forEach((a) =>
  a.addEventListener("click", () => {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", false);
  })
);
