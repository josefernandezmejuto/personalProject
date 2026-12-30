import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ServicioAdicional } from '../models/servicio-adicional.model';
@Injectable({
  providedIn: 'root'
})
export class ServicioAdicionalService {
  private http = inject(HttpClient);
  private apiUrl = '/api/servicios-adicionales';

  getServiciosAdicionales(soloActivos = false): Observable<ServicioAdicional[]> {
    return this.http.get<ServicioAdicional[]>(this.apiUrl, { params: { soloActivos: String(soloActivos) } });
  }

  addServicioAdicional(servicioAdicional: ServicioAdicional): Observable<ServicioAdicional> {
    return this.http.post<ServicioAdicional>(this.apiUrl, servicioAdicional);
  }

  updateServicioAdicional(id: number, servicioAdicional: ServicioAdicional): Observable<ServicioAdicional> {
    return this.http.put<ServicioAdicional>(`${this.apiUrl}/${id}`, servicioAdicional);
  }

  deleteServicioAdicional(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }


}
