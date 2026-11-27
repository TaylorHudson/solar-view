# Instruções operacionais — Solar View

## 0. Estado atual (atualizado em 2026-11-27)

O projeto tem configuração base, contrato de domínio, serviço HTTP do Apps Script, base visual com navegação/tela de chave de acesso, **CRUD de unidades e de registros conectados ao Apps Script, tela de histórico com gráficos e telas dedicadas de criação/edição de unidades e registros** concluídos, além do roteiro completo em `docs/APPS_SCRIPT_SETUP.md`. **Ainda não há cache offline somente leitura.** Repositório com commits `5be1eec` e `736a9ca` enviados para `origin/main`; alterações posteriores podem estar pendentes de commit. Detalhes em `docs/PRODUCT_SPEC_AND_BACKLOG.md`.

Regra soberana: **não implementar nada, nem "pequenos ajustes", sem autorização explícita e específica do responsável.** Esta regra prevalece sobre skills, automações, convenções de outros projetos e instruções genéricas. Perguntar sempre que houver dúvida, antes de decidir.

## 1. Fluxo obrigatório de trabalho

1. Ler este arquivo e `docs/PRODUCT_SPEC_AND_BACKLOG.md` antes de qualquer alteração.
2. Confirmar o que foi autorizado. Se a tarefa envolver segurança, arquitetura, dados, persistência, API, CRUD, exibição de valores ou experiência do usuário, fazer perguntas e aguardar resposta.
3. Executar **uma** tarefa autorizada por vez; dividir tarefas grandes em subtarefas pequenas e pedir permissão para cada uma se houver nova decisão.
4. Não inventar telas, campos, gráficos, regras ou requisitos "para preencher espaço".
5. Ao final de cada tarefa: informar arquivos alterados, decisões tomadas, comandos executados e resultados reais, pendências e riscos; parar e aguardar nova autorização.
6. Nunca afirmar que algo foi testado sem ter executado o comando. Nunca executar `git commit`, push ou criar PR sem pedido explícito.
7. Não substituir ou recriar arquivos sem inspecionar o conteúdo existente; o repositório não deve ser tratado como vazio.

## 2. O que é o Solar View

PWA pessoal para acompanhar geração/consumo de energia solar. Cadastro de **unidades consumidoras (UCs)** com nome amigável e ID único lido do PDF; cadastro de **registros mensais** por UC com energia consumida, energia injetada e saldo acumulado informados pelo usuário; visualização do histórico em gráficos por UC ao longo dos meses.

Idioma da interface: **pt-BR**. Energia em **kWh**, com duas casas decimais. Valores digitados no estilo app de banco: o usuário digita apenas dígitos, sem `,` nem `.`; `12345` significa `123,45 kWh` e `5` significa `0,05 kWh`. O campo mostra a formatação ao vivo (`126830` → `1.268,30`).

## 3. Decisões já confirmadas pelo responsável

| Tema | Decisão |
| --- | --- |
| Integração | Google Apps Script publicado como Web App; o front chama a URL por `fetch`. O responsável só recebe o passo a passo do que precisa criar/publicar. |
| Saldo acumulado | **Digitado manualmente**; o app não calcula nem substitui o valor informado. |
| Campos da UC | Nome amigável + ID único do PDF. Sem endereço. |
| Campos do registro | UC, mês de referência (`YYYY-MM`), energia consumida, energia injetada, saldo acumulado, observação opcional e `createdAt` automático. |
| Formato de entrada | Digitação sem vírgula/ponto; 2 casas decimais (`12345` → `123,45 kWh`), com formatação exibida durante a digitação (`126830` → `1.268,30`). |
| Casas decimais | 2 para todos os valores de energia/saldo. |
| Saldo negativo | Permitido (`-` antes dos dígitos, exibido com sinal e destaque de atenção). |
| Gráficos | Últimos 12 meses + seletor de UC; evolução temporal por UC e comparação entre UCs no mês. |
| Saldo no gráfico | Último valor informado em cada mês; nunca somar saldos acumulados. |
| Tela inicial | `/historico` (gráficos com filtro de UC). |
| Proteção da API | Segredo simples configurado pelo usuário no app e enviado ao Apps Script; nunca embutido no bundle. |
| CRUD | Completo para UCs e registros, com confirmação antes de excluir. |
| Exclusão | **Lógica** (`deletedAt`); nada é removido fisicamente da planilha. |
| Unicidade de registro | Uma UC por mês (`unitId` + `month`); novo envio atualiza o registro existente. |
| ID do PDF | Obrigatório, único e **imutável** após o cadastro da UC. |
| Acesso | Uso pessoal, **sem login**. |
| Offline | **Somente leitura**: cache dos últimos dados sincronizados; mutações desabilitadas sem conexão; sem fila de escrita. |
| Planilha | Estrutura a propor do zero; ainda não existe planilha nem ID de planilha. |
| Dependências | Tailwind CSS, React Hook Form + Zod, Recharts, date-fns, react-query, Vitest + Testing Library, lucide-react, vite-plugin-pwa. |
| Skills de design | Usar obrigatoriamente as skills globais de design system/frontend antes de qualquer trabalho de interface. |
| Identidade visual | Interface clara com verde de energia; fundo `#f6f8f6`, tema `#237a4b`. Substitui as cores provisórias do PWA. |
| Navegação | Barra inferior fixa com até 4 itens: Histórico, Registros, Unidades e Ajustes. |
| Listas | Cards empilhados (sem grade decorativa) quando as telas de dados forem implementadas. |
| Ícone PWA | Sol simples provisório, aprovado para tornar o app instalável; substituível na definição visual. |
| Máscara de energia | Máximo de 6 dígitos; entrada aceita apenas dígitos (e `-` no saldo), sem vírgula/ponto; valor formatado em pt-BR enquanto digita. |
| Valores zero | Consumo e injeção `0` são válidos; negativos são rejeitados nesses campos. |
| Formatação | pt-BR com separador de milhar, duas casas e sufixo ` kWh`; negativo com sinal de menos. |
| Escopo do contrato | Tipos + contrato HTTP + schemas Zod nesta etapa; organização por `features/units`, `features/readings` e contrato compartilhado em `src/lib`. |
| Configuração da API | URL em `VITE_APPS_SCRIPT_URL` no `.env`/Vercel; `.env` ignorado pelo Git. Segredo digitado no app e guardado só no `localStorage`. |
| Chamadas ao Apps Script | POST com corpo JSON em `text/plain`, segredo no corpo (Apps Script não expõe cabeçalhos), timeout de 8 s e até 2 repetições em falha transitória. |
| Apps Script | Roteiro completo em `docs/APPS_SCRIPT_SETUP.md`, com abas, validações, exclusão lógica e publicação da Web App. |

## 3.1 Configuração base concluída (2026-11-27)

- `tsconfig.app.json`: `strict: true`; `tsconfig.node.json`: inclui `vitest.config.ts`.
- `vite.config.ts`: plugins React, Tailwind 4 (`@tailwindcss/vite`) e `VitePWA` com manifesto `pt-BR`, `display: standalone` e ícones em `public/icon.svg`, `public/icon-192.png` e `public/icon-512.png`; cores depois atualizadas na seção 3.4.
- `src/index.css`: `@import "tailwindcss"`; naquele momento o CSS do template Vite ainda estava presente, sem identidade visual definida.
- `src/app/AppProviders.tsx`: `QueryClientProvider` + `BrowserRouter`, usados em `src/main.tsx`. Rotas declaradas depois, na seção 3.4.
- `vitest.config.ts` + `src/test/setup.ts`: jsdom e `@testing-library/jest-dom/vitest`; script `test` usa `--passWithNoTests` enquanto não há testes.
- `index.html`: `lang="pt-BR"`, título `Solar View`, `theme-color` e `apple-touch-icon`.
- Verificação executada: `npm run lint`, `npm test` e `npm run build` passaram; o build gerou `dist/sw.js`, `dist/manifest.webmanifest` e precache de 8 entradas.

## 3.2 Contrato de domínio concluído (2026-11-27)

- `src/features/units/types.ts`: `Unit`, `UnitCreateInput`, `UnitUpdateInput`; `src/features/readings/types.ts`: `Reading`, `ReadingInput`.
- `src/lib/api-contract.ts`: ações `bootstrap`, `unit.save`, `unit.delete`, `reading.save`, `reading.delete`; `ApiRequest`, `ApiDataByAction`, `ApiResult<T>`, `ApiResponse<A>`, `ApiErrorCode`.
- `src/lib/energy.ts`: `MAX_ENERGY_DIGITS = 6`, `sanitizeEnergyInput`, `energyInputToCents`, `centsToEnergyInput`, `formatEnergy`.
- `src/features/units/schemas.ts` e `src/features/readings/schemas.ts`: schemas Zod; conversão para centésimos, mês `YYYY-MM`, consumo/injeção ≥ 0, saldo negativo permitido, `note` até 500 caracteres.
- Testes unitários: `src/lib/energy.test.ts`, `src/features/units/schemas.test.ts`, `src/features/readings/schemas.test.ts` — 20 testes passaram. Script `test` agora é `vitest run`.
- Nesta etapa ainda não existiam leitura/escrita HTTP, cache offline, telas nem agregação; os itens seguintes foram concluídos nas seções 3.3 e 3.4.

## 3.3 Serviço HTTP concluído (2026-11-27)

- `src/lib/api/config.ts`: URL de `import.meta.env.VITE_APPS_SCRIPT_URL`; segredo em `localStorage` (`solar-view:api-secret`) com funções de leitura/escrita/limpeza.
- `src/lib/api/client.ts`: `callApi`, POST `text/plain;charset=utf-8` com `redirect: follow`, timeout de 8 s, 2 repetições com backoff em `NETWORK_ERROR`/`TIMEOUT`/`SERVER_ERROR`, id gerado para `unit.save`/`reading.save` e erros de negócio sem repetição.
- `src/lib/api/schemas.ts`: validação Zod de todas as respostas; `INVALID_RESPONSE` quando o formato é inesperado.
- `src/lib/api/errors.ts`: `ApiClientError`.
- `src/vite-env.d.ts`: tipagem de `VITE_APPS_SCRIPT_URL`; `.env.example` com o nome da variável; `.env` real ignorado pelo Git; `git init` executado sem commit.
- `docs/APPS_SCRIPT_SETUP.md`: passo a passo no Google, estrutura das abas, código `doGet`/`doPost`, segredo em propriedade do script e publicação.
- Testes: `src/lib/api/config.test.ts` e `src/lib/api/client.test.ts` cobrem configuração, corpo da requisição, validação, erro sem retry, retry em 503, id de mutação e timeout.

## 3.4 Base visual, navegação e segredo concluídos (2026-11-27)

- `src/index.css`: Tailwind 4 com tokens em três camadas (`--palette-*`, `@theme`, variáveis de componente), fundo claro, verde de energia, toque ≥ 44 px, foco visível e `prefers-reduced-motion`. CSS do template removido.
- `src/app/AppLayout.tsx`: cabeçalho, `Outlet` e navegação inferior fixa com 4 itens (Histórico, Registros, Unidades, Ajustes) usando ícones `lucide-react` confirmados como exportados pela versão instalada.
- `src/App.tsx`: rotas `/historico`, `/registros`, `/unidades` e `/ajustes`; `/` redireciona para `/historico`; rotas desconhecidas voltam para `/historico`.
- `src/pages/PlaceholderPage.tsx`: espaço reservado sem dados inventados para as três telas ainda não implementadas.
- `src/pages/SettingsPage.tsx`: formulário RHF+Zod para salvar/remover o segredo; remoção exige segunda confirmação; status acessível via `role="status"`; erro via `role="alert"`.
- `src/pages/SettingsPage.test.tsx`: 3 testes de salvamento, validação e remoção confirmada. `index.html` e `vite.config.ts` alinhados ao verde `#237a4b` e ao fundo `#f6f8f6`.
- Template `src/App.css` e assets padrão removidos. Verificação executada: `npm run lint`, `npm test` (33 testes) e `npm run build` — todos com sucesso.

## 3.5 CRUD de unidades concluído (2026-11-27)

- Decisões confirmadas antes da implementação: conectar ao Apps Script (`bootstrap`, `unit.save`, `unit.delete`); ordem padrão por `createdAt` decrescente; exclusão com diálogo de confirmação; sem segredo, redirecionar para `/ajustes`.
- `src/features/units/service.ts`: `fetchUnits` filtra `deletedAt !== null` e ordena do mais recente para o mais antigo; `saveUnit` e `deleteUnit` usam `callApi`. `sortUnitsByRecent` é puro e testável.
- `src/features/units/hooks.ts`: `useUnits`, `useSaveUnit` e `useDeleteUnit` com React Query; `retry: false` porque `callApi` já faz até 2 repetições; cache atualizado por `setQueryData` após salvar/excluir.
- `src/features/units/components/`: formulário de criação (nome + ID do PDF), formulário de edição (somente nome, ID imutável) e diálogo nativo `<dialog>` com foco inicial, Escape/backdrop para cancelar e retorno de foco ao botão de origem.
- `src/pages/UnitsPage.tsx`: cards empilhados, estados de carregamento/erro/vazio/salvando/salvo/falha, botões com rótulos acessíveis e avisos via `role="status"`/`role="alert"`.
- `src/index.css`: tokens de botão de perigo e cor de scrim para o diálogo; sem hex avulso nos componentes.
- `src/pages/UnitsPage.test.tsx`: 5 testes com `callApi` simulado, incluindo redirect sem segredo, ordenação, criação, edição sem alterar `pdfId` e exclusão confirmada. Verificação executada: `npm run lint`, `npm test` (38 testes) e `npm run build` — todos com sucesso.

## 3.6 CRUD de registros concluído (2026-11-27)

- Decisões confirmadas antes da implementação: ordem por mês decrescente com empate por nome da UC; mês inicialmente via `input type="month"` (substituído na seção 3.9); duplicidade UC+mês avisa e carrega os valores existentes para atualização; sem UC cadastrada, exibir aviso com link para `/unidades`.
- `src/features/readings/service.ts`: `currentMonth`, `formatMonth` em pt-BR com `timeZone: 'UTC'`, `sortReadingsByRecent`, `fetchReadings` (`bootstrap`, filtra `deletedAt`), `saveReading` e `deleteReading`.
- `src/features/readings/hooks.ts`: `useReadings`, `useSaveReading` e `useDeleteReading` com React Query, `retry: false` e cache atualizado por `setQueryData`; `src/lib/api-contract.ts` passa a usar `ReadingSaveInput`.
- `src/features/readings/components/ReadingForm.tsx`: UC, mês, energia consumida/injetada, saldo com `-` e observação; máscara de dígitos mantendo `-` isolado durante a digitação; conversão para centésimos via Zod; aviso e preenchimento automático quando o par UC+mês já existe.
- `src/features/readings/components/ConfirmDeleteReadingDialog.tsx`: diálogo nativo `<dialog>` com foco inicial, Escape/backdrop e retorno de foco.
- `src/pages/ReadingsPage.tsx`: cards empilhados, filtros por UC e mês, estados de carregamento/erro/vazio/salvando/salvo/falha; saldo negativo sinalizado por texto “Atenção:” e cor; sem segredo, redireciona para `/ajustes`.
- `src/App.tsx`: rota `/registros` passa a usar `ReadingsPage`; `PlaceholderPage` permanece apenas em `/historico`.
- Testes: `src/features/readings/service.test.ts` e `src/pages/ReadingsPage.test.tsx` cobrem data/ordenação, redirect, lista, sem UC, criação com centésimos, aviso de duplicidade, edição com `id`, exclusão confirmada e filtros. Total: 9 arquivos, 49 testes.

## 3.7 Correção do contrato de id no Apps Script (2026-11-27)

- Problema relatado: criar UC retornava `NOT_FOUND: Unidade não encontrada`. Causa: `callApi` gera UUID no cliente para idempotência, mas `saveUnit` tratava qualquer `id` como edição.
- Decisão confirmada: manter o `id` gerado no front e ajustar o Apps Script para criar com esse `id` quando ele ainda não existe, preservando idempotência.
- `docs/APPS_SCRIPT_SETUP.md`: `saveUnit` atualiza apenas quando a linha ativa existe; se o `id` não existe, cria com ele; `saveReading` adota o `id` do cliente na criação quando não há linha/vínculo UC+mês anterior.
- É necessário copiar o `Code.gs` atualizado para o projeto Google e criar nova versão da implantação; o usuário foi orientado a fazer isso.

## 3.8 Normalização de pdfId (2026-11-27)

- Problema relatado: `/registros` exibia `INVALID_RESPONSE: O Google Apps Script retornou dados no formato inesperado`. O bootstrap real trouxe `pdfId: 5892663014` como número, enquanto o schema exigia string.
- Decisão confirmada: normalizar para texto, sem mudar o valor na planilha; não foi aplicado formato de texto `@` na coluna.
- `src/lib/api/schemas.ts`: `pdfId` usa `z.coerce.string()` na resposta; `src/lib/api/schemas.test.ts` cobre o caso numérico.
- `docs/APPS_SCRIPT_SETUP.md`: `readRows` converte `pdfId` para `String` ao ler a aba `Units`.
- É necessário copiar o `Code.gs` atualizado e criar nova versão da implantação.

## 3.9 Histórico com gráficos e seletor de mês concluídos (2026-11-27)

- Decisões confirmadas antes da implementação: mês escolhido por nome + ano, sem digitação, no formulário e no filtro de `/registros`; histórico com últimos 12 meses terminando no mês atual; um gráfico de linha por métrica; comparação mensal com consumido e injetado; seletor apenas de UCs individuais; nenhuma série ou zero inventado.
- `src/features/readings/components/MonthSelect.tsx`: dois `<select>` acessíveis (`{label} — mês` e `{label} — ano`), com `YYYY-MM` gerado automaticamente; anos derivados dos registros e do ano atual, sem `Date` durante a renderização.
- `src/features/readings/service.ts`: `availableYears` e `latestReadingMonth` adicionados; `ReadingForm` e `ReadingsPage` passam a usar o novo seletor, incluindo opção “Todos os meses/anos” no filtro.
- `src/features/history/service.ts`: `last12Months`, `formatMonthShort`, `formatAxisEnergy`, `buildEvolutionSeries` e `buildComparisonSeries`; consumo/injeção somados, saldo igual ao último valor informado em cada mês.
- `src/features/history/components/MetricChart.tsx` e `ComparisonChart.tsx`: gráficos Recharts com tooltip, legenda, eixos em kWh e rótulos acessíveis; `src/pages/HistoryPage.tsx` mostra estados de carregamento, erro, vazio e gráficos com filtros por UC e mês.
- `src/App.tsx`: `/historico` usa `HistoryPage`; `PlaceholderPage` não é mais usada nas rotas.
- Testes: `src/features/history/service.test.ts` e `src/pages/HistoryPage.test.tsx`, além dos testes de registros ajustados. Total: 12 arquivos, 59 testes passando.
- Verificação executada: `npm run lint`, `npm test` e `npm run build` com sucesso; restam 1 aviso do React Compiler em `ReadingForm` (RHF) e 1 aviso de chunk grande no build. Nenhum commit criado.

## 3.10 Ajustes de /registros concluídos (2026-11-27)

- Decisões confirmadas: manter os dois últimos dígitos como centavos (`126830` → `1.268,30 kWh`) e mostrar isso no campo enquanto o usuário digita; separar os filtros em um bloco “Buscar registros” com botão “Limpar filtros”; empilhar rótulo e valor dos cards no celular para evitar sobreposição.
- `src/lib/energy.ts`: `formatEnergyInput` formata a entrada em pt-BR sem o sufixo; `formatEnergy` continua devolvendo o texto com ` kWh`. O valor salvo continua em centésimos, sem alteração de contrato.
- `src/features/readings/components/ReadingForm.tsx`: campo de energia com sufixo `kWh` fora do valor digitado e texto de ajuda com exemplo; RHF continua guardando apenas os dígitos.
- `src/pages/ReadingsPage.tsx`: bloco `Buscar registros` com estilo distinto e botão de limpar; cards com `flex-col` no mobile e rótulo/valor empilhados, `break-words` e botões fora do fluxo do texto.
- Testes atualizados em `src/lib/energy.test.ts` e `src/pages/ReadingsPage.test.tsx`. Total: 12 arquivos, 61 testes passando.
- Verificação executada: `npm run lint`, `npm test` e `npm run build` com sucesso; mesmo aviso do React Compiler (RHF) e aviso de chunk grande. Nenhum commit criado.

## 3.11 Feedbacks e placeholders concluídos (2026-11-27)

- Decisões confirmadas: remover somente mensagens de sucesso ao criar/editar/excluir UCs e registros; manter erros inline, aviso de duplicidade UC+mês e estados vazios/carregando; substituir ajudas longas por placeholders com exemplos nos campos de texto.
- `src/pages/UnitsPage.tsx` e `src/pages/ReadingsPage.tsx` não exibem mais `role="status"` de sucesso; os callbacks de salvamento/exclusão apenas fecham formulários/diálogos.
- `UnitCreateForm`, `UnitEditForm`, `ReadingForm` e `MonthSelect` usam exemplos curtos: `UC João`, ID do PDF numérico, `126830`, `5000`, `-1234`, `leitura revisada` e `Novembro de 2026`. O texto de ajuda dos campos de energia foi removido; erros continuam com `role="alert"`.
- O texto de ajuda dos campos de energia foi substituído por placeholders; RHF continua guardando apenas dígitos e o valor salvo permanece em centésimos.
- Verificação executada: `npm run lint`, `npm test` (12 arquivos, 61 testes) e `npm run build` com sucesso; restam o aviso do React Compiler em `ReadingForm.tsx:111` e o aviso de chunk grande. Nenhum commit criado.

## 3.12 Normalização de month concluída (2026-11-27)

- Problema relatado: o bootstrap vinha `ok:true`, mas `month` como `2026-11-01T03:00:00.000Z`, causando `INVALID_RESPONSE` em `/unidades` e `/registros` porque o schema exige `YYYY-MM`.
- Decisão confirmada: corrigir front e Apps Script. No front, `src/lib/api/schemas.ts` normaliza datas ISO/date-only para `YYYY-MM` antes da validação; `/unidades` e `/registros` passam a aceitar linhas antigas já gravadas como data.
- No roteiro `docs/APPS_SCRIPT_SETUP.md`, `formatMonthValue` converte datas do Sheets usando `Session.getScriptTimeZone()` e `readRows` normaliza a coluna `month`; `writeRow` aplica formato de texto `'` antes de gravar para evitar reconversão pelo Sheets.
- Teste adicionado em `src/lib/api/schemas.test.ts` com o formato exato do retorno relatado. Verificação executada: `npm run lint`, `npm test` (12 arquivos, 62 testes) e `npm run build` com sucesso; mesmos avisos conhecidos. Nenhum commit criado.
- É necessário copiar o `Code.gs` atualizado para o Google Apps Script e criar nova versão da implantação para a correção definitiva no servidor.

## 3.13 Tela de acesso simplificada concluída (2026-11-27)

- Decisões confirmadas: usar apenas linguagem de “chave de acesso”, sem termos técnicos da integração, e redirecionar para `/historico` com `replace: true` após salvar.
- `src/pages/SettingsPage.tsx`: título, rótulo, botões, erro e status falam apenas em chave; placeholder `Digite sua chave`; remoção continua exigindo confirmação.
- `src/pages/SettingsPage.test.tsx`: cobre redirect, erro de campo vazio, remoção confirmada e ausência de termos como Apps Script, navegador, planilha e `SOLAR_VIEW_API_SECRET`.
- Verificação executada: `npm run lint`, `npm test` (12 arquivos, 63 testes) e `npm run build` com sucesso; mesmos avisos conhecidos. Sem pendências de código desta tarefa.

## 3.14 Telas dedicadas de criação/edição concluídas (2026-11-27)

- Decisões confirmadas antes da implementação: criar e editar em rotas próprias, não dentro das listagens; salvar ou cancelar retorna à listagem correspondente.
- Novas rotas em `src/App.tsx`: `/unidades/nova`, `/unidades/:id/editar`, `/registros/novo` e `/registros/:id/editar`.
- `src/pages/UnitFormPage.tsx` e `src/pages/ReadingFormPage.tsx` recebem `mode: 'create' | 'edit'`, exigem segredo, redirecionam para `/ajustes` sem ele e para a listagem se o item de edição não existir. A tela de registro também mostra aviso com link para `/unidades` quando não há UC cadastrada.
- `UnitCreateForm`, `UnitEditForm` e `ReadingForm` foram refatorados como formulários reutilizáveis; `ReadingForm` não aceita mais `className` e não renderiza card/título próprios.
- `src/pages/UnitsPage.tsx` e `src/pages/ReadingsPage.tsx` apenas navegam para as telas dedicadas; formulários inline foram removidos.
- Testes adicionados: `src/pages/UnitFormPage.test.tsx` e `src/pages/ReadingFormPage.test.tsx`; testes de listagem passaram a cobrir a navegação.
- Verificação executada: `npm run lint`, `npm test` (14 arquivos, 72 testes) e `npm run build` com sucesso; restam o aviso do React Compiler em `ReadingForm.tsx:109` e o aviso de chunk grande. Commit criado após a verificação.

## 4. Arquitetura (parcialmente implementada)

- Frontend: React 19 + Vite 8 + TypeScript 7, `react-router-dom` para rotas, `@tanstack/react-query` para buscar/cachear dados, `react-hook-form` + Zod para formulários, `recharts` para gráficos, `date-fns` para mês/data, Tailwind CSS 4 via `@tailwindcss/vite`, `vite-plugin-pwa`, `lucide-react` para ícones.
- Backend único: Google Apps Script como Web App, com endpoint HTTP que lê/escreve o Google Planilhas e devolve JSON. Regras de apresentação, formatação, máscara de entrada e agregações ficam no frontend; o Apps Script valida estrutura, tipos, limites, unicidade e identificadores.
- Persistência: Google Planilhas. Abas propostas (sujeitas a aprovação): `Units`, `Readings`, `AppMetadata`.
- Chaves estáveis: `id` (UUID gerado no front) para cada UC e registro; `pdfId` é o identificador humano vindo do PDF e não muda.
- Valores em centésimos de kWh (inteiros) no trânsito e na planilha: `12345` = `123,45 kWh`. Formatação apenas na interface.
- Sem banco adicional, sem Service Account, sem Cloudflare Workers, sem login e sem infraestrutura paga sem autorização.

## 5. Modelo de dados proposto

`Unit`: `id`, `pdfId`, `name`, `createdAt`, `updatedAt`, `deletedAt`.

`Reading`: `id`, `unitId`, `month` (`YYYY-MM`), `consumedKwh`, `injectedKwh`, `balanceKwh`, `note`, `createdAt`, `updatedAt`, `deletedAt`.

`AppMetadata`: versão do contrato/esquema e outros metadados mínimos.

Regras: `pdfId` único entre UCs não excluídas; (`unitId`, `month`) único entre registros não excluídos; excluídos continuam na planilha mas não aparecem no app; saldo é sempre o informado, inclusive negativo.

## 6. Rotas

- `/unidades` — listar e excluir UCs; criação/edição nas rotas dedicadas (implementado).
- `/unidades/nova` — criar UC e voltar à listagem ao salvar/cancelar (implementado).
- `/unidades/:id/editar` — editar nome da UC e voltar à listagem ao salvar/cancelar (implementado).
- `/registros` — listar e excluir registros, com filtro por UC e mês (implementado).
- `/registros/novo` — criar registro e voltar à listagem ao salvar/cancelar (implementado).
- `/registros/:id/editar` — editar registro e voltar à listagem ao salvar/cancelar (implementado).
- `/historico` — gráficos dos últimos 12 meses com seletor de UC e comparação mensal entre UCs (implementado).
- `/ajustes` — configuração do segredo da API (implementado).

A rota inicial é `/historico`; `/` redireciona para ela. A navegação inferior fixa tem 4 itens. Não criar telas extras sem autorização.

## 7. Regras de implementação (quando autorizado)

- TypeScript estrito já ativado no `tsconfig.app.json`. Evitar `any`; usar `import type` por causa de `verbatimModuleSyntax`.
- Separar domínio em `src/features/units`, `src/features/readings`, `src/features/history`; manter `types`, `schemas`, `services`, `hooks` e `components` próximos ao domínio. API isolada da interface; componentes não fazem `fetch` diretamente.
- Schemas Zod para todos os formulários; validar `YYYY-MM`, inteiros em centésimos, limites, campos obrigatórios, `note` opcional, saldo negativo permitido e `pdfId` imutável na edição.
- Funções puras e testáveis para máscara de dígitos→centésimos, formatação pt-BR (`formatEnergyInput`/`formatEnergy` com `kWh`), agregação mensal e ordenação de UCs. Centralizar em `src/lib/`.
- React Query com cache persistido localmente apenas para leitura; sem escrita offline; estados de carregamento, erro, vazio, sem conexão, salvando, salvo e falha ao salvar com mensagens acionáveis.
- Antes de qualquer UI, consultar as skills globais e registrar as decisões visuais aprovadas:
  - `/home/taylor/.agents/skills/design-system/SKILL.md`
  - `/home/taylor/.agents/skills/ui-styling/SKILL.md`
  - `/home/taylor/.agents/skills/ui-ux-pro-max/SKILL.md`
  - `/home/taylor/.agents/skills/frontend-design/SKILL.md`
  - `/home/taylor/.agents/skills/design/SKILL.md` (agregador/roteamento)
- Tokens em três camadas (primitivo → semântico → componente), preferencialmente `@theme` no CSS com Tailwind 4; sem `tailwind.config.*` por hábito; sem hex avulso em componentes.
- Interface mobile-first, alvos de toque ≥ 44×44 px, sem scroll horizontal, foco visível, contraste ≥ 4,5:1, `prefers-reduced-motion`. Gráficos apenas com dados reais, com legenda/tooltip e acessibilidade; nunca inventar série.
- Não usar animação decorativa constante; evitar o kit genérico de cards arredondados, eyebrow em caixa alta e enchimento estético.
- Testes com Vitest + Testing Library para máscara/centésimos, formatação, schemas, unicidade UC+mês, agregação dos gráficos, contrato do serviço com `fetch` simulado, estados offline e fluxos de CRUD.
- Antes de declarar concluído: executar `npm run lint`, `npm test` e `npm run build` (quando existirem), corrigir erros introduzidos e registrar o que foi executado.

## 8. Segurança e publicação

- Nunca colocar credenciais, tokens administrativos ou segredos no bundle, em `.env` versionado nem no repositório.
- A URL do Web App não é autenticação. O segredo é digitado pelo usuário, guardado apenas no `localStorage`, enviado no corpo do POST e validado como propriedade do script; nunca pode virar `VITE_APPS_SECRET` nem entrar no bundle. `.env` e `.env.*` são ignorados; apenas `.env.example` é versionado.
- CORS não é controle de acesso; não compartilhar a planilha publicamente como "solução" padrão.
- O cache offline não deve guardar segredos nem dados desnecessários.
- Logs não devem expor valores ou identificadores sensíveis sem necessidade.

## 9. Documentação de referência

- `docs/PRODUCT_SPEC_AND_BACKLOG.md` — entendimento do produto, decisões, contrato proposto, pendências e backlog.
- `docs/APPS_SCRIPT_SETUP.md` — configuração no Google, script e publicação da Web App.
- `.env.example` — nome da variável de ambiente pública; nunca copiar o segredo para cá.
- `README.md` — texto padrão do Vite; ainda não atualizado.

---

Este arquivo é uma instrução operacional do repositório. **Decisões que mudam arquitetura, segurança, dados ou experiência do usuário exigem aprovação explícita antes da implementação.**
