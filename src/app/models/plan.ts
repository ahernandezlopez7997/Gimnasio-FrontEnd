export interface Plan {
  id?: number;
  nombre: string;
  precio: number;
  [key: string]: unknown;
}
