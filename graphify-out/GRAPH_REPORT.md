# Graph Report - caderninho-dos-doces  (2026-12-02)

## Corpus Check
- 17 files · ~34,594 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 1, .webmanifest 1)

## Summary
- 310 nodes · 602 edges · 17 communities (15 shown, 2 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 46 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- index.html
- google.e2e.mjs
- render
- planilha.test.cjs
- pages.yml
- ciclo
- aplicarDaPlanilha
- planilha_xlsx.py
- montarPlanilha
- Histórico do projeto
- planilha-modelo_65cae2ee.md
- Parte B: vários celulares (sincronização)
- Caderninho — controle de fiado
- Termos de Uso e Política de Privacidade do Caderninho de Fiado
- package.json
- sw.js
- graphify.sh

## God Nodes (most connected - your core abstractions)
1. `abrir()` - 20 edges
2. `render()` - 18 edges
3. `montarPlanilha()` - 16 edges
4. `hoje()` - 15 edges
5. `ciclo()` - 15 edges
6. `trazerPlanilha()` - 15 edges
7. `saldo()` - 13 edges
8. `toast()` - 12 edges
9. `Histórico do projeto` - 12 edges
10. `prepararDono()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `App (Claude)` --references--> `salvar()`  [INFERRED]
  docs/plano-2026-11-02.md → app/index.html
- `Servidor (Esquadro): `supabase/migrations/202611020001_sincronizar.sql`` --references--> `desde()`  [INFERRED]
  docs/plano-2026-11-02.md → app/index.html
- `Parte C: planos` --references--> `criar()`  [INFERRED]
  docs/plano-2026-11-02.md → app/index.html
- `Como é feito` --references--> `parseMoney()`  [INFERRED]
  CLAUDE.md → app/index.html
- `Dados (não quebrar!)` --references--> `completar()`  [INFERRED]
  CLAUDE.md → app/index.html

## Import Cycles
- None detected.

## Communities (17 total, 2 thin omitted)

### Community 0 - "index.html"
Cohesion: 0.08
Nodes (51): abrir(), abrirConta(), abrirReceita(), agora(), aplicarPlanilha(), atualizarSyncNaTela(), blocoInstalar(), calcProd() (+43 more)

### Community 1 - "google.e2e.mjs"
Cohesion: 0.07
Nodes (22): agora(), aqui, celular(), chamadas, { chromium, devices }, drives, errosPagina, { expect } (+14 more)

### Community 2 - "render"
Cohesion: 0.12
Nodes (29): acaoConta(), atualizarPerfil(), completar(), depoisDeEntrar(), desde(), entrarPeloNavegador(), fechar(), iniciais() (+21 more)

### Community 3 - "planilha.test.cjs"
Cohesion: 0.11
Nodes (17): {chromium,devices}, clientesApp(), COLUNA, comparar(), {execFileSync}, fs, horaApp(), irMes() (+9 more)

### Community 4 - "pages.yml"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, name, url, jobs, publicar, name (+15 more)

### Community 5 - "ciclo"
Cohesion: 0.16
Nodes (20): abrirIDB(), acharPlanilha(), baixarXlsx(), carregar(), carregarGis(), carregarMeta(), ciclo(), criar() (+12 more)

### Community 6 - "aplicarDaPlanilha"
Cohesion: 0.12
Nodes (19): aplicarDaPlanilha(), canon(), guardarToken(), impressao(), juntar(), porRegistro(), registrosDe(), voltouDoGoogle() (+11 more)

### Community 7 - "planilha_xlsx.py"
Cohesion: 0.19
Nodes (8): editar(), ler(), valor(), editar(), linha(), recalcular(), valores(), vazia()

### Community 8 - "montarPlanilha"
Cohesion: 0.24
Nodes (16): abasDoZip(), aplicarImportacao(), baixarBlob(), baixarPlanilha(), crc32(), dataDe(), fazerZip(), folha() (+8 more)

### Community 9 - "Histórico do projeto"
Cohesion: 0.15
Nodes (12): Busca e correções (30/10/2026), Como começou (conversa no Claude), Conta obrigatória, 3 dias grátis e assinatura (31/10/2026), Conta que não cai, vários celulares e planos novos (02/11/2026), Falta fazer, Graphify e teste da planilha (31/10/2026), Grátis, com a conta do Google e a planilha no Drive (02/12/2026), Histórico do projeto (+4 more)

### Community 10 - "planilha-modelo_65cae2ee.md"
Cohesion: 0.18
Nodes (10): Sheet: Acertos, Sheet: Clientes, Sheet: Início, Sheet: Materiais, Sheet: Meu Mês, Sheet: Produtos, Sheet: Recebi, Sheet: Receitas (+2 more)

### Community 11 - "Parte B: vários celulares (sincronização)"
Cohesion: 0.20
Nodes (9): App (Claude), Decisão: por que a ponte é o servidor da conta, e não a planilha do Google, Parte A: conta que não cai (app), Parte B: vários celulares (sincronização), Parte C: planos, Plano da noite de 02/11/2026: conta que não cai, vários celulares e planos novos, Registros, Servidor (Esquadro): `supabase/migrations/202611020001_sincronizar.sql` (+1 more)

### Community 12 - "Caderninho — controle de fiado"
Cohesion: 0.25
Nodes (7): Arquivos, Caderninho — controle de fiado, Instalar no celular, Já usava a versão de teste (no Claude)?, Ligar a publicação (uma vez só), O que ele faz, Testar no computador

### Community 13 - "Termos de Uso e Política de Privacidade do Caderninho de Fiado"
Cohesion: 0.29
Nodes (6): 1. O que é o aplicativo, 2. Dados guardados e onde ficam, 3. Pagamento e segurança, 4. Valores e período de teste, 5. Cancelamento, Termos de Uso e Política de Privacidade do Caderninho de Fiado

### Community 14 - "package.json"
Cohesion: 0.33
Nodes (5): name, private, scripts, google, type

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Dados (não quebrar!)` connect `index.html` to `render`, `aplicarDaPlanilha`?**
  _High betweenness centrality (0.211) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `montarPlanilha()` (e.g. with `Minha conta: Google e a planilha no Drive (02/12/2026)` and `Planilha .xlsx (`app/planilha-modelo.xlsx`)`) actually correct?**
  _`montarPlanilha()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `index.html` be split into smaller, more focused modules?**
  _Cohesion score 0.07857142857142857 - nodes in this community are weakly interconnected._
- **Why does `venda()` connect `index.html` to `google.e2e.mjs`?**
  _High betweenness centrality (0.206) - this node is a cross-community bridge._
- **Should `google.e2e.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.06543385490753911 - nodes in this community are weakly interconnected._
- **Why does `desde()` connect `render` to `index.html`, `Parte B: vários celulares (sincronização)`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Should `render` be split into smaller, more focused modules?**
  _Cohesion score 0.11822660098522167 - nodes in this community are weakly interconnected._