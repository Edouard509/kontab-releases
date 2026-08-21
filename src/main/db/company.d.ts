import Database from 'better-sqlite3';
export declare function openCompanyDb(companyId: string): Database.Database;
export declare function closeCompanyDb(companyId: string): void;
export declare function closeAllDatabases(): void;
export declare function appDataRoot(): string;
