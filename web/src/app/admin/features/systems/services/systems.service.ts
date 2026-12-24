import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../../../environments/environment';
import { Installer, Page, System, SystemImage } from '../types/system';

@Injectable({ providedIn: 'root' })
export class SystemsService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/systems`;

  list(search: string, active: string, page: number) {
    let params = new HttpParams().set('page', page).set('limit', 20);
    if (search) params = params.set('search', search);
    if (active) params = params.set('active', active);
    return this.http.get<Page<System>>(this.url, { params });
  }

  get(id: number) {
    return this.http.get<System>(`${this.url}/${id}`);
  }

  create(body: { code: string; name: string }) {
    return this.http.post<System>(this.url, body);
  }

  update(id: number, body: { name: string; active: boolean }) {
    return this.http.patch<System>(`${this.url}/${id}`, body);
  }

  updatePage(id: number, body: Partial<Omit<System, 'id' | 'code' | 'logoUrl'>>) {
    return this.http.patch<System>(`${this.url}/${id}`, body);
  }

  remove(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  uploadLogo(id: number, file: File) {
    const body = new FormData();
    body.append('file', file);
    return this.http.put<System>(`${this.url}/${id}/logo`, body);
  }

  removeLogo(id: number) {
    return this.http.delete<void>(`${this.url}/${id}/logo`);
  }

  addImage(id: number, file: File, alt: string, sortOrder: number, isCover: boolean) {
    const body = new FormData();
    body.append('file', file);
    body.append('alt', alt);
    body.append('sortOrder', String(sortOrder));
    body.append('isCover', String(isCover));
    return this.http.post<SystemImage>(`${this.url}/${id}/images`, body);
  }

  updateImage(id: number, imageId: number, body: Partial<Omit<SystemImage, 'id' | 'url'>>) {
    return this.http.patch<SystemImage>(`${this.url}/${id}/images/${imageId}`, body);
  }

  removeImage(id: number, imageId: number) {
    return this.http.delete<void>(`${this.url}/${id}/images/${imageId}`);
  }

  listInstallers(id: number) {
    return this.http.get<Installer[]>(`${this.url}/${id}/installers`);
  }

  uploadInstaller(id: number, file: File, version: string) {
    const body = new FormData();
    if (version) body.append('version', version);
    body.append('file', file);
    return this.http.post<Installer>(`${this.url}/${id}/installers`, body, {
      reportUploadProgress: true,
      observe: 'events',
    });
  }

  downloadInstaller(id: number, installerId: number) {
    return this.http.get(`${this.url}/${id}/installers/${installerId}/download`, { responseType: 'blob' });
  }

  removeInstaller(id: number, installerId: number) {
    return this.http.delete<void>(`${this.url}/${id}/installers/${installerId}`);
  }
}