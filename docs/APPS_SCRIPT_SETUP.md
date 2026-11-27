# Google Planilhas + Apps Script — configuração do Solar View

Este documento descreve o que fazer no Google e o contrato que o front já espera. Nenhuma credencial deve ser colada no repositório.

## 1. Visão geral do fluxo

O front envia sempre um `POST` para a Web App do Apps Script com corpo JSON em `text/plain;charset=utf-8`:

```json
{ "action": "bootstrap", "secret": "segredo-digitado-no-app" }
```

O segredo vai **no corpo**, não em cabeçalho: o objeto `e` do Apps Script não expõe cabeçalhos personalizados. O tipo `text/plain` evita `OPTIONS`/preflight, que o Apps Script não responde. Use sempre a URL de implantação `/exec` e deixe o `fetch` seguir redirecionamentos (`redirect: 'follow'`), pois o `ContentService` responde por `script.googleusercontent.com`.

Respostas são sempre:

```json
{ "ok": true, "data": { } }
```

ou

```json
{ "ok": false, "error": { "code": "VALIDATION_ERROR", "message": "..." } }
```

Códigos possíveis: `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `UNAUTHORIZED`, `SERVER_ERROR`.

Ações aceitas: `bootstrap`, `unit.save`, `unit.delete`, `reading.save`, `reading.delete`. Não use as chaves reservadas `c` nem `sid` no JSON.

## 2. O que você precisa fazer no Google

1. Crie uma planilha no Google Sheets e copie o ID que aparece na URL (entre `/d/` e `/edit`).
2. Abra **Extensões → Apps Script**.
3. Substitua o conteúdo de `Code.gs` pelo código da seção 4 e preencha `SPREADSHEET_ID`.
4. Execute a função `setupSpreadsheet` uma vez no editor e autorize o acesso à planilha.
5. Em **Projeto → Propriedades → Propriedades do script**, crie `SOLAR_VIEW_API_SECRET` com um segredo longo e aleatório.Não use o mesmo segredo em outro serviço.
6. Em **Implantar → Nova implantação → Web app**: executar como **Eu**; acesso: **Qualquer pessoa**. A proteção é o segredo no corpo da requisição, não o sigilo da URL.
7. Copie a URL `/exec` e coloque no `.env` local: `VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/SEU_ID/exec`.
8. Publique a URL da implantação também como variável de ambiente `VITE_APPS_SCRIPT_URL` na Vercel. O segredo **não** vai para a Vercel nem para o bundle: ele é digitado no app e guardado apenas no `localStorage` do navegador.
9. Teste pelo terminal antes de testar no navegador:

```bash
curl -L "$VITE_APPS_SCRIPT_URL" \
  -H 'Content-Type: text/plain;charset=utf-8' \
  -d '{"action":"bootstrap","secret":"SEU_SEGREDO"}'
```

Se o navegador bloquear a resposta cross-origin mesmo com `text/plain`, será preciso autorizar uma função proxy na Vercel; isso muda a arquitetura e deve ser decidido antes da implementação.

## 3. Estrutura da planilha

Aba `Units`: `id`, `pdfId`, `name`, `createdAt`, `updatedAt`, `deletedAt`.

Aba `Readings`: `id`, `unitId`, `month`, `consumedKwh`, `injectedKwh`, `balanceKwh`, `note`, `createdAt`, `updatedAt`, `deletedAt`.

Aba `AppMetadata`: `key`, `value`.

Tipos e regras:

- `id`: UUID gerado no front (`crypto.randomUUID()`) para idempotência; se não encontrado, `unit.save`/`reading.save` criam com esse `id`. Sem `id`, o Apps Script gera outro.
- `pdfId`: identificador único lido do PDF; imutável após criação. A planilha pode devolver números; `readRows` converte para texto e o front também normaliza.
- `month`: `YYYY-MM`; se a aba já gravou datas, `readRows` converte para `YYYY-MM` e `writeRow` força formato de texto nas gravações seguintes.
- `consumedKwh`, `injectedKwh`, `balanceKwh`: inteiros em centésimos de kWh; consumo e injeção `>= 0`; saldo pode ser negativo; limite absoluto `999999`.
- `note`: texto opcional, até 500 caracteres.
- `createdAt`, `updatedAt`, `deletedAt`: ISO 8601; `deletedAt` vazio significa ativo.
- Exclusão é lógica: linha permanece com `deletedAt` preenchido e nunca é apagada.
- Uma UC ativa por `pdfId` e um registro ativo por (`unitId`, `month`).

## 4. Código do Apps Script

```javascript
const SPREADSHEET_ID = 'COLOQUE_O_ID_DA_PLANILHA_AQUI'
const API_SECRET_PROPERTY = 'SOLAR_VIEW_API_SECRET'

const HEADERS = {
  Units: ['id', 'pdfId', 'name', 'createdAt', 'updatedAt', 'deletedAt'],
  Readings: [
    'id',
    'unitId',
    'month',
    'consumedKwh',
    'injectedKwh',
    'balanceKwh',
    'note',
    'createdAt',
    'updatedAt',
    'deletedAt',
  ],
  AppMetadata: ['key', 'value'],
}

function doGet() {
  return reply({ ok: true, data: { status: 'ok' } })
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return reply({
        ok: false,
        error: { code: 'VALIDATION_ERROR', message: 'Corpo da requisição vazio' },
      })
    }

    const payload = JSON.parse(e.postData.contents)
    const expectedSecret = PropertiesService.getScriptProperties().getProperty(API_SECRET_PROPERTY)

    if (!expectedSecret || payload.secret !== expectedSecret) {
      return reply({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Segredo inválido' } })
    }

    return reply({ ok: true, data: handleAction(payload) })
  } catch (error) {
    return reply({
      ok: false,
      error: {
        code: error.code || 'SERVER_ERROR',
        message: error.message || 'Erro no servidor',
      },
    })
  }
}

function setupSpreadsheet() {
  const spreadsheet = getSpreadsheet()
  Object.keys(HEADERS).forEach(function (name) {
    let sheet = spreadsheet.getSheetByName(name)
    if (!sheet) {
      sheet = spreadsheet.insertSheet(name)
      sheet.appendRow(HEADERS[name])
    }
  })
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(
    ContentService.MimeType.JSON,
  )
}

function handleAction(payload) {
  switch (payload.action) {
    case 'bootstrap':
      return bootstrap()
    case 'unit.save':
      return saveUnit(payload.unit)
    case 'unit.delete':
      return deleteRow('Units', payload.id)
    case 'reading.save':
      return saveReading(payload.reading)
    case 'reading.delete':
      return deleteRow('Readings', payload.id)
    default:
      return fail('VALIDATION_ERROR', 'Ação desconhecida')
  }
}

function getSpreadsheet() {
  if (SPREADSHEET_ID.indexOf('COLOQUE') === 0) {
    return fail('SERVER_ERROR', 'SPREADSHEET_ID não foi preenchido')
  }
  return SpreadsheetApp.openById(SPREADSHEET_ID)
}

function getSheet(name) {
  const spreadsheet = getSpreadsheet()
  let sheet = spreadsheet.getSheetByName(name)
  if (!sheet) {
    sheet = spreadsheet.insertSheet(name)
    sheet.appendRow(HEADERS[name])
  }
  return sheet
}

function formatMonthValue(value) {
  if (value === '' || value === null || typeof value === 'undefined') return ''
  if (value instanceof Date) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM')
  }
  const text = String(value)
  const match = text.match(/^(\d{4})-(\d{2})(?:-|$)/)
  return match ? match[1] + '-' + match[2] : text
}

function readRows(sheetName) {
  const sheet = getSpreadsheet().getSheetByName(sheetName)
  if (!sheet) return []

  const matrix = sheet.getDataRange().getValues()
  if (matrix.length < 2) return []

  const headers = matrix[0]
  return matrix
    .slice(1)
    .filter(function (row) {
      return row.some(function (cell) {
        return cell !== '' && cell !== null
      })
    })
    .map(function (row) {
      const record = {}
      headers.forEach(function (header, index) {
        const value = row[index]
        record[header] =
          sheetName === 'Readings' && header === 'month'
            ? formatMonthValue(value)
            : value instanceof Date
              ? value.toISOString()
              : value
      })
      record.deletedAt = record.deletedAt || null
      if (sheetName === 'Units' && record.pdfId !== '' && record.pdfId !== null) {
        record.pdfId = String(record.pdfId)
      }
      if (sheetName === 'Readings') {
        record.consumedKwh = Number(record.consumedKwh)
        record.injectedKwh = Number(record.injectedKwh)
        record.balanceKwh = Number(record.balanceKwh)
      }
      return record
    })
}

function findRowIndex(sheetName, id) {
  const matrix = getSheet(sheetName).getDataRange().getValues()
  const idColumn = matrix[0].indexOf('id')

  for (let i = 1; i < matrix.length; i += 1) {
    if (matrix[i][idColumn] === id) return i + 1
  }
  return -1
}

function writeRow(sheetName, record, rowIndex) {
  const headers = HEADERS[sheetName]
  const values = headers.map(function (header) {
    return record[header] === null ? '' : record[header]
  })
  const sheet = getSheet(sheetName)
  if (sheetName === 'Readings') {
    const monthColumn = headers.indexOf('month') + 1
    const targetRow = rowIndex === -1 ? sheet.getLastRow() + 1 : rowIndex
    sheet.getRange(targetRow, monthColumn, 1, 1).setNumberFormat('@')
  }

  if (rowIndex === -1) {
    sheet.appendRow(values)
  } else {
    sheet.getRange(rowIndex, 1, 1, headers.length).setValues([values])
  }
}

function bootstrap() {
  const units = readRows('Units').filter(function (unit) {
    return !unit.deletedAt
  })
  const activeIds = Object.create(null)
  units.forEach(function (unit) {
    activeIds[unit.id] = true
  })

  const readings = readRows('Readings').filter(function (reading) {
    return !reading.deletedAt && activeIds[reading.unitId]
  })

  return { units: units, readings: readings, serverTime: new Date().toISOString() }
}

function saveUnit(input) {
  if (!input || typeof input !== 'object') return fail('VALIDATION_ERROR', 'Unidade inválida')

  const name = requireText(input.name, 'nome', 80)
  const pdfId = requireText(input.pdfId, 'ID do PDF', 40)
  const now = new Date().toISOString()
  const id = input.id === undefined || input.id === '' ? '' : requireUuid(input.id, 'id')
  const units = readRows('Units')
  const current = id
    ? units.find(function (unit) {
        return unit.id === id
      })
    : null

  if (current && current.deletedAt) return fail('NOT_FOUND', 'Unidade não encontrada')

  if (current) {
    if (current.pdfId !== pdfId) {
      return fail('CONFLICT', 'O ID do PDF não pode ser alterado')
    }

    const updated = {
      id: current.id,
      pdfId: current.pdfId,
      name: name,
      createdAt: current.createdAt,
      updatedAt: now,
      deletedAt: null,
    }
    writeRow('Units', updated, findRowIndex('Units', current.id))
    return updated
  }

  const duplicate = units.find(function (unit) {
    return !unit.deletedAt && unit.pdfId === pdfId
  })
  if (duplicate) return fail('CONFLICT', 'Já existe unidade com esse ID do PDF')

  const created = {
    id: id || Utilities.getUuid(),
    pdfId: pdfId,
    name: name,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }
  writeRow('Units', created, -1)
  return created
}

function saveReading(input) {
  if (!input || typeof input !== 'object') return fail('VALIDATION_ERROR', 'Registro inválido')

  const unitId = requireUuid(input.unitId, 'unidade')
  const month = requireMonth(input.month)
  const consumedKwh = requireCents(input.consumedKwh, 'energia consumida', false)
  const injectedKwh = requireCents(input.injectedKwh, 'energia injetada', false)
  const balanceKwh = requireCents(input.balanceKwh, 'saldo acumulado', true)
  const note = typeof input.note === 'string' ? input.note.trim().slice(0, 500) : ''
  const id = input.id === undefined || input.id === '' ? '' : requireUuid(input.id, 'id')
  const now = new Date().toISOString()

  const unit = readRows('Units').find(function (candidate) {
    return candidate.id === unitId && !candidate.deletedAt
  })
  if (!unit) return fail('NOT_FOUND', 'Unidade não encontrada')

  const readings = readRows('Readings')
  const current = id
    ? readings.find(function (reading) {
        return reading.id === id
      })
    : null
  if (current && current.deletedAt) return fail('NOT_FOUND', 'Registro não encontrado')

  let target = current || null
  if (!target) {
    target = readings.find(function (reading) {
      return !reading.deletedAt && reading.unitId === unitId && reading.month === month
    })
  }

  const conflict = readings.find(function (reading) {
    return (
      !reading.deletedAt &&
      reading.unitId === unitId &&
      reading.month === month &&
      (!target || reading.id !== target.id)
    )
  })
  if (conflict) return fail('CONFLICT', 'Já existe registro para esta unidade no mês')

  const reading = {
    id: target ? target.id : id || Utilities.getUuid(),
    unitId: unitId,
    month: month,
    consumedKwh: consumedKwh,
    injectedKwh: injectedKwh,
    balanceKwh: balanceKwh,
    note: note,
    createdAt: target ? target.createdAt : now,
    updatedAt: now,
    deletedAt: null,
  }
  writeRow('Readings', reading, target ? findRowIndex('Readings', target.id) : -1)
  return reading
}

function deleteRow(sheetName, id) {
  requireUuid(id, 'id')
  const now = new Date().toISOString()
  const rows = readRows(sheetName)
  const row = rows.find(function (item) {
    return item.id === id && !item.deletedAt
  })
  if (!row) return fail('NOT_FOUND', 'Registro não encontrado')

  const updated = {}
  Object.keys(row).forEach(function (key) {
    updated[key] = row[key]
  })
  updated.deletedAt = now
  updated.updatedAt = now
  writeRow(sheetName, updated, findRowIndex(sheetName, id))
  return { id: id }
}

function requireText(value, field, maxLength) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    return fail('VALIDATION_ERROR', 'Campo ' + field + ' inválido')
  }
  return value.trim()
}

function requireUuid(value, field) {
  const pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  if (typeof value !== 'string' || !pattern.test(value)) {
    return fail('VALIDATION_ERROR', 'Campo ' + field + ' inválido')
  }
  return value
}

function requireMonth(value) {
  if (typeof value !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    return fail('VALIDATION_ERROR', 'Mês inválido')
  }
  return value
}

function requireCents(value, field, allowNegative) {
  if (!Number.isInteger(value) || Math.abs(value) > 999999 || (!allowNegative && value < 0)) {
    return fail('VALIDATION_ERROR', 'Campo ' + field + ' inválido')
  }
  return value
}

function fail(code, message) {
  throw Object.assign(new Error(message), { code: code })
}
```

## 5. O que já existe no front

- `src/lib/api/config.ts`: lê `VITE_APPS_SCRIPT_URL` e guarda o segredo digitado em `localStorage` (`solar-view:api-secret`).
- `src/lib/api/client.ts`: POST com timeout de 8 s, até 2 repetições em falha de rede/HTTP 5xx/timeout, e id de mutação gerado antes do envio para tornar repetições seguras.
- `src/lib/api/schemas.ts`: valida todas as respostas com Zod e converte `pdfId` numérico da planilha para texto; formato inválido gera `INVALID_RESPONSE` sem usar dados parciais.
- `src/lib/api/errors.ts`: `ApiClientError` com os códigos do contrato.
- A tela `/unidades` usa `bootstrap`, `unit.save` e `unit.delete`; exige segredo configurado em `/ajustes` e ordena as UCs ativas da mais recente para a mais antiga.

A tela de configuração está disponível em `/ajustes`. Se preferir, o segredo também pode ser definido no console do navegador:

```javascript
localStorage.setItem('solar-view:api-secret', 'SEU_SEGREDO')
```

Na tela de ajustes, a remoção exige uma segunda confirmação antes de apagar o valor do `localStorage`.
