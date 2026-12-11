import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Actividad } from '../models/actividad';
import { Paginado } from '../models/paginado';
import { Plan } from '../models/plan';
import { UserRole } from '../models/user-role';

interface CreateStaffRequest {
  nombre: string;
  apellidos: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  rol: Exclude<UserRole, 'SOCIO'>;
}

@Injectable({ providedIn: 'root' })
export class GymApiService {
  constructor(private readonly http: HttpClient) {}

  crearUsuarioPersonal(body: CreateStaffRequest): Observable<void> {
    return this.http.post<void>('/usuarios/registro', body);
  }

  // Endpoints de lectura pública.
  getPlanes(filters: { nombre?: string; precio?: number } = {}): Observable<Plan[]> {
    return this.http.get<Plan[]>('/planes', { params: this.params(filters) });
  }

  getActividades(fecha?: string): Observable<Actividad[]> {
    return this.http.get<Actividad[]>('/actividades', {
      params: fecha ? { fecha } : {},
    });
  }

  // El backend implementa el listado filtrado en /socios/filtro (no en /socios).
  getSocios(
    filters: Record<string, string | number | boolean | undefined> = {},
  ): Observable<Paginado<Record<string, unknown>>> {
    return this.http.get<Paginado<Record<string, unknown>>>('/socios/filtro', {
      params: this.params({ ...filters, page: filters['page'] ?? 0, size: filters['size'] ?? 10 }),
    });
  }

  // Consultas por identificador reservadas a las vistas de administración/recepción.
  getSocio(id: number): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(`/socios/${id}`);
  }

  getMiPerfil(): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>('/socios/me');
  }

  // Operaciones de socios. El body debe respetar los DTO definidos en Spring.
  crearSocio(body: unknown): Observable<void> {
    return this.http.post<void>('/socios', body);
  }

  modificarSocio(id: number, body: unknown): Observable<void> {
    return this.http.put<void>(`/socios/${id}`, body);
  }

  cambiarEstadoSocio(id: number, estado: boolean): Observable<Record<string, string>> {
    return this.http.patch<Record<string, string>>(`/socios/${id}/estado`, {
      estado,
    });
  }

  // Historial por ID para administración/recepción; el socio usa getMisCuotas().
  getCuotasSocio(id: number, page = 0, size = 10): Observable<Paginado<Record<string, unknown>>> {
    return this.http.get<Paginado<Record<string, unknown>>>(`/socios/${id}/cuotas`, {
      params: this.params({ page, size }),
    });
  }

  getMisCuotas(page = 0, size = 10): Observable<Paginado<Record<string, unknown>>> {
    return this.http.get<Paginado<Record<string, unknown>>>('/socios/me/cuotas', {
      params: this.params({ page, size }),
    });
  }

  getMisReservas(): Observable<Paginado<Record<string, unknown>>> {
    return this.http.get<Paginado<Record<string, unknown>>>('/socios/me/reservas');
  }

  getCuotasPendientes(mes: number, anio: number): Observable<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>('/cuotas/pendientes', {
      params: this.params({ mes, anio }),
    });
  }

  generarCuotas(mes: number, anio: number): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>('/cuotas/generar', null, {
      params: this.params({ mes, anio }),
    });
  }

  pagarCuota(idCuota: number): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>('/cuotas/pagar', { idCuota });
  }

  // Accesos recibe el DNI del socio en el DTO, no un idSocio.
  registrarEntrada(dni: string): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>('/accesos/entrada', { dni });
  }

  registrarSalida(dni: string): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>('/accesos/salida', { dni });
  }

  getAforo(): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>('/accesos/aforo');
  }

  reservarActividad(idActividad: number): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(`/actividades/${idActividad}/reservas`, null);
  }

  // La ruta real del informe está dentro del controlador de cuotas.
  getIngresos(anio: number): Observable<Record<string, unknown>[]> {
    return this.http.get<Record<string, unknown>[]>('/cuotas/informes/ingresos', {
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
