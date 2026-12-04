# FitZone Frontend

Frontend para FitZone desarrollado con Angular standalone y Angular Material. La aplicación consume la API Spring Boot mediante `HttpClient`; los componentes de página usan servicios y no realizan peticiones HTTP directamente.

## Ejecutar en local

1. Instala las dependencias con `npm install`.
2. Inicia el backend en `http://localhost:8080`.
3. Ejecuta `npm start` y abre `http://localhost:4200`.

En desarrollo, `proxy.conf.json` reenvía las rutas de la API al backend local. Para desplegar, configura la URL de la API en `src/environments/environment.ts` o un proxy inverso en el servidor.

## Organización

- `src/app/pages/`: pantallas independientes: inicio público, login, socios, accesos, cuotas, actividades, planes, cuenta e informes.
- `src/app/components/`: componentes reutilizables, como el menú privado y los mensajes de carga/error.
- `src/app/models/`: tipos TypeScript que describen los datos de la API.
- `src/app/services/`: autenticación y comunicación HTTP.
- `src/app/guards/`: control de sesión y rol para las rutas privadas.
- `src/app/interceptors/`: envío automático del token Bearer y gestión de respuestas no autorizadas.
- `src/app/utils/`: utilidades compartidas de la aplicación.

Las rutas están en `src/app/app.routes.ts`. Cada pantalla se carga bajo demanda y declara los roles autorizados. El menú se genera a partir del rol guardado en la sesión; el backend sigue siendo quien aplica la autorización real.

## Angular Material

Se utiliza el tema `azure-blue` y se importan los módulos Material que necesita cada componente standalone. No se usa Ionic: el proyecto es una aplicación web Angular.

## Verificación

- `npm run build`: compila la aplicación.
- `npm test`: ejecuta las pruebas configuradas con Vitest.

La comunicación real requiere que el backend esté ejecutándose y accesible a través del proxy.
