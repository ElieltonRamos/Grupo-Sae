import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../../../environments/environment';
import { Page } from '../../systems/types/system';
import { Backup, Customer, CustomerData, License, LicenseBody, Summary, Usage } from '../types/customer';

@Injectable({ providedIn: 'root' })
export class CustomersService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/customers`;
  private readonly licenses = `${environment.apiUrl}/licenses`;

  list(query: Record<string, string | number>) {
    let params = new HttpParams().set('limit', 20);
    for (const [key, value] of Object.entries(query)) if (value !== '') params = params.set(key, value);
    return this.http.get<Page<Customer>>(this.url, { params });
  }
  summary() { return this.http.get<Summary>(`${this.url}/summary`); }
  get(id: number) { return this.http.get<Customer>(`${this.url}/${id}`); }
  create(body: CustomerData & { licenses: LicenseBody[] }) { return this.http.post<Customer>(this.url, body); }
  update(id: number, body: CustomerData) { return this.http.patch<Customer>(`${this.url}/${id}`, body); }
  remove(id: number) { return this.http.delete<void>(`${this.url}/${id}`); }
  addLicense(id: number, body: LicenseBody) { return this.http.post<License>(`${this.url}/${id}/licenses`, body); }
  updateLicense(id: number, body: LicenseBody) { return this.http.patch<License>(`${this.licenses}/${id}`, body); }
  action(id: number, action: 'renew' | 'inactivate' | 'reactivate') {
    return this.http.post<License>(`${this.licenses}/${id}/${action}`, {});
  }
  usage(id: number) { return this.http.get<Usage | null>(`${this.licenses}/${id}/usage`); }
  backups(id: number) { return this.http.get<Backup[]>(`${this.licenses}/${id}/backups`); }
  downloadBackup(id: number, fileName: string) {
    return this.http.get(`${this.licenses}/${id}/backups/${encodeURIComponent(fileName)}`, { responseType: 'blob' });
  }
  removeLicense(id: number) { return this.http.delete<void>(`${this.licenses}/${id}`); }
}
