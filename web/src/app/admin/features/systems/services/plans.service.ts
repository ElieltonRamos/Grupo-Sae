import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../../../environments/environment';
import { BusinessType, Plan } from '../types/system';

export type PlanBody = Pick<Plan, 'name' | 'businessTypeId' | 'price' | 'modules'> & { active?: boolean };

@Injectable({ providedIn: 'root' })
export class PlansService {
  private readonly http = inject(HttpClient);
  private url(systemId: number, path: string) {
    return `${environment.apiUrl}/systems/${systemId}/${path}`;
  }

  listPlans(systemId: number) {
    return this.http.get<Plan[]>(this.url(systemId, 'plans'));
  }
  createPlan(systemId: number, body: PlanBody) {
    return this.http.post<Plan>(this.url(systemId, 'plans'), body);
  }
  updatePlan(systemId: number, id: number, body: PlanBody) {
    return this.http.patch<Plan>(this.url(systemId, `plans/${id}`), body);
  }
  removePlan(systemId: number, id: number) {
    return this.http.delete<void>(this.url(systemId, `plans/${id}`));
  }
  listTypes(systemId: number) {
    return this.http.get<BusinessType[]>(this.url(systemId, 'business-types'));
  }
  createType(systemId: number, body: { code: string; name: string }) {
    return this.http.post<BusinessType>(this.url(systemId, 'business-types'), body);
  }
  updateType(systemId: number, id: number, body: { name?: string; active?: boolean }) {
    return this.http.patch<BusinessType>(this.url(systemId, `business-types/${id}`), body);
  }
  removeType(systemId: number, id: number) {
    return this.http.delete<void>(this.url(systemId, `business-types/${id}`));
  }
}
