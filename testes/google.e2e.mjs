/* Teste de ponta a ponta de "Minha conta" com o Google: entrar, criar a planilha no Drive, mexer na planilha
   (linha corrigida, linha nova, linha apagada) e ver a mudança no app, e um celular novo que acha a planilha e traz tudo.
   O app fala com um Google de mentira (a janela de entrada e o Drive, interceptados aqui com context.route).
   A "pessoa mexendo na planilha" é o openpyxl (testes/google_planilha.py).
   Rodar: node testes/google.e2e.mjs  (precisa de Playwright e openpyxl; tem que dar 0 falha) */
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const { expect } = require('playwright/test');
expect.configure({ timeout: 15000 });

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raizApp = path.resolve(aqui, '..', 'app');
const PRINTS = path.join(aqui, 'prints');
mkdirSync(PRINTS, { recursive: true });
const print = (p, nome) => p.screenshot({ path: path.join(PRINTS, `google-${nome}.png`) });
const TMP = mkdtempSync(path.join(os.tmpdir(), 'teste-google-'));
const py = (...a) => JSON.parse(execFileSync('python3', [path.join(aqui, 'google_planilha.py'), ...a], { encoding: 'utf8' }));
let falhas = 0;
const errosPagina = [];

/* ---------- o app, servido daqui ---------- */
const servidor = createServer((req, res) => {
  const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const arquivo = path.resolve(raizApp, '.' + (caminho === '/' ? '/index.html' : caminho));
  if (!arquivo.startsWith(raizApp) || !existsSync(arquivo) || !statSync(arquivo).isFile()) { res.writeHead(404).end(); return; }
  const tipo = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.xlsx': 'application/octet-stream', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' }[path.extname(arquivo)] ?? 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': 'no-store' });
  createReadStream(arquivo).pipe(res);
});
await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${servidor.address().port}/`;

/* ---------- o Google de mentira ---------- */
const GSHEET = 'application/vnd.google-apps.spreadsheet';
const drives = {}; // conta → Map(id → arquivo)
const pessoas = { ana: { displayName: 'Ana Vendedora', emailAddress: 'ana@exemplo.com', permissionId: 'perm-ana' } };
let seq = 0, relogio = Date.parse('2026-12-01T10:00:00Z');
const agora = () => new Date(relogio += 1000).toISOString();
const chamadas = [];
const GIS = `window.google={accounts:{oauth2:{
  initTokenClient(c){return{requestAccessToken(){setTimeout(()=>c.callback({access_token:'tok-'+(window.__contaTeste||'ana'),expires_in:3600,scope:'${'https://www.googleapis.com/auth/drive.file'}'}),30)}}},
  hasGrantedAllScopes:()=>true}}};`;
function multipart(buf, tipo) {
  const fim = Buffer.from('--' + /boundary=(?:"([^"]+)"|([^;]+))/.exec(tipo).slice(1).find(Boolean));
  const partes = [];
  let i = buf.indexOf(fim);
  while (i >= 0) {
    const j = buf.indexOf(fim, i + fim.length);
    if (j < 0) break;
    const parte = buf.subarray(i + fim.length + 2, j - 2), sep = parte.indexOf('\r\n\r\n');
    partes.push(parte.subarray(sep + 4));
    i = j;
  }
  return { meta: JSON.parse(partes[0].toString('utf8')), dado: partes[1] };
}
const publico = (f) => ({ id: f.id, name: f.name, mimeType: f.mimeType, parents: f.parents, appProperties: f.appProperties, trashed: f.trashed, version: String(f.version), modifiedTime: f.modifiedTime });
async function google(route) {
  const req = route.request(), u = new URL(req.url()), metodo = req.method();
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  const json = (o, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: cors, body: JSON.stringify(o) });
  if (u.hostname === 'accounts.google.com') return route.fulfill({ status: 200, contentType: 'text/javascript', body: GIS });
  if (metodo === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
  const auth = req.headers()['authorization'] || '';
  if (!auth.startsWith('Bearer tok-')) return json({ error: { code: 401 } }, 401);
  const conta = auth.slice('Bearer tok-'.length), D = (drives[conta] ??= new Map());
  chamadas.push(`${metodo} ${u.pathname}`);
  const p = u.pathname;
  if (p === '/drive/v3/about') return json({ user: pessoas[conta] });
  if (p === '/drive/v3/files' && metodo === 'GET') {
    const q = u.searchParams.get('q') || '';
    const lista = [...D.values()].filter((f) => !f.trashed && (!q.includes("value='planilha'") || f.appProperties?.caderninho === 'planilha'))
      .sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime));
    return json({ files: lista.map(publico) });
  }
  const novo = (meta, dado) => {
    const f = { id: 'arq' + (++seq), name: meta.name, mimeType: meta.mimeType, parents: meta.parents || [], appProperties: meta.appProperties || {}, trashed: false, version: 1, modifiedTime: agora(), conteudo: dado || Buffer.alloc(0) };
    D.set(f.id, f); return f;
  };
  if (p === '/drive/v3/files' && metodo === 'POST') return json(publico(novo(JSON.parse(req.postData()))));
  if (p === '/upload/drive/v3/files' && metodo === 'POST') {
    const { meta, dado } = multipart(req.postDataBuffer(), req.headers()['content-type']);
    return json(publico(novo(meta, dado)));
  }
  const m = /^\/(upload\/)?drive\/v3\/files\/([^/]+)(\/export)?$/.exec(p);
  const f = m && D.get(m[2]);
  if (!f) return json({ error: { code: 404 } }, 404);
  if (m[1] && metodo === 'PATCH') { f.conteudo = req.postDataBuffer(); f.version++; f.modifiedTime = agora(); return json(publico(f)); }
  if (metodo === 'PATCH') {
    const b = JSON.parse(req.postData());
    if (b.appProperties) f.appProperties = { ...f.appProperties, ...b.appProperties };
    if ('trashed' in b) f.trashed = b.trashed;
    f.version++; return json(publico(f));
  }
  if (m[3] || u.searchParams.get('alt') === 'media') return route.fulfill({ status: 200, headers: cors, body: f.conteudo });
  return json(publico(f));
}
const planilhaDe = (conta) => [...drives[conta].values()].filter((f) => f.mimeType === GSHEET && !f.trashed);
/* a pessoa abre a planilha no Google e mexe */
function mexerNaPlanilha(conta, mudancas) {
  const f = planilhaDe(conta)[0], ent = path.join(TMP, 'ent.xlsx'), sai = path.join(TMP, 'sai.xlsx');
  writeFileSync(ent, f.conteudo);
  py('editar', ent, sai, JSON.stringify(mudancas));
  f.conteudo = readFileSync(sai); f.version++; f.modifiedTime = agora();
}
function lerPlanilha(conta) {
  const ent = path.join(TMP, 'ler.xlsx');
  writeFileSync(ent, planilhaDe(conta)[0].conteudo);
  return py('ler', ent);
}

/* ---------- celulares ---------- */
const navegador = await chromium.launch({ headless: true });
async function celular(nome, conta = 'ana') {
  const contexto = await navegador.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
  await contexto.addInitScript((c) => { window.__contaTeste = c; }, conta);
  await contexto.route(/^https:\/\/(accounts\.google\.com|www\.googleapis\.com)\//, google);
  const pagina = await contexto.newPage();
  pagina.on('pageerror', (e) => errosPagina.push(`${nome}: ${e.message}`));
  await pagina.goto(base, { waitUntil: 'domcontentloaded' });
  return { contexto, pagina };
}
const dados = (p) => p.evaluate(() => new Promise((res) => { const r = indexedDB.open('caderninho', 1); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get('caderninho-v1'); q.onsuccess = () => res(q.result); }; }));
async function passo(nome, acao) {
  try { await acao(); console.log(`OK      ${nome}`); }
  catch (erro) { falhas++; console.error(`FALHOU  ${nome}\n        ${erro?.stack ?? erro}`); }
}
async function novoCliente(p, nome) {
  await p.locator('.tabs .tab[data-v="clientes"]').click();
  await p.locator('#app [data-act="novoCli"]').click();
  await p.locator('#fNome').fill(nome);
  await p.locator('#sheet [data-act="salvarCli"]').click();
  await expect(p.locator('#app h1')).toContainText(nome);
}
async function novoProduto(p, nome, preco) {
  await p.locator('.tabs .tab[data-v="produtos"]').click();
  await p.locator('#app [data-act="novoProduto"]').click();
  await p.locator('#pNome').fill(nome);
  await p.locator('#pPreco').fill(preco);
  await p.locator('#sheet [data-act="salvarProd"]').click();
  await expect(p.locator('#app')).toContainText(nome);
}
async function venda(p, cliente, produtos) {
  await p.locator('.tabs .tab[data-v="vender"]').click();
  await p.locator('#app [data-act="escolherCli"]', { hasText: cliente }).first().click();
  for (const [nome, qtd] of Object.entries(produtos)) for (let i = 0; i < qtd; i++) await p.locator('#app .pick', { hasText: nome }).locator('[data-act="mais"]').last().click();
  await p.locator('#app [data-act="salvarVenda"]').click();
  await expect(p.locator('#app h1')).toContainText(cliente);
}
async function pagamento(p, cliente, valor) {
  await p.locator('.tabs .tab[data-v="clientes"]').click();
  await p.locator('#app [data-act="abrirCli"]', { hasText: cliente }).first().click();
  await p.locator('#app [data-act="pagar"]').click();
  await p.locator('#vPag').fill(valor);
  await p.locator('#sheet [data-act="salvarPag"]').click();
}
async function guardarAgora(p) {
  await p.locator('#btnConta').click();
  const botao = p.locator('#sheet [data-act="contaGuardar"]');
  await botao.click();
  await expect(botao).toHaveText('Guardar agora'); // volta ao normal quando terminou de conversar com o Drive
  await expect(p.locator('#syncInfo .pill')).toHaveText('Guardado');
  await p.locator('#sheet [data-act="fechar"]').last().click();
}
const saldoDe = (S, nome) => { const c = S.clientes.find((x) => x.nome === nome); let v = 0; for (const l of S.lanc) if (l.clienteId === c.id) v += l.tipo === 'venda' ? l.valor : l.tipo === 'ajuste' ? l.valor : -l.valor; return Math.round(v * 100) / 100; };

/* ---------- o roteiro ---------- */
const A = await celular('A');
await passo('sem entrar, o app funciona igual e não tem mais assinatura nem portão', async () => {
  await expect(A.pagina.locator('#app h1')).toHaveText('Boas-vindas!');
  await expect(A.pagina.locator('#app')).toContainText('Entrar com o Google');
  await novoProduto(A.pagina, 'Coxinha', '6,00');
  await novoProduto(A.pagina, 'Suco', '4,50');
  await novoCliente(A.pagina, 'Joana Silva');
  await novoCliente(A.pagina, 'Pedro Costa');
  await venda(A.pagina, 'Joana Silva', { Coxinha: 2, Suco: 1 });
  await venda(A.pagina, 'Pedro Costa', { Coxinha: 1 });
  await pagamento(A.pagina, 'Joana Silva', '10,00');
  expect(chamadas.length).toBe(0);
});
await passo('entrar com o Google cria a pasta, os dados e a planilha no Drive', async () => {
  await A.pagina.locator('#btnConta').click();
  await print(A.pagina, '1-entrar');
  await A.pagina.locator('#sheet [data-act="contaEntrar"]').click();
  await expect(A.pagina.locator('#toast')).toContainText('Criei a planilha');
  await print(A.pagina, '2-minha-conta');
  await expect(A.pagina.locator('#syncInfo .pill')).toHaveText('Guardado');
  await expect(A.pagina.locator('#sheet a', { hasText: 'Abrir a planilha' })).toHaveAttribute('href', /docs\.google\.com\/spreadsheets\/d\/arq\d+\/edit/);
  await expect(A.pagina.locator('#btnConta .ini')).toHaveText('AV');
  const arqs = [...drives.ana.values()];
  expect(arqs.map((f) => f.mimeType).sort()).toEqual(['application/json', 'application/vnd.google-apps.folder', GSHEET].sort());
  const pl = lerPlanilha('ana');
  expect(pl.Clientes.map((c) => c.B)).toEqual(['Joana Silva', 'Pedro Costa']);
  expect(pl.Clientes.every((c) => c.K)).toBe(true);
  expect(pl.Produtos.map((c) => c.B).sort()).toEqual(['Coxinha', 'Suco']);
  expect(pl.Vendas.length).toBe(3);
  expect(pl.Recebi.map((r) => r.D)).toEqual([10]);
  expect(pl.ocultas.Clientes).toContain('K');
  expect(pl.C37).toContain('se atualiza sozinha');
  const dadosJson = JSON.parse([...drives.ana.values()].find((f) => f.mimeType === 'application/json').conteudo.toString());
  expect(dadosJson.dados.lanc.length).toBe(3); // 2 vendas e 1 pagamento
  await A.pagina.locator('#sheet [data-act="fechar"]').last().click();
});
await passo('venda nova no app vai sozinha para a planilha', async () => {
  await venda(A.pagina, 'Pedro Costa', { Suco: 2 });
  await expect.poll(() => lerPlanilha('ana').Vendas.length, { timeout: 10000 }).toBe(4);
});
await passo('o que a pessoa muda na planilha aparece no app', async () => {
  const pl = lerPlanilha('ana');
  const coxinhaJoana = pl.Vendas.find((v) => v.C === 'Joana Silva' && v.D === 'Coxinha');
  const sucoPedro = pl.Vendas.find((v) => v.C === 'Pedro Costa' && v.D === 'Suco');
  const pedro = pl.Clientes.find((c) => c.B === 'Pedro Costa');
  const ultima = Math.max(...pl.Vendas.map((v) => v.linha));
  mexerNaPlanilha('ana', [
    ['por', 'Vendas', `E${coxinhaJoana.linha}`, 3],                       // eram 2 coxinhas, foram 3
    ['por', 'Clientes', `B${pedro.linha}`, 'Pedro Henrique Costa'],       // nome corrigido
    ['por', 'Clientes', `C${pedro.linha}`, '(11) 99999-0000'],
    ['limpar', 'Recebi', pl.Recebi[0].linha],                              // pagamento apagado
    ['limpar', 'Vendas', sucoPedro.linha],                                 // venda apagada
    ['por', 'Vendas', `B${ultima + 1}`, 'data:2026-11-20'],                // venda nova escrita na planilha, cliente novo
    ['por', 'Vendas', `C${ultima + 1}`, 'Zeca'],
    ['por', 'Vendas', `D${ultima + 1}`, 'Suco'],
    ['por', 'Vendas', `E${ultima + 1}`, 2],
    ['por', 'Recebi', 'B6', 'data:2026-11-21'],                            // pagamento novo escrito na planilha
    ['por', 'Recebi', 'C6', 'Zeca'],
    ['por', 'Recebi', 'D6', 5],
    ['por', 'Recebi', 'E6', 'Pix'],
  ]);
  await guardarAgora(A.pagina);
  const S = await dados(A.pagina);
  expect(S.clientes.map((c) => c.nome).sort()).toEqual(['Joana Silva', 'Pedro Henrique Costa', 'Zeca']);
  expect(S.clientes.find((c) => c.nome === 'Pedro Henrique Costa').tel).toBe('(11) 99999-0000');
  expect(saldoDe(S, 'Joana Silva')).toBe(22.5);       // 3×6 + 4,50, sem o pagamento de 10
  expect(saldoDe(S, 'Pedro Henrique Costa')).toBe(6); // a venda de 2 sucos saiu
  expect(saldoDe(S, 'Zeca')).toBe(4);                 // 2 sucos (9,00) − 5,00
  const pl2 = lerPlanilha('ana');
  expect(pl2.Vendas.every((v) => v.K)).toBe(true);    // a linha nova ganhou código
  expect(pl2.Recebi.every((r) => r.G)).toBe(true);
  expect(pl2.Clientes.map((c) => c.B)).toContain('Zeca');
  await A.pagina.locator('.tabs .tab[data-v="resumo"]').click();
  await expect(A.pagina.locator('#app .hero .big')).toHaveText(/32,50/);
});
await passo('linha apagada inteira (as de baixo sobem) também sai do app', async () => {
  const pl = lerPlanilha('ana');
  const zeca = pl.Vendas.find((v) => v.C === 'Zeca');
  mexerNaPlanilha('ana', [['apagar', 'Vendas', zeca.linha]]);
  await guardarAgora(A.pagina);
  const S = await dados(A.pagina);
  expect(saldoDe(S, 'Zeca')).toBe(-5);
  expect(S.lanc.filter((l) => l.tipo === 'venda').length).toBe(2);
});

const B = await celular('B');
await passo('outro celular, vazio: entra com o mesmo Google e o app traz tudo da planilha', async () => {
  await expect(B.pagina.locator('#app')).toContainText('Já usa o Caderninho em outro celular?');
  await print(B.pagina, '3-celular-novo');
  await B.pagina.locator('#app [data-act="conta"]').click();
  await B.pagina.locator('#sheet [data-act="contaEntrar"]').click();
  await expect(B.pagina.locator('#toast')).toContainText('Achei sua planilha');
  const SA = await dados(A.pagina), SB = await dados(B.pagina);
  for (const k of ['produtos', 'clientes', 'lanc']) expect(SB[k]).toEqual(SA[k]);
  expect(SB.planilha.contas.length).toBe(SA.planilha.contas.length); // sem duplicar as contas do mês
  expect(planilhaDe('ana').length).toBe(1);
});
await passo('o que um celular anota chega no outro', async () => {
  await B.pagina.locator('#sheet [data-act="fechar"]').last().click();
  await venda(B.pagina, 'Joana Silva', { Suco: 1 });
  await expect.poll(() => lerPlanilha('ana').Vendas.length, { timeout: 10000 }).toBe(4);
  await guardarAgora(A.pagina);
  expect(saldoDe(await dados(A.pagina), 'Joana Silva')).toBe(27);
});
await passo('planilha apagada do Drive: o celular cria outra com tudo', async () => {
  const velha = planilhaDe('ana')[0]; velha.trashed = true;
  await guardarAgora(A.pagina);
  const nova = planilhaDe('ana')[0];
  expect(nova.id).not.toBe(velha.id);
  expect(lerPlanilha('ana').Vendas.length).toBe(4);
});
await passo('celular novo quando só sobrou a planilha (o arquivo de dados sumiu): o app traz tudo da planilha', async () => {
  await guardarAgora(B.pagina);
  for (const f of drives.ana.values()) if (f.mimeType === 'application/json') f.trashed = true, drives.ana.delete(f.id);
  const C = await celular('C');
  await C.pagina.locator('#app [data-act="conta"]').click();
  await C.pagina.locator('#sheet [data-act="contaEntrar"]').click();
  await expect(C.pagina.locator('#toast')).toContainText('Achei sua planilha');
  const SA = await dados(A.pagina), SC = await dados(C.pagina);
  expect(SC.clientes.map((c) => c.nome).sort()).toEqual(SA.clientes.map((c) => c.nome).sort());
  for (const c of SA.clientes) expect(saldoDe(SC, c.nome)).toBe(saldoDe(SA, c.nome));
  expect(SC.lanc.map((l) => l.id).sort()).toEqual(SA.lanc.map((l) => l.id).sort()); // mesmos códigos: nada duplica
  expect([...drives.ana.values()].some((f) => f.mimeType === 'application/json' && !f.trashed)).toBe(true); // o arquivo de dados volta
  await C.contexto.close();
});
await passo('a entrada no Google venceu: aviso no Resumo e nada se perde', async () => {
  await A.pagina.evaluate(() => { const t = JSON.parse(localStorage.getItem('caderninho-google-token')); t.expires_at = 1; localStorage.setItem('caderninho-google-token', JSON.stringify(t)); });
  await A.pagina.reload();
  await expect(A.pagina.locator('#app .banner')).toContainText('entre de novo');
  await print(A.pagina, '4-entrar-de-novo');
  await A.pagina.locator('#app .banner [data-act="contaEntrar"]').click(); // pelo botão do aviso
  await expect(A.pagina.locator('#app .banner')).toHaveCount(0);
  await A.pagina.evaluate(() => { const t = JSON.parse(localStorage.getItem('caderninho-google-token')); t.expires_at = 1; localStorage.setItem('caderninho-google-token', JSON.stringify(t)); });
  await A.pagina.reload();
  await expect(A.pagina.locator('#app .banner')).toContainText('entre de novo');
  await venda(A.pagina, 'Joana Silva', { Coxinha: 1 }); // ou sozinho, no toque de salvar
  await expect.poll(() => lerPlanilha('ana').Vendas.length, { timeout: 10000 }).toBe(5);
  await A.pagina.locator('.tabs .tab[data-v="resumo"]').click();
  await expect(A.pagina.locator('#app .banner')).toHaveCount(0);
});
await passo('sair da conta não apaga nada do celular', async () => {
  await A.pagina.locator('#btnConta').click();
  await A.pagina.locator('#sheet [data-act="contaSair"]').click();
  await expect(A.pagina.locator('#toast')).toContainText('Você saiu');
  expect((await dados(A.pagina)).lanc.length).toBeGreaterThan(0);
  await expect(A.pagina.locator('#btnConta .ini')).toHaveCount(0);
});
await passo('sem erros de JavaScript nas páginas', async () => { expect(errosPagina).toEqual([]); });

await navegador.close();
servidor.close();
console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo');
process.exit(falhas ? 1 : 0);
