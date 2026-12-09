// Desenho da abertura: as caixas saem do almoxarifado, passam pelo leitor, aparecem no sistema e vão para o caminhão.
const tela = document.getElementById("cena");
const g = tela.getContext("2d");
const parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
const COS = Math.cos(Math.PI / 6);

// Cada cor tem três tons: em cima, lado esquerdo e lado direito.
const COR = {
  piso: ["#2d2f38", "#24262d", "#1a1b20"],
  ferro: ["#6a6d7b", "#50535f", "#3d404a"],
  esteira: ["#4a4d59", "#383b45", "#2d2f37"],
  branco: ["#ffffff", "#ddd7da", "#b9b1b6"],
  rosa: ["#ffc0cf", "#ff9db4", "#dc7690"],
  vermelho: ["#f4566d", "#d92843", "#a91a32"],
  vidro: ["#23242a", "#23242a", "#16171b"],
};
const PRODUTOS = [["Meia Malha Preto", "100 kg"], ["Ribana 1x1", "10 kg"], ["Meia Malha Marinho", "70 kg"], ["Moletom Mescla", "45 kg"], ["Ribana 2x1", "25 kg"]];
const LEITOR = 5.3, FIM = 10.3, PASSO = 2.3;

let s = 30, ox = 0, oy = 0, densidade = 1;
let caixas = [], linhas = [], numero = 0, espera = 0, antes = 0, rodando = false, pedido = 0;

const ponto = (x, y, z) => [ox + (x - y) * COS * s, oy + (x + y) * 0.5 * s - z * s];
function face(cor, ...pontos) {
  g.beginPath();
  for (const p of pontos) g.lineTo(...ponto(...p));
  g.closePath();
  g.fillStyle = g.strokeStyle = cor;
  g.lineWidth = 0.6;
  g.fill();
  g.stroke();
}
function bloco(x, y, z, l, p, h, [cima, esquerda, direita]) {
  const X = x + l, Y = y + p, Z = z + h;
  face(cima, [x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]);
  face(esquerda, [x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]);
  face(direita, [X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]);
}
function caixa(x, y, z, t, cor) {
  bloco(x, y, z, t, t, t * 0.85, cor);
  // Fita por cima e na frente.
  const a = y + t * 0.42, b = y + t * 0.58, Z = z + t * 0.85;
  face("#00000022", [x, a, Z], [x + t, a, Z], [x + t, b, Z], [x, b, Z]);
  face("#00000022", [x + t, a, Z], [x + t, b, Z], [x + t, b, Z - t * 0.3], [x + t, a, Z - t * 0.3]);
}

function estante() {
  const cores = ["branco", "rosa", "vermelho", "branco", "rosa", "branco", "vermelho", "rosa", "branco", "vermelho", "branco", "rosa"];
  for (const y of [0.4, 7.2]) bloco(0, y, 0, 0.16, 0.16, 5.6, COR.ferro);
  for (let n = 0; n < 3; n++) {
    const z = 0.3 + n * 1.8;
    bloco(0, 0.4, z, 1.5, 6.96, 0.14, COR.ferro);
    for (let i = 0; i < 4; i++) if (n * 4 + i !== 6) caixa(0.15, 0.75 + i * 1.65, z + 0.14, n === 1 && i % 2 ? 1 : 1.2, COR[cores[n * 4 + i]]);
  }
  for (const y of [0.4, 7.2]) bloco(1.36, y, 0, 0.16, 0.16, 5.6, COR.ferro);
}

function sistema() {
  bloco(3.4, 0.5, 0, 0.25, 0.25, 2, COR.ferro);
  bloco(8.2, 0.5, 0, 0.25, 0.25, 2, COR.ferro);
  bloco(2.6, 0.5, 1.9, 6.7, 0.3, 4.4, COR.branco);
  // O que está escrito acompanha a inclinação da tela.
  const [px, py] = ponto(2.8, 0.8, 6.1);
  const k = s / 40;
  g.save();
  g.transform(COS * k, 0.5 * k, 0, k, px, py);
  g.beginPath();
  g.rect(0, 0, 252, 160);
  g.fillStyle = "#1d1e23";
  g.fill();
  g.clip();
  g.fillStyle = "#d92843";
  g.fillRect(0, 0, 252, 30);
  g.fillStyle = "#fff";
  g.font = "700 15px Archivo, sans-serif";
  g.fillText("Expedição", 12, 20);
  g.save();
  g.beginPath();
  g.rect(0, 30, 252, 130);
  g.clip();
  const desce = linhas.length ? (1 - linhas[0].entrada) * 31 : 0;
  linhas.forEach((l, i) => {
    const y = 36 + i * 31 - desce;
    if (i === 0) { g.fillStyle = "#4a2531"; g.fillRect(6, y, 240, 27); }
    g.fillStyle = "#ff9db4";
    g.beginPath();
    g.arc(20, y + 13.5, 6, 0, 7);
    g.fill();
    g.fillStyle = "#f6f3f4";
    g.font = "550 13.5px Archivo, sans-serif";
    g.fillText(l.nome, 35, y + 18.5);
    g.textAlign = "right";
    g.fillText(l.quanto, 238, y + 18.5);
    g.textAlign = "left";
  });
  g.restore();
  g.restore();
}

function caminhao() {
  for (const x of [11, 12.5, 15.4]) {
    const [cx, cy] = ponto(x, 6.1, 0.12);
    g.save();
    g.transform(COS, 0.5, 0, 1, cx, cy);
    g.beginPath(); g.arc(0, 0, 0.62 * s, 0, 7); g.fillStyle = "#0f1013"; g.fill();
    g.beginPath(); g.arc(0, 0, 0.27 * s, 0, 7); g.fillStyle = "#8b8e9b"; g.fill();
    g.restore();
  }
}
function carroceria() {
  bloco(9.7, 3.4, 0.35, 6.6, 2.6, 0.3, COR.ferro);
  bloco(9.7, 3.2, 0.65, 4.5, 3, 3.3, COR.vermelho);
  bloco(14.4, 3.4, 0.6, 1.9, 2.6, 2.5, COR.branco);
  face("#23242a", [16.3, 3.65, 1.75], [16.3, 5.75, 1.75], [16.3, 5.75, 2.8], [16.3, 3.65, 2.8]);
  face("#23242a", [15, 6, 1.75], [16, 6, 1.75], [16, 6, 2.8], [15, 6, 2.8]);
  for (const y of [3.6, 5.4]) face("#ff9db4", [16.3, y, 0.9], [16.3, y + 0.4, 0.9], [16.3, y + 0.4, 1.2], [16.3, y, 1.2]);
}

function desenhar() {
  g.setTransform(densidade, 0, 0, densidade, 0, 0);
  g.clearRect(0, 0, tela.width, tela.height);
  bloco(-0.6, -0.3, -0.45, 10.2, 9, 0.45, COR.piso);
  estante();
  sistema();

  // Esteira
  for (const x of [2.3, 5, 8.6]) for (const y of [4, 5.4]) bloco(x, y, 0, 0.2, 0.2, 0.8, COR.ferro);
  bloco(1.9, 3.9, 0.7, 7.8, 1.8, 0.28, COR.esteira);
  for (let x = 2.2; x < 9.6; x += 0.5) face("#383b45", [x, 4, 0.98], [x + 0.07, 4, 0.98], [x + 0.07, 5.6, 0.98], [x, 5.6, 0.98]);

  bloco(LEITOR, 3.5, 0, 0.35, 0.3, 3, COR.rosa);
  for (const c of [...caixas].sort((a, b) => a.x - b.x)) {
    const t = 1.15 * c.tamanho;
    caixa(c.x - t / 2, 4.8 - t / 2, c.z, t, c.lida ? COR.vermelho : COR.branco);
  }
  if (caixas.some((c) => Math.abs(c.x - LEITOR) < 0.75)) face("#ff9db466", [LEITOR + 0.17, 3.8, 3], [LEITOR + 0.17, 5.8, 3], [LEITOR + 0.17, 5.8, 1], [LEITOR + 0.17, 3.8, 1]);
  bloco(LEITOR, 5.8, 0, 0.35, 0.3, 3, COR.rosa);
  bloco(LEITOR, 3.5, 3, 0.35, 2.6, 0.35, COR.rosa);

  caminhao();
  carroceria();

  bloco(5.6, 6.9, 0, 2.6, 1.4, 0.18, COR.ferro);
  caixa(5.7, 7, 0.18, 1.15, COR.rosa);
  caixa(6.95, 7, 0.18, 1.15, COR.branco);
  caixa(6.3, 7, 1.16, 1.05, COR.vermelho);
}

function registrar() {
  const [nome, quanto] = PRODUTOS[numero++ % PRODUTOS.length];
  linhas.unshift({ nome, quanto, entrada: 0 });
  linhas.length = Math.min(linhas.length, 5);
}
function soltar() {
  caixas.push({ x: 2.7, z: 5, v: 0, tamanho: 0.2, lida: false });
}
function andar(dt) {
  espera -= dt;
  const livre = !caixas.some((c) => c.x < 2.7 + 1.35);
  if (livre && (pedido > 0 || espera <= 0)) {
    if (pedido > 0) pedido--;
    soltar();
    espera = PASSO;
  }
  for (const c of caixas) {
    c.tamanho = Math.min(1, c.tamanho + dt * 4);
    if (c.z > 0.98) {
      c.v += 26 * dt;
      c.z = Math.max(0.98, c.z - c.v * dt);
    } else c.x += dt * 1.25;
    if (!c.lida && c.x >= LEITOR + 0.17) { c.lida = true; registrar(); }
  }
  caixas = caixas.filter((c) => c.x < FIM + 0.4);
  for (const l of linhas) l.entrada = Math.min(1, l.entrada + dt * 4);
}
function quadro(agora) {
  if (!rodando) return;
  andar(Math.min(0.05, (agora - antes) / 1000));
  antes = agora;
  desenhar();
  requestAnimationFrame(quadro);
}

function medir() {
  const r = tela.getBoundingClientRect();
  if (!r.width) return;
  densidade = Math.min(devicePixelRatio || 1, 2);
  tela.width = r.width * densidade;
  tela.height = r.height * densidade;
  s = Math.min(r.width / 21.2, r.height / 17.6);
  ox = (r.width - 21.2 * s) / 2 + 8.1 * s;
  oy = (r.height - 17.6 * s) / 2 + 6.2 * s;
  desenhar();
}

for (let i = 0; i < 4; i++) registrar();
for (const l of linhas) l.entrada = 1;
caixas = [3.1, 5.9, 8.3].map((x) => ({ x, z: 0.98, v: 0, tamanho: 1, lida: x > LEITOR }));
espera = PASSO / 2;
new ResizeObserver(medir).observe(tela);
document.fonts.load("700 15px Archivo").then(desenhar);

const botao = document.getElementById("mandar");
if (parado) botao.hidden = true;
else {
  botao.addEventListener("click", () => { pedido = Math.min(pedido + 1, 6); });
  // Fora da tela, o desenho para e não gasta bateria.
  new IntersectionObserver(([e]) => {
    const voltou = e.isIntersecting && !rodando;
    rodando = e.isIntersecting;
    if (voltou) { antes = performance.now(); requestAnimationFrame(quadro); }
  }).observe(tela);
}
