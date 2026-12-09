// Demonstração da abertura: liga o que o cliente escreveu ao produto do cadastro.
// As respostas são de pedidos de teste do projeto, fixas aqui. A página não chama a IA.
const demo = document.getElementById("demo");
const linhas = [...demo.querySelectorAll("button")];
const achado = demo.querySelector(".achado");
const fio = demo.querySelector(".fio");

// Posição sem contar a inclinação do cartão, que mudaria durante a animação.
function ligar() {
  const base = demo.getBoundingClientRect();
  const de = demo.querySelector("[aria-pressed=true]").getBoundingClientRect();
  const x2 = achado.offsetLeft, y2 = achado.offsetTop;
  const deitado = x2 > 50;
  const x1 = de.right - base.left, y1 = de.top - base.top + de.height / 2;
  const fim = deitado ? [x2 + 2, y2 + achado.offsetHeight / 2] : [achado.offsetWidth * 0.8, y2 + 4];
  const meio = deitado ? (fim[0] - x1) * 0.55 : 70;
  const curva = deitado
    ? `C ${x1 + meio} ${y1}, ${fim[0] - meio} ${fim[1]}, ${fim}`
    : `C ${Math.min(x1 + meio, base.width)} ${y1}, ${fim[0]} ${fim[1] - meio}, ${fim}`;
  fio.firstElementChild.setAttribute("d", `M ${x1} ${y1} ${curva}`);
}

function escolher(linha) {
  for (const l of linhas) l.setAttribute("aria-pressed", l === linha);
  const { produto, codigo } = linha.dataset;
  achado.classList.toggle("falta", !codigo);
  achado.querySelector(".quem").textContent = codigo ? "Meu agente encontrou" : "Meu agente não chuta";
  achado.querySelector(".produto").textContent = produto;
  achado.querySelector(".codigo").textContent = codigo ?? "Uma pessoa decide";
  ligar();
  fio.classList.remove("riscar");
  achado.classList.remove("pular-fora");
  void demo.offsetWidth; // reinicia a animação
  fio.classList.add("riscar");
  achado.classList.add("pular-fora");
}

for (const linha of linhas) linha.addEventListener("click", () => escolher(linha));
new ResizeObserver(ligar).observe(demo);
document.fonts.ready.then(() => escolher(linhas[0]));
