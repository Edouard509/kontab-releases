import { create } from 'zustand'

/**
 * Global reference exchange rate (HTG per 1 USD), shared read-only by any
 * screen that needs to show a currency conversion hint.
 *
 * This is NOT where a specific invoice/bill's own currency+rate lives —
 * those are per-document fields stored in the database (invoices.currency,
 * invoices.exchange_rate, ...) and stay as local component state on their
 * respective forms, because they're form data tied to one record, not
 * shared UI state. This store exists only for the "what's today's rate"
 * reference value that many screens want to read without each re-fetching
 * settings or re-rendering when it ticks. Seeded from settings.exchange_rate
 * on company load; Phase 4/5 can push live updates here as the
 * `exchange_rates` table (see schema.sql) gets dated entries.
 */
interface ExchangeRateState {
  rate: number
  setRate: (rate: number) => void
}

export const useExchangeRateStore = create<ExchangeRateState>((set) => ({
  rate: 1,
  setRate: (rate) => set({ rate })
}))
