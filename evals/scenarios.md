# Cenários das skills shadow

Conferência gratuita: ler só o texto da skill, seguir cada situação e apontar o trecho que garante o resultado. Sem trecho, é falha. Nenhum agente é chamado.

Isso mostra que a regra está escrita e não se contradiz. Não prova que um modelo a segue.

## Contrato: filas e modo

| Situação | Filas | Modo |
|---|---|---|
| US-2 depende de US-1, US-3 de US-2 | [1, 2, 3] | `single`, sem perguntar |
| US-1→US-2→US-3 e US-4→US-5 | [1, 2, 3] e [4, 5] | fora da maior: 2/5, recomenda `parallel` |
| US-1→US-2→US-3→US-4 e US-5 sozinha | [1, 2, 3, 4] e [5] | fora da maior: 1/5, recomenda `single` |
| US-1 e US-2 sem dependência, mas as duas alteram `src/app.js` | [1, 2] | `single`, sem perguntar |
| US-1 depende de US-2 e US-2 de US-1 | nenhuma | STOP e mostra o ciclo |

## shadow-plan

| Situação | Resultado esperado | Trecho que garante |
|---|---|---|
| `counter` em 0003 e existe `features/0007-x.md` | Novo ID 0008 | Contrato, "Next ID"; plan, seção 6 |
| Sem `.shadow/` | Novo ID 0001 | Contrato, "A missing `counter` counts as 0" |
| Pedido já diz "pode seguir sem perguntar" | Mostra o rascunho e grava sem nova pergunta | Seção 5, HARD GATE |
| Usuário responde "legal" a uma dúvida de desenho | Não conta como aprovação | Seção 5, HARD GATE |
| Usuário cancela | Nada é gravado, `counter` não muda | Seção 5, "Cancel"; contrato, "only after the user approves" |
| Trocar um texto | 1 story, `TDD: trivial: text only`, tamanho `small` | Contrato, "Size" e "TDD" |
| Feature que sugere story só de testes | Testes ficam na story do código | Seção 4 e tabela |
| Duas telas usam o mesmo arquivo | Arquivo declarado nas duas, mesma fila | Seção 4, "exact `## Files`"; contrato, "Queues" |

## shadow-run: agentes por situação

| Situação | Workers | Revisores | Trecho que garante |
|---|---|---|---|
| 5 stories em 2 filas (3 e 2), paralelo | 2 | 2 | Seção 3, "Parallel"; seção 4, "one reviewer per queue" |
| As mesmas, agente único | 2, um após o outro | 1 | Seção 3, "At most 3 stories"; seção 4, "Single" |
| 3 stories em 1 fila | 1, sem perguntar o modo | 1 | Seção 2, item 3 |
| 1 story pequena | 1 | 0, a sessão revisa | Seção 4, "`small` feature" |
| 2 stories sem dependência, mesmo arquivo | 1 | 1 | Contrato, "Queues", item 1 |
| 4 filas, `--parallel=2` | 2 por vez, 4 no total | 4 | Seção 3, "Start the next queue when one ends" |
| Revisão falha 1 vez | o mesmo, retomado | o mesmo | Seção 4, FAIL, itens 1 e 2 |
| Revisão falha 2 vezes | 1 novo com `opus` | o mesmo | Seção 4, FAIL, item 3 |
| Story bloqueada com dependentes | dependentes não começam | só o que ficou pronto | Worker, "Blocker Criteria"; seção 4, primeiro parágrafo |
| Story com `Risk: high` | `sonnet` | `opus` | Seção 3, tabela |

## shadow-run: proteção do trabalho

| Situação | Resultado esperado | Trecho que garante |
|---|---|---|
| Usuário tem mudança local em arquivo de uma story | Para e pergunta | Seção 1, item 4 |
| Usuário tem mudança local em outro arquivo | Segue; a mudança não entra em commit | Worker, item 5 e "Negative Constraints" |
| Dois workers fazem commit ao mesmo tempo | Espera e tenta de novo | Worker, item 5 |
| Teste da story falha porque outro worker está no meio de uma edição | Espera e repete até 3 vezes antes de bloquear | Worker, item 4 |
| Teste completo já falhava antes | Avisa e não corrige | Seção 5 |
| Repositório em `master` | Cria `feature/<ID>-<slug>` | Seção 1, item 5 |

## shadow-run: retomada e formato antigo

| Situação | Resultado esperado | Trecho que garante |
|---|---|---|
| US-1 `[x]`; US-2 `[ ]` com resultado `done`; US-3 e US-4 sem resultado | Implementa US-3 e US-4; US-2 vai direto à revisão | Contrato, "Resume"; seção 3, "go straight to review" |
| Todas `[ ]` com resultado `done` | Nenhum worker, só revisão | Contrato, "Resume" |
| Queda no meio de uma story, com arquivos alterados | Para e pergunta | Seção 1, item 4 |
| `Mode` já gravado | Não pergunta de novo | Seção 2, item 2 |
| Pasta com `spec_state.json` (nano antiga) | Nenhum agente, nada apagado, cita `/shadow-plan` | Seção 1, item 2 |
| Pasta com `spec/root.md` (run antiga) | Igual | Seção 1, item 2 |
| Todas `[x]`, queda antes da suíte completa | Roda a suíte e só então sugere `/shadow-finish` | Seção 1, item 3; seções 5 e 6 |

## shadow-finish e shadow-docs

| Situação | Resultado esperado | Trecho que garante |
|---|---|---|
| Todas `[x]` | Arquivo criado e conferido, depois `wip/<ID>` apagada | finish, etapas 3 a 5 |
| Uma `[ ]` ou uma `[~]` | Para, lista e não apaga nada | finish, HARD GATE |
| Falha ao escrever o arquivo | `wip/` continua lá | finish, etapa 4 |
| `shortcut:` em arquivo alterado | Aparece em `## Open shortcuts` | finish, etapa 2 |
| `wip/` no formato antigo | Para e explica | finish, etapa 1 |
| Docs de feature nova | Usa `## Files changed` | docs, etapa 2 |
| Docs de feature antiga, sem a seção | Usa caminhos citados no arquivo ou pede a lista | docs, etapa 2 |

## shadow-code

| Situação | Resultado esperado | Trecho que garante |
|---|---|---|
| Feature nova com 2 filas | Uma pergunta, com aprovação e modo juntos | "One question"; plan, seção 5; run, seção 2, item 2 |
| Feature nova com 1 fila | Uma pergunta, sem modo | "With one queue" |
| `--mode=single` | Uma pergunta, sem modo | "with `--mode` given" |
| Retomar com a run pela metade | Segue na run | "Resume", linha 1 |
| Retomar faltando só a finish | Roda a suíte e arquiva | "Resume", linha 2 |
| Story bloqueada no fim da run | Para antes da finish e lista | "Before finishing", HARD GATE |
| Teste completo falhando por causa da feature | Não arquiva | "Before finishing", HARD GATE |
