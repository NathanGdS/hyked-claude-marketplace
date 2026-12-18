# Custo e tempo do kit Shadow

Simulação de 2026-12-18, feita sem rodar nenhum agente. Os dados medidos vêm do log da `shadow-nano` de 2026-12-15 (5 stories, 2 filas) e podem ser relidos com:

```
node evals/usage.mjs <caminho da sessão>.jsonl
```

## Simulação

Base: uso real por turno dos 5 workers de 15/12 (Opus 5.5), preços oficiais de 2026-12-18. Só agentes; a sessão principal custou cerca de US$ 1,80 a 2,00 e foi mantida fora. Revisor estimado pelo agente mais parecido do mesmo log (8 turnos, US$ 0,51 no Opus).

| Cenário | Custo provável | Faixa | Implementação |
|---|---|---|---|
| Nano de 15/12, medida, sem revisor | US$ 9,35 | | 19 min |
| plan/run/finish de hoje, 12 agentes no Opus | US$ 12,90 | | não estimado |
| Novo paralelo, Sonnet | US$ 5,30 | 4,60 a 7,80 | 15 a 18 min |
| Novo agente único, trocando a cada 3 stories, Sonnet | US$ 5,00 | 4,30 a 7,50 | 24 a 29 min |
| Um único worker do início ao fim, Sonnet | US$ 5,70 | 4,50 a 9,20 | 24 a 29 min |

Faixa: do melhor caso (nenhuma releitura entre stories da mesma fila) ao pior (releitura igual à de hoje e 30% mais tokens no Sonnet). O provável assume metade da releitura. Fora da conta: correções após revisão e diferença de velocidade entre modelos.

Conclusões: a economia de custo vem do Sonnet e de menos revisores; a fila reduz a releitura e o tempo. O primeiro turno dos 5 workers somou US$ 0,94, cerca de 10% do custo. Sem limite de stories, o contexto do agente único chegaria a 300 a 460 mil tokens, o que anula a vantagem de ter menos agentes.

## Como foi calculado

- **Uso por turno:** cada turno dos 5 workers entra com seus tokens reais. Em uma fila, o contexto das stories anteriores é somado ao da seguinte e relido do cache em cada turno.
- **Releitura:** é o que o worker leu antes da primeira edição. Dentro da fila, a simulação mantém 0%, 50% ou 100% dela.
- **Sonnet:** mesmos tokens do Opus, pela metade do preço. O pior caso soma 30% de tokens. A qualidade do Sonnet nessas tarefas não foi medida.
- **Conferência do método:** aplicado às 5 stories separadas, ele dá US$ 9,81, contra US$ 9,35 medidos.

## Conferência com o texto final

A feature de 15/12 (US-1 → US-2 → US-3 e US-4 → US-5), seguida pelas skills da versão 0.3.0:

| | Paralelo | Agente único |
|---|---|---|
| Perguntas do `/shadow-code` depois do rascunho | 1 | 1 |
| Workers | 2, `sonnet` | 2, `sonnet`, um após o outro |
| Revisores | 2 | 1 |
| Total de agentes | 4 | 3 |

São os mesmos números usados na simulação. Se alguma story for `Risk: high`, o revisor dela usa `opus` e custa o dobro do estimado.

Os comandos git das skills foram testados em um repositório descartável, com dois processos fazendo commit ao mesmo tempo: houve disputa pelo `index.lock`, a repetição resolveu, e nenhuma mudança local do usuário entrou nos commits.

## O que ainda não foi provado

- Nenhuma skill nova rodou com agentes reais, no Claude Code ou no Antigravity.
- A qualidade do Sonnet como worker e o custo real da revisão.

A prova sai da próxima feature feita com `/shadow-code`: rodar `evals/usage.mjs` no log dela e comparar com a tabela acima.
