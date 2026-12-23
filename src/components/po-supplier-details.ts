export type SupplierContactFields = {
  company: string;
  vat: string;
  contact: string;
  phone: string;
  email: string;
};

/** A supplier needs a company name and a phone number; email stays optional. */
export function isSupplierComplete(f: SupplierContactFields): boolean {
  return f.company.trim().length > 0 && f.phone.trim().length > 0;
}
