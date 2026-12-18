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
