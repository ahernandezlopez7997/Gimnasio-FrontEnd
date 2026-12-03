import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Actividad } from '../models/actividad';
import { Paginado } from '../models/paginado';
import { Plan } from '../models/plan';

@Injectable({ providedIn: 'root' })
export class GymApiService {
  // En desarrollo queda vacío para que Angular reenvíe las rutas relativas vía proxy.
  private readonly baseUrl = environment.apiUrl;

  constructor(private readonly http: HttpClient) {}

  // Endpoints de lectura pública.
  getPlanes(filters: { nombre?: string; precio?: number } = {}): Observable<Plan[]> {
    return this.http.get<Plan[]>(`${this.baseUrl}/planes`, { params: this.params(filters) });
  }

  getActividades(fecha?: string): Observable<Actividad[]> {
    return this.http.get<Actividad[]>(`${this.baseUrl}/actividades`, {
      params: fecha ? { fecha } : {},
    });
  }

  // El backend implementa el listado filtrado en /socios/filtro (no en /socios).
  getSocios(
    filters: Record<string, string | number | boolean | undefined> = {},
  ): Observable<Paginado<Record<string, unknown>>> {
    return this.http.get<Paginado<Record<string, unknown>>>(`${this.baseUrl}/socios/filtro`, {
      params: this.params({ ...filters, page: filters['page'] ?? 0, size: filters['size'] ?? 10 }),
    });
  }

  getSocio(id: number): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(`${this.baseUrl}/socios/${id}`);
  }

  // Operaciones de socios. El body debe respetar los DTO definidos en Spring.
  crearSocio(body: unknown): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/socios`, body);
  }

  modificarSocio(id: number, body: unknown): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/socios/${id}`, body);
  }

  cambiarEstadoSocio(id: number, estado: boolean): Observable<Record<string, string>> {
    return this.http.patch<Record<string, string>>(`${this.baseUrl}/socios/${id}/estado`, {
      estado,
    });
  }

  // Cuotas: el endpoint de historial está bajo el recurso del socio.
  getCuotasSocio(id: number, page = 0, size = 10): Observable<Paginado<Record<string, unknown>>> {
    return this.http.get<Paginado<Record<string, unknown>>>(
      `${this.baseUrl}/socios/${id}/cuotas`,
      {
        params: this.params({ page, size }),
      },
    );
  }

  getCuotasPendientes(mes: number, anio: number): Observable<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>(`${this.baseUrl}/cuotas/pendientes`, {
      params: this.params({ mes, anio }),
    });
  }

  generarCuotas(mes: number, anio: number): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(`${this.baseUrl}/cuotas/generar`, null, {
      params: this.params({ mes, anio }),
    });
  }

  pagarCuota(idCuota: number): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(`${this.baseUrl}/cuotas/pagar`, { idCuota });
  }

  // Accesos recibe el DNI del socio en el DTO, no un idSocio.
  registrarEntrada(dni: string): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(`${this.baseUrl}/accesos/entrada`, { dni });
  }

  registrarSalida(dni: string): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(`${this.baseUrl}/accesos/salida`, { dni });
  }

  getAforo(): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(`${this.baseUrl}/accesos/aforo`);
  }

  // El backend espera idSocio en el body aunque también autentica la sesión SOCIO.
  reservarActividad(idActividad: number, idSocio: number): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `${this.baseUrl}/actividades/${idActividad}/reservas`,
      { idSocio },
    );
  }

  // La ruta real del informe está dentro del controlador de cuotas.
  getIngresos(anio: number): Observable<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>(`${this.baseUrl}/cuotas/informes/ingresos`, {
      params: this.params({ anio }),
    });
  }

  private params(values: Record<string, string | number | boolean | undefined>): HttpParams {
    let params = new HttpParams();
    // HttpParams es inmutable; cada set devuelve una instancia nueva.
    for (const [key, value] of Object.entries(values)) {
      if (value !== undefined && value !== '') params = params.set(key, String(value));
    }
    return params;
  }
}
