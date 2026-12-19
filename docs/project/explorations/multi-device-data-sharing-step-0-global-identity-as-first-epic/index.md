# Exploration Handoff: Multi-device data sharing: step 0 (global identity) as first Epic

## Editorial Synthesis

> Programa completo, transcrito de `notas/handoff-multi-aparelho/programa.md` em 2026-12-18. Zona privada: estes documentos vivem no campo da journey, fora de qualquer repositório, e podem citar nomes reais. Se divergirem do `programa.md`, ele é a fonte. Só `notas/handoff-multi-aparelho/para-o-repo/cv-multi-device-sync.md` pode virar artefato de repo, e `varredura.sh` roda antes de todo commit e PR. As seções genéricas abaixo desta síntese (riscos, perguntas, não-suposições) são texto padrão do gerador; o que vale é o que está aqui.

2026-12-18. Estado de referência: Core `0.45.0-next.1`, commit `e0cf10c6` (= `origin/main`), Nautilus alpha.40 embutindo esse Core, Pi `1.4.0` instalado pelo Nautilus.

Este documento é a zona privada do handoff: contém nomes reais de pessoas, aparelhos e servidores. **Nada daqui vai para nenhum repositório.** A versão genérica, única autorizada a virar artefato de repo, está em `para-o-repo/`. A regra completa de privacidade está na seção 10 e no `README.md` do pacote.

---

### 1. O problema

O Mirror hoje é de uma pessoa, em um aparelho, numa casa única: `~/.mirror-minds/<usuario>/memory.db`, SQLite local, sem conceito de dono no schema, com um único escritor. Isso é uma força (local-first, privacidade por construção, zero infraestrutura) e uma limitação: a vida de uma pessoa não acontece num aparelho só.

Os casos concretos que motivam o programa, em ordem de dor:

- **Pessoa B entre casa e local B.** Ela usa o computador A em casa (máquina diária dela, macOS 12) e terá o computador B (macOS 13) no local B. O valor central: abrir no local B a mesma conversa do Nautilus que ela deixou em casa, com o agente lembrando de tudo, sem bifurcação e sem amnésia. Hoje isso é impossível: a casa vive num disco só.
- **Capturar no telefone.** O Navigator quer depositar fatos, notas e tarefas do telefone Android (Android) na própria casa, de qualquer lugar.
- **Conversar pelo telefone.** Mais tarde, conversar com o Mirror via Telegram, o que exige um ponto sempre ligado rodando o Core.
- **Grupo.** No horizonte, colaboradores compartilhando um subconjunto filtrado (journeys de trabalho), com privacidade por pessoa.

O problema técnico subjacente: **como dados de uma casa SQLite local-first passam a existir em mais de um lugar sem destruir as propriedades que fazem o Mirror ser o que é** (posse local, funcionamento offline, um escritor por banco, inteligência acumulada que não se corrompe).

### 2. O caminho escolhido

**Compartilhar dados, não conexão.** Cada casa continua inteira, local e soberana. O que se compartilha viaja como dado serializado, por arquivos de log append-only, através de um ponto de encontro burro (mailbox). Nenhuma casa abre conexão com o banco de outra; nenhum banco viaja.

Os elementos:

- **Logs append-only por escritor.** Cada aparelho escreve apenas no próprio arquivo (`.mirror-sync/<escritor>.jsonl` como forma de referência). Autoria é dada pelo nome do arquivo. Um arquivo, um escritor, sempre. Tombstones para exclusões. Formato de linha versionado desde a primeira linha.
- **Import idempotente com cursores.** Quem lê os logs dos outros mantém cursor por arquivo e importa de forma idempotente: reimportar não duplica, não reordena, não re-deriva. O contrato já existe no Core em embrião: `mirror conversations append` é um import idempotente de mensagens.
- **Fatos viajam, derivações não.** Memórias extraídas, consolidações, títulos gerados, embeddings: cada derivação acontece só no aparelho de origem (ou no consolidador único da casa). O que viaja é o fato e a derivação pronta, nunca a ordem de re-derivar.
- **Um consolidador por casa.** Exatamente um processo tem o direito de consolidar/derivar sobre a casa. Evita corrida semântica entre aparelhos.
- **Ponto sempre ligado: a servidor-relay como mailbox.** Decisão do Navigator. A VPS (2 vCPU, 1.9 GiB RAM, Ubuntu 24.04, hoje sem nada instalado) começa **sem casa e sem Core**: só guarda e serve arquivos de log, um por aparelho, via SSH/rsync, uma conta de sistema por pessoa. Mais tarde (degrau 3) ela pode ganhar uma casa e um consolidador para o Telegram, sem mudar o formato dos logs.
- **Para a conversa viva do Nautilus, replicar as três superfícies juntas:**
  1. as linhas do Mirror (conversa/mensagens no `memory.db`, via degrau 0 + replicação de conversas);
  2. a sessão do Pi (`pi-sessions/*.jsonl`, o contexto completo do agente: ferramentas, anexos, raciocínio, compactação), replicada como arquivo com delta de append e, quando divergir, união por entradas;
  3. o plano de controle do Nautilus (JSONs pequenos ligando geração, sessão do Pi e conversa do Mirror), como estado replicado com "ativação mais nova vence".
  No uso alternado (o caso da Pessoa B) não há união nenhuma: cada sincronização é só avanço, o arquivo maior substitui o menor. A união é rede de segurança para divergência real, e vira ramo nativo do Pi.

#### Caminhos explorados e descartados, com os porquês

- **Postgres (ou qualquer banco central) por journey ou por casa.** Descartado: troca a soberania local por dependência de conexão; offline quebra; a casa deixa de ser um arquivo que a pessoa possui. Contraria a natureza do produto.
- **Sincronizar o arquivo `memory.db` em si** (Syncthing/iCloud/Dropbox sobre o banco). Proibido: SQLite com um escritor não sobrevive a sincronizadores de arquivo (corrupção, conflito binário, WAL). A regra registrada: pasta sincronizada transporta logs, nunca o banco.
- **iCloud como transporte para a Pessoa B.** Descartado: os dois Macs dela não têm Apple ID configurado, e iCloud esconde o estado de sincronização (conflitos opacos). Além disso, conteúdo íntimo dela em nuvem de terceiros sem cifra própria.
- **Syncthing direto entre os dois Macs dela.** Descartado como caminho principal: exige os dois ligados ao mesmo tempo, raro na rotina casa/local B. Foi o que antecipou a necessidade do ponto sempre ligado. (Syncthing segue candidato para o telefone no degrau 1; estado no Android ainda não verificado.)
- **Atalho de iOS / iCloud para o telefone.** Descartado: o telefone é Android.
- **Geração semeada por recall para "continuar" conversa em outro aparelho** (abrir geração nova no Nautilus semeando o texto da conversa). **Rejeitado pelo Navigator como caminho principal**: cria um fork e amnésia do agente a cada alternância de aparelho, e alternância é o caminho diário da Pessoa B, não exceção. Perde ferramentas, anexos, raciocínio e compactação (o recall do Core devolve só texto). Fica rebaixado a fallback para casos extremos.
- **"Mover" a sessão do Pi reprovisionando no app.** Superado pela constatação de que a sessão do Pi é um arquivo append-only replicável como dado; não é preciso recriar nada, é preciso transportar e, raramente, unir.

### 3. Casos de uso por degrau

| Degrau | Pessoa servida | Valor entregue |
|---|---|---|
| 0 | ninguém ainda (fundação) | identidade global; nada visível muda |
| 1 | o Navigator | telefone deposita fatos/notas/tarefas na casa |
| 2 | Pessoa B | a mesma conversa viva no computador A (casa) e no computador B (local B) |
| 3 | o Navigator | conversar com a casa pelo Telegram via VPS |
| 4 | colaboradores | journeys de trabalho compartilhadas com filtros de privacidade |

O degrau 2 tem a fatia vertical escolhida: **conversas e mensagens primeiro** (são o dado mais fácil: append-only por natureza, id por mensagem), depois memórias, tarefas e identidade. A sequência interna do degrau 2: (1) degrau 0 pronto nos dois aparelhos; (2) transporte via VPS endurecida; (3) linhas do Mirror computador A↔computador B; (4) sessão do Pi e plano de controle (trabalho de app, journey do Nautilus); (5) o resto dos dados.

### 4. Princípios invioláveis

1. **Compartilhar dados, não conexão.** Nenhum componente abre o banco de outra casa.
2. **Fatos viajam, derivações não.** Derivação só na origem; um consolidador por casa.
3. **Um escritor por arquivo de log.** Autoria pelo nome do arquivo. Ninguém jamais escreve no log de outro escritor.
4. **Nada que viaja carrega coordenada física de um aparelho.** Sem caminhos absolutos, sem nome de usuário do SO, sem hostname. O dado leva identidade lógica (pessoa/casa, aparelho, journey, conversa, sessão, entrada); cada aparelho resolve o caminho localmente, contra as próprias raízes, na hora do uso. Validações comparam identidade, não caminho; a contenção (caminho canônico dentro da raiz permitida) continua.
5. **Identidade de aparelho é distinta da identidade de casa e nunca nasce copiada.** A cópia da casa carrega o `home_id`; se a identidade do aparelho morasse dentro da casa, dois aparelhos nasceriam idênticos. Onde ela mora (fora da pasta copiada, ou explicitamente excluída/regenerada na adoção de uma cópia) é decisão de desenho do degrau 0.
6. **Ids locais AUTOINCREMENT jamais viajam.** A ligação por rowid local é a falha mais grave do ensaio de transplante (ligou acesso a memória privada de outra casa, em silêncio).
7. **Migração aditiva, chave desligada.** Expandir antes de contrair; `MIRROR_SYNC` desligada por padrão, ligada por casa; a migração sai numa release instalada em todos os aparelhos da pessoa **antes** do primeiro import.
8. **Cifra na origem para conteúdo que repousa na VPS.** A sessão do Pi viaja inteira (imagens em base64 incluídas); o servidor guardaria o conteúdo todo. Logs cifrados no aparelho de origem, chave só nos aparelhos da pessoa. Custo aceito: a VPS não consolida o que não pode ler (consolidação continua nos aparelhos dela).
9. **Consentimento explícito antes de dados de outra pessoa saírem dos aparelhos dela.** Para a Pessoa B: o que fica no servidor, quem tem acesso (o admin leria logs sem cifra; com cifra, não), o que acontece se ela sair. Conversa antes do primeiro byte.
10. **Duas zonas de escrita (privacidade do repo).** Seção 10.

### 5. Experimentos e ensaios realizados (evidência, não opinião)

Todos em ambiente descartável (`env -i`, `HOME` de `mktemp`), produção conferida intacta antes e depois (casa com 106 backups e `front-door.log` sem linhas do experimento).

#### 5.1 Transplante de uma journey entre duas casas (`notas/transplante/`)

Scripts `popular/exportar/importar/verificar` + `transplante.sh` contra o Core `e0cf10c6`. Exporta uma journey de uma casa descartável e importa noutra, duas vezes (idempotência).

**Funcionou:** o inventário de journey do Core (`ts/src/journey/journeyInventory.ts`, ~20 tabelas) serve como régua de corte; conversas/mensagens inteiras atravessam; FTS reconstrói no destino; reimport é idempotente; `mirror conversations append` já é um contrato de import idempotente.

**Quebrou (e virou requisito):**
1. **Colisão de id de 32 bits.** `newId()` (`ts/src/util/pyGenerators.ts`) gera 8 hex; entre casas, colide. Requisito: identidade global para tudo que viaja.
2. **Id local AUTOINCREMENT atravessou como se fosse global** (`memory_access_log`): no destino, apontou para memória privada de outra casa, em silêncio. O mais grave. Requisito: ids locais nunca viajam; referências viajam por id global.
3. **Memória ligada a conversa de outra journey** foi rejeitada por FK no import. Requisito: `references.unlinked` aplicado na **exportação** (cortar referências que saem do recorte), não deixado para o import quebrar.
4. **Slug ocupado no destino produziu journey misturada.** Requisito: identidade global de journey independente de slug; slug é rótulo local.

Além disso: `runtime_sessions` é estado do aparelho; separa-se e não viaja.

#### 5.2 União de sessões do Pi (`notas/uniao-de-sessoes/`)

`uniao.mjs` (a função de união), `experimento.mjs` (cenários com o `SessionManager` real do Pi 1.4.0 instalado pelo Nautilus), `rpc.mjs` (o binário real do Pi em modo RPC, offline, sem ferramentas). **31 de 31 conferências passaram.**

- **Alternado (o caso da Pessoa B): não há união, só avanço.** O arquivo maior substitui o menor byte a byte. Pi abre no outro aparelho com tudo: foto (base64), chamada e resultado de ferramenta, turnos dos dois aparelhos, conversa linear. Pi e Nautilus concordam no ramo ativo.
- **Divergência (dois escreveram sem sincronizar): nada se perde.** O ponto de bifurcação ganha dois filhos, isto é, dois ramos nativos do Pi, navegáveis; a compactação de um lado não contamina o outro. A união é idempotente e comutativa (mesmo conjunto e mesma folha em qualquer ordem). O Pi real abriu o arquivo unido, devolveu a conversa do ramo certo e continuou escrevendo da folha unida.
- **Regra da folha corrigida pelo experimento:** a folha é do lado cuja última **conversa** (`message`, `compaction`, `branch_summary`, `custom_message`) é mais recente. Entradas de configuração (`session_info`, `thinking_level_change`, `model_change`, rótulos) nunca roubam a folha, porque **o Pi escreve configuração sozinho ao abrir** quando falta (comprovado no teste real: gravou `thinking_level_change` antes de qualquer pedido).
- **Colisão de id:** concatenação ingênua corrompe em silêncio (o ramo de A passa a conter a pergunta de B). A união detecta, renomeia o id do lado Y e reescreve as referências do bloco exclusivo (`parentId`, `targetId`, `firstKeptEntryId`, `fromId`). Depois de unir, **os dois aparelhos adotam o arquivo unido** antes de escrever; senão recolide.
- **Um defeito meu encontrado pela própria conferência:** a primeira versão descartava a entrada colidida do lado X. Corrigido.

#### 5.3 Compatibilidade Core antigo × casa migrada por Core novo (ensaio desta rodada)

Casa criada pelo `0.45.0-next.1`; migração futura aditiva simulada (tabela nova `sync_cursors`, colunas novas, id `099_sync_identity` inserido em `_migrations`); Core antigo real (`0.44.1` global desta máquina) por cima.

**Resultado: recusa em voz alta, sem tocar em nada.** Leitura e escrita retornam exit 2 com mensagem clara ("database schema is newer than this TS core (unknown migrations: ...) ... run: mirror runtime update"). Dados e migração intactos depois. O guarda é por **id de migração desconhecido** (`migrateOnOpen.ts` → `runMigrations`, tabela `_migrations`), portanto simétrico: qualquer Core sem a migração recusa.

**Consequências assumidas:** a migração do degrau 0 precisa estar instalada em todos os aparelhos da pessoa antes do primeiro import; rollback é `MIRROR_SYNC` desligada + restauração de backup nomeado (voltar só o binário deixa a casa recusada, nunca corrompida). Detalhe operacional: o bootstrap do banco só acontece em comando de escrita ("any write command bootstraps a missing database"); `journal` exige `OPENROUTER_API_KEY`, `tasks add` não.

#### 5.4 Leituras dirigidas (código, não suposição)

- **Pi (pacote `@earendil-works/pi-coding-agent` 1.4.0, instalado pelo Nautilus em `~/Library/Application Support/ai.mirrormind.nautilus/pi/pi-1.4.0-d36b5fc72875/`):** sessão é JSONL append-only (`appendFileSync`), árvore por `id`/`parentId`, header `type:"session"` v3 com `cwd` absoluto; ids de entrada com 8 hex (`randomUUID().slice(0,8)`), colisão conferida só dentro do próprio arquivo; reescrita total só em migração de versão de sessão; `branch()` não escreve; folha = última entrada com id do arquivo (mesma regra no Nautilus, `active_pi_session_entries`/`inspect_pi_session_leaf`), logo **a ordem das linhas decide o ramo ativo**; RPC: `get_entries` (cursor `since`), `get_messages`, `set_session_name`; SDK: `appendCompaction`, `appendBranchSummary`, `getBranch`, `getChildren`, `SessionManager.open(file, dir)` com `cwdOverride`. O `cwd` do header só governa descoberta de sessão por pasta (`findMostRecentSession`); abertura por caminho explícito (fluxo do Nautilus, `--session <arquivo>`) ignora, comprovado na união. Sessões de terminal ficam em `~/.pi/agent/sessions/--<cwd-codificado>--/`.
- **Nautilus (checkout `.../mirror-mind/nautilus/nautilus-app`, commit `ac93c222`):** cada Journey tem thread dedicada com gerações append-only; a geração ativa liga `piSessionId` + `piSessionFile` + conversa do Mirror; a transcrição mostrada vem do JSONL do Pi (autoridade), as linhas do Mirror são projeção secundária via outbox (`conversations append`); entradas que a projeção nunca viu ganham alias determinístico `pi-<entry-id>`. **Violações do princípio 4 hoje:** `validate_pi_session_file_at` exige caminho absoluto `.jsonl` dentro das raízes do app e confere `piSessionFile` por igualdade exata; `home_id` é nome de pasta; `FileAttachmentTransport` carrega `absolute_path` (anexo referencia arquivo do aparelho de origem). Docs de referência: `docs/architecture/three-body-conversation-reconciliation.md`, `terminal-aligned-conversation-authority.md`, `pi-local-process-boundary.md`, `settlement-durable-state-model.md`. Pastas de estado: `pi-sessions`, `journey-threads`, `dedicated-journey-conversations`, `conversation-segments`.
- **App instalado:** binário x86_64, `LSMinimumSystemVersion` 10.13 → **o computador B com macOS 13 roda nativamente**; neste Mac roda sob Rosetta.
- **Core:** casa de um dono só, sem dono no schema; journey é predicado sobre ~20 tabelas; `node:sqlite` síncrono; recall (`mm-recall`/`ts/src/frontDoor/render/recall.ts`) devolve texto com `--limit`, por isso não serve de caminho principal para continuidade.

### 6. Modelo de progresso: os degraus

#### Degrau 0 — fundação de identidade (Core; primeiro Épico do CV)

Escopo: (a) identidade global para registros que viajam (formato a decidir no refinamento: id longo, aleatório ou ordenável por tempo; jamais reusar o espaço de 32 bits); (b) identidade global de journey independente de slug; (c) identidade de aparelho fora da casa copiável (ver princípio 5); (d) formato de linha versionado dos logs; (e) contrato de import idempotente com cursores (`sync_cursors`); (f) chave `MIRROR_SYNC` por casa, desligada por padrão. Tudo em migração aditiva, publicada sozinha antes de qualquer código de sincronização.

Critério de saída: duas casas descartáveis trocam logs de conversas com reimport idempotente, sem colisão, sem viajar id local, com `references.unlinked` na exportação e conflito de slug resolvido por identidade global. Ensaio também em cópia de casa real (a do Navigator; a da Pessoa B só com autorização dela).

Gates de entrada: nenhum externo. Gates de saída: release `next` com a migração; aviso ao Mantenedor C (ver seção 8).

#### Degrau 1 — o telefone deposita (valor para o Navigator)

Telefone Android deposita fatos/notas/tarefas como linhas de log no mailbox; a casa importa. Gate de entrada: verificar o estado do Syncthing no Android versus bot do Telegram como canal de depósito. Sem conversa, sem Core no telefone.

#### Degrau 2 — dois computadores (valor para a Pessoa B)

A fatia vertical de conversas nas três superfícies (seção 2). Gates de entrada: degrau 0 instalado nos dois Macs; VPS endurecida (runbook `runbook-vps.md`, executado passo a passo com a palavra do Navigator); consentimento da Pessoa B + cifra na origem; FileVault nos dois Macs (decisão dela; recomendação feita: chave de recuperação em papel, nunca iCloud); cópia inicial da casa por USB/AirDrop com checksum conferido antes de trocar de máquina; os dois Macs no mesmo canal do Nautilus. Dentro da construção: teste de turno real com modelo sobre sessão unida; invariante "puxar antes de abrir, empurrar ao fechar"; poda/limpeza de sessões grandes com cursores de confirmação antes de apagar. Trabalho de app (plano de controle, caminhos portáveis, `ensureConversation` sem duplicar) acontece na journey do Nautilus via `prompt-nautilus.md`.

#### Degrau 3 — o telefone conversa (VPS ganha casa)

VPS passa a rodar Core + consolidador + bot do Telegram sobre uma casa própria do Navigator. Gates: limites de tópicos do bot do Telegram verificados; medição de memória na VPS (1.9 GiB) feita só quando o Core rodar lá; hardening já consolidado.

#### Degrau 4 — grupo (colaboradores)

Filtros por journey, privacidade por pessoa, decisões de produto (trilha paralela, não técnica). Nada desenhado em detalhe de propósito: os degraus anteriores informam.

**Regra do modelo:** um degrau só começa com os gates de entrada fechados; cada degrau entrega valor a uma pessoa nomeada; voltar ao Explorer só quando uma descoberta mudar o mapa (o roadmap é o guia; a exploração foi concluída e está registrada na story "Compartilhar dados, não conexão", com atrator e experimentos).

### 7. O que deve ser evitado e/ou é proibido

Trabalho local e produção:
- **Nunca** rodar teste, smoke ou comando `mirror` com o ambiente herdado de uma sessão do Nautilus. Sempre: `cd src && T=$(mktemp -d) && env -i PATH="/usr/local/bin:/usr/bin:/bin" HOME="$T" TMPDIR="$T" npm test` (idem para qualquer `mirror ...`). Motivo: incidente real de 2026-11-06 (gravou na casa de produção). `env -i` sozinho não basta: o `mirror` lê `~/.config/mirror/env` (MIRROR_USER), por isso o `HOME` descartável.
- **Nunca** abrir o `memory.db` vivo de produção (nem só leitura); copiar para pasta temporária primeiro. Conferir linha de base de produção antes/depois de ensaio (contagem de `backups/`, linhas de `front-door.log`).
- O computador A da Pessoa B **não é bancada de teste**. Ensaios nesta máquina, com casas descartáveis e cópias.
- Caminhos preservados sem palavra explícita do Navigator: `~/mirror`, `~/.mirror-minds/pessoa-a.pre-0.3`, `~/Mirror Backups`, `~/Library/Application Support/ai.mirrormind.desktop`.
- Não editar `JOURNEY.md`/`.mirror-journey.json` à mão.

Desenho da sincronização:
- Nunca sincronizar o arquivo do banco; só logs. Nunca `memory.db` em iCloud/Drive/Dropbox; mudanças de lugar sempre por copiar → provar que abre → só então trocar.
- Nunca escrever no log de outro escritor; nunca re-derivar fato recebido; nunca dois consolidadores.
- Nenhum caminho absoluto, usuário de SO ou hostname em dado que viaja (princípio 4). Nenhum id local em trânsito (princípio 6).
- Sessão do Pi: nunca concatenar sem conferir ids (corrompe em silêncio); nunca abrir sem antes puxar a versão mais nova; depois de união, os dois lados adotam o arquivo unido; extração/derivação só no aparelho de origem.
- Conteúdo da Pessoa B na VPS sem cifra na origem e sem o consentimento dela: proibido.
- VPS: nenhum arquivo, conta ou serviço antes do runbook de hardening executado; cada passo do runbook só com a palavra do Navigator, um ato por vez.

Processo:
- Registrar o CV no roadmap antes do primeiro commit (informa o Mantenedor C, que commita direto na main; CR233 dele está `in_progress` e toca escritores de conversa: coordenar antes de mexer em `ensureConversation`/`rebindConversationJourney`).
- Mudança em host calls usadas pelo Nautilus exige aviso prévio à journey do Nautilus; `desktopApiVersion` (hoje 1) só muda com aviso.
- Sem push, release, publicação ou promoção a stable sem a palavra do Navigator. Gates humanos de release (aprovação de stage npm com 2FA) são do Navigator.
- Fluxo de CR: registrar antes, teste que falha antes do código, worktree a partir da main, um commit por CR, roteiro de validação entregue sem afirmar que foi visto rodando, merge `--no-ff` e fechamento só com aval explícito.
- **Privacidade do repo (seção 10): varredura antes de todo commit e PR.** A lista de termos nunca entra no repo nem no CI.

### 8. Estratégia de branch, release e exposição

- Branches curtos por story, em worktrees sob `worktrees/`, cortados da `main`; `main` sempre publicável; merge `--no-ff` após validação do Navigator.
- Funcionalidade nasce desligada (`MIRROR_SYNC`), ligada por casa de experimentador.
- **Sequência de release do degrau 0:** release `next` só com a migração aditiva → instalar em todos os aparelhos da pessoa → só então release com código de sincronização → chave ligada numa casa de ensaio → escada de exposição até a stable (chave ainda desligada por padrão).
- Rollback: chave desligada + backup nomeado criado antes do primeiro import em cada casa. O ensaio 5.3 garante que o pior caso de downgrade é recusa limpa, nunca corrupção.
- Canal `next` para quem experimenta (os dois Macs da Pessoa B no mesmo canal, pinados na mesma versão).
- Coordenação: Mantenedor C (CR233 em andamento sobre escritores de conversa; CV registrado no roadmap o informa); journey do Nautilus (prompt pronto; decisões de lá acontecem lá; nenhum CR criado de cá).
- Fatos do processo de release (para quem nunca liberou): `publish.yml` publica via OIDC trusted publisher com environment `release`; aprovação com `npm stage list mirror-mind` / `npm stage approve <id>` (2FA); dist-tag `next` não move `latest`; promoção a stable via `release:promote` + tag + `dist_tag=stable`; `latest` move-se à mão.

### 9. Pendências e gates (estado em 2026-12-18)

| Pendência | Onde fecha |
|---|---|
| Turno real com modelo sobre sessão unida | construção do degrau 2 |
| Syncthing no Android / tópicos do Telegram | gates de entrada dos degraus 1 e 3 |
| Consentimento da Pessoa B; FileVault nos dois Macs; cópia da casa dela para ensaio | gates humanos do degrau 2 |
| Hardening da servidor-relay | runbook escrito; execução passo a passo com a palavra do Navigator |
| Plano de controle portátil, `ensureConversation` sem duplicar, anexos, regra de conversa externa, canal único | journey do Nautilus (`prompt-nautilus.md`) |
| Ids de entrada do Pi com 8 hex | limitação de origem; a união contorna; desejo de upstream: ids maiores (registrar com o projeto Pi, fora deste repo) |
| Formato do id global; onde mora a identidade de aparelho | refinamento do Épico do degrau 0 |
| Promoção do 0.45.0 a stable | fora deste programa; aguarda CR233 (Mantenedor C) |

### 10. Privacidade: as duas zonas

**Motivo:** o repositório do Core é público. Commit, PR, nota de release e branch ficam em cache e fork para sempre; dado íntimo publicado não se despublica.

- **Zona privada:** `notas/` desta journey (este pacote incluído). Pode conter nomes reais. Nunca entra em repo nenhum.
- **Zona pública:** tudo que vira artefato de repo (docs, roadmap/CV, código, testes, fixtures, mensagens de commit, descrições de PR, nomes de branch, notas de release, comentários). **Escrita separadamente em termos genéricos, nunca por busca-e-troca** (o contexto também identifica: "a Pessoa B que usa dois Macs, um em casa e um no local B" nomeia sem citar nome).
- **Vocabulário genérico:** "a person using Mirror on two computers", "device A / device B", "an always-on relay", "an Android phone", "a collaborator", "person A". Fixtures com dados inventados.
- **Gate mecânico:** `varredura.sh` + `termos-proibidos.txt` (neste pacote, fora do repo). Rodar `staged` antes de todo commit, `ramo` antes de todo PR, `texto` sobre rascunhos de release/commit. O CI **não pode** carregar a lista: a lista é, ela mesma, o dado privado. O custo assumido: o gate depende de rodar nesta máquina; por isso ele é passo do roteiro de commit, não promessa.
- Itens cobertos pela lista: nomes de pessoas da solução, nome da VPS e de servidores, modelos de aparelho, versões de SO que apontem para aparelho específico, usuário/e-mail/caminhos `/Users/...` do dono. A lista cresce quando um nome novo aparecer.

### 11. Mapa do pacote e das evidências

- `programa.md` — este documento (zona privada).
- `para-o-repo/cv-multi-device-sync.md` — rascunho genérico, em inglês, pronto para virar o CV no `src/docs/project/roadmap/` quando o Builder começar (número do CV atribuído na hora, conferindo o roadmap).
- `prompt-nautilus.md` — prompt pronto para a journey do Nautilus (zona privada; as decisões são de lá).
- `runbook-vps.md` — hardening da VPS, escrito e não executado (zona privada).
- `termos-proibidos.txt` + `varredura.sh` — o gate de privacidade, pronto para rodar.
- Evidências: `notas/transplante/resultado.md`, `notas/uniao-de-sessoes/resultado.md` (com `uniao.mjs` reutilizável como semente do uniões de produção), story exploratória "Compartilhar dados, não conexão" com o histórico de decisões.
- Estado do repo: nada deste programa entrou no repo ainda. Único commit relacionado: `5c2e9d74` (limpeza do nome real em `docs/project/decisions.md`), em branch próprio, sem merge. `origin/main` avançou para `f33757ce` (CR233 validado pelo Navigator); cortar worktrees do degrau 0 a partir dele, após `git fetch`.

### 12. Como um agente futuro trabalha neste programa

1. Ler este documento inteiro e as duas notas de resultado dos experimentos.
2. Conferir o estado vivo: `src/package.json` (versão), `src/docs/project/roadmap/index.md` (CVs/Épicos), story da journey.
3. Builder para construir, Explorer só para descoberta nova; o roadmap é o guia.
4. Toda execução de teste/CLI: ambiente descartável (seção 7, primeira regra). Toda mexida em produção: nunca.
5. Antes de commit/PR: `varredura.sh`. Antes do primeiro commit do CV: registrar o CV no roadmap (versão genérica).
6. Validação é do Navigator: entregar roteiro, não afirmar aprovação. Merge e fechamento só com a palavra dele.
7. Em dúvida entre memória e código, vale o código lido agora (aconteceu neste programa: memória antiga dizia que o Nautilus "só lê o banco"; o código mostrou a sessão do Pi como autoridade da transcrição).

## Durable Story

- Story id: `cc2443d3`
- Journey: `mirror-core`
- Status: `active`

## Source Evidence

_No source conversations were attached to this handoff._

## What Was Decided

Compartilhar dados, nao conexao: cada casa SQLite fica inteira e local; o que se compartilha viaja como dado, com um servidor sempre ligado como ponto de encontro. Primeira fatia de valor: a mesma conversa viva em dois computadores, replicando as tres superficies.

Pacote de handoff geral produzido em notas/handoff-multi-aparelho/: programa.md (zona privada: problema, caminho e descartes com porques, casos de uso por degrau, tres experimentos com resultados como requisitos, descobertas tecnicas de Core, Pi e Nautilus, principios inviolaveis, proibicoes, degraus 0 a 4 com gates, estrategia de branch e release, como um agente futuro trabalha); para-o-repo/cv-multi-device-sync.md (rascunho generico em ingles do CV, unico material autorizado a virar artefato de repo, numero atribuido ao registrar); prompt-nautilus.md; runbook-vps.md (escrito, nao executado, um passo por vez); termos-proibidos.txt e varredura.sh testados (staged, ramo, tudo, texto; barra conteudo, nome de branch e mensagem; palavra inteira, sem falso positivo; rascunho generico passa limpo). Auditoria da arvore atual achou exposicao pre-existente: o nome da Pessoa B em decisions.md 3899 como exemplo de pasta, e cerca de 215 caminhos /Users/ em docs de planos antigos; decisao de limpeza e do Navigator. Exploracao concluida: o proximo movimento e o Navigator revisar o pacote e, aprovando, promover ao Builder com o degrau 0 como primeiro Epico.

## Transfer Documents

- [Exploratory Story](exploratory-story.md): discovery narrative and continuous thickening.
- [Handoff Info](handoff-info.md): risks, open questions, boundaries, and non-assumptions for Builder.
- [Product Design Proposal](product-design-proposal.md): user-facing product behavior, without implementation detail.
- Full conversation evidence was not included in this handoff.

## Current Attractors

- **Compartilhar dados, nao conexao** (`accepted`)
  - Cada casa SQLite fica inteira, local e soberana; nenhum componente abre o banco de outra casa e o arquivo do banco nunca viaja. O que se compartilha viaja como dado: logs append-only, um por aparelho escritor (autoria pelo nome do arquivo, tombstones para exclusao, formato de linha versionado), importados de forma idempotente com cursores. Transporte por um servidor sempre ligado que comeca como mailbox sem casa e sem Core, endurecido antes de qualquer arquivo, com conteudo cifrado na origem. Fatos viajam, derivacoes nao; um consolidador por casa. Nada que viaja carrega coordenada fisica de aparelho (caminho absoluto, usuario do SO, hostname): o dado leva identidade logica e cada aparelho resolve o lugar. Identidade de aparelho distinta da de casa, nunca nascida de copia. Migracao aditiva com MIRROR_SYNC desligada. Para a conversa viva do app, replicar juntas as tres superficies: linhas do Mirror, sessao do Pi (avanco no uso alternado, uniao por entradas na divergencia) e plano de controle do app. Degrau 0 (identidade global) e o primeiro Epico.

## Current Experiment Proposal

**Tres ensaios descartaveis: transplante, uniao de sessoes do Pi, Core antigo x casa nova** (`accepted`)

Todos com env -i e HOME descartavel, producao conferida intacta. (1) Transplante de journey entre duas casas (notas/transplante/): funcionou o inventario DS11 como regua, conversas inteiras, FTS, reimport idempotente; quebrou e virou requisito: ids de 32 bits colidem; id AUTOINCREMENT local (memory_access_log) ligou em silencio a memoria privada de outra casa; referencia a conversa de outra journey rejeitada por FK (references.unlinked na exportacao); slug ocupado misturou journeys (identidade de journey independente de slug); runtime_sessions e estado de aparelho. (2) Uniao de sessoes do Pi 1.4.0 (notas/uniao-de-sessoes/): 31 de 31 conferencias e o binario real em RPC abriu a sessao unida e continuou da folha; uso alternado e so avanco byte a byte; divergencia vira dois ramos nativos, uniao idempotente e comutativa; folha segue a ultima conversa, nao a ultima escrita, porque o Pi grava configuracao ao abrir; concatenacao ingenua corrompe em silencio na colisao de ids de 8 hex, a uniao renomeia e os dois lados adotam o arquivo unido. (3) Core 0.44.1 diante de casa com migracao futura simulada: recusa leitura e escrita com exit 2 e mensagem clara, sem tocar em nada; guarda por id de migracao desconhecido, simetrico; migracao instalada em todos os aparelhos antes do primeiro import; rollback por backup nomeado.

## Builder Reading Order

Read this `index.md` first, then `exploratory-story.md`, then `handoff-info.md`, then `product-design-proposal.md`. If `full-conversation.md` exists, read it as source evidence, not as a delivery plan. Treat the set as exploration output, not as a completed delivery plan.
