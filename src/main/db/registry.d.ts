export interface CompanyMeta {
    id: string;
    name: string;
    fileName: string;
    country: string;
    currency: string;
    logoPath?: string;
    createdAt: string;
}
export declare function companiesDir(): string;
export declare function listCompanies(): CompanyMeta[];
export declare function getCompany(id: string): CompanyMeta | undefined;
export declare function createCompany(input: {
    name: string;
    country: string;
    currency: string;
}): CompanyMeta;
export declare function updateCompanyMeta(id: string, patch: Partial<CompanyMeta>): CompanyMeta | undefined;
export declare function deleteCompanyMeta(id: string): void;
export declare function setLastOpenedCompany(id: string): void;
export declare function getLastOpenedCompanyId(): string | undefined;
