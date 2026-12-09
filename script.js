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
