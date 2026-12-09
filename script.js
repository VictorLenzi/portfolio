// Linha que liga as etapas da trajetória.
const caminho = document.getElementById("caminho");
const etapas = [...caminho.querySelectorAll("li")];

function ligar() {
  const lado = etapas[1].offsetLeft > etapas[0].offsetLeft + etapas[0].offsetWidth;
  const pontos = etapas.slice(1).map((b, n) => {
    const a = etapas[n];
    if (lado) {
      const x1 = a.offsetLeft + a.offsetWidth, x2 = b.offsetLeft, meio = (x2 - x1) / 2;
      const y1 = a.offsetTop + a.offsetHeight * 0.3, y2 = b.offsetTop + b.offsetHeight * 0.7;
      return `M ${x1} ${y1} C ${x1 + meio * 1.6} ${y1}, ${x2 - meio * 1.6} ${y2}, ${x2} ${y2}`;
    }
    const x = caminho.offsetWidth / 2, y1 = a.offsetTop + a.offsetHeight - 2, y2 = b.offsetTop + 4;
    return `M ${x - 30} ${y1} C ${x - 30} ${y2}, ${x + 30} ${y1}, ${x + 30} ${y2}`;
  });
  caminho.querySelector("path").setAttribute("d", pontos.join(" "));
}
new ResizeObserver(ligar).observe(caminho);

// Projetos. O endereço muda junto (#agente, #arkon), para dar para mandar o link direto de um deles.
const projetos = [...document.querySelectorAll("dialog")];

function abrir(projeto) {
  if (projeto.open) return;
  projeto.showModal();
  projeto.scrollTop = 0;
  history.replaceState(null, "", `#${projeto.id}`);
}
function abrirPeloEndereco() {
  const projeto = projetos.find((p) => `#${p.id}` === location.hash);
  for (const p of projetos) if (p !== projeto && p.open) p.close();
  if (projeto) abrir(projeto);
}

for (const botao of document.querySelectorAll("[data-abre]"))
  botao.addEventListener("click", () => abrir(document.getElementById(botao.dataset.abre)));
for (const projeto of projetos) {
  // Clicar fora também fecha.
  projeto.addEventListener("click", (e) => {
    const r = projeto.getBoundingClientRect();
    const fora = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (e.target === projeto && fora) projeto.close();
  });
  projeto.addEventListener("close", () => {
    if (location.hash === `#${projeto.id}`) history.replaceState(null, "", location.pathname + location.search);
  });
}
addEventListener("hashchange", abrirPeloEndereco);
abrirPeloEndereco();
