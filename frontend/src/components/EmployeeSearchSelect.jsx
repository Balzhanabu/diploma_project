import { useState, useRef, useEffect } from 'react'

export default function EmployeeSearchSelect({
  employees = [],
  departments = [],
  value,
  onChange,
  placeholder = '— Выбрать сотрудника —',
  required = false,
  allowEmpty = true,
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const inputRef = useRef()
  const wrapRef = useRef()

  const selected = employees.find((e) => String(e.employee_id) === String(value))

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus()
  }, [open])

  const lower = search.toLowerCase()
  const filtered = search
    ? employees.filter(
        (e) =>
          e.full_name.toLowerCase().includes(lower) ||
          (e.position || '').toLowerCase().includes(lower)
      )
    : employees

  const deptMap = Object.fromEntries(departments.map((d) => [d.department_id, d]))

  // Group by department
  const groups = {}
  filtered.forEach((e) => {
    const key = e.department_id ?? '__no_dept__'
    if (!groups[key]) groups[key] = []
    groups[key].push(e)
  })

  // Sort departments: those with members first, no-dept last
  const deptKeys = Object.keys(groups).sort((a, b) => {
    if (a === '__no_dept__') return 1
    if (b === '__no_dept__') return -1
    const da = deptMap[parseInt(a)]
    const db2 = deptMap[parseInt(b)]
    return (da?.name || '').localeCompare(db2?.name || '', 'ru')
  })

  const select = (empId) => {
    onChange(empId)
    setOpen(false)
    setSearch('')
  }

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      {/* Trigger */}
      <div
        tabIndex={0}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => e.key === 'Enter' && setOpen(!open)}
        style={{
          padding: '9px 12px',
          border: `1px solid ${open ? 'var(--primary)' : 'var(--border)'}`,
          borderRadius: 6,
          cursor: 'pointer',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: '#fff',
          fontSize: 14,
          userSelect: 'none',
          minHeight: 38,
        }}
      >
        {selected ? (
          <span>
            {selected.full_name}
            {selected.position && (
              <span style={{ color: 'var(--text-muted)', fontSize: 12, marginLeft: 6 }}>
                {selected.position}
              </span>
            )}
          </span>
        ) : (
          <span style={{ color: '#9ca3af' }}>{placeholder}</span>
        )}
        <span style={{ color: 'var(--text-muted)', fontSize: 11, marginLeft: 8 }}>
          {open ? '▲' : '▼'}
        </span>
      </div>

      {/* Hidden native select for form validation */}
      {required && (
        <select
          value={value || ''}
          onChange={() => {}}
          required
          style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }}
          tabIndex={-1}
        >
          {value && <option value={value}>{selected?.full_name}</option>}
          {!value && <option value="" />}
        </select>
      )}

      {/* Dropdown */}
      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 200,
            background: '#fff',
            border: '1px solid var(--border)',
            borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,.15)',
            maxHeight: 340,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Search input */}
          <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
            <input
              ref={inputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по имени или должности..."
              style={{
                width: '100%',
                padding: '6px 10px',
                border: '1px solid var(--border)',
                borderRadius: 4,
                fontSize: 13,
                outline: 'none',
              }}
              onFocus={(e) => (e.target.style.borderColor = 'var(--primary)')}
              onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
            />
          </div>

          {/* List */}
          <div style={{ overflowY: 'auto', flex: 1 }}>
            {allowEmpty && value && (
              <div
                onClick={() => select('')}
                style={{
                  padding: '9px 14px',
                  cursor: 'pointer',
                  fontSize: 13,
                  color: 'var(--text-muted)',
                  borderBottom: '1px solid #f0f0f0',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '')}
              >
                — Не назначен —
              </div>
            )}

            {deptKeys.length === 0 && (
              <div style={{ padding: '20px 14px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                Сотрудники не найдены
              </div>
            )}

            {deptKeys.map((deptKey) => {
              const dept = deptKey === '__no_dept__' ? null : deptMap[parseInt(deptKey)]
              const members = groups[deptKey]
              return (
                <div key={deptKey}>
                  <div
                    style={{
                      padding: '5px 12px',
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#1d4ed8',
                      background: '#eff6ff',
                      textTransform: 'uppercase',
                      letterSpacing: 0.5,
                      borderBottom: '1px solid #dbeafe',
                    }}
                  >
                    {dept ? `[${dept.code}] ${dept.name}` : '— Без отдела —'}
                  </div>
                  {members.map((emp) => {
                    const isSelected = String(emp.employee_id) === String(value)
                    return (
                      <div
                        key={emp.employee_id}
                        onClick={() => select(String(emp.employee_id))}
                        style={{
                          padding: '8px 16px',
                          cursor: 'pointer',
                          fontSize: 13,
                          background: isSelected ? '#eff6ff' : '#fff',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          borderBottom: '1px solid #f9fafb',
                        }}
                        onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = '#f8fafc' }}
                        onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = '#fff' }}
                      >
                        <div>
                          <div style={{ fontWeight: isSelected ? 600 : 400 }}>{emp.full_name}</div>
                          {emp.position && (
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
                              {emp.position}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
                          {isSelected && <span style={{ color: '#16a34a', fontSize: 16 }}>✓</span>}
                          {emp.rating > 0 && (
                            <span style={{ fontSize: 10, color: '#f59e0b' }}>
                              ★ {Number(emp.rating).toFixed(1)}
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
