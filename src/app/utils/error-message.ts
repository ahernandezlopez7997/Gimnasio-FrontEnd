import { HttpErrorResponse } from '@angular/common/http';

export function errorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error ? error.message : fallback;
  }

  if (error.status === 0) {
    return 'No se pudo conectar con el servidor. Comprueba que esté iniciado.';
  }

  const serverMessage = messageFrom(error.error);
  if (serverMessage) return serverMessage;

  switch (error.status) {
    case 400:
      return 'Los datos enviados no son válidos. Revisa los campos indicados.';
    case 401:
      return 'La sesión no es válida. Inicia sesión de nuevo.';
    case 403:
      return 'No tienes permiso para realizar esta operación.';
    case 404:
      return 'No se encontró el recurso solicitado.';
    case 409:
      return 'El cambio no se puede realizar porque el dato ya existe o está duplicado.';
    case 422:
      return 'La operación no cumple una regla del gimnasio.';
    default:
      return error.status >= 500
        ? `El servidor no pudo completar la operación (error ${error.status}).`
        : `${fallback} (error ${error.status}).`;
  }
}

function messageFrom(value: unknown, depth = 0): string | null {
  if (depth > 3) return null;
  if (typeof value === 'string') {
    const message = value.trim();
    return message && !isGenericHttpMessage(message) ? message : null;
  }
  if (Array.isArray(value)) {
    const messages = value
      .map((item) => messageFrom(item, depth + 1))
      .filter((message): message is string => message !== null);
    return messages.length ? messages.join('; ') : null;
  }
  if (typeof value !== 'object' || value === null) return null;

  const body = value as Record<string, unknown>;
  const detail = messageFrom(body['detail'] ?? body['mensaje'] ?? body['message'], depth + 1);
  const fieldErrors = fieldMessages(body['errores'] ?? body['errors']);
  if (detail && fieldErrors) return `${detail}: ${fieldErrors}`;
  if (detail || fieldErrors) return detail ?? fieldErrors;

  for (const key of ['error', 'title']) {
    const message = messageFrom(body[key], depth + 1);
    if (message) return message;
  }
  return null;
}

function fieldMessages(value: unknown): string | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;

  const messages = Object.entries(value)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    .map(([field, message]) => `${field}: ${message.trim()}`)
    .filter((message) => !message.endsWith(':'));
  return messages.length ? messages.join('; ') : null;
}

function isGenericHttpMessage(message: string): boolean {
  return [
    'unauthorized',
    'forbidden',
    'bad request',
    'internal server error',
    'not found',
    'too many requests',
  ].includes(message.toLowerCase());
}
