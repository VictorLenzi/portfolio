// Desenho da abertura: o pedido chega pela loja (Web) ou em PDF (IA), entra no sistema (ERP)
// e a caixa sai da estante, passa pelo leitor e vai para o caminhão (Logística).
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
const PRODUTOS = {
  web: [["Relógio Preto", "1 un"], ["Relógio Dourado", "1 un"], ["Relógio Azul", "1 un"]],
  ia: [["Meia Malha", "100 kg"], ["Ribana 1x1", "10 kg"], ["Moletom Mescla", "45 kg"]],
};
// Caminho de cada pedido pelo chão até o sistema. O último trecho sobe pelo pé da tela.
const ROTAS = {
  web: [[2.2, 9.9, 0], [2.2, 8.3, 0], [3.52, 8.3, 0], [3.52, 0.9, 0], [3.52, 0.9, 1.9]],
  ia: [[6.25, 9.9, 0], [6.25, 8.3, 0], [3.52, 8.3, 0], [3.52, 0.9, 0], [3.52, 0.9, 1.9]],
};
const PREPARO = { web: 0.7, ia: 1.6 };
const LARGURA = 22.8, ALTURA = 17.8;
const LEITOR = 5.3, FIM = 10.3, PASSO = 3.4;

let s = 30, ox = 0, oy = 0, densidade = 1;
let caixas = [], linhas = [], sinais = [], prontos = [], rodando = false, antes = 0, espera = 0;
let vez = 0, vezSua = 0;
const conta = { web: 0, ia: 0 };
const entrada = { web: { fila: [], atual: null, t: 0 }, ia: { fila: [], atual: null, t: 0 } };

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

// Desenha em uma parede, acompanhando a inclinação. 40 pontos valem uma unidade do desenho.
function naParede(x, y, z, pintar) {
  const k = s / 40;
  g.save();
  g.transform(COS * k, 0.5 * k, 0, k, ...ponto(x, y, z));
  pintar();
  g.restore();
}
function noChao(texto, x, y) {
  const k = s / 40;
  g.save();
  g.transform(COS * k, 0.5 * k, -COS * k, 0.5 * k, ...ponto(x, y, 0));
  g.fillStyle = "#ff9db4";
  g.font = "800 50px Archivo, sans-serif";
  g.textAlign = "center";
  g.fillText(texto, 0, 0);
  g.restore();
}
function ret(cor, x, y, l, h, raio = 0) {
  g.beginPath();
  g.roundRect(x, y, l, h, raio);
  g.fillStyle = cor;
  g.fill();
}

function fios() {
  g.lineJoin = g.lineCap = "round";
  g.strokeStyle = "#9a6475";
  g.lineWidth = 0.13 * s;
  for (const rota of Object.values(ROTAS)) {
    g.beginPath();
    for (const p of rota.slice(0, -1)) g.lineTo(...ponto(...p));
    g.stroke();
  }
}
function noCaminho(rota, d) {
  for (let i = 1; i < rota.length; i++) {
    const a = rota[i - 1], b = rota[i];
    const t = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (d <= t) return { p: a.map((v, n) => v + ((b[n] - v) * d) / t), subindo: i === rota.length - 1 };
    d -= t;
  }
  return null;
}
function pulsos(subindo) {
  for (const n of sinais) {
    const onde = noCaminho(ROTAS[n.origem], n.d);
    if (!onde || onde.subindo !== subindo) continue;
    const [x, y] = ponto(...onde.p);
    for (const [raio, cor] of [[0.42, "#ff9db440"], [0.22, n.seu ? "#ffffff" : "#ff9db4"]]) {
      g.beginPath();
      g.arc(x, y, raio * s, 0, 7);
      g.fillStyle = cor;
      g.fill();
    }
  }
}

function sistema() {
  bloco(3.4, 0.5, 0, 0.25, 0.25, 2, COR.ferro);
  bloco(8.2, 0.5, 0, 0.25, 0.25, 2, COR.ferro);
  bloco(2.6, 0.5, 1.8, 6.7, 0.3, 4.5, COR.branco);
  naParede(2.8, 0.8, 6.1, () => {
    g.beginPath();
    g.rect(0, 0, 252, 164);
    g.clip();
    ret("#1d1e23", 0, 0, 252, 164);
    const desce = linhas.length ? (1 - linhas[0].entrada) * 40 : 0;
    linhas.forEach((l, i) => {
      const y = 47 + i * 40 - desce;
      if (i === 0) ret("#4a2531", 5, y, 242, 35, 4);
      g.beginPath();
      g.arc(22, y + 17.5, 8, 0, 7);
      g.strokeStyle = g.fillStyle = "#ff9db4";
      g.lineWidth = 2;
      g.stroke();
      if (l.enviado) {
        g.fill();
        g.beginPath();
        g.moveTo(18, y + 17.5); g.lineTo(21, y + 21); g.lineTo(26.5, y + 14);
        g.strokeStyle = "#1d1e23";
        g.stroke();
      }
      g.fillStyle = "#f6f3f4";
      g.font = `${l.seu ? 800 : 550} 17px Archivo, sans-serif`;
      g.fillText(l.nome, 39, y + 23.5);
      g.textAlign = "right";
      g.fillText(l.quanto, 239, y + 23.5);
      g.textAlign = "left";
    });
    ret("#d92843", 0, 0, 252, 43);
    g.fillStyle = "#fff";
    g.font = "800 32px Archivo, sans-serif";
    g.fillText("ERP", 12, 33);
  });
}

// Web: uma loja no celular.
function loja() {
  bloco(1.5, 9.8, 0, 1.4, 0.7, 0.2, COR.ferro);
  bloco(1.2, 10, 0.2, 2, 0.25, 3.7, COR.ferro);
  const apertou = entrada.web.atual && entrada.web.t > 0.2;
  naParede(1.3, 10.25, 3.75, () => {
    ret("#f6f3f4", 0, 0, 72, 136, 5);
    ret("#1d1e23", 0, 0, 72, 17, 4);
    ret("#f6f3f4", 8, 7, 24, 4, 2);
    ret("#3d404a", 27, 24, 18, 60, 4);
    for (const [r, cor] of [[19, "#1d1e23"], [14, "#ff9db4"]]) {
      g.beginPath(); g.arc(36, 54, r, 0, 7); g.fillStyle = cor; g.fill();
    }
    g.beginPath();
    g.moveTo(36, 44); g.lineTo(36, 54); g.lineTo(43, 58);
    g.strokeStyle = "#1d1e23"; g.lineWidth = 2.5; g.stroke();
    ret("#b9b1b6", 9, 92, 36, 5, 2);
    ret(apertou ? "#1d1e23" : "#d92843", 7, 106, 58, 21, 5);
    g.fillStyle = "#fff";
    g.font = "700 12px Archivo, sans-serif";
    g.textAlign = "center";
    g.fillText(apertou ? "Pronto" : "Comprar", 36, 120.5);
    g.textAlign = "left";
  });
}

// IA: um pedido em PDF sendo lido.
function documento() {
  bloco(5.5, 9.8, 0, 1.5, 0.7, 0.2, COR.ferro);
  bloco(4.95, 10, 0.2, 2.6, 0.2, 3.5, COR.branco);
  const e = entrada.ia;
  const lido = e.atual ? Math.min(1, e.t / PREPARO.ia) : e.leu ? 1 : 0;
  naParede(4.95, 10.2, 3.7, () => {
    ret("#ffffff", 0, 0, 104, 140);
    ret("#d92843", 9, 10, 36, 19, 3);
    g.fillStyle = "#fff";
    g.font = "800 14px Archivo, sans-serif";
    g.fillText("PDF", 13, 24.5);
    [78, 60, 84, 52].forEach((l, i) => {
      const y = 45 + i * 22;
      if (lido * 140 > y + 5) ret("#ff9db4", 6, y - 5, l + 6, 16, 3);
      ret("#50535f", 9, y, l, 6, 2);
    });
    if (e.atual && lido < 1) {
      ret("#d9284333", 0, lido * 140 - 14, 104, 14);
      ret("#d92843", -4, lido * 140 - 1.5, 112, 3);
    }
  });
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
  naParede(9.7, 6.2, 3.95, () => {
    g.fillStyle = "#fff";
    g.font = "800 34px Archivo, sans-serif";
    g.textAlign = "center";
    g.fillText("Logística", 90, 78);
  });
  bloco(14.4, 3.4, 0.6, 1.9, 2.6, 2.5, COR.branco);
  face("#23242a", [16.3, 3.65, 1.75], [16.3, 5.75, 1.75], [16.3, 5.75, 2.8], [16.3, 3.65, 2.8]);
  face("#23242a", [15, 6, 1.75], [16, 6, 1.75], [16, 6, 2.8], [15, 6, 2.8]);
  for (const y of [3.6, 5.4]) face("#ff9db4", [16.3, y, 0.9], [16.3, y + 0.4, 0.9], [16.3, y + 0.4, 1.2], [16.3, y, 1.2]);
}

function desenhar() {
  g.setTransform(densidade, 0, 0, densidade, 0, 0);
  g.clearRect(0, 0, tela.width, tela.height);
  bloco(-0.6, -0.3, -0.45, 10.2, 12.4, 0.45, COR.piso);
  noChao("Web", 2.2, 11.75);
  noChao("IA", 6.25, 11.75);
  fios();
  pulsos(false);
  estante();
  sistema();
  pulsos(true);

  // Esteira
  for (const x of [2.3, 5, 8.6]) for (const y of [4, 5.4]) bloco(x, y, 0, 0.2, 0.2, 0.8, COR.ferro);
  bloco(1.9, 3.9, 0.7, 7.8, 1.8, 0.28, COR.esteira);
  for (let x = 2.2; x < 9.6; x += 0.5) face("#383b45", [x, 4, 0.98], [x + 0.07, 4, 0.98], [x + 0.07, 5.6, 0.98], [x, 5.6, 0.98]);

  bloco(LEITOR, 3.5, 0, 0.35, 0.3, 3, COR.rosa);
  for (const c of [...caixas].sort((a, b) => a.x - b.x)) {
    const t = 1.15 * c.tamanho;
    caixa(c.x - t / 2, 4.8 - t / 2, c.z, t, c.linha.seu ? COR.rosa : c.lida ? COR.vermelho : COR.branco);
  }
  if (caixas.some((c) => Math.abs(c.x - LEITOR) < 0.75)) face("#ff9db466", [LEITOR + 0.17, 3.8, 3], [LEITOR + 0.17, 5.8, 3], [LEITOR + 0.17, 5.8, 1], [LEITOR + 0.17, 3.8, 1]);
  bloco(LEITOR, 5.8, 0, 0.35, 0.3, 3, COR.rosa);
  bloco(LEITOR, 3.5, 3, 0.35, 2.6, 0.35, COR.rosa);

  caminhao();
  carroceria();

  loja();
  documento();
}

function novoPedido(origem, seu) {
  entrada[origem].fila.push({ origem, seu });
}
function novaLinha({ origem, seu }) {
  const lista = PRODUTOS[origem];
  const [nome, quanto] = lista[conta[origem]++ % lista.length];
  const linha = { nome: seu ? "Seu pedido" : nome, quanto, seu, enviado: false, entrada: 0 };
  linhas.unshift(linha);
  linhas.length = Math.min(linhas.length, 4);
  return linha;
}
function andar(dt) {
  espera -= dt;
  if (espera <= 0) {
    novoPedido(vez++ % 2 ? "ia" : "web", false);
    espera = PASSO;
  }
  // 1. A compra na loja ou a leitura do PDF.
  for (const [origem, e] of Object.entries(entrada)) {
    if (!e.atual && e.fila.length) { e.atual = e.fila.shift(); e.t = 0; }
    if (!e.atual) continue;
    e.t += dt;
    if (e.t < PREPARO[origem]) continue;
    sinais.push({ ...e.atual, d: 0 });
    e.atual = null;
    e.leu = true;
  }
  // 2. O pedido vai até o sistema.
  for (const n of sinais) {
    n.d += dt * 7;
    if (!noCaminho(ROTAS[n.origem], n.d)) { n.chegou = true; prontos.push(novaLinha(n)); }
  }
  sinais = sinais.filter((n) => !n.chegou);
  // 3. A caixa sai, passa pelo leitor e entra no caminhão.
  if (prontos.length && !caixas.some((c) => c.x < 2.7 + 1.35))
    caixas.push({ x: 2.7, z: 5, v: 0, tamanho: 0.2, lida: false, linha: prontos.shift() });
  for (const c of caixas) {
    c.tamanho = Math.min(1, c.tamanho + dt * 4);
    if (c.z > 0.98) {
      c.v += 26 * dt;
      c.z = Math.max(0.98, c.z - c.v * dt);
    } else c.x += dt * 1.25;
    if (!c.lida && c.x >= LEITOR + 0.17) c.lida = c.linha.enviado = true;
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
  s = Math.min(r.width / LARGURA, r.height / ALTURA);
  ox = (r.width - LARGURA * s) / 2 + 11.2 * s;
  oy = (r.height - ALTURA * s) / 2 + 5.9 * s;
  desenhar();
}

// Começa com o trabalho já em andamento.
caixas = ["ia", "web", "ia"].map((origem, i) => {
  const x = 8.3 - i * 2.6, linha = novaLinha({ origem, seu: false });
  linha.entrada = 1;
  linha.enviado = x > LEITOR;
  return { x, z: 0.98, v: 0, tamanho: 1, lida: x > LEITOR, linha };
});
sinais = [{ origem: "web", seu: false, d: 1.2 }];
entrada.ia.atual = { origem: "ia", seu: false };
entrada.ia.t = 0.9;
espera = PASSO / 2;
new ResizeObserver(medir).observe(tela);
document.fonts.load("700 15px Archivo").then(desenhar);

const botao = document.getElementById("pedir");
if (parado) botao.hidden = true;
else {
  botao.addEventListener("click", () => {
    const origem = vezSua++ % 2 ? "ia" : "web";
    if (entrada[origem].fila.length < 3) novoPedido(origem, true);
  });
  // Fora da tela, o desenho para e não gasta bateria.
  new IntersectionObserver(([e]) => {
    const voltou = e.isIntersecting && !rodando;
    rodando = e.isIntersecting;
    if (voltou) { antes = performance.now(); requestAnimationFrame(quadro); }
  }).observe(tela);
}
