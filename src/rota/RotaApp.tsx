import { useEffect, useMemo, useRef, useState } from 'react';
import { TourLayer, Toast, useToast, useTourCursor, Icon, type TourBase } from '../kit/tour';
import { frota, pedidoNovo, zonas, px, path, km, otimizar, inserir, DEPOT, G, OX, OY, type Veiculo, type Parada } from './data';
import './rota.css';

/**
 * Rota: live delivery map. Vehicles drive their routes, a new order is placed in the route where it costs the fewest
 * extra kilometres, and "Otimizar rotas" reorders every route (nearest neighbour + 2-opt).
 * demo = a tour step (scripted, read-only); null = fully interactive.
 */
type Tab = 'ent' | 'mot';
type Step = TourBase & { sel?: string; del?: string; pedido?: boolean; assigned?: boolean; opt?: boolean; tab?: Tab; toast?: string };

export const TOUR: Step[] = [
  { cursor: 'map', caption: 'Frota ao vivo: cinco veículos saindo do mesmo centro de distribuição.' },
  { cursor: 'veh-v2', sel: 'v2', click: true, caption: 'Cada veículo com motorista, carga e próximas paradas.' },
  { cursor: 'del-#1043', sel: 'v2', del: '#1043', click: true, caption: 'A entrega com risco de atraso aparece antes de atrasar.' },
  { cursor: 'pin-new', pedido: true, caption: 'Chegou um pedido novo no meio do dia…' },
  { cursor: 'assign', pedido: true, assigned: true, sel: 'v2', click: true, toast: 'assign', caption: '…e entra na rota em que custa menos.' },
  { cursor: 'otimizar', assigned: true, opt: true, click: true, caption: 'Otimizar refaz a ordem das paradas da frota inteira.' },
  { cursor: 'result', assigned: true, opt: true, caption: '20% menos quilômetros rodados no dia.' },
  { cursor: 'tab-mot', assigned: true, opt: true, tab: 'mot', click: true, caption: 'Motoristas, carga e hora prevista de volta.' },
];

const MW = 876, MH = 716, SPEED = 46;
const ini = (n: string) => n.split(' ').map((w) => w[0]).slice(0, 2).join('');
const hhmm = (h: number) => { const m = Math.round(h * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const dur = (h: number) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };
const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const manh = (a: [number, number], b: [number, number]) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

function assign(f: Veiculo[]) {
  const opts = f.map((v) => ({ v, ...inserir(v.paradas, pedidoNovo), near: Math.min(...v.paradas.filter((p) => p.st !== 'entregue').map((p) => manh(p.p, pedidoNovo.p))) }));
  opts.sort((a, b) => a.cost - b.cost || a.near - b.near);
  const best = opts[0];
  const msg = `#1080 entrou na rota de ${best.v.nome.split(' ')[0]}${best.extra < 0.1 ? ', sem km extra' : ` (+${fmt(best.extra)} km)`}`;
  return { fleet: f.map((v) => (v.id === best.v.id ? { ...v, paradas: best.paradas } : v)), v: best.v, extra: best.extra, msg };
}

export default function RotaApp({ demo = null }: { demo?: number | null }) {
  const root = useRef<HTMLDivElement>(null);
  const [fleet, setFleet] = useState<Veiculo[]>(frota);
  const [sel, setSel] = useState<string | null>(null);
  const [del, setDel] = useState<string | null>(null);
  const [pedido, setPedido] = useState(false);
  const [assigned, setAssigned] = useState(false);
  const [opt, setOpt] = useState<null | { antes: number; depois: number }>(null);
  const [tab, setTab] = useState<Tab>('ent');
  const [toast, setToast] = useToast();

  const st = demo !== null ? TOUR[Math.max(0, Math.min(TOUR.length - 1, demo))] : null;
  const scripted = useMemo(() => {
    if (!st) return null;
    let f = frota; const antes = f.reduce((a, v) => a + km(v.paradas.map((p) => p.p)), 0);
    let msg: string | null = null;
    if (st.assigned) { const r = assign(f); f = r.fleet; msg = r.msg; }
    const a2 = f.reduce((a, v) => a + km(v.paradas.map((p) => p.p)), 0);
    if (st.opt) f = f.map((v) => ({ ...v, paradas: otimizar(v.paradas) }));
    return { fleet: f, msg, opt: st.opt ? { antes: Math.max(antes, a2), depois: f.reduce((a, v) => a + km(v.paradas.map((p) => p.p)), 0) } : null };
  }, [st]);
  const F = scripted ? scripted.fleet : fleet;
  const SEL = st ? st.sel ?? null : sel;
  const DEL = st ? st.del ?? null : del;
  const PED = st ? !!st.pedido && !st.assigned : pedido && !assigned;
  const OPT = scripted ? scripted.opt : opt;
  const TAB = st ? st.tab ?? 'ent' : tab;
  const TOAST = st ? (st.toast === 'assign' ? scripted!.msg : st.toast ?? null) : toast;
  const cur = useTourCursor(root, demo, st?.cursor);
  const act = <A extends unknown[]>(fn: (...a: A) => void) => (...a: A) => { if (demo === null) fn(...a); };

  const lane = (id: string) => (frota.findIndex((v) => v.id === id) - 2) * 3.2;
  const routes = useMemo(() => F.map((v) => { const o = lane(v.id); return { v, pts: path(v.paradas.map((p) => p.p)).map(([x, y]) => [x + o, y + o] as [number, number]) }; }), [F]); // eslint-disable-line react-hooks/exhaustive-deps
  const totalKm = F.reduce((a, v) => a + km(v.paradas.map((p) => p.p)), 0);
  const all = F.flatMap((v) => v.paradas.map((p) => ({ ...p, v })));
  const feitas = all.filter((p) => p.st === 'entregue').length;
  const risco = all.filter((p) => p.st === 'risco').length;

  // vehicles drive along their routes; positions are written straight to the DOM every frame
  const vRefs = useRef<Record<string, SVGGElement | null>>({});
  const cardRef = useRef<HTMLDivElement>(null);
  const prog = useRef<Record<string, number>>({ v1: 0.18, v2: 0.36, v3: 0.12, v4: 0.55, v5: 0.3 });
  const selRef = useRef(SEL); selRef.current = SEL;
  useEffect(() => {
    const segs = routes.map(({ v, pts }) => {
      const L: number[] = [0];
      for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      return { id: v.id, pts, L, len: L[L.length - 1] };
    });
    let raf = 0, last = performance.now();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      for (const s of segs) {
        let p = (prog.current[s.id] ?? 0) + (reduce ? 0 : (dt * SPEED) / s.len); p %= 1; prog.current[s.id] = p;
        const d = p * s.len; let i = 1; while (i < s.L.length - 1 && s.L[i] < d) i++;
        const a = s.pts[i - 1], b = s.pts[i], k = (d - s.L[i - 1]) / (s.L[i] - s.L[i - 1] || 1);
        const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k;
        vRefs.current[s.id]?.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
        if (selRef.current === s.id && cardRef.current) cardRef.current.style.transform = `translate(${Math.min(MW - 270, x + 18)}px, ${Math.max(8, Math.min(MH - 210, y - 90))}px)`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [routes]);

  const doAssign = () => { const r = assign(fleet); setFleet(r.fleet); setAssigned(true); setSel(r.v.id); setToast(r.msg); };
  const doOpt = () => { const antes = totalKm; const f = fleet.map((v) => ({ ...v, paradas: otimizar(v.paradas) })); setFleet(f); setOpt({ antes, depois: f.reduce((a, v) => a + km(v.paradas.map((p) => p.p)), 0) }); setToast('Rotas otimizadas'); };
  const reset = () => { setFleet(frota); setOpt(null); setAssigned(false); setPedido(false); setSel(null); setDel(null); };
  const selV = F.find((v) => v.id === SEL) ?? null;
  const [dx, dy] = px(DEPOT);
  const [nx, ny] = px(pedidoNovo.p);

  return (
    <div className={`rt${demo !== null ? ' is-demo' : ''}`} ref={root}>
      <aside className="rt-rail">
        <div className="rt-logo"><svg width="26" height="26" viewBox="0 0 26 26"><circle cx="7" cy="19" r="4" fill="#fff" /><circle cx="19" cy="7" r="4" fill="#fff" /><path d="M7 15V11a4 4 0 014-4h4" stroke="#fff" strokeWidth="2.4" fill="none" /></svg></div>
        {[['M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z', 'Mapa', true], ['M4 6h16M4 12h16M4 18h10', 'Pedidos'], ['M5 20V10M12 20V4M19 20v-7', 'Relatórios'], ['M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-1-3-2 .5-1.5-1.5.5-2-3-1-1 2h-2l-1-2-3 1 .5 2L6 7.5 4 7 3 10l2 1v2l-2 1 1 3 2-.5L7.5 18 7 20l3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3-2-1z', 'Ajustes']].map(([d, l, on]) => (
          <button key={l as string} className={on ? 'on' : ''} title={l as string} aria-label={l as string}><Icon d={d as string} s={20} /></button>
        ))}
      </aside>

      <div className="rt-panel">
        <div className="rt-ph"><h2>Hoje</h2><span>qua, 3 de março</span></div>
        <div className="rt-tabs">
          <button className={TAB === 'ent' ? 'on' : ''} onClick={act(() => setTab('ent'))}>Entregas <em>{all.length}</em></button>
          <button className={TAB === 'mot' ? 'on' : ''} data-tour="tab-mot" onClick={act(() => setTab('mot'))}>Motoristas <em>{F.length}</em></button>
        </div>
        <div className="rt-list">
          {TAB === 'ent' && [...all].sort((a, b) => (a.st === 'risco' ? -1 : b.st === 'risco' ? 1 : a.st === 'entregue' ? 1 : b.st === 'entregue' ? -1 : a.janela.localeCompare(b.janela))).map((p) => (
            <button key={p.id} data-tour={`del-${p.id}`} className={`rt-del ${p.st}${DEL === p.id ? ' sel' : ''}`} onClick={act(() => { setDel(p.id === del ? null : p.id); setSel(p.v.id); })}>
              <i style={{ background: p.v.cor }}>{ini(p.v.nome)}</i>
              <div><b>{p.cliente}</b><small>{p.id} · {p.bairro} · {p.janela}</small>{p.motivo && <small className="why">{p.motivo}</small>}</div>
              <em>{p.st === 'entregue' ? 'Entregue' : p.st === 'risco' ? 'Risco' : 'Na rota'}</em>
            </button>
          ))}
          {TAB === 'mot' && F.map((v) => {
            const k = km(v.paradas.map((p) => p.p)); const pend = v.paradas.filter((p) => p.st !== 'entregue').length;
            return (
              <button key={v.id} className={`rt-mot${SEL === v.id ? ' sel' : ''}`} onClick={act(() => setSel(v.id === sel ? null : v.id))}>
                <i style={{ background: v.cor }}>{ini(v.nome)}</i>
                <div><b>{v.nome}</b><small>{v.modelo} · {v.placa}</small>
                  <div className="rt-bar"><em style={{ width: `${v.carga * 100}%`, background: v.cor }} /></div>
                  <small>{v.paradas.length - pend} de {v.paradas.length} entregas · {fmt(k)} km · volta {hhmm(7.5 + k / 18 + v.paradas.length * 0.14)}</small>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <section className="rt-main">
        <header className="rt-top">
          <div className="rt-kpis">
            <div><small>Entregas</small><b>{feitas}<span>/{all.length}</span></b></div>
            <div><small>No prazo</small><b>{Math.round(((all.length - risco) / all.length) * 100)}%</b></div>
            <div><small>Km previstos</small><b key={fmt(totalKm)} className="flash">{fmt(totalKm)}</b></div>
            <div><small>Em rota</small><b>{F.length} veículos</b></div>
          </div>
          <div className="rt-acts">
            {demo === null && (OPT || assigned) && <button className="rt-btn ghost" onClick={reset}>Recomeçar</button>}
            {demo === null && !pedido && <button className="rt-btn ghost" onClick={() => setPedido(true)}>Simular pedido novo</button>}
            <button className="rt-btn" data-tour="otimizar" onClick={act(doOpt)} disabled={!!OPT && demo === null}><Icon d="M4 17l5-5 4 4 7-7M15 9h5v5" s={16} />{OPT ? 'Rotas otimizadas' : 'Otimizar rotas'}</button>
          </div>
        </header>

        <div className="rt-map" data-tour="map">
          <svg viewBox={`0 0 ${MW} ${MH}`} width={MW} height={MH}>
            <rect width={MW} height={MH} fill="#fbfbf8" />
            {Array.from({ length: 13 * 11 }, (_, i) => { const c = i % 13, r = Math.floor(i / 13); const park = ['3-5', '7-7', '10-1', '4-1'].includes(`${c}-${r}`);
              return <rect key={i} x={OX + c * G - G + 7} y={OY + r * G - G + 7} width={G - 14} height={G - 14} rx="7" fill={park ? '#d6e8c9' : '#eceee7'} />; })}
            {Array.from({ length: 12 }, (_, c) => <rect key={'c' + c} x={OX + c * G - 4} y={0} width={8} height={MH} fill="#fff" />)}
            {Array.from({ length: 11 }, (_, r) => <rect key={'r' + r} x={0} y={OY + r * G - 4} width={MW} height={8} fill="#fff" />)}
            <rect x={OX + 6 * G - 7} y={0} width={14} height={MH} fill="#fff6d8" /><rect x={0} y={OY + 4 * G - 7} width={MW} height={14} fill="#fff6d8" />
            <path d={`M0 0H30C22 120 8 210 18 330S10 520 22 ${MH}H0Z`} fill="#cfe3ee" />
            {zonas.map((z) => <text key={z.n} x={OX + z.p[0] * G} y={OY + z.p[1] * G + 4} className="rt-zone">{z.n}</text>)}

            {OPT && routes.map(({ v }) => <polyline key={'old' + v.id} points={path(frota.find((x) => x.id === v.id)!.paradas.map((p) => p.p)).map(([x, y]) => `${x + lane(v.id)},${y + lane(v.id)}`).join(' ')} className="rt-old" stroke={v.cor} />)}
            {routes.map(({ v, pts }) => <polyline key={v.id + (OPT ? 'o' : '') + v.paradas.length} points={pts.map((p) => p.join(',')).join(' ')} className={`rt-route${SEL && SEL !== v.id ? ' dim' : ''}${OPT ? ' draw' : ''}`} stroke={v.cor} />)}

            <g transform={`translate(${dx} ${dy})`} className="rt-depot"><rect x="-16" y="-16" width="32" height="32" rx="8" /><text y="4">CD</text></g>
            {F.map((v) => v.paradas.map((p, i) => { const [x0, y0] = px(p.p); const x = x0 + lane(v.id), y = y0 + lane(v.id); return (
              <g key={v.id + p.id} transform={`translate(${x} ${y})`} data-tour={`stop-${p.id}`} className={`rt-stop ${p.st}${DEL === p.id ? ' sel' : ''}${SEL && SEL !== v.id ? ' dim' : ''}`} onClick={act(() => { setSel(v.id); setDel(p.id); })}>
                {(p.st === 'risco' || DEL === p.id) && <circle r="18" className="ring" />}
                <circle r="10" style={{ fill: p.st === 'entregue' ? v.cor : '#fff', stroke: p.st === 'risco' ? '#dc2626' : v.cor }} />
                {p.st === 'entregue' ? <path d="M-4 0l3 3 5-6" stroke="#fff" strokeWidth="2.2" fill="none" /> : <text y="4" style={{ fill: v.cor }}>{i + 1}</text>}
              </g>
            ); }))}
            {PED && <g transform={`translate(${nx} ${ny})`} className="rt-pin" data-tour="pin-new"><circle r="22" className="ring" /><path d="M0 4c-6-7-11-11-11-17a11 11 0 0122 0c0 6-5 10-11 17z" transform="translate(0 6)" /><circle cy="-7" r="4" fill="#fff" /></g>}
            {F.map((v) => (
              <g key={v.id} ref={(el) => { vRefs.current[v.id] = el; }} className={`rt-veh${SEL === v.id ? ' sel' : ''}${SEL && SEL !== v.id ? ' dim' : ''}`} data-tour={`veh-${v.id}`} onClick={act(() => setSel(v.id === sel ? null : v.id))}>
                <circle r="20" className="halo" style={{ fill: v.cor }} /><circle r="12" style={{ fill: v.cor }} /><text y="4">{ini(v.nome)}</text>
              </g>
            ))}
          </svg>

          {PED && (
            <div className="rt-new" style={{ transform: `translate(${nx + 26}px, ${ny - 60}px)` }}>
              <small>Pedido novo · {pedidoNovo.id}</small><b>{pedidoNovo.cliente}</b><span>{pedidoNovo.bairro} · {pedidoNovo.janela}</span>
              <button className="rt-btn" data-tour="assign" onClick={act(doAssign)}>Colocar na melhor rota</button>
            </div>
          )}
          {selV && (
            <div className="rt-card" ref={cardRef}>
              <div className="rt-card-h"><i style={{ background: selV.cor }}>{ini(selV.nome)}</i><div><b>{selV.nome}</b><small>{selV.modelo} · {selV.placa}</small></div>
                {demo === null && <button aria-label="Fechar" onClick={() => setSel(null)}>×</button>}</div>
              <div className="rt-bar big"><em style={{ width: `${selV.carga * 100}%`, background: selV.cor }} /></div>
              <small>Carga {Math.round(selV.carga * 100)}% · {fmt(km(selV.paradas.map((p) => p.p)))} km na rota</small>
              <ol>{selV.paradas.filter((p) => p.st !== 'entregue').slice(0, 4).map((p) => <li key={p.id} className={p.st}>{p.cliente}<span>{p.janela.split('–')[1]}</span></li>)}</ol>
            </div>
          )}
          {OPT && (
            <div className="rt-result" data-tour="result">
              <small>Rotas otimizadas</small>
              <div><s>{fmt(OPT.antes)} km</s><b>{fmt(OPT.depois)} km</b></div>
              <span>−{Math.round((1 - OPT.depois / OPT.antes) * 100)}% de quilômetros · {dur((OPT.antes - OPT.depois) / 18)} a menos na rua</span>
            </div>
          )}
          <div className="rt-legend"><span><i className="d" />entregue</span><span><i className="p" />na rota</span><span><i className="r" />risco de atraso</span></div>
        </div>
      </section>

      <Toast msg={TOAST} />
      {st && <TourLayer cur={cur} caption={st.caption} click={st.click} id={demo!} tint="#f76808" />}
    </div>
  );
}
