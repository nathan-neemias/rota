/** Rota: fictitious fleet, stops and a schematic city drawn on a street grid. */
export type P = [number, number]; // grid column, row
export const G = 72, OX = 40, OY = 36;
export const px = ([c, r]: P): [number, number] => [OX + c * G, OY + r * G];
export const DEPOT: P = [1, 8];
export const KM_PX = 0.0125; // km per map pixel, so a full day sums to a few hundred km

export type Status = 'entregue' | 'pendente' | 'risco';
export type Parada = { id: string; p: P; cliente: string; bairro: string; janela: string; st: Status; motivo?: string };
export type Veiculo = { id: string; nome: string; modelo: string; placa: string; cor: string; carga: number; paradas: Parada[] };

const s = (id: string, p: P, cliente: string, bairro: string, janela: string, st: Status = 'pendente', motivo?: string): Parada => ({ id, p, cliente, bairro, janela, st, motivo });

/** Stops are listed in the order the drivers got them this morning, which is not the shortest one. */
export const frota: Veiculo[] = [
  { id: 'v1', nome: 'Marcos Peixoto', modelo: 'Fiorino', placa: 'IZR-4A21', cor: '#f76808', carga: 0.72, paradas: [
    s('#1031', [4, 7], 'Farmácia Avenida', 'Porto', '08:00–10:00', 'entregue'),
    s('#1032', [2, 4], 'Mercado Bom Preço', 'Centro', '09:00–11:00', 'entregue'),
    s('#1033', [6, 6], 'Ótica Visão', 'Jardins', '09:00–18:00'),
    s('#1034', [2, 6], 'Padaria Trigo', 'Porto', '08:00–18:00'),
    s('#1035', [5, 3], 'Livraria Página', 'Centro', '08:00–18:00'),
  ] },
  { id: 'v2', nome: 'Juliana Rocha', modelo: 'HR', placa: 'JBK-7C03', cor: '#2563eb', carga: 0.88, paradas: [
    s('#1041', [7, 6], 'Clínica Bem Viver', 'Jardins', '08:00–10:00', 'entregue'),
    s('#1042', [9, 8], 'Pet Shop Amigo', 'Zona Sul', '09:00–12:00', 'entregue'),
    s('#1043', [6, 4], 'Hotel Atlântico', 'Jardins', '10:00–11:00', 'risco', 'Trânsito na avenida: chega 11:14'),
    s('#1045', [8, 9], 'Floricultura Ipê', 'Zona Sul', '08:00–18:00'),
    s('#1044', [10, 6], 'Academia Movimento', 'Zona Sul', '08:00–18:00'),
    s('#1046', [5, 8], 'Café Ponto', 'Porto', '14:00–18:00'),
  ] },
  { id: 'v3', nome: 'Diego Ramos', modelo: 'Sprinter', placa: 'KPT-2B98', cor: '#16a34a', carga: 0.64, paradas: [
    s('#1051', [8, 1], 'Distribuidora Litoral', 'Zona Norte', '08:00–12:00', 'entregue'),
    s('#1052', [10, 3], 'Supermercado Dalla', 'Distrito Industrial', '08:00–18:00'),
    s('#1053', [6, 2], 'Plásticos Estrela', 'Zona Norte', '08:00–18:00'),
    s('#1054', [9, 0], 'Metalúrgica Guaíba', 'Distrito Industrial', '08:00–18:00'),
  ] },
  { id: 'v4', nome: 'Ana Ferraz', modelo: 'Fiorino', placa: 'LMN-9D44', cor: '#9333ea', carga: 0.51, paradas: [
    s('#1061', [3, 2], 'Escola Aquarela', 'Zona Norte', '08:00–09:00', 'entregue'),
    s('#1062', [5, 0], 'Auto Peças Farroupilha', 'Zona Norte', '09:00–12:00', 'entregue'),
    s('#1063', [2, 3], 'Consultório Sorriso', 'Centro', '08:00–18:00'),
    s('#1064', [6, 1], 'Papelaria Traço', 'Zona Norte', '08:00–18:00'),
  ] },
  { id: 'v5', nome: 'Rafael Lemos', modelo: 'HR', placa: 'MQS-1E57', cor: '#db2777', carga: 0.79, paradas: [
    s('#1071', [11, 8], 'Construtora Aurora', 'Zona Sul', '08:00–11:00', 'entregue'),
    s('#1072', [7, 3], 'Rede Sul Farmácias', 'Jardins', '08:00–18:00'),
    s('#1073', [11, 5], 'Transportes Pampa', 'Distrito Industrial', '08:00–18:00'),
    s('#1074', [9, 5], 'Agro Vale Verde', 'Jardins', '08:00–18:00'),
  ] },
];

export const pedidoNovo: Parada = s('#1080', [8, 4], 'Cerâmica Vale do Taquari', 'Jardins', '14:00–18:00');

export const zonas: { n: string; p: [number, number] }[] = [
  { n: 'Zona Norte', p: [3.5, 0.5] }, { n: 'Centro', p: [2.5, 4.5] }, { n: 'Porto', p: [3.5, 7.5] },
  { n: 'Jardins', p: [7.5, 4.5] }, { n: 'Distrito Industrial', p: [9.6, 1.6] }, { n: 'Zona Sul', p: [9.5, 7.5] },
];

const manh = (a: P, b: P) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const tour = (stops: P[]) => [DEPOT, ...stops, DEPOT];
export const routeLen = (stops: P[]) => tour(stops).reduce((acc, p, i, arr) => (i ? acc + manh(arr[i - 1], p) : 0), 0) * G;
export const km = (stops: P[]) => routeLen(stops) * KM_PX;

/** Street path through the grid: go along the row, then along the column. */
export function path(stops: P[]): [number, number][] {
  const t = tour(stops); const out: [number, number][] = [px(t[0])];
  for (let i = 1; i < t.length; i++) { const a = t[i - 1], b = t[i]; if (a[0] !== b[0] && a[1] !== b[1]) out.push(px([b[0], a[1]])); out.push(px(b)); }
  return out;
}

const win = (j: string) => j.split('–').map((t) => { const [h, m] = t.split(':').map(Number); return h + m / 60; });

/**
 * Cost of a route: kilometres, plus a penalty for each hour the van waits for a window to open
 * and a heavy one for each hour a stop is reached after its window closes.
 * The van leaves the depot at 07:30, drives at 18 km/h and spends 8 minutes per stop.
 */
export function custo(paradas: Parada[]) {
  let t = 7.5, pos = DEPOT, late = 0, wait = 0;
  for (const p of paradas) {
    t += (manh(pos, p.p) * G * KM_PX) / 18;
    const [a, b] = win(p.janela); if (t < a) { wait += a - t; t = a; } late += Math.max(0, t - b);
    t += 8 / 60; pos = p.p;
  }
  return km(paradas.map((p) => p.p)) + wait * 6 + late * 40;
}

/** Shorter visiting order that keeps delivery windows: stops sorted by window, then 2-opt until nothing improves. Delivered stops stay first. */
export function otimizar(paradas: Parada[]): Parada[] {
  const done = paradas.filter((p) => p.st === 'entregue');
  let best = paradas.filter((p) => p.st !== 'entregue').sort((a, b) => win(a.janela)[0] - win(b.janela)[0]);
  const c = (s: Parada[]) => custo([...done, ...s]);
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < best.length - 1; i++) for (let j = i + 1; j < best.length; j++) {
      const cand = [...best.slice(0, i), ...best.slice(i, j + 1).reverse(), ...best.slice(j + 1)];
      if (c(cand) < c(best) - 1e-9) { best = cand; improved = true; }
    }
  }
  return c(best) <= custo(paradas) ? [...done, ...best] : paradas;
}

/** Where a new stop costs the least (km plus lateness) in a route, never before stops already delivered. */
export function inserir(paradas: Parada[], nova: Parada) {
  const first = paradas.filter((p) => p.st === 'entregue').length;
  let bestI = paradas.length, bestC = Infinity;
  for (let i = first; i <= paradas.length; i++) {
    const cc = custo([...paradas.slice(0, i), nova, ...paradas.slice(i)]); if (cc < bestC) { bestC = cc; bestI = i; }
  }
  const out = [...paradas.slice(0, bestI), nova, ...paradas.slice(bestI)];
  return { paradas: out, extra: km(out.map((p) => p.p)) - km(paradas.map((p) => p.p)), cost: bestC - custo(paradas) };
}
