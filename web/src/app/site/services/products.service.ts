import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Product } from '../types/product.types';

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/public/products`;

  findAll(): Observable<Product[]> {
    return this.http.get<Product[]>(this.url);
  }

  findByCode(code: string): Observable<Product> {
    return this.http.get<Product>(`${this.url}/${encodeURIComponent(code)}`);
  }
}
