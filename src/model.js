// ===== Modelo econômico-cinético (testável em Node) =====
const MAIS_W = [0.003, 0.047, 0.105, 0.266, 0.593]; // MAIS 1..5 como fração do VSL (planilha T35 / USDOT)
const VSL_OPTIONS = [
  { v: 14200000, l: 'US$ 14,2 mi — USDOT, ano-base 2025' },
  { v: 13700000, l: 'US$ 13,7 mi — USDOT, ano-base 2024' },
  { v: 12500000, l: 'US$ 12,5 mi — USDOT 2022 (base da planilha T35)' },
  { v: 10000000, l: 'US$ 10,0 mi — US EPA (valor do roteiro)' },
  { v: 7500000, l: 'US$ 7,5 mi — cenário conservador' }
];

function B(name, side, type, tag, eff, status, capex, opex) {
  return { name, side, type, tag, eff, status, capex: capex || 0, opex: opex || 0, on: true };
}

const DEFAULTS = {
  g1: {
    P0: 0.06, C0: 0.25, Nf: 2, Ninj: 6, mais: 3, assets: 6e6, interr: 18e6, data: 1.5e6, env: 0,
    barriers: [
      B('Firewall corporativo', 'prev', 'logica', 'rede-ti', 0.5, 'existente'),
      B('Antivírus na estação de engenharia', 'prev', 'logica', 'rede-ti', 0.4, 'existente'),
      B('Segmentação IDMZ (IEC 62443)', 'prev', 'logica', 'idmz', 0.75, 'proposta', 450000, 40000),
      B('MFA + PAM no acesso remoto', 'prev', 'logica', 'identidade', 0.6, 'proposta', 120000, 25000),
      B('Validação física do fluxo de potência', 'prev', 'logica', 'fisica-processo', 0.5, 'proposta', 200000, 20000),
      B('Operação manual de campo', 'mit', 'humana', 'campo', 0.5, 'existente'),
      B('Relés eletromecânicos de retaguarda', 'mit', 'fisica', 'retaguarda', 0.7, 'proposta', 300000, 10000)
    ]
  },
  g2: {
    P0: 0.02, C0: 0.3, Nf: 5, Ninj: 2, mais: 4, assets: 120e6, interr: 60e6, data: 0.8e6, env: 25e6,
    barriers: [
      B('Firewall TI/TO', 'prev', 'logica', 'rede', 0.5, 'existente'),
      B('Senha na estação de engenharia SIS', 'prev', 'logica', 'rede', 0.3, 'existente'),
      B('Chave física (key switch) travada em RUN', 'prev', 'fisica', 'chave', 0.9, 'proposta', 20000, 5000),
      B('Diodo de dados unidirecional', 'prev', 'fisica', 'diodo', 0.95, 'proposta', 500000, 25000),
      B('Estação SIS dedicada + allow-list', 'prev', 'logica', 'rede', 0.6, 'proposta', 80000, 15000),
      B('Votação TMR 2-de-3 do SIS', 'mit', 'logica', 'sis', 0.6, 'existente'),
      B('Válvula de alívio por mola / disco de ruptura', 'mit', 'fisica', 'mecanico', 0.9, 'proposta', 150000, 10000)
    ]
  },
  g3: {
    P0: 0.35, C0: 0.2, Nf: 1, Ninj: 4, mais: 3, assets: 0.5e6, interr: 15e6, data: 9.77e6, env: 0,
    barriers: [
      B('Filtro de e-mail', 'prev', 'logica', 'ti', 0.5, 'existente'),
      B('EDR nos servidores', 'prev', 'logica', 'ti', 0.5, 'existente'),
      B('Microsegmentação TI × clínica × IoMT', 'prev', 'logica', 'segmentacao', 0.65, 'proposta', 250000, 40000),
      B('MFA + patch prioritário na borda', 'prev', 'logica', 'identidade', 0.55, 'proposta', 90000, 30000),
      B('Contingência manual exercitada (papel)', 'mit', 'procedimento', 'contingencia', 0.6, 'proposta', 40000, 30000),
      B('Backups offline imutáveis (PACS/LIS)', 'mit', 'fisica', 'backup', 0.5, 'proposta', 120000, 20000)
    ]
  },
  g4: {
    P0: 0.08, C0: 0.15, Nf: 3, Ninj: 300, mais: 2, assets: 0.3e6, interr: 1.5e6, data: 0.2e6, env: 2e6,
    barriers: [
      B('Senha compartilhada no acesso remoto', 'prev', 'logica', 'remoto', 0.2, 'existente'),
      B('Fim do acesso remoto direto: VPN + bastion + MFA', 'prev', 'logica', 'identidade', 0.8, 'proposta', 60000, 8000),
      B('Firewall industrial entre TI e ETA', 'prev', 'logica', 'rede', 0.6, 'proposta', 40000, 6000),
      B('Orifício restritor mecânico na dosadora', 'prev', 'fisica', 'mecanico', 0.95, 'proposta', 30000, 2000),
      B('Operador atento à HMI', 'mit', 'humana', 'operador', 0.6, 'existente'),
      B('Analisador de pH independente + válvula fail-safe', 'mit', 'fisica', 'ph', 0.9, 'proposta', 50000, 6000)
    ]
  },
  g5: {
    P0: 0.1, C0: 0.3, Nf: 2, Ninj: 6, mais: 3, assets: 2e6, interr: 40e6, data: 3e6, env: 0, vsl: 14200000,
    barriers: [
      B('Firewall do módulo telemático', 'prev', 'logica', 'telematica', 0.4, 'existente'),
      B('Gateway CAN com domínios isolados', 'prev', 'logica', 'can', 0.75, 'proposta', 500000, 60000),
      B('IDS de barramento CAN', 'prev', 'logica', 'can', 0.5, 'proposta', 200000, 40000),
      B('Fusão sensorial câmera + radar + LiDAR', 'prev', 'fisica', 'percepcao', 0.6, 'proposta', 400000, 30000),
      B('Monitor cinemático independente (AEB)', 'mit', 'fisica', 'aeb', 0.7, 'proposta', 100000, 10000),
      B('Nó fail-silent + atuador fail-operational', 'mit', 'logica', 'redundancia', 0.5, 'proposta', 150000, 15000)
    ]
  }
};

function defaultSim(gid) {
  const d = JSON.parse(JSON.stringify(DEFAULTS[gid]));
  return Object.assign({ vsl: 12500000, H: 10, r: 0.08, g: 0.15, d: 0.1, pdca: 1, pdcaPct: 0.1, setpoint: 0 }, d);
}

// eficácia de uma barreira no ano t (t = 1..H) dado o tempo desde a última renovação PDCA
function effAt(b, age, s) {
  if (b.type === 'fisica') return b.eff;            // barreira física não "aprende" com o atacante
  return b.eff * Math.pow(1 - s.d, age);            // lógica, humana, procedimento erodem
}

// combina barreiras: mesma tag = infraestrutura compartilhada → um exploit derruba todas (vale a melhor)
function passFraction(list, age, s) {
  const byTag = {};
  list.forEach(b => {
    const e = effAt(b, age, s);
    byTag[b.tag] = Math.max(byTag[b.tag] || 0, e);
  });
  return Object.values(byTag).reduce((p, e) => p * (1 - e), 1);
}

function consequence(s) {
  const w = MAIS_W[(s.mais || 1) - 1] || 0;
  return {
    human: (s.Nf + s.Ninj * w) * s.vsl,
    physical: s.assets + s.env,
    interr: s.interr,
    data: s.data
  };
}

// risco anual (US$/ano) por lente, para um cenário de barreiras e uma idade
function riskYear(s, t, invest, pdcaOn) {
  const P0t = s.P0 * Math.pow(1 + s.g, t - 1);
  const active = s.barriers.filter(b => b.on && (invest || b.status === 'existente'));
  const ageExisting = t - 1;
  const ageInvest = (pdcaOn && s.pdca > 0) ? (t - 1) % s.pdca : t - 1;
  const age = invest ? ageInvest : ageExisting;
  const pTop = P0t * passFraction(active.filter(b => b.side === 'prev'), age, s);
  const M = passFraction(active.filter(b => b.side === 'mit'), age, s);
  const c = consequence(s);
  const ti = pTop * c.data;
  const core = ti + pTop * M * c.interr + pTop * s.C0 * M * s.assets;
  const cps = core + pTop * s.C0 * M * (c.human + s.env);
  return { pTop, M, ti, core, cps };
}

function evaluate(s, pdcaOn) {
  if (pdcaOn === undefined) pdcaOn = s.pdca > 0;
  const prop = s.barriers.filter(b => b.on && b.status === 'proposta');
  const capex = prop.reduce((a, b) => a + (+b.capex || 0), 0);
  const opex = prop.reduce((a, b) => a + (+b.opex || 0), 0);
  const lenses = ['ti', 'core', 'cps'];
  const acc = {}; lenses.forEach(l => acc[l] = { pvB: 0 });
  let pvC = capex; const years = [];
  const cumB = {}; lenses.forEach(l => cumB[l] = 0);
  let cumC = capex; const payback = {};
  for (let t = 1; t <= s.H; t++) {
    const df = 1 / Math.pow(1 + s.r, t);
    const sem = riskYear(s, t, false, false);
    const com = riskYear(s, t, true, pdcaOn);
    const pdcaCost = (pdcaOn && s.pdca > 0 && t > 1 && (t - 1) % s.pdca === 0) ? s.pdcaPct * capex : 0;
    const cost = (opex + pdcaCost) * df;
    pvC += cost; cumC += cost;
    lenses.forEach(l => {
      const b = (sem[l] - com[l]) * df;
      acc[l].pvB += b; cumB[l] += b;
      if (payback[l] === undefined && cumB[l] >= cumC) payback[l] = t;
    });
    years.push({ t, sem, com });
  }
  const out = { capex, opex, pvC, years, pTopSem: years[0].sem.pTop, pTopCom: years[0].com.pTop, lens: {} };
  lenses.forEach(l => {
    const pvB = acc[l].pvB;
    out.lens[l] = {
      pvB, npv: pvB - pvC, roi: pvC > 0 ? (pvB - pvC) / pvC : 0, bcr: pvC > 0 ? pvB / pvC : 0,
      payback: payback[l], breakEvenP0: pvB > 0 ? s.P0 * pvC / pvB : Infinity
    };
  });
  return out;
}

// ===== Cartas Red Team: o adversário inteligente e sem restrições éticas =====
const RED_CARDS = [
  { id: 'supply', title: 'Cadeia de suprimentos comprometida',
    text: 'Uma atualização assinada do fornecedor traz implante. A barreira lógica proposta mais forte deixa de funcionar.',
    apply: s => { const c = s.barriers.filter(b => b.status === 'proposta' && b.type === 'logica').sort((a, b) => b.eff - a.eff)[0]; if (c) c.eff = 0; return c ? 'Zerada: ' + c.name : 'Nenhuma barreira lógica proposta — a carta não pega.'; } },
  { id: 'insider', title: 'Credencial privilegiada vazada',
    text: 'Um prestador tem a senha e o token copiados. Barreiras de identidade e acesso remoto caem.',
    apply: s => { const hit = s.barriers.filter(b => /ident|remoto/.test(b.tag)); hit.forEach(b => b.eff = 0); return hit.length ? 'Zeradas: ' + hit.map(b => b.name).join('; ') : 'Sem barreira de identidade — a exposição já era total.'; } },
  { id: 'zeroday', title: 'Zero-day no protocolo industrial',
    text: 'Um exploit inédito fica à venda. A frequência de tentativas que chegam ao processo triplica.',
    apply: s => { s.P0 = Math.min(1, s.P0 * 3); return 'P(A) inicial ×3'; } },
  { id: 'blind', title: 'HMI cegada: alarmes suprimidos',
    text: 'O atacante reproduz telas normais enquanto age. Barreiras humanas não enxergam nada.',
    apply: s => { const hit = s.barriers.filter(b => b.type === 'humana'); hit.forEach(b => b.eff = 0); return hit.length ? 'Zeradas: ' + hit.map(b => b.name).join('; ') : 'O grupo não depende de vigilância humana — bom sinal.'; } },
  { id: 'hybrid', title: 'Ataque híbrido coordenado',
    text: 'Ciberataque combinado com sabotagem física e desinformação. Equipes de resposta chegam tarde.',
    apply: s => { s.barriers.filter(b => b.side === 'mit').forEach(b => b.eff *= 0.5); s.C0 = Math.min(1, s.C0 * 1.5); return 'Barreiras mitigadoras ×0,5 e P(consequência | evento) ×1,5'; } },
  { id: 'ai', title: 'IA ofensiva automatiza a exploração',
    text: 'O adversário aprende duas vezes mais rápido. Defesas lógicas envelhecem em meses, não anos.',
    apply: s => { s.g *= 2; s.d = Math.min(0.9, s.d * 2); return 'Crescimento do adversário ×2 e erosão das barreiras ×2'; } },
  { id: 'shared', title: 'Ponto cego lógico',
    text: 'Descobre-se que todas as barreiras lógicas passam pela mesma rede de gestão. Um único ponto derruba todas.',
    apply: s => { s.barriers.filter(b => b.type === 'logica').forEach(b => b.tag = 'rede-compartilhada'); return 'Barreiras lógicas agora compartilham infraestrutura'; } }
];

function stress(s, cardId) {
  const c = RED_CARDS.find(x => x.id === cardId);
  const s2 = JSON.parse(JSON.stringify(s));
  const note = c.apply(s2);
  return { s2, note };
}

if (typeof module !== 'undefined') module.exports = { DEFAULTS, defaultSim, evaluate, stress, RED_CARDS, MAIS_W, consequence };
