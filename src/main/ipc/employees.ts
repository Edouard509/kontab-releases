import { ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import { openCompanyDb } from '../db/company'
import type { Employee } from '../../shared/types'

type EmployeeInput = Omit<Employee, 'id' | 'created_at' | 'is_archived'>

export function registerEmployeeHandlers(): void {
  ipcMain.handle('employees:list', (_e, companyId: string) => {
    const db = openCompanyDb(companyId)
    return db
      .prepare('SELECT * FROM employees WHERE is_archived = 0 ORDER BY last_name, first_name')
      .all() as Employee[]
  })

  ipcMain.handle('employees:get', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    return db.prepare('SELECT * FROM employees WHERE id = ?').get(id) as Employee | undefined
  })

  ipcMain.handle('employees:create', (_e, companyId: string, input: EmployeeInput) => {
    const db = openCompanyDb(companyId)
    const id = randomUUID()
    db.prepare(
      `INSERT INTO employees (id, first_name, last_name, nif, cin, hire_date, termination_date, base_salary_htg, pay_frequency, ofatma_risk_category)
       VALUES (@id, @first_name, @last_name, @nif, @cin, @hire_date, @termination_date, @base_salary_htg, @pay_frequency, @ofatma_risk_category)`
    ).run({ id, ...input })
    return db.prepare('SELECT * FROM employees WHERE id = ?').get(id) as Employee
  })

  ipcMain.handle(
    'employees:update',
    (_e, companyId: string, id: string, input: Partial<EmployeeInput>) => {
      const db = openCompanyDb(companyId)
      const existing = db.prepare('SELECT * FROM employees WHERE id = ?').get(id) as Employee
      const merged = { ...existing, ...input }
      db.prepare(
        `UPDATE employees SET first_name=@first_name, last_name=@last_name, nif=@nif, cin=@cin,
         hire_date=@hire_date, termination_date=@termination_date, base_salary_htg=@base_salary_htg,
         pay_frequency=@pay_frequency, ofatma_risk_category=@ofatma_risk_category WHERE id=@id`
      ).run(merged)
      return db.prepare('SELECT * FROM employees WHERE id = ?').get(id) as Employee
    }
  )

  ipcMain.handle('employees:archive', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    db.prepare('UPDATE employees SET is_archived = 1 WHERE id = ?').run(id)
    return true
  })
}
