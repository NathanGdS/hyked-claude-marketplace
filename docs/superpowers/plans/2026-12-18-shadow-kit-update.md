# Atualização do kit Shadow: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** reduzir custo e tempo do kit shadow com menos agentes, um único formato de estado e o comando principal `/shadow-code`.

**Architecture:** plan, finish e shadow-code rodam na sessão principal. Só a run cria agentes: um worker por fila de stories dependentes (ou um só para tudo) e um revisor por fila. As regras de estado, ID e filas ficam em um arquivo compartilhado, lido por todas as skills.

**Tech Stack:** Markdown com frontmatter YAML, `claude plugin validate`, `agy plugin validate`, git, `node --test` sem dependências.

**Spec:** [docs/shadow-proposta-final.html](../../shadow-proposta-final.html)

## Global Constraints

- Skills e agents escritos em inglês; respostas ao usuário no idioma dele.
- Compatível com Claude Code e Antigravity: agents mantêm `model: inherit`, `subagent: true`, `mainAgent: false`, `commandExecutionPolicy: sandbox`. Sem campo `tools`.
- Nome da skill igual ao da pasta. No Claude Code, os agents são chamados como `hyked-dev:code-specialist`, `hyked-dev:shadow-reviewer` e `hyked-dev:spec-writer`; no Antigravity, sem o prefixo.
- Agents contêm Blocker Criteria, Anti-Rationalization Table e Negative Constraints. Linguagem: MUST, STOP, FORBIDDEN.
- Nenhum agent cria outro agent.
- Commits convencionais, atômicos, **sem `Co-Authored-By`**. Trabalho na branch `feature/shadow-code-pipeline`.
- Tamanho máximo, em bytes: plan 6000, run 9000, finish 2500, code 2500, code-specialist 4000, shadow-reviewer 3500, shadow-contract 5000.
- Sem dependências novas nem etapa de build.
- **Nenhum teste pago.** FORBIDDEN rodar agentes, `claude -p` ou `claude plugin eval` para validar este trabalho. Validação: `node --test "evals/*.test.mjs"`, os validadores e o passo a passo dos cenários, feito na própria sessão.
- Limite de 3 stories por worker.

## Review Focus

- Queda no meio de uma fila: ao rodar de novo, só as stories sem resultado são refeitas. (Task 5)
- Duas stories sem dependência declarada, mas com o mesmo arquivo: ficam na mesma fila. (Task 4)
- `counter` ausente ou menor que a maior pasta existente: o próximo ID não repete. (Task 3)
- Pasta `wip/` no formato antigo: a run para e explica, sem apagar nada. (Task 5)
- Story bloqueada (`[~]`): a finish recusa e não apaga `wip/`. (Task 6)

## Estrutura de arquivos

| Arquivo | Ação | Responsabilidade |
|---|---|---|
| `plugins/dev-team/references/shadow-contract.md` | criar | Estado, ID, filas e recomendação de modo |
| `plugins/dev-team/skills/shadow-plan/SKILL.md` | reescrever | Pesquisa, conversa, stories, aprovação |
| `plugins/dev-team/skills/shadow-run/SKILL.md` | reescrever | Modo, dispatch, revisão, correções, verificação |
| `plugins/dev-team/skills/shadow-finish/SKILL.md` | reescrever | Conferência, arquivo, limpeza |
| `plugins/dev-team/skills/shadow-code/SKILL.md` | criar | Encadear plan, run e finish |
| `plugins/dev-team/skills/shadow-docs/SKILL.md` | modificar | Ler `## Files changed`; modelo médio |
| `plugins/dev-team/agents/code-specialist.md` | reescrever | Implementar uma fila |
| `plugins/dev-team/agents/shadow-reviewer.md` | reescrever | Revisar o diff de uma fila |
| `plugins/dev-team/skills/shadow-nano/` | remover | Substituída por shadow-code |
| `plugins/dev-team/agents/spec-architect.md`, `spec-archivist.md` | remover | Trabalho volta para a sessão |
| `evals/` | criar | Checagens estáticas, cenários e leitor de uso dos logs. Fica fora do plugin, para não ser instalado |
| `README.md`, `CLAUDE.md`, `AGENTS.md`, `plugin.json`, `marketplace.json` | modificar | Docs e versão 0.3.0 |

---

### Task 1: Checagens gratuitas e simulação

**Files:**
- Create: `evals/shadow.test.mjs`, `evals/scenarios.md`, `evals/usage.mjs`, `evals/usage.test.mjs`
- Create: `docs/shadow-benchmark.md`

**Interfaces:**
- Produces: `node --test "evals/*.test.mjs"`, com um `describe` por skill e agent. Cada task abaixo adiciona suas asserções antes de mudar o texto.
- Produces: `evals/scenarios.md`, uma tabela por skill com "Situação", "Resultado esperado" e "Linha da skill que garante isso". **Passo a passo** significa: ler só o texto da skill, seguir cada situação e preencher a terceira coluna. Coluna vazia é falha.
- Produces: `node evals/usage.mjs <sessao.jsonl>`, que lê um log já existente e mostra, por agente: modelo, turnos, tokens, minutos e custo estimado. Conta cada `message.id` uma vez e inclui os logs da subpasta `<sessao>/`. Preços em uma tabela no topo do arquivo, com a data.

- [ ] **Step 1: Criar a branch.** Run: `git switch -c feature/shadow-code-pipeline`. Commitar a proposta e este plano: `docs: add shadow-code design and implementation plan`.
- [ ] **Step 2: Escrever `usage.test.mjs`** com um log mínimo: mensagem repetida conta uma vez, dois modelos são somados separadamente, linha inválida é ignorada. Run: `node --test "evals/*.test.mjs"`. Expected: FAIL.
- [ ] **Step 3: Escrever `usage.mjs`.** Expected: PASS. Conferir com a sessão de 15/12: os 5 workers somam cerca de US$ 9,35.
- [ ] **Step 4: Escrever as checagens gerais** em `shadow.test.mjs`: frontmatter com `name` igual à pasta ou ao arquivo; limites de bytes; agents com as três seções obrigatórias; nenhum link para arquivo inexistente em `references/`. Deixar as que falham hoje marcadas com `todo` e o número da task que as resolve.
- [ ] **Step 5: Registrar a simulação** em `docs/shadow-benchmark.md`, com método, premissas e a tabela da seção "Simulação" deste plano.
- [ ] **Step 6: Commit.** `test(dev-team): add free shadow checks and usage reader`

### Task 2: Contrato compartilhado

**Files:**
- Create: `plugins/dev-team/references/shadow-contract.md`

**Interfaces:**
- Produces: todos os formatos abaixo, usados pelas Tasks 3 a 7. As skills o leem em `../../references/shadow-contract.md`, relativo à própria pasta.

- [ ] **Step 1: Escrever o contrato** com exatamente estas regras:

**Layout**

```
.shadow/
├── counter                  last ID used, 4 digits
├── wip/0025-feature-name/
│   ├── root.md
│   ├── spec/US-1.md
│   └── results/US-1.json
└── features/0025-feature-name.md
```

**ID:** `max(counter, highest 4-digit prefix in wip/ and features/) + 1`. Gravar em `counter` só após a aprovação.

**root.md**

```markdown
# 0025 — Feature title

Size: small | medium | large
Mode: unset | parallel | single
Base: unset | <commit sha before the first story>

## Goal
## Decisions
## Context
## Constraints
## Out of scope
## Stories
- [ ] US-1: Title
```

Status: `[ ]` pendente, `[x]` revisada e aprovada, `[~]` bloqueada. Só o master altera `root.md`.

**spec/US-N.md**

```markdown
# US-1: Title

Depends on: none | US-2, US-3
Risk: normal | high
TDD: required | trivial: <reason>

## Files
- create: path
- modify: path
- test: path

## Behavior
## Acceptance criteria
## Interfaces
Consumes: ...
Produces: ...

## Verification
`command` → expected result
```

`Risk: high` quando toca login, permissões, segredos, pagamento, migração ou exclusão de dados. `TDD: trivial` só para texto, estilo, renomeação ou configuração sem lógica; na dúvida, `required`.

**results/US-N.json**, escrito só pelo worker dono da story:

```json
{
  "us": "US-1",
  "status": "done",
  "commit": "abc1234",
  "files_changed": ["src/cart.js", "test/cart.test.js"],
  "tests": { "command": "node --test test/cart.test.js", "result": "3 passed" },
  "shortcuts": [],
  "notes": ""
}
```

`status`: `done` ou `blocked` (`commit` vira `null` e `notes` traz o motivo).

**Retomada:** `[x]` e `[~]` são puladas. `[ ]` com resultado `done` aguarda revisão e não é reimplementada. `[ ]` sem resultado é implementada.

**Filas:** ligar duas stories quando uma depende da outra ou quando compartilham um arquivo em `## Files`. Cada grupo ligado é uma fila, ordenada pelas dependências e depois pelo número. Dependência circular: STOP e mostrar o ciclo.

**Recomendação de modo:** uma fila: `single`, sem perguntar. Mais de uma: `parallel` se as stories fora da maior fila forem pelo menos 1/3 do total; senão, `single`.

**Tamanho:** `small` com 1 story, até 2 arquivos sem contar testes e risco normal. `medium` até 5 stories. `large` acima disso.

- [ ] **Step 2: Conferir.** Run: `node --test "evals/*.test.mjs"`. Expected: contrato dentro de 5000 bytes. Fazer à mão as filas de 3 exemplos: cadeia de 3, duas cadeias independentes e duas stories com o mesmo arquivo. Registrar em `scenarios.md`.
- [ ] **Step 3: Commit.** `feat(dev-team): add shared shadow state contract`

### Task 3: shadow-plan

**Files:**
- Modify: `plugins/dev-team/skills/shadow-plan/SKILL.md`
- Delete: `plugins/dev-team/agents/spec-architect.md`
- Test: `evals/shadow.test.mjs`, `evals/scenarios.md`

**Interfaces:**
- Consumes: contrato da Task 2.
- Produces: `wip/<ID>-<slug>/root.md` e `spec/US-N.md`. Uso: `/shadow-plan "Name" --desc="..."`. Quando chamada pela shadow-code, junta aprovação e modo na mesma pergunta e grava `Mode`.

- [ ] **Step 1: Escrever as checagens e os cenários.**
  - Estático: a skill cita `shadow-contract.md`, não cita `spec-architect` e tem tabela anti-racionalização.
  - Cenários: `counter` em 0003 com `features/0007-*` resulta em 0008; pedido já aprovado não pergunta de novo; usuário cancela e nada é gravado; pedido trivial; feature que exigiria story só de testes.
- [ ] **Step 2: Ver falhar.** Run: `node --test "evals/*.test.mjs"`. Expected: FAIL. No passo a passo, a skill atual deixa colunas vazias.
- [ ] **Step 3: Reescrever a skill** com estas etapas, na sessão principal:
  1. Ler docs da raiz e o código afetado antes de perguntar. Não perguntar o que o projeto responde.
  2. Perguntar uma coisa por vez, com palpite e motivo, só se a resposta mudar o que será construído.
  3. Mostrar 2 ou 3 abordagens com recomendação quando houver escolha real. Se só houver um caminho sensato, dizer isso em uma linha.
  4. Cortar o que não precisa existir e citar o que foi cortado.
  5. Escrever stories verticais. Teste pertence à story do código. Mais de 8 arquivos: dividir.
  6. Mostrar stories, filas e tamanho, e perguntar: aprovar, ajustar ou cancelar. Nada é gravado antes da aprovação.
  7. Aprovação explícita já presente no pedido vale. "Parece bom" sobre outra coisa não vale.
  8. Gravar os arquivos e responder com ID, stories e próximo comando.
  Incluir tabela anti-racionalização com: "é familiar, pulo a pesquisa", "faço os testes em outra story", "o usuário tem pressa, gravo antes de aprovar".
- [ ] **Step 4: Remover `spec-architect.md`.**
- [ ] **Step 5: Ver passar.** Run: `node --test "evals/*.test.mjs"`. Expected: PASS. Todos os cenários com a terceira coluna preenchida.
- [ ] **Step 6: Commit.** `feat(dev-team)!: run shadow-plan in session with shared contract`

### Task 4: Worker, revisor e shadow-run

**Files:**
- Modify: `plugins/dev-team/agents/code-specialist.md`
- Modify: `plugins/dev-team/agents/shadow-reviewer.md`
- Modify: `plugins/dev-team/skills/shadow-run/SKILL.md`
- Test: `evals/shadow.test.mjs`, `evals/scenarios.md`

**Interfaces:**
- Consumes: contrato da Task 2.
- Produces: `/shadow-run [ID] [--mode=parallel|single] [--parallel=N]`, com N padrão 2 e máximo 5.
- Dispatch do worker: caminho do wip, lista ordenada das stories, pasta absoluta de `references/` e regra de commit. Só caminhos, sem colar specs.
- Dispatch do revisor: arquivo de diff, caminhos das specs e dos resultados e `Constraints` do `root.md`.

- [ ] **Step 1: Escrever as checagens e os cenários.** Estático: nomes com `hyked-dev:`, `model` explícito por papel, proibição de `git add -A` e de coautoria. Cenários:

| Situação | Workers | Revisores |
|---|---|---|
| 5 stories em 2 filas (3 e 2), paralelo | 2 | 2 |
| As mesmas, agente único | 2, um após o outro | 1 |
| 3 stories em 1 fila | 1, sem perguntar o modo | 1 |
| 1 story pequena | 1 | 0, o master revisa |
| 2 stories sem dependência, mesmo arquivo | 1 | 1 |
| Revisão falha 1 vez | o mesmo worker é retomado | o mesmo revisor |
| Revisão falha 2 vezes | 1 novo com `opus` | o mesmo revisor |
| Story bloqueada com dependentes | dependentes não são iniciadas | revisa o que ficou pronto |

- [ ] **Step 2: Ver falhar.** Run: `node --test "evals/*.test.mjs"`. Expected: FAIL.
- [ ] **Step 3: Reescrever `code-specialist.md`.** Recebe uma fila e, para cada story, em ordem:
  1. Ler a spec e o código que ela toca, incluindo chamadores.
  2. Escolher a primeira opção que resolve: reusar do repo, biblioteca padrão, dependência instalada, código novo mínimo.
  3. `TDD: required`: um teste falhando, código mínimo, próximo teste, refatorar no verde. Ler `tests.md` antes do primeiro teste e `mocking.md` só se precisar de mock.
  4. Rodar só a verificação da story. Falha causada por arquivo de outra fila: reportar, não corrigir.
  5. `git add -- <files>` e `git commit -m "<conventional>" -- <files>`. Nunca `git add -A`, nunca `.shadow/`, nunca coautoria. Com `index.lock`, esperar e repetir até 5 vezes.
  6. Gravar `results/US-N.json` antes de começar a próxima.

  Story bloqueada: gravar `blocked` e seguir só com as que não dependem dela. Atalho consciente: comentário `shortcut: <limit>, <when to upgrade>` e entrada em `shortcuts`. Nunca cortar validação, segurança, acessibilidade ou erro que evita perda de dados. STOP antes de ação irreversível, spec ambígua ou arquivo fora das specs. Resposta final: uma linha por story, sem código.
- [ ] **Step 4: Reescrever `shadow-reviewer.md`.** Somente leitura. Lê o diff uma vez e só abre outro arquivo para checar um risco nomeado. Não confia no relato do worker e não roda a suíte completa. Saída:

```
Spec: PASS | FAIL
Quality: PASS | FAIL
1. [critical|important|minor] US-2 src/cart.js:14 — problem. Case: <input → wrong result>. Fix: <smallest fix>.
Not verified: <items or none>
```

  Só `critical` e `important` geram FAIL. Sem caso concreto, não há achado. Verifica também código desnecessário, duplicação do que já existe e testes que não testam nada.
- [ ] **Step 5: Reescrever `shadow-run/SKILL.md`:**
  1. Localizar a feature. Com mais de uma em `wip/` e sem ID, perguntar qual.
  2. Conferir que os arquivos das stories não têm mudanças locais; se tiverem, perguntar. Em `main` ou `master`, criar `feature/<ID>-<slug>`. Gravar `Base`.
  3. Montar as filas e definir o modo: flag, `Mode` já gravado, ou pergunta com as duas opções e a recomendação. Uma fila só ou `small`: avisar e seguir em `single`. Gravar `Mode`.
  4. Despachar os workers juntos, na mesma mensagem: um por fila até N, e a próxima fila quando um terminar. Em `single`, um worker por vez percorre as filas em sequência. Acima de 3 stories por worker, um novo assume o bloco seguinte, de preferência na troca de fila.
  5. Ao terminar cada fila, gravar `git diff <Base>..HEAD -- <files_changed da fila>` em `results/review-<n>.diff` e despachar o revisor. Em `single`, um revisor no fim. Em `small`, o próprio master lê o diff com os critérios do revisor.
  6. FAIL: devolver os achados ao **mesmo worker** (`SendMessage` no Claude Code, `send_message` no Antigravity); o mesmo revisor confere só a correção. Após 2 rodadas, um worker novo com modelo forte tenta uma vez. Se falhar, `[~]`.
  7. Marcar `[x]` assim que a revisão aprovar.
  8. Rodar build e testes completos e mostrar a saída real. Em `large`, conferir também as interfaces entre filas. Falha aqui volta ao worker dono do arquivo.
  9. Resumo: stories, commits, testes, bloqueios e próximo comando.

  Modelos no Claude Code, sempre explícitos em `model`: worker `sonnet`; revisor `sonnet`, ou `opus` se houver `Risk: high`; última tentativa `opus`. No Antigravity, omitir.
  Tabela anti-racionalização com: "corrijo eu mesmo, é rápido", "a correção é pequena, não precisa revisar", "um worker por story é mais seguro", "o worker disse que passou".
- [ ] **Step 6: Ver passar.** Run: `node --test "evals/*.test.mjs"`. Expected: PASS, com todos os cenários preenchidos.
- [ ] **Step 7: Commit.** `feat(dev-team)!: run stories by queue with one reviewer each`

### Task 5: Retomada e formato antigo

**Files:**
- Modify: `plugins/dev-team/skills/shadow-run/SKILL.md`
- Test: `evals/shadow.test.mjs`, `evals/scenarios.md`

**Interfaces:**
- Consumes: regras de retomada do contrato da Task 2.

- [ ] **Step 1: Escrever os cenários.** US-1 `[x]`, US-2 com resultado `done` sem revisão, US-3 e US-4 sem resultado: só US-3 e US-4 são implementadas, e US-2 entra na revisão. Formato antigo: nenhum agente, nada apagado, resposta cita `/shadow-plan`. Estático: a skill cita `spec_state.json` e `spec/root.md`.
- [ ] **Step 2: Ver falhar.** Run: `node --test "evals/*.test.mjs"`. Expected: FAIL.
- [ ] **Step 3: Ajustar a skill.** Antes de tudo, detectar formato antigo (`spec_state.json` ou `spec/root.md`) e STOP com a explicação. Resultado `done` sem revisão vai direto ao revisor.
- [ ] **Step 4: Ver passar.** Run: `node --test "evals/*.test.mjs"`. Expected: PASS, cenários preenchidos.
- [ ] **Step 5: Commit.** `feat(dev-team): resume interrupted runs and detect legacy state`

### Task 6: shadow-finish e shadow-docs

**Files:**
- Modify: `plugins/dev-team/skills/shadow-finish/SKILL.md`
- Modify: `plugins/dev-team/skills/shadow-docs/SKILL.md`
- Modify: `plugins/dev-team/agents/spec-writer.md`
- Delete: `plugins/dev-team/agents/spec-archivist.md`
- Test: `evals/shadow.test.mjs`, `evals/scenarios.md`

**Interfaces:**
- Consumes: `root.md` e `results/US-N.json` do contrato.
- Produces: `.shadow/features/<ID>-<slug>.md` com os títulos `## Summary`, `## Decisions`, `## Stories`, `## Commits`, `## Files changed`, `## Open shortcuts`. A shadow-docs lê `## Files changed`.

- [ ] **Step 1: Escrever as checagens e os cenários.** Estático: os seis títulos do arquivo aparecem na finish, a docs cita `## Files changed`, nenhuma cita `spec-archivist`. Cenários: tudo `[x]`; uma `[ ]`; uma `[~]`; falha ao escrever o arquivo, caso em que `wip/` não é apagada; atalho `shortcut:` em arquivo alterado.
- [ ] **Step 2: Ver falhar.** Run: `node --test "evals/*.test.mjs"`. Expected: FAIL.
- [ ] **Step 3: Reescrever a finish** na sessão: exigir todas `[x]`; escrever o arquivo a partir de `root.md` e dos resultados; procurar `shortcut:` nos arquivos alterados; confirmar que o arquivo existe e lista todas as stories; só então apagar `wip/<ID>-*`. Nunca alterar `counter` nem código.
- [ ] **Step 4: Ajustar a docs e o `spec-writer`:** usar `hyked-dev:spec-writer`, `model: sonnet` no Claude Code e ler `## Files changed`. Arquivo antigo sem essa seção: usar os caminhos citados no texto ou pedir a lista, sem inventar. Adicionar ao `spec-writer` Blocker Criteria e Anti-Rationalization Table.
- [ ] **Step 5: Remover `spec-archivist.md`, ver passar** com `node --test "evals/*.test.mjs"` e cenários preenchidos.
- [ ] **Step 6: Commit.** `feat(dev-team)!: archive features in session with changed files`

### Task 7: shadow-code no lugar da shadow-nano

**Files:**
- Create: `plugins/dev-team/skills/shadow-code/SKILL.md`
- Delete: `plugins/dev-team/skills/shadow-nano/SKILL.md`
- Test: `evals/shadow.test.mjs`, `evals/scenarios.md`

**Interfaces:**
- Consumes: skills `shadow-plan`, `shadow-run` e `shadow-finish`.
- Produces: `/shadow-code "Name" --desc="..." [--mode=...] [--parallel=N]` e `/shadow-code <ID>` para retomar.

- [ ] **Step 1: Escrever as checagens e os cenários.** Estático: a pasta `shadow-code/` existe, `shadow-nano/` não. Cenários: feature nova com 2 filas faz uma pergunta só; com 1 fila não oferece modo; retomar com ID no meio da run, ou só faltando a finish; story bloqueada para antes da finish.
- [ ] **Step 2: Ver falhar.** Run: `node --test "evals/*.test.mjs"`. Expected: FAIL.
- [ ] **Step 3: Escrever a skill.** Descrição dispara com "/shadow-code", "run the full shadow pipeline" e "plan and implement this feature". Conteúdo: carregar e seguir plan, run e finish em ordem, na própria sessão, sem agente intermediário e sem repetir regras delas. Uma pergunta única após o rascunho: aprovar em paralelo, aprovar em agente único, ajustar ou cancelar; com uma fila só, sem as opções de modo. Com ID, continuar da etapa em que os arquivos mostram que parou. Qualquer `[~]`: parar antes da finish e listar.
- [ ] **Step 4: Remover `shadow-nano/`.**
- [ ] **Step 5: Ver passar.** Run: `node --test "evals/*.test.mjs"`. Expected: PASS, cenários preenchidos, nenhum `todo` restante.
- [ ] **Step 6: Commit.** `feat(dev-team)!: replace shadow-nano with shadow-code`

### Task 8: Documentação e versão

**Files:**
- Modify: `README.md`, `CLAUDE.md`, `AGENTS.md`
- Modify: `plugins/dev-team/plugin.json`, `.claude-plugin/marketplace.json`

- [ ] **Step 1: Atualizar os três docs:** comandos, tabela de agents, árvore `.shadow/`, pipeline, formato de frontmatter real (`name` sem `shadow:` ou `hyked:`) e regra da finish para `[~]`. No README, uma nota de migração: `/shadow-nano` virou `/shadow-code`; terminar features abertas antes de atualizar.
- [ ] **Step 2: Versão `0.3.0`** no `plugin.json` do dev-team, na entrada `hyked-dev` e no marketplace. Trocar a sugestão `/shadow-nano` por `/shadow-code`.
- [ ] **Step 3: Procurar sobras.** Run: `git grep -nE "shadow-nano|nano-(plan|run|finish)|spec_state|review-agent|spec-architect|spec-archivist" -- . ":!docs" ":!evals"`. Expected: só a nota de migração e a detecção de formato antigo.
- [ ] **Step 4: Validar.** Run: `claude plugin validate .`, `claude plugin validate plugins/dev-team`, `agy plugin validate ./plugins/dev-team`. Expected: todos aprovados; o agy mostra `skills 6 · agents 3`.
- [ ] **Step 5: Commit.** `docs: document shadow-code pipeline and bump to 0.3.0`

### Task 9: Conferência final, sem gastar

**Files:**
- Modify: `docs/shadow-benchmark.md`

- [ ] **Step 1: Passo a passo completo** da feature de 15/12 (5 stories, 2 filas) pelo texto final das skills, nos dois modos. Contar agentes, modelos e perguntas, e comparar com a simulação.
- [ ] **Step 2: Rodar tudo.** `node --test "evals/*.test.mjs"`, `claude plugin validate .`, `agy plugin validate ./plugins/dev-team`. Expected: tudo aprovado.
- [ ] **Step 3: Registrar o que não foi provado:** nenhuma skill nova rodou com agentes reais. A prova vem na próxima feature que o usuário fizer de qualquer forma: rodar `node evals/usage.mjs` no log dela e comparar com a simulação. Conferir nela também o Antigravity, se for usado.
- [ ] **Step 4: Commit.** `docs(dev-team): record shadow cost simulation`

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

## Fora deste plano

- Restringir as ferramentas dos agents para diminuir a partida a frio. Pode render mais economia, mas os nomes diferem entre Claude Code e Antigravity, e nome errado pode travar o subagent no Antigravity.
- Worktree por fila.
- Conversão automática de `wip/` antigo.
