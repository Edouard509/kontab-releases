import { ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import { openCompanyDb } from '../db/company'
import { round2, voidEntriesFor } from '../ledger/postingService'
import { postPayrollRunEntry } from '../ledger/documentPosting'
import type { Employee, IriTaxBracket, PayFrequency, PayrollLine, PayrollRun, SystemAccountRole } from '../../shared/types'

// ONA is a flat, long-standing statutory rate (not a DGI-revisable
// placeholder) - duplicated here rather than imported from seed.ts to keep
// main/ipc/*.ts from depending on main/db/seed.ts, which is a one-way
// "populate a fresh/upgrading company db" module, not a shared constants
// module. If this ever needs to change it changes in both places, but nothing
// currently reaches across that boundary the other way either.
const ONA_EMPLOYEE_RATE = 0.06
const ONA_EMPLOYER_RATE = 0.06

const PERIODS_PER_YEAR: Record<PayFrequency, number> = { monthly: 12, biweekly: 26, weekly: 52 }

interface PayrollRunInput {
  pay_date: string
  period_start: string
  period_end: string
  employee_ids?: string[]
}

function getIriBrackets(db: ReturnType<typeof openCompanyDb>, payDate: string): IriTaxBracket[] {
  // Brackets are versioned by effective_date (DGI revises them by decree);
  // use whichever "vintage" was in force on payDate, not just "the latest
  // ever seeded" - keeps old payroll runs reproducible if brackets change.
  const vintageRow = db
    .prepare('SELECT MAX(effective_date) as d FROM iri_tax_brackets WHERE effective_date <= ?')
    .get(payDate) as { d: string | null }
  if (!vintageRow.d) return []
  return db
    .prepare('SELECT * FROM iri_tax_brackets WHERE effective_date = ? ORDER BY bracket_order')
    .all(vintageRow.d) as IriTaxBracket[]
}

function getOfatmaRate(db: ReturnType<typeof openCompanyDb>, category: string): number {
  const row = db.prepare('SELECT rate FROM ofatma_risk_rates WHERE risk_category = ?').get(category) as
    | { rate: number }
    | undefined
  return row?.rate ?? 0
}

// IRI withholding: annualize this period's gross at the employee's pay
// frequency, run it through the progressive annual brackets, then divide
// the resulting annual tax back down to a per-period withholding. This is
// the standard method for a periodic withholding against an annual
// progressive tax - but see seed.ts's IRI_BRACKETS_PLACEHOLDER warning:
// the bracket figures themselves need confirming against the current DGI
// arrêté, and this formula's rounding/edge-case treatment hasn't been
// checked against an accountant either. Not for real payroll use as-is.
function computeAnnualIri(annualGross: number, brackets: IriTaxBracket[]): number {
  let tax = 0
  for (const b of brackets) {
    if (annualGross <= b.annual_min_htg) continue
    const upper = b.annual_max_htg ?? Infinity
    const taxableInBracket = Math.min(annualGross, upper) - b.annual_min_htg
    if (taxableInBracket > 0) tax = round2(tax + taxableInBracket * b.rate)
  }
  return tax
}

function computePayrollLine(
  employee: Employee,
  brackets: IriTaxBracket[],
  ofatmaRate: number
): Omit<PayrollLine, 'id' | 'run_id' | 'employee_id'> {
  const periodsPerYear = PERIODS_PER_YEAR[employee.pay_frequency]
  const gross = employee.base_salary_htg
  const annualGross = round2(gross * periodsPerYear)
  const annualIri = computeAnnualIri(annualGross, brackets)
  const iriWithheld = round2(annualIri / periodsPerYear)
  const onaEmployee = round2(gross * ONA_EMPLOYEE_RATE)
  const onaEmployer = round2(gross * ONA_EMPLOYER_RATE)
  const ofatmaEmployer = round2(gross * ofatmaRate)
  const netPay = round2(gross - onaEmployee - iriWithheld)
  return {
    gross_salary_htg: gross,
    iri_withheld_htg: iriWithheld,
    ona_employee_htg: onaEmployee,
    ona_employer_htg: onaEmployer,
    ofatma_employer_htg: ofatmaEmployer,
    other_deductions_htg: 0,
    net_pay_htg: netPay
  }
}

export function registerPayrollHandlers(): void {
  ipcMain.handle('payroll:runs:list', (_e, companyId: string) => {
    const db = openCompanyDb(companyId)
    return db.prepare('SELECT * FROM payroll_runs ORDER BY pay_date DESC').all() as PayrollRun[]
  })

  ipcMain.handle('payroll:runs:get', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    const run = db.prepare('SELECT * FROM payroll_runs WHERE id = ?').get(id) as PayrollRun | undefined
    if (!run) return undefined
    const lines = db.prepare('SELECT * FROM payroll_lines WHERE run_id = ?').all(id) as PayrollLine[]
    const employees = db.prepare('SELECT * FROM employees').all() as Employee[]
    const empMap = new Map(employees.map((e) => [e.id, e]))
    return { ...run, lines: lines.map((l) => ({ ...l, employee: empMap.get(l.employee_id) })) }
  })

  ipcMain.handle('payroll:runs:create', (_e, companyId: string, input: PayrollRunInput) => {
    const db = openCompanyDb(companyId)
    const employees = db.prepare('SELECT * FROM employees WHERE is_archived = 0').all() as Employee[]
    const selected = input.employee_ids?.length
      ? employees.filter((e) => input.employee_ids!.includes(e.id))
      : employees
    const brackets = getIriBrackets(db, input.pay_date)
    const id = randomUUID()

    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO payroll_runs (id, pay_date, period_start, period_end, status)
         VALUES (?, ?, ?, ?, 'draft')`
      ).run(id, input.pay_date, input.period_start, input.period_end)

      const insertLine = db.prepare(
        `INSERT INTO payroll_lines
         (id, run_id, employee_id, gross_salary_htg, iri_withheld_htg, ona_employee_htg, ona_employer_htg, ofatma_employer_htg, other_deductions_htg, net_pay_htg)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      for (const emp of selected) {
        const ofatmaRate = getOfatmaRate(db, emp.ofatma_risk_category)
        const line = computePayrollLine(emp, brackets, ofatmaRate)
        insertLine.run(
          randomUUID(),
          id,
          emp.id,
          line.gross_salary_htg,
          line.iri_withheld_htg,
          line.ona_employee_htg,
          line.ona_employer_htg,
          line.ofatma_employer_htg,
          line.other_deductions_htg,
          line.net_pay_htg
        )
      }
    })
    tx()

    return db.prepare('SELECT * FROM payroll_runs WHERE id = ?').get(id) as PayrollRun
  })

  ipcMain.handle('payroll:runs:finalize', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    db.prepare("UPDATE payroll_runs SET status = 'finalized' WHERE id = ? AND status = 'draft'").run(id)
    return db.prepare('SELECT * FROM payroll_runs WHERE id = ?').get(id) as PayrollRun
  })

  ipcMain.handle(
    'payroll:runs:markPaid',
    (_e, companyId: string, id: string, cashRole?: SystemAccountRole) => {
      const db = openCompanyDb(companyId)
      const tx = db.transaction(() => {
        db.prepare("UPDATE payroll_runs SET status = 'paid' WHERE id = ?").run(id)
        postPayrollRunEntry(db, id, cashRole ?? 'bank_htg')
      })
      tx()
      return db.prepare('SELECT * FROM payroll_runs WHERE id = ?').get(id) as PayrollRun
    }
  )

  ipcMain.handle('payroll:runs:delete', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    const tx = db.transaction(() => {
      voidEntriesFor(db, 'payroll_run', id)
      db.prepare('DELETE FROM payroll_lines WHERE run_id = ?').run(id)
      db.prepare('DELETE FROM payroll_runs WHERE id = ?').run(id)
    })
    tx()
    return true
  })
}
