# Minha conta: entrar com o Google e a planilha no Drive

O Caderninho é **grátis**. A conta é a do Google da própria pessoa: com ela, o app guarda tudo numa **planilha no
Google Drive dela** e traz de volta o que ela mudar na planilha. Sem entrar, o app funciona igual, só no celular.

## O que a pessoa vê

- Bonequinho no alto → **Minha conta** → **Entrar com o Google** (janela do Google, escolhe a conta, permite o Drive).
- Primeira vez com essa conta: o app cria no Drive a pasta **Caderninho de Fiado** com
  - a planilha **Caderninho de Fiado** (as 10 abas de `app/planilha-modelo.xlsx`, virada Planilha Google), e
  - o arquivo **Caderninho - dados do app (não apague).json** (tudo do app, inclusive as fotos, que não cabem na planilha).
- Já tem planilha (outro celular, celular novo, perdeu o celular): o app procura a planilha do Caderninho **mais
  recente** no Drive e traz tudo para o celular. Se o arquivo de dados tiver sumido, traz da própria planilha.
- Daí em diante: o que for anotado no app vai para a planilha sozinho (2,5 s depois); o que a pessoa mudar na planilha
  (valor corrigido, linha nova, linha apagada) aparece no app quando ele estiver aberto (confere a cada 30 s, ao
  voltar para o app e quando a internet volta). "Guardar agora" faz na hora.
- A entrada no Google dura cerca de 1 hora. Ao tocar em salvar algo, o app renova sozinho; se não der, aparece no
  Resumo "Para continuar guardando na sua planilha do Google, entre de novo". Nada se perde enquanto isso.
- **Sair da conta do Google** não apaga nada: nem do celular, nem do Drive.

## Como funciona por dentro (`app/index.html`, bloco "minha conta: entrar com o Google")

- Login: Google Identity Services, fluxo de token (sem servidor). Escopo **só** `drive.file`: o app só enxerga os
  arquivos que ele mesmo criou. Token em `localStorage['caderninho-google-token']`, quem entrou em
  `localStorage['caderninho-google']`. Sem janela (iPhone com o app instalado, janela bloqueada): "Entrar pelo
  navegador" vai para a página do Google e volta com o token no `#` do endereço (`voltouDoGoogle()`).
- Drive só com `fetch`. A planilha é achada por `appProperties` (`caderninho=planilha`, e `dados=<id do JSON>`).
- Cada celular guarda em `caderninho-google-sync` (IndexedDB): qual planilha, a versão dela na última conversa e a
  "impressão" de cada registro naquela hora (`base`).
- Um ciclo (`sync.ciclo()`):
  1. Se a versão da planilha não mudou e nada mudou no celular, para.
  2. Baixa a planilha (como `.xlsx`) e o JSON. `registrosDaPlanilha()` lê cada linha com o código escondido
     (Vendas K `id:item`, Recebi G, Acertos G, Clientes K, Produtos Q); linha sem código foi escrita na planilha.
  3. `aplicarDaPlanilha()` compara a planilha com a `base` guardada no JSON (a planilha como estava quando o app
     escreveu nela) e passa para os dados só o que a pessoa mudou, coluna por coluna. Linha apagada apaga venda,
     pagamento, acerto ou produto/cliente sem nada anotado (com vendas, a linha volta).
  4. `juntar()` junta com o que está no celular: mudou só aqui, vale o daqui; só lá, vale o de lá; dos dois lados,
     vale o daqui.
  5. Se ficou diferente, escreve: `montarPlanilha({google:true})` e troca o conteúdo da mesma Planilha Google (mesmo
     link), baixa de novo para guardar a nova `base` e grava o JSON.
- Planilha apagada do Drive: o app cria outra com tudo o que está no celular.

## Ligar (uma vez só)

Por enquanto o app usa o **mesmo projeto do Google Cloud do Selah** (`GOOGLE_CLIENT_ID` em `app/index.html`; o ID
não é segredo). No [Google Cloud Console](https://console.cloud.google.com/), no projeto do Selah:

1. **APIs e serviços → Credenciais →** o "ID do cliente OAuth" (tipo Aplicativo da Web) do Selah:
   - **Origens JavaScript autorizadas:** `https://danielfps.github.io` (já deve estar lá por causa do Selah).
     Para testar no computador, acrescente `http://localhost:8000`.
   - **URIs de redirecionamento autorizados:** acrescente `https://danielfps.github.io/caderninho-de-fiado/`
     (com a barra no fim; é usado por "Entrar pelo navegador").
2. **Google Drive API** ativada (já está, por causa do Selah).
3. **Tela de consentimento OAuth / Público-alvo:**
   - Em **Teste**, só entra quem estiver em **Usuários de teste** (até 100 e-mails).
   - Para qualquer pessoa entrar, clique em **Publicar app**. Como o app só pede `drive.file` (escopo não sensível),
     não precisa da verificação demorada do Google.
4. Enquanto for o projeto do Selah, a janela do Google mostra o nome do Selah. Para aparecer "Caderninho":
   crie um projeto só do Caderninho, faça os passos 1 a 3 nele (nome do app, logo e e-mail de suporte na tela de
   consentimento) e troque `GOOGLE_CLIENT_ID` em `app/index.html`. Planilhas já criadas continuam funcionando
   para o projeto antigo; com o projeto novo, o app (por causa do `drive.file`) não enxerga as planilhas criadas
   pelo projeto antigo, então faça essa troca **antes** de abrir para clientes.

Problemas comuns: *"Acesso bloqueado: o app não concluiu a verificação"* → e-mail fora da lista de usuários de teste
(ou publique o app). *"redirect_uri_mismatch" / "origin_mismatch"* → confira os endereços do passo 1 (origem sem
barra no fim; redirecionamento com barra). Aberto dentro do Instagram/Facebook/TikTok, o Google não deixa entrar:
o app explica como abrir no Chrome ou no Safari.

## Conferir no primeiro teste de verdade

O teste automático (`testes/google.e2e.mjs`) usa um Google de mentira. No primeiro uso de verdade, confira:

- a planilha aparece no Drive dentro da pasta "Caderninho de Fiado", com as fórmulas calculando;
- uma venda anotada no app aparece na planilha (o mesmo link continua valendo depois de cada atualização);
- mudar a quantidade de uma venda na planilha muda o saldo no app em até 1 minuto;
- outro celular (ou janela anônima) que entra com o mesmo Google traz tudo.
