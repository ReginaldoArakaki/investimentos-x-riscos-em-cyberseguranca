# Investimento × Risco em Cibersegurança — Portal PBL Turma T35

Portal interativo da aula de 03/12/2026 (Semana 08) da optativa de Cibersegurança — Avaliação de Riscos e Crises, Prof. Reginaldo Arakaki (USP).

Os 5 grupos PBL exercitam, sobre casos reais de ataques com impacto físico:

1. **Ameaça** — Industroyer (G1 Energia), TRITON (G2 Petroquímica), Düsseldorf (G3 Saúde), Oldsmar (G4 Água), ataques adversariais e CAN (G5 Transporte autônomo).
2. **Bow-Tie quantificado** — barreiras preventivas e mitigadoras editáveis, com etiqueta de infraestrutura: barreiras que compartilham infraestrutura caem juntas.
3. **Três lentes financeiras** — TI clássica, negócio principal (HBR) e CPS com VSL/MAIS; VPL, ROI, BCR, payback, P(A) de equilíbrio e sensibilidade P(A) × VSL.
4. **Adversário e malha fechada** — adversário que aprende (crescimento *g*), erosão das barreiras não físicas (*d*), ciclo PDCA de renovação, apetite a risco como setpoint e cartas Red Team.
5. **PDCA e veredito** — registro PDCA, checklist ATAM, parecer executivo e relatório.

Inclui roteiro de 100 minutos com cronômetro, painel comparativo da turma, lista de publicações e referências bibliográficas dos anexos.

## Publicação (GitHub Pages)

Settings → Pages → *Deploy from a branch* → `main` / `/ (root)`. A página é um único `index.html` sem dependências de servidor; os registros dos grupos ficam no `localStorage` do navegador e são consolidados no “Painel da turma” por copiar/colar.

## Estrutura

```
index.html            página publicada (gerada)
src/template.html     HTML e CSS
src/model.js          modelo econômico-cinético e cartas Red Team (testável em Node)
src/ui.js             interface
src/data/*.json       conteúdo dos setores, publicações e referências
src/build.py          gera o index.html
```

Para alterar: edite os arquivos em `src/` e rode `python3 src/build.py`.

Os parâmetros dos cenários são hipóteses didáticas para exercício, não estimativas de incidentes reais.
