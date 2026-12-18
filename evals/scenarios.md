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
