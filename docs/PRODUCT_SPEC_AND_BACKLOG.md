# Solar View — especificação, decisões e backlog

Status: **implementação em andamento**. Data: 2026-11-27. Repositório Git inicializado sem commit.

## 1. Objetivo

Acompanhar, em um PWA pessoal, o histórico mensal de energia solar por unidade consumidora (UC): energia consumida, energia injetada e saldo acumulado informado pelo usuário, com persistência no Google Planilhas e visualização em gráficos.

## 2. Perguntas feitas e respostas do responsável

| Pergunta | Resposta |
| --- | --- |
| Como integrar com o Google Planilhas? | Apps Script publicado como Web App; o responsável recebe o passo a passo do que precisa fazer. |
| Como obter o saldo acumulado? | Digitado manualmente. |
| Campos da UC e do registro? | Nome + ID único do PDF na UC; mês de referência e observação no registro; `createdAt` automático. Sem endereço. |
| Modelo de acesso? | Uso pessoal, sem login. |
| Bibliotecas? | Todas as selecionadas: Tailwind, RHF+Zod, Recharts, date-fns, react-query, Vitest+RTL, lucide-react, vite-plugin-pwa; usar skills globais de design system e frontend. |
| Comportamento offline? | Somente leitura (cache), sem fila de escrita. |
| Formato dos valores? | Decimal em kWh, digitação estilo app de banco (sem `,` nem `.`). |
| Casas decimais? | 2. |
| Saldo negativo? | Permitido. |
| Período dos gráficos? | Últimos 12 meses com seletor de UC. |
| Editar/excluir? | CRUD completo. |
| Planilha existente? | Não; propor estrutura do zero. |
| Tipo de exclusão? | Lógica (`deletedAt`). |
| ID do PDF editável? | Não. |
| Um registro por UC/mês? | Sim; reenvio atualiza o existente. |
| Saldo no gráfico? | Último valor informado em cada mês; não somar saldos. |
| Como proteger a Web App sem login? | Segredo simples configurado no app, validado pelo Apps Script. |
| Tela inicial? | `/historico`. |
| Cores do PWA? | Provisórias: `#ffffff` de fundo e `#0f172a` de tema. |
| Ícone do PWA? | Sol simples provisório, aprovado para instalação. |
| O que entra no contrato? | Tipos + contrato HTTP + schemas Zod; sem telas nem serviço HTTP. |
| Organização dos arquivos? | `features/units`, `features/readings` e contrato compartilhado em `src/lib`. |
| Limite da máscara? | 6 dígitos (`9.999,99 kWh`); caracteres extras ignorados na digitação, rejeitados no schema. |
| Formato de exibição? | pt-BR com milhar, duas casas e sufixo ` kWh`. |
| Consumo/injeção zero? | Permitidos; apenas negativos rejeitados. |
| URL e segredo? | URL em `VITE_APPS_SCRIPT_URL` no `.env`/Vercel, com `.env` ignorado pelo Git; segredo digitado no app e salvo no `localStorage`. |
| Roteiro Google? | Sim, criar `docs/APPS_SCRIPT_SETUP.md` com script e passos de publicação. |
| Resposta inválida? | Rejeitar com erro claro, sem usar dados parciais. |
| Rede? | Timeout de 8 s com até 2 repetições. |

## 3. Fluxos de uso previstos

1. **Cadastrar UC**: informar nome amigável e ID único lido do PDF. O ID não poderá ser alterado depois.
2. **Cadastrar/atualizar registro**: escolher UC e mês (`YYYY-MM`), digitar energia consumida, energia injetada, saldo acumulado (podendo ser negativo) e observação opcional. Se já existir registro para a UC naquele mês, o formulário edita o registro existente.
3. **Gerenciar dados**: editar nome da UC, editar registros e excluir UCs/registros com confirmação. Exclusão é lógica e remove apenas da visualização.
4. **Acompanhar histórico**: ver evolução de injetado/consumido/saldo dos últimos 12 meses, filtrar por UC e comparar UCs no mês selecionado.

## 4. Regras de dados e cálculo

- Energia e saldo são armazenados como **inteiros em centésimos de kWh**: `12345` = `123,45 kWh`; `5` = `0,05 kWh`. No formulário, o valor é formatado durante a digitação (`126830` → `1.268,30`).
- Máscara: aceitar dígitos e, somente no saldo, sinal de menos à frente, com no máximo **6 dígitos**; zeros à esquerda são removidos. O valor digitado é formatado para `123,45 kWh` na tela; nunca exigir que o usuário digite `,` ou `.`.
- Consumo e injeção `0` são válidos; negativos são rejeitados nesses campos. Saldo negativo é válido. Na exibição, usar pt-BR com separador de milhar e sufixo ` kWh`.
- `month` no formato `YYYY-MM`; mês atual como padrão nos formulários e no filtro histórico.
- `pdfId` obrigatório, único entre UCs não excluídas e imutável após criação.
- Chave de registro: (`unitId`, `month`) única entre registros não excluídos.
- `balanceKwh` é **informado**, nunca calculado pelo app; valores negativos são válidos e devem ser exibidos com sinal e cor/ícone de atenção, sem depender só de cor.
- Exclusão lógica preenche `deletedAt`; registros de UC excluída não aparecem nas listagens nem nos gráficos.
- `createdAt`/`updatedAt` em ISO 8601; `createdAt` gerado automaticamente, nunca digitado.
- Agregações para gráficos: soma por mês e UC de consumido/injetado; saldo é o **último valor informado em cada mês** (nunca somar saldos, porque são acumulados).

## 5. Modelo proposto (ainda não implementado)

- `Unit`: `id` (UUID), `pdfId`, `name`, `createdAt`, `updatedAt`, `deletedAt`.
- `Reading`: `id` (UUID), `unitId`, `month`, `consumedKwh`, `injectedKwh`, `balanceKwh`, `note`, `createdAt`, `updatedAt`, `deletedAt`.
- `AppMetadata`: `schemaVersion`, campos de controle mínimos.

Planilha (proposta): abas `Units`, `Readings`, `AppMetadata`, com cabeçalhos exatos e tipos validados pelo Apps Script. O front deve tratar colunas ausentes/inválidas como erro de contrato, não como zero silencioso.

## 6. Contrato Apps Script (proposta sujeita a aprovação)

Formato sugerido: uma Web App com `doGet` (leitura) e `doPost` (mutações), parâmetro `action`, corpo JSON e resposta JSON `{ ok: true, data }` ou `{ ok: false, error: { code, message } }`.

Ações propostas:

- `bootstrap`: devolve UCs e registros ativos (não excluídos) e `serverTime`.
- `unit.save`: cria/atualiza UC; valida `pdfId` imutável na edição e unicidade.
- `unit.delete`: exclusão lógica com `deletedAt`.
- `reading.save`: cria/atualiza registro por (`unitId`, `month`); valida UC ativa e tipos.
- `reading.delete`: exclusão lógica.

O Apps Script valida payload, tipos, limites e identificadores; o front valida formulários com Zod e normaliza a resposta antes de usar. Nenhuma regra visual no script.

O passo a passo completo, o código do Apps Script e a lista do que você precisa fazer estão em `docs/APPS_SCRIPT_SETUP.md`. O cliente já envia POST com `text/plain`, segredo no corpo, timeout de 8 s e 2 repetições; a URL vai em `VITE_APPS_SCRIPT_URL` e o segredo é digitado no app.

## 7. Interface e gráficos (proposta)

- Rotas: `/historico` (inicial), `/unidades`, `/unidades/nova`, `/unidades/:id/editar`, `/registros`, `/registros/novo`, `/registros/:id/editar` e `/ajustes`. Unidades, Registros e Histórico implementados com cards empilhados quando aplicável; criação/edição usam telas dedicadas, e `/ajustes` mostra apenas a chave de acesso e volta ao início após salvar.
- `/historico`: três gráficos de linha com evolução dos últimos 12 meses (consumido, injetado e saldo) para a UC selecionada e gráfico de barras comparando consumido/injetado entre UCs no mês escolhido. Filtro de UC e mês consistentes entre telas, com mês por nome + ano em `/registros` e no histórico.
- Sem dados: mostrar estado vazio com ação para cadastrar UC/registro. Sem conexão: dados em cache com aviso de somente leitura e ações de escrita desabilitadas.
- Formatação pt-BR, kWh com duas casas, datas por mês/ano; no formulário o valor aparece formatado enquanto o usuário digita. Em `/registros`, filtros ficam em bloco “Buscar registros” e os cards empilham rótulo/valor no mobile para evitar sobreposição. Avisos de sucesso foram removidos; erros e duplicidade permanecem. Campos de texto usam placeholders curtos com exemplos. Nas telas dedicadas de formulário, salvar ou cancelar retorna à listagem correspondente.
- Decisões visuais aprovadas após consultar as skills locais de design-system/ui-styling/ui-ux-pro-max/frontend-design: interface clara com verde de energia, tokens em três camadas, Tailwind 4 com `@theme`, mobile-first, contraste e foco visíveis, toque ≥ 44 px, sem scroll horizontal, sem enchimento decorativo.
- Navegação inferior fixa com 4 itens: Histórico, Registros, Unidades e Ajustes. Listas futuras em cards empilhados.

## 8. Backlog (tudo pendente de autorização)

1. ~~Configuração base aprovada: Tailwind 4 via plugin, roteamento, React Query, Vitest, PWA, `strict: true` no TS.~~ **Concluída em 2026-11-27.**
2. ~~Contrato e tipos do domínio (`Unit`, `Reading`, máscara/formatador).~~ **Concluído em 2026-11-27.**
3. ~~Serviço HTTP do Apps Script com normalização/validação de resposta.~~ **Concluído em 2026-11-27.**
4. ~~Base visual, navegação inferior, rotas e tela de segredo.~~ **Concluída em 2026-11-27.**
5. ~~Tela de unidades (listar/criar/editar/excluir com confirmação).~~ **Concluída em 2026-11-27.**
6. ~~Tela de registros (listar/criar/editar/excluir com filtro UC/mês).~~ **Concluída em 2026-11-27.**
7. ~~Tela de histórico com gráficos e filtros.~~ **Concluída em 2026-11-27.**
8. Cache/localização offline somente leitura e estados de erro/carregamento.
9. Testes unitários e de integração; lint, testes e build.
10. Documentação de como criar/publicar a planilha e o Apps Script; revisão de segurança antes de publicar.

### Configuração base concluída (2026-11-27)

- `strict: true` em `tsconfig.app.json`; `vitest.config.ts` incluído em `tsconfig.node.json`.
- Tailwind 4 via `@tailwindcss/vite` com `@import "tailwindcss"` em `src/index.css`; naquele momento o CSS do template ainda estava presente.
- `VitePWA` em `vite.config.ts`: manifesto pt-BR, `standalone` e ícones `icon.svg`/`icon-192.png`/`icon-512.png` gerados como sol provisório aprovado; cores atualizadas na etapa visual.
- `AppProviders` com `QueryClientProvider` e `BrowserRouter` aplicado em `src/main.tsx`; rotas declaradas na etapa visual.
- Vitest com jsdom e setup de `jest-dom`; `npm test` usa `--passWithNoTests` enquanto não existem testes.
- `index.html` com idioma pt-BR, título Solar View, `theme-color` e `apple-touch-icon`.
- Verificação executada: `npm run lint`, `npm test`, `npm run build` — todos com sucesso; build gerou service worker, manifesto e precache de 8 entradas.

### Contrato de domínio concluído (2026-11-27)

- Tipos: `src/features/units/types.ts` e `src/features/readings/types.ts`.
- Contrato HTTP tipado: `src/lib/api-contract.ts` com ações `bootstrap`, `unit.save`, `unit.delete`, `reading.save`, `reading.delete`, `ApiRequest`, `ApiResult<T>` e `ApiResponse<A>`.
- Máscara e formatação: `src/lib/energy.ts` (`sanitizeEnergyInput`, `energyInputToCents`, `centsToEnergyInput`, `formatEnergyInput`, `formatEnergy`, limite de 6 dígitos).
- Schemas Zod: `src/features/units/schemas.ts` e `src/features/readings/schemas.ts`.
- Testes: 3 arquivos, 20 testes, todos passando; script `test` agora é `vitest run`.
- Verificação executada: `npm run lint`, `npm test`, `npm run build` — todos com sucesso. Nenhum serviço HTTP, tela ou gráfico implementado.

### Serviço HTTP e integração Google concluídos (2026-11-27)

- `src/lib/api/client.ts`: POST único para todas as ações, `Content-Type: text/plain;charset=utf-8`, segredo no corpo, `redirect: follow`, timeout de 8 s, 2 repetições com backoff (300/600 ms) em erro de rede, timeout e HTTP 5xx; erros de negócio não repetem; mutações recebem `id` antes do envio para idempotência. O Apps Script foi ajustado para aceitar esse `id` como criação quando ainda não existe; é necessário reimplantar o `Code.gs` atualizado.
- `src/lib/api/schemas.ts`: validação Zod de cada resposta por ação; `pdfId` numérico vindo da planilha é normalizado para texto.
- `src/lib/api/config.ts`: URL pública via `VITE_APPS_SCRIPT_URL`; segredo digitado pelo usuário, salvo em `localStorage` (`solar-view:api-secret`).
- `docs/APPS_SCRIPT_SETUP.md`: planilha com abas `Units`, `Readings`, `AppMetadata`, script completo e instruções de implantação; segredo do lado Google em `PropertiesService`.
- Repositório Git inicializado; `.env` e `.env.*` ignorados, exceto `.env.example`. Nenhum commit foi criado.
- Testes: 5 arquivos, 30 testes passando; `npm run lint` e `npm run build` executados com sucesso.

### Base visual, navegação e segredo concluídos (2026-11-27)

- `src/index.css`: Tailwind 4 com tokens primitivos (`--palette-*`), semânticos (`@theme`) e de componente; interface clara com verde de energia, foco visível e `prefers-reduced-motion`.
- `src/app/AppLayout.tsx`: navegação inferior fixa com 4 itens e cabeçalho simples; `src/App.tsx` declara `/historico`, `/registros`, `/unidades`, `/ajustes` e as rotas dedicadas de formulário, com `/` redirecionando para `/historico`.
- `src/pages/SettingsPage.tsx`: segredo digitado com RHF+Zod, salvo em `localStorage` (`solar-view:api-secret`); remoção exige segunda confirmação; mensagens de status/erro acessíveis.
- `src/pages/PlaceholderPage.tsx`: reserva visual para Histórico e Registros, sem criar dados ou requisitos extras; Unidades passou a ter tela real na etapa seguinte.
- Template `src/App.css` e assets padrão removidos; `index.html` e manifesto PWA alinhados ao tema `#237a4b` e fundo `#f6f8f6`.
- Testes: 6 arquivos, 33 testes passando; `npm run lint` e `npm run build` executados com sucesso.

### CRUD de unidades concluído (2026-11-27)

- Decisões confirmadas: dados via Apps Script (`bootstrap`, `unit.save`, `unit.delete`); ordem padrão por `createdAt` decrescente; exclusão com diálogo de confirmação; sem segredo, redirecionar para `/ajustes`.
- `src/features/units/service.ts` e `src/features/units/hooks.ts`: leitura/filtragem/ordenação, criação, edição e exclusão com React Query; `retry: false` para não duplicar as repetições já feitas por `callApi`; cache atualizado após mutações.
- `src/features/units/components/`: formulário de criação, formulário de edição (somente nome; `pdfId` imutável) e diálogo nativo com foco inicial, Escape/backdrop e retorno de foco.
- `src/pages/UnitsPage.tsx`: cards empilhados em ordem decrescente de criação, com estados de carregamento, erro com nova tentativa, vazio, salvando, salvo e falha.
- `src/index.css`: tokens para botão de perigo e scrim do diálogo.
- Testes: 7 arquivos, 38 testes passando; `npm run lint` e `npm run build` executados com sucesso.

### CRUD de registros concluído (2026-11-27)

- Decisões confirmadas: ordem por mês decrescente e, em empate, por nome da UC; mês inicialmente com seletor nativo `YYYY-MM` (substituído por nome + ano na etapa de histórico); duplicidade UC+mês avisa e carrega os valores existentes; sem UC, aviso com link para `/unidades`.
- `src/features/readings/service.ts` e `src/features/readings/hooks.ts`: leitura via `bootstrap`, filtro de excluídos, criação/atualização e exclusão lógica via `reading.save`/`reading.delete`, com atualização do cache React Query.
- `src/features/readings/components/ReadingForm.tsx`: máscara de dígitos com `-` permitido no saldo, conversão para centésimos pelo schema Zod e aviso/preenchimento automático em caso de registro existente para a mesma UC e mês.
- `src/features/readings/components/ConfirmDeleteReadingDialog.tsx`: confirmação com diálogo nativo, foco inicial, Escape/backdrop e retorno de foco.
- `src/pages/ReadingsPage.tsx`: cards empilhados com consumido, injetado, saldo e observação; filtros por UC e mês; saldo negativo indicado por texto e cor; redirecionamento para `/ajustes` sem segredo.
- `src/App.tsx`: `/registros` usa a tela real; `PlaceholderPage` continua somente em `/historico`.
- Testes: 9 arquivos, 49 testes passando; `npm run lint`, `npm test` e `npm run build` executados com sucesso.

### Histórico e seletor de mês concluídos (2026-11-27)

- Decisões confirmadas: mês sem digitação, escolhido por nome + ano no formulário e no filtro de `/registros`; histórico dos últimos 12 meses até o mês atual; um gráfico por métrica; comparação de consumido/injetado entre UCs; seletor sem “Todas as UCs”; sem inventar valores para meses sem registro.
- `src/features/readings/components/MonthSelect.tsx` usa dois selects acessíveis e converte a escolha para `YYYY-MM`; `availableYears` e `latestReadingMonth` ficam em `src/features/readings/service.ts`.
- `src/features/history/service.ts` agrega consumo e injeção por mês e usa o último saldo informado; `MetricChart` e `ComparisonChart` usam Recharts com tooltip, legenda e eixos em kWh.
- `src/pages/HistoryPage.tsx` cobre carregamento, erro com nova tentativa, sem UC, sem registros, mês sem comparação e filtros por UC/mês; `src/App.tsx` passa a usar a tela real em `/historico`.
- Testes: 12 arquivos, 59 testes passando; `npm run lint`, `npm test` e `npm run build` executados com sucesso. Restam 1 aviso do React Compiler em `ReadingForm` (RHF) e 1 aviso de chunk grande no build.

### Ajustes de /registros concluídos (2026-11-27)

- Decisões confirmadas: últimos dois dígitos como centavos com formatação ao vivo; filtros em bloco “Buscar registros” com “Limpar filtros”; cards empilhados no celular.
- `src/lib/energy.ts` ganhou `formatEnergyInput`; o valor continua salvo em centésimos e o contrato com o Apps Script não mudou.
- `ReadingForm` mostra `1.268,30` com sufixo `kWh` separado do valor; `ReadingsPage` separou a busca e reformulou os cards com quebra controlada de texto.
- Testes: 12 arquivos, 61 testes passando; `npm run lint`, `npm test` e `npm run build` executados com sucesso. Mesmo aviso do React Compiler (RHF) e aviso de chunk grande.

### Feedbacks e placeholders concluídos (2026-11-27)

- Decisões confirmadas: remover somente mensagens de sucesso em UCs/registros; manter erros inline, aviso de duplicidade UC+mês e estados vazios/carregando; trocar explicações longas por placeholders com exemplos nos campos de texto.
- `UnitsPage` e `ReadingsPage` não mostram mais aviso de sucesso após criar/editar/excluir; diálogos e formulários fecham e a lista/cache já confirma a alteração.
- Placeholders incluem `UC João`, ID do PDF numérico, `126830`, `5000`, `-1234` e `leitura revisada`; o seletor de mês usa o exemplo curto `Novembro de 2026`. Erros continuam com `role="alert"`.
- Verificação executada: `npm run lint`, `npm test` (12 arquivos, 61 testes) e `npm run build` com sucesso; mesmo aviso do React Compiler (RHF) e aviso de chunk grande.

### Normalização de month concluída (2026-11-27)

- Problema relatado: retorno `ok:true` com `month` em ISO (`2026-11-01T03:00:00.000Z`), enquanto o contrato exige `YYYY-MM`; o bootstrap falhava em `INVALID_RESPONSE`.
- Decisão confirmada: corrigir front e Apps Script. `src/lib/api/schemas.ts` normaliza datas ISO/date-only antes da validação; o front passa a ler registros antigos gravados como data.
- O roteiro ganhou `formatMonthValue` em `readRows`, usando o fuso do script, e `writeRow` força formato de texto na coluna `month` para novas gravações.
- Verificação executada: `npm run lint`, `npm test` (12 arquivos, 62 testes) e `npm run build` com sucesso; mesmos avisos conhecidos.

### Tela de acesso simplificada concluída (2026-11-27)

- Decisões confirmadas: mostrar somente “chave de acesso”, sem detalhes técnicos da integração, e redirecionar para `/historico` após salvar.
- Título, rótulo, botões, erro e status foram simplificados; o campo usa placeholder `Digite sua chave`; remoção continua com confirmação.
- Verificação executada: `npm run lint`, `npm test` (12 arquivos, 63 testes) e `npm run build` com sucesso; mesmos avisos conhecidos.

### Telas dedicadas de criação/edição concluídas (2026-11-27)

- Decisões confirmadas: criar e editar em rotas próprias, sem formulários dentro das listagens; salvar ou cancelar retorna à listagem correspondente.
- `src/pages/UnitFormPage.tsx` e `src/pages/ReadingFormPage.tsx` gerenciam `create`/`edit`, redirecionam para `/ajustes` sem segredo e para a listagem quando o item de edição não existe; a tela de registro também avisa quando não há UC cadastrada.
- `UnitCreateForm`, `UnitEditForm` e `ReadingForm` passaram a ser formulários reutilizáveis, sem card/título próprios; `ReadingForm` não recebe mais `className`.
- `src/pages/UnitsPage.tsx` e `src/pages/ReadingsPage.tsx` agora apenas navegam às rotas dedicadas; botões “Nova unidade”, “Novo registro” e “Editar” abrem as telas separadas.
- Testes de navegação nas listagens e testes completos das telas de formulário foram adicionados. Verificação executada: `npm run lint`, `npm test` (14 arquivos, 72 testes) e `npm run build` com sucesso; mesmos avisos conhecidos.

## 9. Riscos e pendências

- **Aprovação obrigatória antes de novas implementações** (regra do `AGENTS.md`).
- O responsável informou que o bloqueio de CORS/segredo do Apps Script foi resolvido. A URL da Web App está em `VITE_APPS_SCRIPT_URL` no `.env` local, ignorado pelo Git; não foi registrada aqui uma execução automatizada de CRUD contra a planilha real.
- O `Code.gs` do roteiro foi corrigido para aceitar o UUID gerado no front como criação, normalizar `pdfId` numérico em texto e normalizar `month` gravado como data. A implantação atual só passará a funcionar depois que o responsável copiar o código atualizado e criar nova versão da Web App.
- IDs de PDF muito longos que já foram gravados como número na planilha podem ter perdido precisão; a normalização não recupera dígitos perdidos. Se isso acontecer, o valor deve ser digitado novamente na aba `Units` e na UC correspondente.
- O Apps Script não responde `OPTIONS`; o cliente usa `text/plain` para evitar preflight. A implantação pública como **Anyone** com **Execute as: Me** foi a correção orientada para o CORS.
- O valor do segredo vive em `localStorage` e na propriedade `SOLAR_VIEW_API_SECRET` do script; nunca foi colado nesta documentação.
- Histórico com gráficos foi implementado; cache offline somente leitura ainda não foi implementado.
- As telas `/registros` e `/registros/:id/editar` fazem duas chamadas `bootstrap` no carregamento (uma via `useUnits` e outra via `useReadings`); se necessário, unificar em uma única query antes de publicar.
- Identidade visual clara com verde de energia aplicada; o ícone de sol provisório continua instalável e pode ser refinado depois.
- `README.md` ainda é o texto padrão do Vite.
- `energyInputToCents` assume que a entrada já foi validada pelo schema; chamadas fora do formulário devem validar antes de converter.
- `vite-plugin-pwa@2` traz 4 avisos moderados do `npm audit` em dependências de build (`glob`/`minimatch` via `workbox-build`); produção (`--omit=dev`) sem avisos. Não executar `npm audit fix --force` sem autorização (reasinya `vite-plugin-pwa` para versão 1.x).
