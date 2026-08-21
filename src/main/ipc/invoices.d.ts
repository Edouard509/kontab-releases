import { openCompanyDb } from '../db/company';
import type { Invoice } from '../../shared/types';
declare function round2(n: number): number;
declare function deriveStatus(total: number, amountPaid: number, dueDate: string | null, explicit?: Invoice['status']): Invoice['status'];
export declare function refreshOverdueStatuses(db: ReturnType<typeof openCompanyDb>): void;
export declare function registerInvoiceHandlers(): void;
export { deriveStatus, round2 };
