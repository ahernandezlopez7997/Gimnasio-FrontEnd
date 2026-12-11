# FitZone

Proyecto de 2.º de DAW para gestionar un gimnasio. La web está hecha con Angular y permite consultar actividades, gestionar socios y registrar accesos y cuotas.

[Repositorio del backend](https://github.com/ahernandezlopez7997/Proyecto-Gimnasio)

## Cómo arrancarlo

1. Clona este repositorio y el del backend en la misma carpeta.
---
2. Crea una base de datos en PostgreSQL y ejecuta `Script-gimnasio.sql` del backend sobre esa base.
---
3. Las variables del entorno de `application.properties` son las siguientes:
   `DB_URL => jdbc:postgresql://localhost:5432/postgres`
   `DB_USER => admin`
   `DB_PASSWORD => 1234`
   `DB_SCHEMA => gimnasio`
   `JWT_SECRETO => CotKicqnIjuqaMYjgxdJ7QrO8nrgYxJd9goK6CrZZWh`

   Aqui te muestro los mios, pero posiblemente tengas un usuario y contraseña diferentes si ya has creado la conexión, te escribo los mios principalmente por el token de seguridad.
---
4. Una vez hayas configurado las variables de entorno arranca el proyecto.
---
5. Arranca tambien el frontend.

Abre [http://localhost:4200](http://localhost:4200). El backend se ejecuta en el puerto 8080 y Angular se conecta a través de `proxy.conf.json`.

## Probar los roles

Al importar `Script-gimnasio.sql` ya se cargan estas cuentas de prueba. El inicio de sesión pide el correo y la contraseña. Las contraseñas de las cuentas se facilitan por separado.

- Admin: `test.admin@fitzone.es`
- Recepción: `recepcionv1@fitzone.es`
- Socio: `socio.vip@fitzone.es`
- Contraseña para todos: `pass1234`
---
### Nota:
El socio creado es un socio con el plan Premium que le permite realizar las reservas de las actividades.
