// ===== Utilidades =====
const $ = id => document.getElementById(id);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GIDS = ['g1', 'g2', 'g3', 'g4', 'g5'];
function usd(v) {
  const n = Number(v) || 0, a = Math.abs(n), s = n < 0 ? '−' : '';
  if (a >= 1e9) return s + 'US$ ' + (a / 1e9).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' bi';
  if (a >= 1e6) return s + 'US$ ' + (a / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mi';
  if (a >= 1e3) return s + 'US$ ' + (a / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil';
  return s + 'US$ ' + a.toFixed(0);
}
const pct = v => (Number.isFinite(v) ? (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + '%' : '—');
const sci = v => (v >= 0.001 ? v.toLocaleString('pt-BR', { maximumFractionDigits: 4 }) : v.toExponential(1).replace('.', ','));
const TYPE_L = { logica: 'lógica', fisica: 'física', humana: 'humana', procedimento: 'procedimento' };
const LENS_L = { ti: 'TI clássica', core: 'Negócio principal', cps: 'CPS com VSL' };

// ===== Estado =====
const KEY = 't35-pbl-v2';
function newGroup(gid) {
  const checks = {}; SECTORS[gid].atamChecklist.forEach(c => checks[c.id] = false);
  const sim = defaultSim(gid);
  sim.setpoint = Math.round(evaluate(sim).years[0].sem.cps * 0.05 / 1000) * 1000;
  return { sim, checks, pdcaT: { p: '', d: '', c: '', a: '' }, members: '', tradeoff: TRADEOFFS[0], verdict: '', parecer: '', cards: [], validated: false, savedAt: '' };
}
const TRADEOFFS = ['Segurança funcional × latência em tempo real', 'Isolamento físico × manutenção remota', 'Disponibilidade contínua (fail-operational) × CAPEX', 'Segurança cibernética × continuidade clínica/operacional', 'Detecção por IA × previsibilidade determinística'];
const VERDICTS = ['Aprovar o investimento agora', 'Aprovar em fases (barreiras físicas e MFA primeiro)', 'Redesenhar a contramedida', 'Rejeitar: risco já está abaixo do apetite'];
let S = { sub: {}, groups: {}, imported: {} };
GIDS.forEach(g => { S.groups[g] = newGroup(g); S.sub[g] = 'ameaca'; });
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (saved && saved.groups) GIDS.forEach(g => { if (saved.groups[g]) S.groups[g] = Object.assign(newGroup(g), saved.groups[g]); if (saved.sub && saved.sub[g]) S.sub[g] = saved.sub[g]; });
  if (saved && saved.imported) S.imported = saved.imported;
} catch (e) { }
let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }, 250); }

// ===== Malha fechada (figura principal) =====
const LOOP = {
  sp: { t: 'Setpoint: apetite a risco', d: 'A diretoria define quanto risco residual anual aceita (US$/ano na lente CPS). Sem setpoint explícito não existe controle — só reação. Cada grupo define o seu no passo 4.' },
  ctl: { t: 'Controlador: PDCA + ATAM', d: 'Compara o risco medido com o apetite e decide. Plan: árvore de utilidade e trade-offs do ATAM, Bow-Tie. Do: implantar barreiras. Check: medir erosão, fatores de escalonamento e falhas de independência. Act: refatorar a arquitetura e realimentar o ATAM.' },
  act: { t: 'Atuador: investimento em barreiras', d: 'O que muda o processo: barreiras preventivas (antes do evento topo) e mitigadoras (depois). A pergunta financeira é se o valor presente do risco evitado supera CAPEX, OPEX e o custo dos ciclos de renovação.' },
  proc: { t: 'Processo físico', d: 'Subestação, refinaria, hospital, estação de água, frota autônoma — e também câmaras frigoríficas, portos e logística. É aqui que o dano acontece: energia, massa e movimento, não só bytes.' },
  sens: { t: 'Sensores: monitoramento', d: 'Telemetria independente, IDS industrial, verificação da física do processo (conservação de massa e energia, cinemática), gêmeos digitais e indicadores de incidentes. Se o sensor compartilha a rede com o atacante, a realimentação mente.' },
  adv: { t: 'Perturbação: adversário inteligente', d: 'Não é ruído aleatório. Ele observa as barreiras, aprende, espera, compra exploits e não tem restrições éticas: mira pessoas, seres vivos e infraestrutura. No modelo: P(A) cresce à taxa g ao ano e as barreiras lógicas perdem eficácia à taxa d até o próximo PDCA. As cartas Red Team simulam saltos.' }
};
let loopSel = 'adv';
function drawLoop() {
  const n = (id, x, y, w, l1, l2, cls) => `<g class="n ${cls || ''} ${loopSel === id ? 'sel' : ''}" data-n="${id}" tabindex="0" role="button" aria-label="${esc(LOOP[id].t)}"><rect x="${x}" y="${y}" width="${w}" height="64" rx="2"/><text x="${x + w / 2}" y="${y + 27}" text-anchor="middle" font-size="15" font-weight="600">${l1}</text><text class="t2" x="${x + w / 2}" y="${y + 47}" text-anchor="middle" font-size="12.5">${l2}</text></g>`;
  $('loopfig').innerHTML = `<svg viewBox="0 0 760 400" role="img" aria-label="Malha fechada de controle de risco cibernético-físico">
  <defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>
  <g style="color:var(--mute)">
   <path class="ln" d="M150 222 H178" marker-end="url(#ah)"/>
   <path class="ln" d="M222 222 H250" marker-end="url(#ah)"/>
   <path class="ln" d="M420 222 H448" marker-end="url(#ah)"/>
   <path class="ln" d="M618 222 H660 V300" />
  </g>
  <g style="color:var(--teal)"><path class="fb" d="M660 332 V362 H200 V246" marker-end="url(#ah)"/></g>
  <g style="color:var(--alarm)"><path class="dist" d="M533 112 V186" marker-end="url(#ah)"/></g>
  <circle cx="200" cy="222" r="22" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.5"/>
  <text x="200" y="228" text-anchor="middle" font-size="18">Σ</text>
  <text x="166" y="212" text-anchor="middle" font-size="13">+</text><text x="212" y="262" font-size="13">−</text>
  ${n('sp', 10, 190, 140, 'Setpoint', 'apetite a risco')}
  ${n('ctl', 250, 190, 170, 'Controlador', 'PDCA + ATAM')}
  ${n('proc', 448, 190, 170, 'Processo físico', 'planta · rede · paciente')}
  ${n('adv', 418, 46, 230, 'Adversário inteligente', 'adaptativo · sem limite ético', 'adv')}
  ${n('sens', 580, 300, 160, 'Sensores', 'física do processo · IDS')}
  <g class="n ${loopSel === 'act' ? 'sel' : ''}" data-n="act" tabindex="0" role="button" aria-label="${esc(LOOP.act.t)}"><rect x="250" y="276" width="170" height="52" rx="2"/><text x="335" y="298" text-anchor="middle" font-size="14" font-weight="600">Atuador</text><text class="t2" x="335" y="316" text-anchor="middle" font-size="12">barreiras do Bow-Tie</text></g>
  <path class="ln" d="M335 254 V274" style="stroke:var(--mute)"/>
  <text x="430" y="384" font-size="12.5" fill="var(--teal)" style="fill:var(--teal)">realimentação: medir, comparar, agir</text>
  <text x="545" y="150" font-size="12.5" style="fill:var(--alarm)">perturbação</text>
  </svg>`;
  const it = LOOP[loopSel];
  $('loopinfo').innerHTML = `<p class="small">A aula em um diagrama: toque em cada bloco</p><h2>${esc(it.t)}</h2><p>${esc(it.d)}</p>
  <div class="note">Risco não se “resolve”: controla-se. A variável controlada é o risco residual anual; o investimento é a ação de controle; o adversário é a perturbação que nunca para.</div>`;
  $('loopfig').querySelectorAll('.n').forEach(el => {
    const go = () => { loopSel = el.dataset.n; drawLoop(); };
    el.addEventListener('click', go);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
}

// ===== Roteiro e relógio =====
const TL = [
  { a: 0, b: 20, t: 'Bloco 1 · Do vazamento de dados ao impacto cinético', d: 'CIA × CPS, risco e não-risco por business drivers (HBR), custo de violações (IBM 2024), VSL e MAIS. Grupos: ler a aba “Ameaça” do seu setor.' },
  { a: 20, b: 45, t: 'Bloco 2a · Bow-Tie e independência das barreiras', d: 'Grupos montam o Bow-Tie (passo 2): ajustam barreiras existentes e propostas e etiquetam a infraestrutura de cada uma.' },
  { a: 45, b: 70, t: 'Bloco 2b · Três lentes financeiras e ATAM', d: 'Passo 3: comparar TI, negócio principal e CPS com VSL; achar o P(A) de equilíbrio; registrar o principal trade-off ATAM.' },
  { a: 70, b: 85, t: 'Bloco 3a · Malha fechada contra adversário inteligente', d: 'Passo 4: definir apetite a risco, frequência do PDCA e sortear duas cartas Red Team. Cada carta exige uma resposta ACT.' },
  { a: 85, b: 100, t: 'Bloco 3b · Veredito executivo e comparação da turma', d: 'Passo 5: PDCA escrito, checklist ATAM, parecer. Professor consolida no Painel da turma e conduz as perguntas de fechamento.' }
];
let clk = { start: 0, acc: 0, run: false, iv: 0 };
function drawTL(min) {
  $('timeline').innerHTML = TL.map(x => `<div class="tl ${min >= x.a && min < x.b ? 'now' : ''}"><div class="tm">${x.a}′</div><div><h3>${esc(x.t)}</h3><p class="small">${esc(x.d)} · ${x.b - x.a} min</p></div></div>`).join('');
}
function tick() {
  const ms = clk.acc + (clk.run ? Date.now() - clk.start : 0), m = ms / 60000;
  $('clock').textContent = String(Math.floor(m)).padStart(2, '0') + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');
  const cur = TL.find(x => m >= x.a && m < x.b);
  $('clockblk').textContent = ms === 0 ? 'Aula não iniciada' : (cur ? cur.t + ' · faltam ' + Math.ceil(cur.b - m) + ' min no bloco' : 'Tempo da aula encerrado');
  drawTL(ms === 0 ? -1 : m);
}

// ===== Referências (aula) =====
function drawRefs() {
  const names = ['MAIS 1 · leve', 'MAIS 2 · moderada', 'MAIS 3 · séria', 'MAIS 4 · grave', 'MAIS 5 · crítica'];
  $('maistbl').innerHTML = names.map((n, i) => `<tr><td>${n}</td><td class="num">${MAIS_W[i].toLocaleString('pt-BR')}</td><td class="num">${usd(MAIS_W[i] * 12.5e6)}</td></tr>`).join('') + `<tr><td>Fatalidade</td><td class="num">1</td><td class="num">${usd(12.5e6)}</td></tr>`;
  const vs = () => { const v = (+$('v0').value || 0) * 1e6 * (+$('vp').value || 1) * Math.pow(+$('vi').value || 1, +$('ve').value || 1); $('vout').textContent = usd(v); };
  ['v0', 'vp', 'vi', 've'].forEach(i => $(i).addEventListener('input', vs)); vs();
  const EX = [
    { t: 'Cadeia fria de alimentos e vacinas', d: 'Controladores de câmaras frigoríficas e caminhões refrigerados com acesso remoto do fornecedor. Um setpoint de temperatura alterado em silêncio estraga estoques e, pior, deixa o produto parecer bom. Consequências: saúde pública, descarte, seres vivos (rebanhos, vacinas).', p: 'Barreira física: termostato mecânico de limite e registrador de temperatura independente da rede.' },
    { t: 'Logística, portos e cadeia de suprimentos', d: 'O NotPetya (2017) paralisou terminais da Maersk e de outras empresas por dias, com prejuízos de centenas de milhões de dólares, sem ser dirigido a elas. A lente “negócio principal” domina; o VSL entra por desabastecimento de medicamentos e alimentos.', p: 'Barreira: operação manual de contingência ensaiada e backups offline do sistema de gestão de pátio.' },
    { t: 'Guerra híbrida', d: 'Ucrânia 2015–2016 (redes elétricas) e o ataque ao satélite KA-SAT no início da invasão de 2022, que derrubou modems e afetou o monitoramento remoto de milhares de turbinas eólicas na Alemanha. O adversário é estatal, paciente e mira efeitos em cascata sobre civis.', p: 'Use a carta “Ataque híbrido coordenado” e um P(A) mais alto; discuta quem paga a barreira: operador, Estado ou seguradora.' }
  ];
  $('extras').innerHTML = EX.map(x => `<div class="box"><h3>${esc(x.t)}</h3><p>${esc(x.d)}</p><p class="small">${esc(x.p)}</p></div>`).join('');
}

// ===== Grupo: render =====
const SUBS = [['ameaca', '1 · Ameaça'], ['bowtie', '2 · Bow-Tie'], ['financas', '3 · Três lentes'], ['adversario', '4 · Adversário e malha fechada'], ['veredito', '5 · PDCA e veredito']];
function renderGroup(gid) {
  const sec = SECTORS[gid], G = S.groups[gid], host = $('v-' + gid);
  const sub = S.sub[gid];
  host.innerHTML = `
  <div class="sec"><header><div><p class="small">Grupo ${sec.code} · ${esc(sec.incident)}</p><h2>${esc(sec.name)}</h2><p class="small">${esc(sec.subtitle)}</p></div>
  <span class="pill ${G.validated ? 'ok' : ''}">${G.validated ? 'Veredito registrado ' + esc(G.savedAt) : 'Em elaboração'}</span></header>
  <div class="kpis" id="k-${gid}"></div>
  <div class="steps" role="group" aria-label="Passos do PBL">${SUBS.map(([k, l]) => `<button type="button" data-sub="${k}" aria-pressed="${sub === k}">${l}</button>`).join('')}</div></div>
  <div id="b-${gid}"></div>`;
  host.querySelectorAll('[data-sub]').forEach(b => b.addEventListener('click', () => { S.sub[gid] = b.dataset.sub; save(); renderGroup(gid); }));
  const body = $('b-' + gid);
  ({ ameaca: subAmeaca, bowtie: subBowtie, financas: subFin, adversario: subAdv, veredito: subVer })[sub](gid, body);
  updKpis(gid);
}

function updKpis(gid) {
  const G = S.groups[gid], e = evaluate(G.sim), last = e.years[e.years.length - 1];
  const p = $('pl-' + gid); if (p) { p.textContent = G.validated ? 'ok' : Object.values(G.checks).filter(Boolean).length + '/6'; p.className = 'pill' + (G.validated ? ' ok' : ''); }
  const el = $('k-' + gid); if (!el) return;
  const k = (l, v, h, c) => `<div class="kpi"><span>${l}</span><b class="${c || ''}">${v}</b><span>${h}</span></div>`;
  el.innerHTML = k('CAPEX das barreiras propostas', usd(e.capex), 'OPEX ' + usd(e.opex) + '/ano')
    + k('VPL lente TI', usd(e.lens.ti.npv), 'ROI ' + pct(e.lens.ti.roi), e.lens.ti.npv < 0 ? 'neg' : 'pos')
    + k('VPL lente CPS com VSL', usd(e.lens.cps.npv), 'ROI ' + pct(e.lens.cps.roi) + ' · BCR ' + e.lens.cps.bcr.toFixed(1).replace('.', ',') + '×', e.lens.cps.npv < 0 ? 'neg' : 'pos')
    + k('Risco residual no ano ' + G.sim.H, usd(last.com.cps) + '/ano', last.com.cps > G.sim.setpoint ? 'acima do apetite de ' + usd(G.sim.setpoint) : 'dentro do apetite de ' + usd(G.sim.setpoint), last.com.cps > G.sim.setpoint ? 'neg' : 'pos');
}

function subAmeaca(gid, el) {
  const s = SECTORS[gid];
  el.innerHTML = `<div class="grid2">
   <div class="box"><h3>O que aconteceu</h3><p>${esc(s.threatSummary)}</p>
   <div class="note"><b>Pergunta de negócio (HBR):</b> qual atividade essencial é ameaçada, e quem sofre o dano físico se ela falhar?</div></div>
   <div style="display:grid;gap:8px">${s.attackSteps.map(a => `<div class="box line"><p class="small">${esc(a.stage)}</p><p>${esc(a.desc)}</p></div>`).join('')}</div></div>
   <div class="grid3">${s.kpis.map(k => `<div class="kpi"><span>${esc(k.label)}</span><b style="font-size:19px">${esc(k.value)}</b><span>${esc(k.helper)}</span></div>`).join('')}</div>
   <section class="sec"><header><h3>Fontes do caso</h3></header>${s.references.map(r => `<div class="pub"><b>${esc(r.title)}</b><span class="src">${esc(r.source)} · ${esc(r.code)}</span><span class="small">${esc(r.detail)}</span></div>`).join('')}</section>
   <section class="sec"><header><h3>Roteiro do Lab 1 para este setor</h3></header><ol class="list">${s.lab1Steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></section>`;
}

function barHTML(b, e) {
  return `<div class="bar ${b.status} ${b.on ? '' : 'off'}" title="${esc(b.name)}"><span>${esc(b.name)}</span><span class="m"><i style="width:${Math.round(b.eff * 100)}%"></i></span><span class="tg">${pct(b.eff)} · ${TYPE_L[b.type]} · ${esc(b.tag)}${b.on ? '' : ' · desligada'}</span></div>`;
}
function subBowtie(gid, el) {
  const G = S.groups[gid], s = G.sim;
  el.innerHTML = `<div class="sec"><header><h3>Bow-Tie quantificado</h3><span class="small">Altere a tabela abaixo; o diagrama e os números se recalculam</span></header>
   <div class="bt" id="bt-${gid}"></div>
   <div class="legend"><span><i style="background:var(--teal)"></i>barreira proposta</span><span><i style="background:var(--mute)"></i>barreira existente</span><span>Mesma etiqueta de infraestrutura = um único exploit derruba todas (vale só a melhor)</span></div></div>
   <div class="sec"><header><h3>Barreiras</h3><button class="ghost" id="add-${gid}">Adicionar barreira</button></header>
   <div class="scroll"><table class="stack bt-tbl"><thead><tr><th>Ativa</th><th>Barreira</th><th>Lado</th><th>Tipo</th><th>Infraestrutura</th><th>Eficácia</th><th>Situação</th><th>CAPEX US$</th><th>OPEX US$/ano</th><th></th></tr></thead><tbody id="bb-${gid}"></tbody></table></div></div>
   <div class="sec"><header><h3>Consequências por evento topo</h3><span class="small">Premissas didáticas — o grupo deve justificar cada uma</span></header>
   <div class="fields" id="cf-${gid}"></div></div>
   <div class="note warn"><b>Check do PDCA:</b> se a HMI, o IDS e o relé de proteção usam o mesmo firmware ou a mesma rede, etiquete-os com a mesma infraestrutura e veja a probabilidade do evento topo subir.</div>`;
  const tb = $('bb-' + gid);
  const sel = (v, opts, f) => `<select data-f="${f}" aria-label="${f}">${opts.map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  tb.innerHTML = s.barriers.map((b, i) => `<tr data-i="${i}"><td><input type="checkbox" data-f="on" ${b.on ? 'checked' : ''} aria-label="ativa"></td>
   <td><input data-f="name" value="${esc(b.name)}" aria-label="nome" style="min-width:14em"></td>
   <td>${sel(b.side, [['prev', 'preventiva'], ['mit', 'mitigadora']], 'side')}</td>
   <td>${sel(b.type, Object.entries(TYPE_L), 'type')}</td>
   <td><input data-f="tag" value="${esc(b.tag)}" aria-label="infraestrutura" style="min-width:8em"></td>
   <td><input type="number" data-f="eff" min="0" max="0.99" step="0.05" value="${b.eff}" aria-label="eficácia" style="width:6em"></td>
   <td>${sel(b.status, [['existente', 'existente'], ['proposta', 'proposta']], 'status')}</td>
   <td><input type="number" data-f="capex" min="0" step="10000" value="${b.capex}" aria-label="CAPEX" style="width:8em"></td>
   <td><input type="number" data-f="opex" min="0" step="1000" value="${b.opex}" aria-label="OPEX" style="width:7em"></td>
   <td><button class="text" data-del="${i}" aria-label="remover">Remover</button></td></tr>`).join('');
  tb.addEventListener('input', ev => {
    const tr = ev.target.closest('tr'), f = ev.target.dataset.f; if (!tr || !f) return;
    const b = s.barriers[+tr.dataset.i];
    b[f] = f === 'on' ? ev.target.checked : (['eff', 'capex', 'opex'].includes(f) ? Math.max(0, +ev.target.value || 0) : ev.target.value);
    if (f === 'eff') b.eff = Math.min(0.99, b.eff);
    changed(gid); drawBT(gid);
  });
  tb.querySelectorAll('select').forEach(x => x.addEventListener('change', () => { const b = s.barriers[+x.closest('tr').dataset.i]; b[x.dataset.f] = x.value; changed(gid); drawBT(gid); }));
  tb.querySelectorAll('[data-del]').forEach(x => x.addEventListener('click', () => { s.barriers.splice(+x.dataset.del, 1); changed(gid); renderGroup(gid); }));
  $('add-' + gid).addEventListener('click', () => { s.barriers.push(B('Nova barreira', 'prev', 'logica', 'nova', 0.5, 'proposta', 50000, 5000)); changed(gid); renderGroup(gid); });
  const cf = [['P0', 'P(A): tentativas anuais que alcançam o processo', 0.005], ['C0', 'P(consequência física | evento topo)', 0.05], ['Nf', 'Fatalidades por evento', 1], ['Ninj', 'Lesões por evento', 1], ['mais', 'Nível MAIS das lesões (1–5)', 1], ['assets', 'Dano a ativos físicos (US$)', 100000], ['interr', 'Interrupção do negócio (US$)', 100000], ['data', 'Dados, multas e recuperação TI (US$)', 50000], ['env', 'Dano ambiental / seres vivos (US$)', 100000]];
  $('cf-' + gid).innerHTML = cf.map(([k, l, st]) => `<label class="f">${l}<input type="number" data-k="${k}" step="${st}" min="0" ${k === 'mais' ? 'max="5"' : ''} value="${s[k]}"></label>`).join('');
  $('cf-' + gid).addEventListener('input', ev => { const k = ev.target.dataset.k; if (!k) return; let v = Math.max(0, +ev.target.value || 0); if (k === 'mais') v = Math.min(5, Math.max(1, Math.round(v))); if (['P0', 'C0'].includes(k)) v = Math.min(1, v); s[k] = v; changed(gid); drawBT(gid); });
  drawBT(gid);
}
function drawBT(gid) {
  const s = S.groups[gid].sim, e = evaluate(s), c = consequence(s), el = $('bt-' + gid); if (!el) return;
  const prev = s.barriers.filter(b => b.side === 'prev'), mit = s.barriers.filter(b => b.side === 'mit');
  const y1 = e.years[0], M = y1.com.M;
  el.innerHTML = `<div class="col"><span class="hd">Ameaça</span><div class="threat"><b>Tentativas que alcançam o processo</b><span class="num" style="text-align:left">P(A) = ${sci(s.P0)}/ano</span><span class="small">cresce ${pct(s.g)} ao ano</span></div></div>
   <div class="col"><span class="hd">Barreiras preventivas</span>${prev.map(b => barHTML(b)).join('') || '<p class="small">Nenhuma</p>'}</div>
   <div class="knot"><span class="small">Evento topo</span><span>sem investir</span><b>${sci(y1.sem.pTop)}/ano</b><span>com barreiras</span><b>${sci(y1.com.pTop)}/ano</b></div>
   <div class="col"><span class="hd">Barreiras mitigadoras</span>${mit.map(b => barHTML(b)).join('') || '<p class="small">Nenhuma</p>'}<span class="small">Fator residual M = ${M.toLocaleString('pt-BR', { maximumFractionDigits: 3 })}</span></div>
   <div class="col"><span class="hd">Consequências por evento</span><div class="cons">
   <span>Vidas e lesões: <b class="num">${usd(c.human)}</b></span><span>Ativos + ambiente: <b class="num">${usd(c.physical)}</b></span><span>Interrupção: <b class="num">${usd(c.interr)}</b></span><span>Dados e TI: <b class="num">${usd(c.data)}</b></span>
   <span class="small">P(consequência física | topo) = ${pct(s.C0)}</span></div></div>`;
}

function hbars(rows) {
  const mp = Math.max(0, ...rows.map(r => r.v)), mn = Math.max(0, ...rows.map(r => -r.v)), span = (mp + mn) || 1, z = mn / span * 100;
  return `<div class="hbars">${rows.map(r => {
    const w = Math.abs(r.v) / span * 100, st = r.v >= 0 ? `left:${z}%;width:${w}%;background:var(--teal)` : `left:${z - w}%;width:${w}%;background:var(--alarm)`;
    return `<div class="hrow"><span>${esc(r.l)}</span><div class="track">${mn > 0 ? `<span class="zero" style="left:${z}%"></span>` : ''}<i style="${st}"></i></div><span class="num ${r.v < 0 ? 'neg' : ''}">${usd(r.v)}</span></div>`;
  }).join('')}</div>`;
}

function subFin(gid, el) {
  const s = S.groups[gid].sim;
  el.innerHTML = `<div class="grid2">
   <div class="box"><h3>Premissas financeiras</h3>
    <div class="fields">
     <label class="f">VSL<select id="vsl-${gid}">${VSL_OPTIONS.map(o => `<option value="${o.v}" ${+s.vsl === o.v ? 'selected' : ''}>${o.l}</option>`).join('')}</select></label>
     <label class="f">Horizonte (anos)<input type="number" id="H-${gid}" min="3" max="20" value="${s.H}"></label>
     <label class="f">Taxa de desconto (% a.a.)<input type="number" id="r-${gid}" min="0" max="30" step="0.5" value="${(s.r * 100).toFixed(1)}"></label>
    </div>
    <p class="small">CAPEX e OPEX vêm das barreiras marcadas como “proposta” no passo 2. Benefício = risco evitado, descontado.</p>
    <div class="note" id="be-${gid}"></div>
   </div>
   <div class="box"><h3>VPL por lente</h3><div id="lb-${gid}"></div><div class="scroll"><table id="lt-${gid}"></table></div></div></div>
   <section class="sec"><header><h3>Sensibilidade: ROI da lente CPS por P(A) e VSL</h3><span class="small">Valores recalculados ao vivo</span></header><div class="scroll"><table class="heat" id="hm-${gid}"></table></div></section>
   <div class="note warn"><b>Para o ATAM:</b> a decisão é robusta se o ROI continua positivo em toda a linha do P(A) mais baixo que o grupo considera plausível. Se não, a lente CPS sozinha não sustenta o investimento — procure barreiras físicas mais baratas ou entre em fases.</div>`;
  const upd = () => {
    s.vsl = +$('vsl-' + gid).value; s.H = Math.min(20, Math.max(3, Math.round(+$('H-' + gid).value || 10))); s.r = Math.max(0, +$('r-' + gid).value || 0) / 100;
    changed(gid); drawFin(gid);
  };
  ['vsl-', 'H-', 'r-'].forEach(p => $(p + gid).addEventListener('input', upd));
  drawFin(gid);
}
function drawFin(gid) {
  const s = S.groups[gid].sim, e = evaluate(s);
  $('lb-' + gid).innerHTML = hbars(['ti', 'core', 'cps'].map(l => ({ l: LENS_L[l], v: e.lens[l].npv })));
  $('lt-' + gid).innerHTML = `<thead><tr><th>Lente</th><th class="num">VP benefício</th><th class="num">ROI</th><th class="num">BCR</th><th class="num">Payback</th></tr></thead><tbody>${['ti', 'core', 'cps'].map(l => { const x = e.lens[l]; return `<tr><td>${LENS_L[l]}</td><td class="num">${usd(x.pvB)}</td><td class="num ${x.roi < 0 ? 'neg' : 'pos'}">${pct(x.roi)}</td><td class="num">${x.bcr.toFixed(2).replace('.', ',')}×</td><td class="num">${x.payback ? x.payback + ' anos' : 'não paga'}</td></tr>`; }).join('')}</tbody>`;
  const be = e.lens.cps.breakEvenP0, bt = e.lens.ti.breakEvenP0;
  $('be-' + gid).innerHTML = `<b>P(A) de equilíbrio.</b> Na lente CPS o investimento se paga se P(A) ≥ <span class="num">${sci(be)}</span>/ano (${be <= s.P0 ? (s.P0 / be).toFixed(1).replace('.', ',') + '× abaixo' : (be / s.P0).toFixed(1).replace('.', ',') + '× acima'} da premissa). Na lente TI seria preciso P(A) ≥ <span class="num">${Number.isFinite(bt) ? sci(bt) : '∞'}</span>/ano.`;
  const ks = [0.25, 0.5, 1, 2, 4], vs = [7.5e6, 10e6, 12.5e6, 14.2e6, 18e6];
  $('hm-' + gid).innerHTML = `<thead><tr><th>P(A) \\ VSL</th>${vs.map(v => `<th class="num">${usd(v)}</th>`).join('')}</tr></thead><tbody>${ks.map(k => `<tr><td class="num" style="text-align:left">${sci(s.P0 * k)}${k === 1 ? ' (premissa)' : ''}</td>${vs.map(v => { const r = evaluate(Object.assign({}, s, { P0: s.P0 * k, vsl: v })).lens.cps.roi; const a = Math.min(1, Math.abs(r) / 5); return `<td class="num" style="background:color-mix(in srgb, ${r < 0 ? 'var(--alarm)' : 'var(--ok)'} ${Math.round(10 + a * 35)}%, transparent)">${pct(r)}</td>`; }).join('')}</tr>`).join('')}</tbody>`;
}

function lineChart(svg, series, setpoint, H) {
  const draw = () => {
    const W = svg.clientWidth, Ht = svg.clientHeight; if (!W) return;
    const pl = W < 520 ? 52 : 70, pr = 12, pt = 14, pb = 30;
    const all = series.flatMap(s => s.v).concat([setpoint]).filter(v => v > 0);
    let lo = Math.log10(Math.max(1, Math.min(...all))), hi = Math.log10(Math.max(...all));
    lo = Math.floor(lo); hi = Math.ceil(hi); if (hi === lo) hi = lo + 1;
    const x = i => pl + (W - pl - pr) * (i / (H - 1 || 1)), y = v => pt + (Ht - pt - pb) * (1 - (Math.log10(Math.max(v, 1)) - lo) / (hi - lo));
    let g = '';
    for (let d = lo; d <= hi; d++) g += `<line x1="${pl}" x2="${W - pr}" y1="${y(10 ** d)}" y2="${y(10 ** d)}" stroke="var(--rule)"/><text x="${pl - 6}" y="${y(10 ** d) + 4}" text-anchor="end">${usd(10 ** d).replace('US$ ', '')}</text>`;
    for (let i = 0; i < H; i++) if (W >= 520 || i % 2 === 0) g += `<text x="${x(i)}" y="${Ht - 8}" text-anchor="middle">${i + 1}</text>`;
    if (setpoint > 0) g += `<line x1="${pl}" x2="${W - pr}" y1="${y(setpoint)}" y2="${y(setpoint)}" stroke="var(--alarm)" stroke-dasharray="6 4" stroke-width="1.5"/><text x="${W - pr}" y="${y(setpoint) - 6}" text-anchor="end" style="fill:var(--alarm)">apetite a risco</text>`;
    series.forEach(s => { g += `<polyline fill="none" stroke="${s.c}" stroke-width="2.5" ${s.dash ? 'stroke-dasharray="5 4"' : ''} points="${s.v.map((v, i) => x(i) + ',' + y(v)).join(' ')}"/>`; });
    svg.innerHTML = g;
  };
  if (svg._ro) svg._ro.disconnect();
  svg._ro = new ResizeObserver(draw); svg._ro.observe(svg); draw();
}

function subAdv(gid, el) {
  const G = S.groups[gid], s = G.sim;
  const sl = (id, l, v, min, max, st, fmt) => `<label class="f">${l} <span class="num" style="text-align:left" id="${id}-o-${gid}">${fmt(v)}</span><input type="range" id="${id}-${gid}" min="${min}" max="${max}" step="${st}" value="${v}"></label>`;
  el.innerHTML = `<div class="grid2" style="grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)">
   <div class="box"><h3>Risco residual anual na lente CPS (escala log)</h3>
    <div class="legend"><span><i style="background:var(--alarm)"></i>sem investir</span><span><i style="background:var(--mute)"></i>com barreiras, sem PDCA</span><span><i style="background:var(--teal)"></i>com barreiras e PDCA</span></div>
    <div class="fig"><svg id="ch-${gid}" role="img" aria-label="Risco residual por ano"></svg></div><p class="small" style="text-align:center">ano</p></div>
   <div class="box"><h3>O adversário e a malha</h3>
    ${sl('g', 'Crescimento da capacidade do adversário (g, % a.a.)', s.g, 0, 0.6, 0.01, pct)}
    ${sl('d', 'Erosão das barreiras não físicas (d, % a.a.)', s.d, 0, 0.5, 0.01, pct)}
    <label class="f">Ciclo PDCA de renovação<select id="pd-${gid}">${[[0, 'nunca'], [1, 'anual'], [2, 'a cada 2 anos'], [3, 'a cada 3 anos']].map(([v, l]) => `<option value="${v}" ${+s.pdca === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    ${sl('pp', 'Custo de cada ciclo PDCA (% do CAPEX)', s.pdcaPct, 0, 0.5, 0.01, pct)}
    <label class="f">Apetite a risco: setpoint (US$/ano)<input type="number" id="sp-${gid}" min="0" step="1000" value="${s.setpoint}"></label>
    <div id="pdv-${gid}" class="note"></div></div></div>
   <section class="sec"><header><h3>Rodada Red Team</h3><span class="small">O adversário joga depois de você. Sorteie uma carta e responda com uma ação ACT.</span></header>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="alarm" id="draw-${gid}">Sortear carta</button><select id="pick-${gid}" aria-label="Escolher carta" style="width:auto"><option value="">ou escolha uma carta…</option>${RED_CARDS.map(c => `<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select></div>
    <div id="cards-${gid}" style="display:grid;gap:12px"></div></section>`;
  const upd = () => {
    s.g = +$('g-' + gid).value; s.d = +$('d-' + gid).value; s.pdca = +$('pd-' + gid).value; s.pdcaPct = +$('pp-' + gid).value; s.setpoint = Math.max(0, +$('sp-' + gid).value || 0);
    $('g-o-' + gid).textContent = pct(s.g); $('d-o-' + gid).textContent = pct(s.d); $('pp-o-' + gid).textContent = pct(s.pdcaPct);
    changed(gid); drawAdv(gid);
  };
  ['g-', 'd-', 'pd-', 'pp-', 'sp-'].forEach(p => $(p + gid).addEventListener('input', upd));
  const add = id => { if (!id) return; const st = stress(s, id); G.cards.unshift({ id, note: st.note, resp: '' }); changed(gid); drawCards(gid); };
  $('draw-' + gid).addEventListener('click', () => { const used = G.cards.map(c => c.id); const pool = RED_CARDS.filter(c => !used.includes(c.id)); const p = (pool.length ? pool : RED_CARDS)[Math.floor(Math.random() * (pool.length || RED_CARDS.length))]; add(p.id); });
  $('pick-' + gid).addEventListener('change', ev => { add(ev.target.value); ev.target.value = ''; });
  drawAdv(gid); drawCards(gid);
}
function drawAdv(gid) {
  const s = S.groups[gid].sim, e1 = evaluate(s, true), e0 = evaluate(s, false);
  lineChart($('ch-' + gid), [
    { v: e1.years.map(y => y.sem.cps), c: 'var(--alarm)' },
    { v: e0.years.map(y => y.com.cps), c: 'var(--mute)', dash: true },
    { v: e1.years.map(y => y.com.cps), c: 'var(--teal)' }
  ], s.setpoint, s.H);
  const yrs = e1.years.filter(y => y.com.cps > s.setpoint).length, yrs0 = e0.years.filter(y => y.com.cps > s.setpoint).length;
  $('pdv-' + gid).innerHTML = s.pdca > 0
    ? `Com PDCA ${['', 'anual', 'bienal', 'trienal'][s.pdca]}: VPL CPS <b class="num">${usd(e1.lens.cps.npv)}</b> contra <b class="num">${usd(e0.lens.cps.npv)}</b> sem renovação. Anos acima do apetite: <b>${yrs}</b> com PDCA, <b>${yrs0}</b> sem.`
    : `Sem PDCA as barreiras lógicas envelhecem livremente: <b>${yrs0}</b> de ${s.H} anos acima do apetite. Escolha um ciclo e compare.`;
  $('pdv-' + gid).className = 'note ' + (yrs > 0 || (s.pdca === 0 && yrs0 > 0) ? 'alarm' : 'ok');
}
function drawCards(gid) {
  const G = S.groups[gid], s = G.sim, host = $('cards-' + gid);
  const base = evaluate(s), avg = ev => ev.years.reduce((a, y) => a + y.com.cps, 0) / ev.years.length;
  if (!G.cards.length) { host.innerHTML = '<p class="small">Nenhuma carta jogada ainda. Sugestão: duas cartas por grupo no bloco 3a.</p>'; return; }
  host.innerHTML = G.cards.map((c, i) => {
    const card = RED_CARDS.find(x => x.id === c.id), st = stress(s, c.id), ev = evaluate(st.s2);
    const r0 = avg(base), r1 = avg(ev), over = ev.years.filter(y => y.com.cps > s.setpoint).length;
    return `<div class="card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3>${esc(card.title)}</h3><button class="text" data-rm="${i}">Descartar</button></div>
     <p>${esc(card.text)}</p><p class="small">${esc(st.note)}</p>
     <div class="kpis"><div class="kpi"><span>Risco residual médio</span><b class="neg">${usd(r1)}/ano</b><span>antes: ${usd(r0)}/ano (${r0 > 0 ? '×' + (r1 / r0).toFixed(1).replace('.', ',') : '—'})</span></div>
     <div class="kpi"><span>Anos acima do apetite</span><b class="${over ? 'neg' : 'pos'}">${over} de ${s.H}</b><span>com as barreiras atuais</span></div></div>
     <label class="f">Resposta ACT do grupo: que barreira muda, qual a independência dela e quanto custa?<textarea data-resp="${i}">${esc(c.resp)}</textarea></label></div>`;
  }).join('');
  host.querySelectorAll('[data-resp]').forEach(t => t.addEventListener('input', () => { G.cards[+t.dataset.resp].resp = t.value; G.validated = false; save(); }));
  host.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => { G.cards.splice(+b.dataset.rm, 1); save(); drawCards(gid); }));
}

function subVer(gid, el) {
  const G = S.groups[gid], sec = SECTORS[gid];
  const P = [['p', 'Plan', 'Business driver ameaçado, cenário da árvore de utilidade, evento topo e apetite a risco'], ['d', 'Do', 'Barreiras que serão implantadas, em que ordem, com que orçamento'], ['c', 'Check', 'O que será medido: erosão, independência entre barreiras, sensores da física do processo, exercícios'], ['a', 'Act', 'Como o grupo reage às cartas Red Team e realimenta o ATAM']];
  el.innerHTML = `<div class="grid2">
   <div class="box"><h3>Registro PDCA</h3>${P.map(([k, l, h]) => `<label class="f">${l} — ${h}<textarea data-p="${k}">${esc(G.pdcaT[k])}</textarea></label>`).join('')}</div>
   <div class="box"><h3>Checklist ATAM e segurança funcional</h3><div style="display:grid;gap:4px">${sec.atamChecklist.map(c => `<label class="chk ${G.checks[c.id] ? 'on' : ''}"><input type="checkbox" data-c="${c.id}" ${G.checks[c.id] ? 'checked' : ''}><span>${esc(c.label)}<br><span class="small">${esc(c.standard)}</span></span></label>`).join('')}</div></div></div>
   <div class="grid2">
   <div class="box"><h3>Veredito executivo</h3>
    <label class="f">Integrantes<input id="mb-${gid}" value="${esc(G.members)}" placeholder="Nomes do grupo"></label>
    <label class="f">Principal trade-off ATAM<select id="to-${gid}">${TRADEOFFS.map(t => `<option ${G.tradeoff === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    <label class="f">Decisão<select id="vd-${gid}"><option value="">Selecione…</option>${VERDICTS.map(t => `<option ${G.verdict === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    <label class="f">Parecer: por que a decisão protege o negócio principal e as pessoas, e em que condição ela se inverte<textarea id="pc-${gid}" style="min-height:120px">${esc(G.parecer)}</textarea></label>
    <div id="vm-${gid}" aria-live="polite"></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button id="vl-${gid}">Validar e registrar</button><button class="ghost" id="cp-${gid}">Copiar relatório</button><button class="ghost" id="cj-${gid}">Copiar dados do grupo</button><button class="text" id="rs-${gid}">Restaurar premissas do caso</button></div>
   </div>
   <div class="box"><h3>Relatório</h3><textarea id="rp-${gid}" readonly style="min-height:360px;font:13px/1.5 var(--mono)"></textarea><p class="small">Se o botão de copiar for bloqueado, selecione o texto e copie manualmente.</p></div></div>`;
  el.querySelectorAll('[data-p]').forEach(t => t.addEventListener('input', () => { G.pdcaT[t.dataset.p] = t.value; G.validated = false; save(); $('rp-' + gid).value = report(gid); }));
  el.querySelectorAll('[data-c]').forEach(c => c.addEventListener('change', () => { G.checks[c.dataset.c] = c.checked; c.closest('.chk').classList.toggle('on', c.checked); G.validated = false; save(); updKpis(gid); $('rp-' + gid).value = report(gid); }));
  [['mb-', 'members'], ['to-', 'tradeoff'], ['vd-', 'verdict'], ['pc-', 'parecer']].forEach(([p, f]) => $(p + gid).addEventListener('input', ev => { G[f] = ev.target.value; G.validated = false; save(); $('rp-' + gid).value = report(gid); }));
  $('rp-' + gid).value = report(gid);
  const copy = (txt, btn) => { const old = btn.textContent; (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { btn.textContent = 'Copiado'; }, () => { btn.textContent = 'Copie pelo campo ao lado'; $('rp-' + gid).value = txt; $('rp-' + gid).select(); }).finally(() => setTimeout(() => btn.textContent = old, 1800)); };
  $('cp-' + gid).addEventListener('click', ev => copy(report(gid), ev.currentTarget));
  $('cj-' + gid).addEventListener('click', ev => copy(JSON.stringify({ t35: 2, gid, group: G }), ev.currentTarget));
  let armed = false;
  $('rs-' + gid).addEventListener('click', ev => { if (!armed) { armed = true; ev.currentTarget.textContent = 'Confirmar: apagar ajustes do modelo?'; setTimeout(() => { armed = false; const b = $('rs-' + gid); if (b) b.textContent = 'Restaurar premissas do caso'; }, 4000); return; } const n = newGroup(gid); G.sim = n.sim; G.cards = []; G.validated = false; save(); renderGroup(gid); });
  $('vl-' + gid).addEventListener('click', () => {
    const err = [], nc = Object.values(G.checks).filter(Boolean).length;
    if (G.members.trim().length < 3) err.push('Informe os integrantes.');
    if (nc < 4) err.push(`Marque ao menos 4 itens do checklist (${nc}/6).`);
    if (['p', 'c', 'a'].some(k => G.pdcaT[k].trim().length < 15)) err.push('Preencha Plan, Check e Act do PDCA.');
    if (!G.cards.length || G.cards.some(c => c.resp.trim().length < 15)) err.push('Jogue ao menos uma carta Red Team e responda a cada carta jogada.');
    if (!G.verdict) err.push('Escolha a decisão.');
    if (G.parecer.trim().length < 60) err.push('Escreva um parecer com pelo menos 60 caracteres.');
    const m = $('vm-' + gid);
    if (err.length) { G.validated = false; m.className = 'note alarm'; m.innerHTML = '<b>Pendências:</b><ul style="margin:4px 0 0;padding-left:20px">' + err.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>'; }
    else { G.validated = true; G.savedAt = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); m.className = 'note ok'; m.textContent = 'Veredito registrado em ' + G.savedAt + '. Copie os dados do grupo e envie ao professor.'; }
    save(); updKpis(gid); $('rp-' + gid).value = report(gid);
  });
}

function report(gid, Gx) {
  const G = Gx || S.groups[gid], s = G.sim, sec = SECTORS[gid], e = evaluate(s), last = e.years[e.years.length - 1];
  const L = [];
  L.push(`RELATÓRIO PBL T35 · GRUPO ${sec.code} — ${sec.name}`, `Caso: ${sec.incident}`, `Integrantes: ${G.members || '(não informado)'}`, `Situação: ${G.validated ? 'validado em ' + G.savedAt : 'em elaboração'}`, '');
  L.push('1. BOW-TIE', `P(A) = ${sci(s.P0)}/ano · P(topo) sem investir = ${sci(e.pTopSem)} · com barreiras = ${sci(e.pTopCom)} · P(consequência|topo) = ${pct(s.C0)}`);
  s.barriers.forEach(b => L.push(`  [${b.on ? 'x' : ' '}] ${b.side === 'prev' ? 'Preventiva' : 'Mitigadora'} · ${b.name} · ${TYPE_L[b.type]} · infra "${b.tag}" · ${pct(b.eff)} · ${b.status}${b.status === 'proposta' ? ' · CAPEX ' + usd(b.capex) + ' · OPEX ' + usd(b.opex) + '/ano' : ''}`));
  L.push(`  Consequências por evento: ${s.Nf} fatalidade(s), ${s.Ninj} lesão(ões) MAIS ${s.mais}, ativos ${usd(s.assets)}, interrupção ${usd(s.interr)}, dados ${usd(s.data)}, ambiente ${usd(s.env)}`, '');
  L.push(`2. TRÊS LENTES (VSL ${usd(s.vsl)}, ${s.H} anos, desconto ${pct(s.r)})`, `  CAPEX ${usd(e.capex)} · OPEX ${usd(e.opex)}/ano`);
  ['ti', 'core', 'cps'].forEach(l => { const x = e.lens[l]; L.push(`  ${LENS_L[l]}: VPL ${usd(x.npv)} · ROI ${pct(x.roi)} · BCR ${x.bcr.toFixed(2)} · payback ${x.payback ? x.payback + ' anos' : 'não paga'}`); });
  L.push(`  P(A) de equilíbrio (CPS): ${sci(e.lens.cps.breakEvenP0)}/ano`, '');
  L.push('3. ADVERSÁRIO E MALHA FECHADA', `  g = ${pct(s.g)} a.a. · erosão d = ${pct(s.d)} a.a. · PDCA ${['nunca', 'anual', 'a cada 2 anos', 'a cada 3 anos'][s.pdca]} · apetite ${usd(s.setpoint)}/ano · risco residual no ano ${s.H}: ${usd(last.com.cps)}/ano`);
  G.cards.forEach(c => { const cd = RED_CARDS.find(x => x.id === c.id); L.push(`  Carta: ${cd ? cd.title : c.id} — ${c.note}`, `    ACT: ${c.resp || '(sem resposta)'}`); });
  L.push('', '4. PDCA', `  Plan: ${G.pdcaT.p}`, `  Do: ${G.pdcaT.d}`, `  Check: ${G.pdcaT.c}`, `  Act: ${G.pdcaT.a}`, '');
  L.push('5. ATAM', `  Trade-off principal: ${G.tradeoff}`);
  sec.atamChecklist.forEach(c => L.push(`  [${G.checks[c.id] ? 'x' : ' '}] ${c.label} (${c.standard})`));
  L.push('', `DECISÃO: ${G.verdict || '(não escolhida)'}`, `PARECER: ${G.parecer}`);
  return L.join('\n');
}

function changed(gid) { S.groups[gid].validated = false; save(); updKpis(gid); }

// ===== Turma =====
function drawTurma() {
  const rows = [];
  GIDS.forEach(g => { rows.push({ g, src: 'este navegador', G: S.groups[g] }); });
  Object.entries(S.imported).forEach(([k, G]) => rows.push({ g: k.split('|')[0], src: 'importado', G }));
  $('turmatbl').innerHTML = `<thead><tr><th>Grupo</th><th>Origem</th><th>Integrantes</th><th class="num">CAPEX</th><th class="num">VPL TI</th><th class="num">VPL negócio</th><th class="num">VPL CPS</th><th class="num">P(A) equilíbrio</th><th class="num">Cartas</th><th>Decisão</th></tr></thead><tbody>${rows.map(r => {
    let e; try { e = evaluate(r.G.sim); } catch (x) { return ''; }
    const n = v => `<td class="num ${v < 0 ? 'neg' : ''}">${usd(v)}</td>`;
    return `<tr><td>${esc(SECTORS[r.g] ? SECTORS[r.g].code : r.g)}</td><td>${r.src}</td><td>${esc(r.G.members || '—')}</td><td class="num">${usd(e.capex)}</td>${n(e.lens.ti.npv)}${n(e.lens.core.npv)}${n(e.lens.cps.npv)}<td class="num">${sci(e.lens.cps.breakEvenP0)}</td><td class="num">${(r.G.cards || []).length}</td><td>${esc(r.G.verdict || '—')}${r.G.validated ? ' ✓' : ''}</td></tr>`;
  }).join('')}</tbody>`;
}
function importText(txt) {
  let n = 0; const parts = txt.match(/\{"t35":2[\s\S]*?\}(?=\s*\{"t35"|\s*$)/g) || [];
  parts.forEach(p => { try { const o = JSON.parse(p.trim()); if (o.t35 === 2 && SECTORS[o.gid] && o.group && o.group.sim) { S.imported[o.gid + '|' + (o.group.members || 'sem nome') + '|' + Object.keys(S.imported).length] = o.group; n++; } } catch (e) { } });
  save(); drawTurma(); $('impMsg').textContent = n ? n + ' registro(s) importado(s).' : 'Nada reconhecido. Cole o texto exatamente como copiado pelo botão “Copiar dados do grupo”.';
}

// ===== Publicações =====
function drawPubs(q) {
  q = (q || '').toLowerCase();
  const cats = [...new Set(PUBS.map(p => p.cat))];
  let total = 0;
  $('publist').innerHTML = cats.map(c => {
    const items = PUBS.filter(p => p.cat === c && (!q || (p.title + ' ' + p.note + ' ' + p.kind + ' ' + c).toLowerCase().includes(q)));
    total += items.length; if (!items.length) return '';
    return `<section class="sec" style="margin-top:18px"><header><h3>${esc(c)}</h3><span class="small">${items.length}</span></header>${items.map(p => `<div class="pub">${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.n)}. ${esc(p.title)}</a>` : `<b>${esc(p.n)}. ${esc(p.title)}</b>`}<span class="src">${esc(p.kind)}</span><span class="small">${esc(p.note)}</span></div>`).join('')}</section>`;
  }).join('');
  $('pubcount').textContent = total + ' itens';
}

// ===== Referências bibliográficas =====
function drawRefsList() {
  const plain = REFS.map(r => r.t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&'));
  $('refs-list').innerHTML = REFS.map(r => `<li>${r.u ? r.t.replace(r.u, `<a href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.u)}</a>`) : r.t}</li>`).join('');
  $('refs-n').textContent = REFS.length + ' referências';
  $('refs-copy').addEventListener('click', ev => {
    const b = ev.currentTarget, old = b.textContent, txt = plain.join('\n\n');
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => b.textContent = 'Copiado', () => b.textContent = 'Selecione e copie a lista').finally(() => setTimeout(() => b.textContent = old, 1800));
  });
}

// ===== Navegação =====
const VIEWS = ['aula', 'g1', 'g2', 'g3', 'g4', 'g5', 'turma', 'publicacoes'];
function route() {
  const h = location.hash.slice(1), v = VIEWS.includes(h) ? h : 'aula';
  VIEWS.forEach(x => $('v-' + x).classList.toggle('on', x === v));
  document.querySelectorAll('#tabs a').forEach(a => a.getAttribute('href') === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (GIDS.includes(v)) renderGroup(v);
  if (v === 'turma') drawTurma();
}

// ===== Início =====
drawLoop(); drawRefs(); tick();
$('clkgo').addEventListener('click', () => { if (clk.run) { clk.acc += Date.now() - clk.start; clk.run = false; clearInterval(clk.iv); $('clkgo').textContent = 'Continuar'; } else { clk.start = Date.now(); clk.run = true; clk.iv = setInterval(tick, 1000); $('clkgo').textContent = 'Pausar'; } tick(); });
$('clkreset').addEventListener('click', () => { clk = { start: 0, acc: 0, run: false, iv: clearInterval(clk.iv) }; $('clkgo').textContent = 'Iniciar'; tick(); });
$('impBtn').addEventListener('click', () => importText($('impTxt').value));
$('impFile').addEventListener('change', async ev => { let t = ''; for (const f of ev.target.files) t += await f.text(); importText(t); });
$('pubq').addEventListener('input', ev => drawPubs(ev.target.value));
drawPubs(''); drawRefsList();
GIDS.forEach(g => updKpis(g));
window.addEventListener('hashchange', route); route();
