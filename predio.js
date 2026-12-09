// Desenho da abertura: um prédio cortado ao meio, em que cada andar é uma fase da carreira.
// O boneco sobe de elevador até o andar escolhido na lista ou no próprio desenho.
const tela = document.getElementById("predio");
let g = tela.getContext("2d");
const parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
const botoes = [...document.querySelectorAll("[data-andar]")];

// Projeção: x vai para a direita, y vem para a frente, z sobe.
const XX = 0.883, YX = -0.469, XY = 0.16, YY = 0.302, ZY = 0.94;
const LARGURA = 12.7, ALTURA = 19.7;
const L = 9, P = 3, PE = 3.7, LAJE = 0.25; // largura, profundidade, altura do andar e da laje
const ELEVADOR = -0.95;
const PARADA = [2.5, 2.7, 5.3, 5.7]; // onde o boneco fica em cada andar

// Três tons por cor: em cima, na frente e no lado direito.
const COR = {
  chao: ["#2d2f38", "#24262d", "#1a1b20"],
  ferro: ["#7b7e8c", "#5c5f6c", "#444752"],
  escuro: ["#3d404a", "#2d2f38", "#212228"],
  branco: ["#ffffff", "#ebe5e8", "#bfb6bb"],
  rosa: ["#ffc6d4", "#ff9db4", "#d8748d"],
  vermelho: ["#f4566d", "#d92843", "#a01830"],
  madeira: ["#e3b9a4", "#c99680", "#a27360"],
  pele: ["#ffd5c2", "#f5bfa8", "#d99c84"],
  cabelo: ["#4a3630", "#382823", "#281c18"],
  folha: ["#5f8f7b", "#477565", "#34584c"],
};
// Parede do fundo, parede da esquerda e piso de cada andar.
const SALA = [
  ["#5d606d", "#4b4e5a", "#80838f"],
  ["#efe9ec", "#d3cbcf", "#b5adb3"],
  ["#ff9db4", "#e0809a", "#ffd0db"],
  ["#8f1a30", "#731426", "#c23a50"],
];

let s = 30, ox = 0, oy = 0, densidade = 1, base = 0, tempo = 0, antes = 0, rodando = false;
let alvo = 0, sozinho = !parado, pausa = 1.6;
const boneco = { x: PARADA[0], z: 0, passo: 0 };
const luz = [1, 0, 0, 0];

const ponto = (x, y, z) => [ox + (x * XX + y * YX) * s, oy + (x * XY + y * YY - (z + base) * ZY) * s];
function face(cor, ...pontos) {
  g.beginPath();
  for (const p of pontos) g.lineTo(...ponto(...p));
  g.closePath();
  g.fillStyle = g.strokeStyle = cor;
  g.lineWidth = 0.6;
  g.fill();
  if (cor.length === 7) g.stroke();
}
function bloco(x, y, z, l, p, h, [cima, frente, lado]) {
  const X = x + l, Y = y + p, Z = z + h;
  face(cima, [x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]);
  face(frente, [x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]);
  face(lado, [X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]);
}
// Pedaço de braço que gira em volta do ombro (x, z), sem deformar. Ângulo zero é para baixo.
function membro(x, y, z, angulo, de, ate, [cima, frente, lado]) {
  const sen = Math.sin(angulo), cos = Math.cos(angulo), m = 0.08, Y = y + 0.22;
  const p = [[-m, de], [m, de], [m, ate], [-m, ate]].map(([u, v]) => [x + u * cos + v * sen, z + u * sen - v * cos]);
  const normais = [[-sen, cos], [cos, sen], [sen, -cos], [-cos, -sen]];
  normais.forEach(([nx, nz], i) => {
    if (nx * 0.531 + nz * 0.412 <= 0) return; // lado que não aparece
    const [A, B] = [p[i], p[(i + 1) % 4]];
    face(mistura(lado, cima, Math.max(0, nz) ** 2), [A[0], y, A[1]], [B[0], y, B[1]], [B[0], Y, B[1]], [A[0], Y, A[1]]);
  });
  face(frente, ...p.map(([X, Z]) => [X, Y, Z]));
}
function mistura(a, b, t) {
  const canal = (cor, i) => parseInt(cor.slice(i, i + 2), 16);
  return "#" + [1, 3, 5].map((i) => Math.round(canal(a, i) + (canal(b, i) - canal(a, i)) * t).toString(16).padStart(2, "0")).join("");
}
// Pinta em uma superfície virada para a frente. 40 pontos valem uma unidade do desenho.
function naFrente(x, y, z, pintar) {
  const k = s / 40;
  g.save();
  g.transform(XX * k, XY * k, 0, ZY * k, ...ponto(x, y, z));
  pintar();
  g.restore();
}
function ret(cor, x, y, l, h, raio = 0) {
  g.beginPath();
  g.roundRect(x, y, l, h, raio);
  g.fillStyle = cor;
  g.fill();
}
function circulo(cor, x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fillStyle = cor;
  g.fill();
}

function caixa(x, y, z, t, cor) {
  bloco(x, y, z, t, t, t * 0.8, cor);
  naFrente(x, y + t, z + t * 0.8, () => ret("#00000026", t * 16, 0, t * 8, t * 11));
}
function rolo(x, y, z, r, cor) {
  for (let i = 0; i <= 12; i++) naFrente(x, y + i * 0.1, z, () => circulo(cor[2], 0, 0, r * 40));
  naFrente(x, y + 1.2, z, () => {
    circulo(cor[0], 0, 0, r * 40);
    circulo(cor[1], 0, 0, r * 25);
    circulo("#50535f", 0, 0, r * 9);
  });
}
function planta(x, y) {
  bloco(x, y, 0, 0.5, 0.5, 0.5, COR.branco);
  for (const [dx, h, t] of [[0.02, 0.5, 0.46], [-0.16, 0.85, 0.42], [0.24, 1, 0.42], [0.04, 1.3, 0.4]]) bloco(x + dx, y + 0.05, h, t, t, 0.42, COR.folha);
}
function mesa(x, y, l) {
  for (const dx of [0.08, l - 0.2]) bloco(x + dx, y + 0.1, 0, 0.12, 0.8, 0.95, COR.ferro);
  bloco(x, y, 0.95, l, 1, 0.1, COR.branco);
}
function monitor(x, y, l, h, pintar) {
  bloco(x + l / 2 - 0.12, y, 1.05, 0.24, 0.16, 0.25, COR.ferro);
  bloco(x, y, 1.22, l, 0.12, h, COR.escuro);
  naFrente(x + 0.06, y + 0.12, 1.22 + h - 0.06, () => {
    g.beginPath();
    g.rect(0, 0, (l - 0.12) * 40, (h - 0.12) * 40);
    g.clip();
    pintar((l - 0.12) * 40, (h - 0.12) * 40);
  });
}

function pessoa(x, y, z, { camisa = COR.vermelho, costas = false, capacete = false, carga = false, passo = 0, sentada = false, aceno = null, calca = COR.escuro } = {}) {
  const anda = Math.sin(passo * 9) * 0.17, pulo = Math.abs(Math.sin(passo * 9)) * 0.05;
  const perna = sentada ? 0.5 : 0.72;
  bloco(x - 0.25 - anda * 0.5, y - 0.12, z, 0.22, 0.26, perna, calca);
  bloco(x + 0.03 + anda * 0.5, y - 0.12, z, 0.22, 0.26, perna, calca);
  const c = z + perna + pulo;
  bloco(x - 0.31, y - 0.17, c, 0.62, 0.34, 0.68, camisa);
  const braco = (X, angulo) => {
    const partes = [[0.43, 0.57, COR.pele], [-0.08, 0.43, camisa]];
    if (Math.sin(angulo) * 0.531 > Math.cos(angulo) * 0.412) partes.reverse(); // erguido, a mão fica na frente
    for (const [de, ate, cor] of partes) membro(X, y - 0.1, c + 0.58, angulo, de, ate, cor);
  };
  if (aceno === null) {
    bloco(x - 0.47, y - 0.1, c + 0.08, 0.16, 0.22, 0.58, camisa);
    bloco(x + 0.31, y - 0.1, c + 0.08, 0.16, 0.22, 0.58, camisa);
  } else braco(x - 0.39, 0);
  bloco(x - 0.24, y - 0.2, c + 0.72, 0.48, 0.42, 0.46, costas ? COR.cabelo : COR.pele);
  if (capacete) {
    bloco(x - 0.28, y - 0.25, c + 1.08, 0.56, 0.52, 0.22, COR.branco);
    bloco(x - 0.32, y + 0.2, c + 1.06, 0.64, 0.16, 0.06, COR.branco);
  } else bloco(x - 0.27, y - 0.24, c + 1.06, 0.54, 0.46, 0.18, COR.cabelo);
  if (!costas) naFrente(x - 0.24, y + 0.22, c + 1.18, () => { ret("#382823", 5.5, 8, 2.4, 3.4); ret("#382823", 12, 8, 2.4, 3.4); });
  if (aceno !== null) braco(x + 0.39, aceno);
  if (carga) caixa(x - 0.36, y + 0.16, c + 0.08, 0.72, COR.branco);
}

const ANDARES = [
  // Almoxarifado
  () => {
    const cores = ["branco", "rosa", "vermelho", "branco", "rosa", "vermelho", "branco", "branco", "vermelho", "rosa"];
    for (const x of [3.5, 8.6]) bloco(x, 0.2, 0, 0.12, 0.12, 2.75, COR.escuro);
    [0.15, 1.4].forEach((z, n) => {
      bloco(3.5, 0.2, z, 5.22, 1.05, 0.1, COR.escuro);
      for (let i = 0; i < 5; i++) if (n * 5 + i !== 7) caixa(3.72 + i * 1, 0.28, z + 0.1, i % 2 ? 0.75 : 0.88, COR[cores[n * 5 + i]]);
    });
    for (const x of [3.5, 8.6]) bloco(x, 1.15, 0, 0.12, 0.12, 2.75, COR.escuro);
    bloco(0.4, 0.2, 0, 1.9, 1, 0.14, COR.madeira);
    caixa(0.45, 0.25, 0.14, 0.88, COR.rosa);
    caixa(1.36, 0.25, 0.14, 0.88, COR.branco);
    caixa(0.9, 0.25, 0.85, 0.82, COR.vermelho);
    bloco(6.3, 1.9, 0, 1.6, 0.9, 0.14, COR.madeira);
    caixa(6.4, 1.95, 0.14, 0.78, COR.branco);
    caixa(7.15, 1.95, 0.14, 0.7, COR.rosa);
  },
  // Fábrica
  () => {
    naFrente(0.5, 0, 2.1, () => {
      ret("#1d1e23", 0, 0, 68, 46, 3);
      [0.5, 0.8, 0.35, 0.65, 0.9].forEach((v, i) => {
        const h = 32 * (v + Math.sin(tempo * 1.3 + i * 2) * 0.09);
        ret(i % 2 ? "#ff9db4" : "#d92843", 7 + i * 11.5, 40 - h, 8, h, 1);
      });
    });
    for (const [n, x] of [3.5, 5.6].entries()) {
      bloco(x, 0.3, 0, 1.8, 1.2, 2.1, n ? COR.ferro : COR.vermelho);
      naFrente(x, 1.5, 2.1, () => {
        ret("#ffffff", 8, 7, 24, 7, 2);
        circulo(Math.sin(tempo * 4 + n * 2) > 0 ? "#ff9db4" : "#ffffff", 60, 10.5, 4);
        circulo("#ebe5e8", 36, 49, 27);
        circulo("#1d1e23", 36, 49, 21);
        g.translate(36, 49);
        g.rotate(tempo * (n ? -1.6 : 2));
        for (let i = 0; i < 3; i++) {
          g.rotate((Math.PI * 2) / 3);
          circulo(n ? "#f4566d" : "#ff9db4", 0, 11, 8);
        }
      });
    }
    rolo(7.95, 0.3, 0.38, 0.38, COR.rosa);
    rolo(7.95, 0.3, 1.08, 0.34, COR.vermelho);
    bloco(4.3, 1.95, 0.22, 2.1, 0.85, 0.1, COR.ferro);
    for (const x of [4.6, 6.1]) naFrente(x, 2.8, 0.14, () => circulo("#1d1e23", 0, 0, 6));
    bloco(4.5, 2.05, 0.32, 1.7, 0.65, 0.2, COR.rosa);
    bloco(4.5, 2.05, 0.52, 1.7, 0.65, 0.2, COR.branco);
    bloco(4.5, 2.05, 0.72, 1.7, 0.65, 0.2, COR.vermelho);
  },
  // Escritório
  () => {
    naFrente(0.45, 0, 2.15, () => {
      ret("#ffffff", 0, 0, 76, 52, 3);
      g.strokeStyle = "#50535f";
      g.lineWidth = 2;
      g.strokeRect(8, 9, 18, 11);
      g.strokeRect(49, 9, 18, 11);
      g.strokeRect(29, 33, 18, 11);
      g.beginPath();
      g.moveTo(26, 14.5); g.lineTo(49, 14.5); g.moveTo(58, 20); g.lineTo(58, 38.5); g.lineTo(47, 38.5);
      g.strokeStyle = "#d92843";
      g.stroke();
    });
    const tabela = (n) => (l, h) => {
      ret("#f6f3f4", 0, 0, l, h);
      ret("#d92843", 0, 0, l, 8);
      const marcada = Math.floor(tempo * 0.9 + n * 2) % 4;
      for (let i = 0; i < 4; i++) {
        const y = 12 + i * 7.5;
        if (i === marcada) ret("#ffc6d4", 2, y - 1.5, l - 4, 6.5, 1);
        ret("#50535f", 5, y, l * 0.38, 3);
        ret("#9a949a", l * 0.56, y, l * 0.15, 3);
        ret("#9a949a", l * 0.8, y, l * 0.12, 3);
      }
    };
    mesa(2.6, 0.5, 2.3);
    monitor(3, 0.75, 1.5, 1.1, tabela(0));
    mesa(5.7, 0.5, 2.3);
    monitor(6.1, 0.75, 1.5, 1.1, tabela(1));
    bloco(7.65, 1.1, 1.05, 0.2, 0.2, 0.24, COR.vermelho);
    bloco(3.4, 1.95, 0, 0.7, 0.6, 0.48, COR.ferro);
    pessoa(3.75, 2.2, 0.02, { camisa: COR.branco, costas: true, sentada: true });
    planta(8.3, 0.3);
  },
  // Hoje
  () => {
    naFrente(0.6, 0, 2.2, () => {
      ret("#ebe5e8", -3, -3, 82, 58, 2);
      ret("#15161c", 0, 0, 76, 52);
      circulo("#ffd0db", 56, 16, 8);
      circulo("#15161c", 60, 13.5, 7);
      for (const [x, y] of [[10, 12], [26, 24], [35, 9], [68, 34], [17, 38]]) circulo("#ffffff", x, y, 1.1);
      ret("#ebe5e8", 36.5, 0, 3, 52);
    });
    bloco(0.5, 0.35, 0, 1.9, 0.85, 0.5, COR.rosa);
    bloco(0.5, 0.2, 0.5, 1.9, 0.25, 0.45, COR.rosa);
    mesa(3.9, 0.5, 3.9);
    // Código sendo digitado
    monitor(4.05, 0.75, 1.75, 1.2, (l, h) => {
      ret("#1d1e23", 0, 0, l, h);
      const letras = (tempo * 26) % 330;
      let soma = 0;
      [[4, 30], [10, 42], [10, 26], [16, 38], [16, 22], [10, 34], [4, 12]].forEach(([x, t], i) => {
        const mostra = Math.max(0, Math.min(t, letras - soma));
        soma += t;
        if (mostra) ret(["#ff9db4", "#ffffff", "#f4566d"][i % 3], x, 4 + i * 5.7, mostra, 3, 1);
      });
    });
    // Uma página sendo montada
    monitor(5.85, 0.75, 1.75, 1.2, (l, h) => {
      ret("#f6f3f4", 0, 0, l, h);
      const f = (tempo * 0.6) % 5;
      if (f > 0.4) ret("#1d1e23", 0, 0, l, 7);
      if (f > 1) ret("#d92843", 5, 11, 26, 14, 2);
      if (f > 1.5) { ret("#50535f", 35, 12, 24, 3); ret("#9a949a", 35, 18, 18, 3); }
      for (let i = 0; i < 3; i++) if (f > 2 + i * 0.4) ret("#ff9db4", 5 + i * 19, 29, 15, 11, 2);
    });
    // O robô ajudante
    const voo = 0.75 + Math.sin(tempo * 2) * 0.1;
    face("#00000038", [2.8, 1.5, 0.01], [3.5, 1.5, 0.01], [3.5, 2.1, 0.01], [2.8, 2.1, 0.01]);
    bloco(2.93, 1.55, voo, 0.46, 0.4, 0.4, COR.rosa);
    bloco(2.78, 1.45, voo + 0.46, 0.76, 0.6, 0.6, COR.branco);
    bloco(3.13, 1.7, voo + 1.06, 0.06, 0.06, 0.2, COR.ferro);
    bloco(3.08, 1.65, voo + 1.24, 0.16, 0.16, 0.14, COR.vermelho);
    naFrente(2.78, 2.05, voo + 1.06, () => {
      ret("#1d1e23", 3.5, 5, 23.5, 14, 4);
      const pisca = tempo % 3.4 < 0.14 ? 1 : 6;
      ret("#ff9db4", 8, 12 - pisca / 2, 4, pisca, 1.5);
      ret("#ff9db4", 18, 12 - pisca / 2, 4, pisca, 1.5);
    });
    planta(8.1, 0.3);
  },
];

function desenharBoneco() {
  const n = Math.round(boneco.z / PE), dentro = boneco.x > 0.2;
  const chegou = dentro && Math.abs(boneco.x - PARADA[n]) < 0.05;
  pessoa(boneco.x, 2.3, 0, { passo: chegou || !boneco.anda ? 0 : boneco.passo, capacete: n === 1 && dentro, carga: n === 0 && dentro, costas: n === 3 && chegou });
}

function elevador() {
  base = 0;
  const topo = PE * 4 + 0.3;
  face("#2a2c34", [-1.75, 1.7, 0], [-0.1, 1.7, 0], [-0.1, 1.7, topo], [-1.75, 1.7, topo]);
  for (const x of [-1.75, -0.22]) bloco(x, 1.7, 0, 0.12, 0.12, topo, COR.ferro);
  const z = boneco.z;
  bloco(-1.03, 2.2, z + 2.55, 0.06, 0.06, topo - z - 2.55, COR.ferro);
  base = z;
  face("#ffd0db", [-1.6, 1.8, 0], [-0.25, 1.8, 0], [-0.25, 1.8, 2.5], [-1.6, 1.8, 2.5]);
  bloco(-1.62, 1.8, -0.12, 1.4, 1.1, 0.12, COR.vermelho);
  if (boneco.x < -0.2) desenharBoneco();
  bloco(-1.62, 1.8, 2.45, 1.4, 1.1, 0.14, COR.vermelho);
  base = 0;
  for (const x of [-1.75, -0.22]) bloco(x, 2.88, 0, 0.12, 0.12, topo, COR.ferro);
  bloco(-1.8, 1.65, topo, 1.75, 1.4, 0.3, COR.vermelho);
}

function andar(n) {
  base = n * PE;
  const h = PE - LAJE, [fundo, esquerda, piso] = SALA[n];
  face(fundo, [0, 0, 0], [L, 0, 0], [L, 0, h], [0, 0, h]);
  face(esquerda, [0, 0, 0], [0, 1.6, 0], [0, 1.6, h], [0, 0, h]);
  face(piso, [0, 0, 0], [L, 0, 0], [L, P, 0], [0, P, 0]);
  ANDARES[n]();
  if (boneco.x >= -0.2 && Math.abs(boneco.z - base) < 0.05) desenharBoneco();
  // Andar apagado fica na penumbra.
  if (luz[n] < 1) {
    g.globalAlpha = 0.45 * (1 - luz[n]);
    face("#15161bff", [0, 0, h], [L, 0, h], [L, 0, 0], [L, P, 0], [0, P, 0], [0, P, h]);
    g.globalAlpha = 1;
  }
  bloco(L - 0.1, P - 0.1, 0, 0.1, 0.1, h, COR.branco);
  bloco(0, 0, h, L, P, LAJE, COR.branco);
}

// O próximo andar, ainda em obras.
function cobertura() {
  base = PE * 4;
  for (const [x, y] of [[0.2, 0.2], [4.4, 0.2], [8.6, 0.2]]) bloco(x, y, 0, 0.2, 0.2, 1.3, COR.ferro);
  for (let i = 0; i < 3; i++) bloco(1, 1.3 + i * 0.02, i * 0.2, 1.7 - i * 0.3, 0.7, 0.2, i % 2 ? COR.branco : COR.rosa);
  const lado = 4.6 + Math.sin(tempo * 0.5) * 1.1;
  bloco(7, 1.4, 0, 0.26, 0.26, 2, COR.vermelho);
  bloco(3, 1.43, 2, 5.4, 0.2, 0.2, COR.vermelho);
  bloco(7.8, 1.35, 1.7, 0.6, 0.36, 0.34, COR.ferro);
  bloco(lado, 1.5, 1.05, 0.04, 0.04, 0.95, COR.branco);
  bloco(lado - 0.65, 1.42, 0.85, 1.34, 0.2, 0.2, COR.rosa);
  for (const [x, y] of [[0.2, 2.6], [4.4, 2.6], [8.6, 2.6]]) bloco(x, y, 0, 0.2, 0.2, 1, COR.ferro);
}

function desenhar() {
  g.setTransform(densidade, 0, 0, densidade, 0, 0);
  g.clearRect(0, 0, tela.width, tela.height);
  base = 0;
  bloco(-2.3, -0.2, -0.4, 11.9, 4, 0.4, COR.chao);
  elevador();
  for (let n = 0; n < 4; n++) andar(n);
  cobertura();
}

const ir = (de, para, quanto) => (Math.abs(para - de) <= quanto ? para : de + Math.sign(para - de) * quanto);
function mover(dt) {
  tempo += dt;
  const noAndar = Math.abs(boneco.z - alvo * PE) < 0.001;
  const x = boneco.x;
  if (noAndar) boneco.x = ir(x, PARADA[alvo], dt * 4.2);
  else if (x > ELEVADOR) boneco.x = ir(x, ELEVADOR, dt * 4.8);
  else boneco.z = ir(boneco.z, alvo * PE, dt * 5.5);
  boneco.anda = boneco.x !== x;
  boneco.passo = boneco.anda ? boneco.passo + dt : 0;
  luz.forEach((v, n) => { luz[n] = ir(v, n === alvo ? 1 : 0, dt * 3); });
  // Na primeira vez, sobe sozinho até o último andar e para lá.
  if (sozinho && noAndar && !boneco.anda) {
    pausa -= dt;
    if (pausa <= 0) {
      if (alvo < 3) escolher(alvo + 1);
      pausa = 1.8;
      if (alvo === 3) sozinho = false;
    }
  }
}
function escolher(n) {
  alvo = n;
  for (const b of botoes) b.setAttribute("aria-expanded", +b.dataset.andar === n);
}
function quadro(agora) {
  if (!rodando) return;
  mover(Math.min(0.05, (agora - antes) / 1000));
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
  ox = (r.width - LARGURA * s) / 2 + 3.95 * s;
  oy = (r.height - ALTURA * s) / 2 + 16.5 * s;
  desenhar();
}
function irPara(n) {
  sozinho = false;
  escolher(n);
  if (!parado) return;
  boneco.x = PARADA[n];
  boneco.z = n * PE;
  luz.fill(0)[n] = 1;
  desenhar();
}

// Qual andar está embaixo do mouse?
function andarEm(e) {
  const r = tela.getBoundingClientRect();
  const x = (e.clientX - r.left - ox) / s, y = (e.clientY - r.top - oy) / s;
  if (x < -3.5 || x > L * XX) return -1;
  const n = Math.floor((P * YY + Math.max(0, (x - P * YX) / XX) * XY - y) / ZY / PE);
  return n >= 0 && n < 4 ? n : -1;
}
tela.addEventListener("click", (e) => { const n = andarEm(e); if (n >= 0) irPara(n); });
tela.addEventListener("pointermove", (e) => { tela.style.cursor = andarEm(e) >= 0 ? "pointer" : ""; });
for (const b of botoes) b.addEventListener("click", () => irPara(+b.dataset.andar));

tempo = 4;
if (parado) irPara(3);
else escolher(0);
new ResizeObserver(medir).observe(tela);
if (!parado) {
  // Fora da tela, o desenho para e não gasta bateria.
  new IntersectionObserver(([e]) => {
    const voltou = e.isIntersecting && !rodando;
    rodando = e.isIntersecting;
    if (voltou) { antes = performance.now(); requestAnimationFrame(quadro); }
  }).observe(tela);
}

// No fim da página, o mesmo boneco acena ao lado do contato.
const fim = document.getElementById("aceno");
const gFim = fim.getContext("2d");
let acenando = false, inicio = 0;
// Levanta o braço, acena três vezes, abaixa e descansa.
const suave = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
function anguloDoAceno(t) {
  t %= 5.6;
  const erguido = suave((t - 0.3) / 0.6) - suave((t - 3.3) / 0.7);
  const balanco = t > 0.9 && t < 3.3 ? Math.sin(((t - 0.9) / 2.4) * Math.PI * 6) * 0.2 : 0;
  return erguido * 2.6 + balanco;
}
function acenar(agora) {
  const guardado = [g, s, ox, oy, base];
  const l = fim.clientWidth, h = fim.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
  if (fim.width !== Math.round(l * d)) { fim.width = Math.round(l * d); fim.height = Math.round(h * d); }
  gFim.setTransform(d, 0, 0, d, 0, 0);
  gFim.clearRect(0, 0, l, h);
  g = gFim;
  s = h / 2.35;
  ox = l * 0.4;
  oy = h - s * 0.09;
  base = 0;
  pessoa(0, 0, 0, { aceno: parado ? 2.6 : anguloDoAceno(Math.max(0, agora - inicio) / 1000), calca: COR.ferro });
  [g, s, ox, oy, base] = guardado;
  if (acenando) requestAnimationFrame(acenar);
}
new ResizeObserver(() => { if (!acenando) acenar(0); }).observe(fim);
if (!parado) {
  new IntersectionObserver(([e]) => {
    const voltou = e.isIntersecting && !acenando;
    acenando = e.isIntersecting;
    if (voltou) { inicio = performance.now(); requestAnimationFrame(acenar); }
  }).observe(fim);
}
