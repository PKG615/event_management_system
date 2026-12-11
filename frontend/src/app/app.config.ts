/**
 * FILE: Angular application providers: router, HttpClient with the auth interceptor, hydration.
 */
import {provideHttpClient, withFetch, withInterceptors} from '@angular/common/http';
import {ApplicationConfig, provideBrowserGlobalErrorListeners} from '@angular/core';
import {provideRouter, withComponentInputBinding} from '@angular/router';
import {authInterceptor} from './core/auth.interceptor';
import {routes} from './app.routes';

/**
 * WHAT:  Global providers.
 * WHY:   Wires the interceptor so every API call is authenticated.
 * WHERE: main.ts bootstrapApplication.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
  ],
};
