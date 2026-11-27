interface MonthSelectProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  years: number[]
  allowEmpty?: boolean
  invalid?: boolean
}

const monthNames = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

export function MonthSelect({
  id,
  label,
  value,
  onChange,
  years,
  allowEmpty = false,
  invalid = false,
}: MonthSelectProps) {
  const yearOptions = years
  const selectedYear = value.slice(0, 4)
  const selectedMonth = value.slice(5, 7)
  const fallbackYear = yearOptions.length === 0 ? '' : String(yearOptions[0])

  const emit = (year: string, month: string) => {
    if (month === '' || year === '') {
      onChange('')
      return
    }
    onChange(`${year}-${month}`)
  }

  return (
    <div>
      <span className="block text-sm font-medium" id={`${id}-label`}>
        {label}
      </span>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <select
          className="field"
          aria-label={`${label} — mês`}
          aria-invalid={invalid}
          value={selectedMonth}
          onChange={(event) => emit(selectedYear || fallbackYear, event.target.value)}
        >
          {allowEmpty && <option value="">Todos os meses</option>}
          {monthNames.map((name, index) => (
            <option key={name} value={String(index + 1).padStart(2, '0')}>
              {name}
            </option>
          ))}
        </select>
        <select
          className="field"
          aria-label={`${label} — ano`}
          aria-invalid={invalid}
          value={selectedYear}
          onChange={(event) => emit(event.target.value, selectedMonth)}
        >
          {allowEmpty && <option value="">Todos os anos</option>}
          {yearOptions.map((year) => (
            <option key={year} value={String(year)}>
              {year}
            </option>
          ))}
        </select>
      </div>
      <p className="mt-1 text-sm text-ink-soft">Ex.: Novembro de 2026.</p>
    </div>
  )
}
