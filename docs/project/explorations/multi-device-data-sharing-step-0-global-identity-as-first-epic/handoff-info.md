# Handoff Info: Multi-device data sharing: step 0 (global identity) as first Epic

## Handoff Summary

Exploracao concluida e promovivel. Problema: a casa Mirror vive num disco so, e a vida de uma pessoa acontece em varios aparelhos; o caso que manda e a mesma conversa do app viva em dois computadores usados alternadamente, sem bifurcacao nem amnesia do agente. Caminho: compartilhar dados, nao conexao (logs append-only por aparelho escritor, import idempotente com cursores, fatos viajam e derivacoes nao, um consolidador por casa, servidor sempre ligado como mailbox endurecido, cifra na origem, nenhuma coordenada fisica no dado que viaja, identidade de aparelho distinta da de casa). Descartados com motivo: banco central, sincronizar o memory.db, iCloud, sincronizacao direta entre os dois aparelhos, atalho iOS, geracao semeada por recall. Evidencia: tres ensaios descartaveis (transplante com 4 quebras viradas requisito; uniao de sessoes do Pi 31/31 com o binario real; Core antigo recusa casa nova com exit 2 sem corromper). Progresso em degraus 0 a 4, cada um servindo uma pessoa, com gates de entrada; degrau 0 (ids globais, identidade de journey e de aparelho, formato de linha versionado, import idempotente com cursores, chave MIRROR_SYNC desligada, migracao aditiva publicada sozinha) e o primeiro Epico. Regras: env -i com HOME descartavel em todo teste e comando, nunca tocar producao, duas zonas de privacidade com varredura antes de commit e PR, CV registrado no roadmap antes do primeiro commit, coordenacao com o Mantenedor C e com a journey do app, nada publicado sem a palavra do Navigator.

## Handoff Completeness Checklist

- [x] continuous exploratory thickening
- [ ] source evidence list
- [x] surfaces and story state
- [x] phases or evolution narrative
- [ ] examples or simulations
- [x] product decisions
- [ ] user conversation flows
- [x] transition rules
- [x] risks
- [x] boundaries
- [x] open questions
- [x] what Builder should preserve
- [x] what Builder should not assume

Missing or weak evidence before Builder should treat this as complete:
- source evidence list
- examples or simulations
- user conversation flows

## What Builder Should Preserve

- The exploration is not only a feature request. It carries discovery context and product judgment.
- The attractor and experiment proposal should guide Builder's first roadmap framing.
- The product design proposal should be translated into roadmap/story docs only after Builder reads the project.

## Risks

- Builder may over-treat exploratory material as settled delivery scope.
- Builder may flatten open questions into implementation assumptions.
- Builder may focus on mechanism before preserving the user-facing product shape.

## Open Questions

- Which parts of this exploration should become roadmap stories?
- What validation route proves the product behavior externally?
- What should remain outside the first delivery slice?

## Boundaries

- This handoff is not a delivery plan.
- Builder must still read the project, create or update roadmap/story docs, and validate with the Navigator.
- Explorer preserved uncertainty; Builder should not erase it prematurely.

## Non-Assumptions

- Do not assume implementation architecture from this handoff.
- Do not assume all open questions are in scope.
- Do not assume the experiment proposal has already been validated.

## Attractors

- **Compartilhar dados, nao conexao** (`accepted`)
  - Cada casa SQLite fica inteira, local e soberana; nenhum componente abre o banco de outra casa e o arquivo do banco nunca viaja. O que se compartilha viaja como dado: logs append-only, um por aparelho escritor (autoria pelo nome do arquivo, tombstones para exclusao, formato de linha versionado), importados de forma idempotente com cursores. Transporte por um servidor sempre ligado que comeca como mailbox sem casa e sem Core, endurecido antes de qualquer arquivo, com conteudo cifrado na origem. Fatos viajam, derivacoes nao; um consolidador por casa. Nada que viaja carrega coordenada fisica de aparelho (caminho absoluto, usuario do SO, hostname): o dado leva identidade logica e cada aparelho resolve o lugar. Identidade de aparelho distinta da de casa, nunca nascida de copia. Migracao aditiva com MIRROR_SYNC desligada. Para a conversa viva do app, replicar juntas as tres superficies: linhas do Mirror, sessao do Pi (avanco no uso alternado, uniao por entradas na divergencia) e plano de controle do app. Degrau 0 (identidade global) e o primeiro Epico.

## Experiment Status

**Tres ensaios descartaveis: transplante, uniao de sessoes do Pi, Core antigo x casa nova** (`accepted`)

Todos com env -i e HOME descartavel, producao conferida intacta. (1) Transplante de journey entre duas casas (notas/transplante/): funcionou o inventario DS11 como regua, conversas inteiras, FTS, reimport idempotente; quebrou e virou requisito: ids de 32 bits colidem; id AUTOINCREMENT local (memory_access_log) ligou em silencio a memoria privada de outra casa; referencia a conversa de outra journey rejeitada por FK (references.unlinked na exportacao); slug ocupado misturou journeys (identidade de journey independente de slug); runtime_sessions e estado de aparelho. (2) Uniao de sessoes do Pi 1.4.0 (notas/uniao-de-sessoes/): 31 de 31 conferencias e o binario real em RPC abriu a sessao unida e continuou da folha; uso alternado e so avanco byte a byte; divergencia vira dois ramos nativos, uniao idempotente e comutativa; folha segue a ultima conversa, nao a ultima escrita, porque o Pi grava configuracao ao abrir; concatenacao ingenua corrompe em silencio na colisao de ids de 8 hex, a uniao renomeia e os dois lados adotam o arquivo unido. (3) Core 0.44.1 diante de casa com migracao futura simulada: recusa leitura e escrita com exit 2 e mensagem clara, sem tocar em nada; guarda por id de migracao desconhecido, simetrico; migracao instalada em todos os aparelhos antes do primeiro import; rollback por backup nomeado.

## Promotion Boundary

Builder executes only after explicit confirmation from the Navigator.
