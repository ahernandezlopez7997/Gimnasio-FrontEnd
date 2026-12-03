import { bootstrapApplication } from '@angular/platform-browser';
import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { appConfig } from './app/app.config';
import { App } from './app/app';

// Registra formatos de fecha y moneda en español para los pipes de Angular.
registerLocaleData(localeEs);

// Arranca la aplicación Angular usando la configuración de app.config.ts.
bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
