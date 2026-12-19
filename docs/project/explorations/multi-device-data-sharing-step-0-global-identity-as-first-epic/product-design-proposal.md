# Product Design Proposal: Multi-device data sharing: step 0 (global identity) as first Epic

## Product Intent

Exploracao concluida e promovivel. Problema: a casa Mirror vive num disco so, e a vida de uma pessoa acontece em varios aparelhos; o caso que manda e a mesma conversa do app viva em dois computadores usados alternadamente, sem bifurcacao nem amnesia do agente. Caminho: compartilhar dados, nao conexao (logs append-only por aparelho escritor, import idempotente com cursores, fatos viajam e derivacoes nao, um consolidador por casa, servidor sempre ligado como mailbox endurecido, cifra na origem, nenhuma coordenada fisica no dado que viaja, identidade de aparelho distinta da de casa). Descartados com motivo: banco central, sincronizar o memory.db, iCloud, sincronizacao direta entre os dois aparelhos, atalho iOS, geracao semeada por recall. Evidencia: tres ensaios descartaveis (transplante com 4 quebras viradas requisito; uniao de sessoes do Pi 31/31 com o binario real; Core antigo recusa casa nova com exit 2 sem corromper). Progresso em degraus 0 a 4, cada um servindo uma pessoa, com gates de entrada; degrau 0 (ids globais, identidade de journey e de aparelho, formato de linha versionado, import idempotente com cursores, chave MIRROR_SYNC desligada, migracao aditiva publicada sozinha) e o primeiro Epico. Regras: env -i com HOME descartavel em todo teste e comando, nunca tocar producao, duas zonas de privacidade com varredura antes de commit e PR, CV registrado no roadmap antes do primeiro commit, coordenacao com o Mantenedor C e com a journey do app, nada publicado sem a palavra do Navigator.

## User-Facing Behavior

Compartilhar dados, nao conexao: cada casa SQLite fica inteira e local; o que se compartilha viaja como dado, com um servidor sempre ligado como ponto de encontro. Primeira fatia de valor: a mesma conversa viva em dois computadores, replicando as tres superficies.

## What The Product Should Feel Like

The product should preserve the exploratory shape discovered by Explorer Mode. It should show the user what is happening at the product level, not expose implementation mechanics first.

## Interaction Flow

- User works in Explorer Mode while uncertainty is still alive.
- Explorer surfaces story changes visibly.
- Explorer names attractors and proposes small experiments.
- Explorer proposes Builder handoff only when the user asks or confirms readiness.
- Builder begins only after explicit confirmation.

## Product-Level States

- Exploratory Story active.
- Attractor proposed or accepted.
- Experiment proposal proposed or accepted.
- Builder handoff proposed.

## Acceptance Behavior

- The user can understand what is being proposed without reading implementation details.
- The proposal preserves uncertainty and open questions.
- The proposal gives Builder enough product shape to create roadmap or story plans.

## Explicit Non-Goals

- This document does not define implementation architecture.
- This document does not create delivery tasks by itself.
- This document does not replace Builder planning.

## Open Product Questions

- Which behavior is necessary for the first delivery slice?
- What should remain exploratory after Builder starts?
- What user validation will prove the product behavior works?
