/**
 * FILE: Route table: public pages (home, event page, registration success), auth pages, organization workspace (guarded) and admin (guarded).
 * Event creation order: events/new -> events/:id/page-builder -> form-builder -> tickets -> manage (publish).
 */
import {Routes} from '@angular/router';
import {adminAuthGuard, orgAuthGuard} from './core/guards';

/**
 * WHAT:  All application routes (lazy-loaded components).
 * WHY:   Lazy loading keeps the first download small.
 * WHERE: app.config.ts provideRouter(routes).
 */
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
  },
  {
    path: 'signup',
    loadComponent: () => import('./pages/auth/signup').then((m) => m.Signup),
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/auth/login').then((m) => m.Login),
  },
  {
    path: 'verify',
    loadComponent: () => import('./pages/auth/verify-otp').then((m) => m.VerifyOtp),
  },
  {
    path: 'dashboard',
    canActivate: [orgAuthGuard],
    loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'organization',
    canActivate: [orgAuthGuard],
    loadComponent: () =>
      import('./pages/organization/organization-profile').then((m) => m.OrganizationProfile),
  },
  {
    path: 'events',
    canActivate: [orgAuthGuard],
    loadComponent: () => import('./pages/events/events-list').then((m) => m.EventsList),
  },
  {
    path: 'events/new',
    canActivate: [orgAuthGuard],
    loadComponent: () => import('./pages/events/event-editor').then((m) => m.EventEditor),
  },
  {
    path: 'events/:eventId/edit',
    canActivate: [orgAuthGuard],
    loadComponent: () => import('./pages/events/event-editor').then((m) => m.EventEditor),
  },
  {
    path: 'events/:eventId/page-builder',
    canActivate: [orgAuthGuard],
    loadComponent: () => import('./pages/events/page-builder').then((m) => m.PageBuilder),
  },
  {
    path: 'events/:eventId/form-builder',
    canActivate: [orgAuthGuard],
    loadComponent: () => import('./pages/events/form-builder').then((m) => m.FormBuilderPage),
  },
  {
    path: 'events/:eventId/tickets',
    canActivate: [orgAuthGuard],
    loadComponent: () => import('./pages/events/ticket-manager').then((m) => m.TicketManager),
  },
  {
    path: 'events/:eventId/manage',
    canActivate: [orgAuthGuard],
    loadComponent: () => import('./pages/events/event-manage').then((m) => m.EventManage),
  },
  {
    path: 'event/:slug',
    loadComponent: () => import('./pages/public/public-event').then((m) => m.PublicEvent),
  },
  {
    path: 'registration/:registrationCode/success',
    loadComponent: () =>
      import('./pages/public/registration-success').then((m) => m.RegistrationSuccess),
  },
  {
    path: 'ticket/:registrationCode',
    loadComponent: () => import('./pages/public/ticket-check').then((m) => m.TicketCheck),
  },
  {
    path: 'admin/login',
    loadComponent: () => import('./pages/admin/admin-login').then((m) => m.AdminLogin),
  },
  {
    path: 'admin',
    canActivate: [adminAuthGuard],
    loadComponent: () => import('./pages/admin/admin-dashboard').then((m) => m.AdminDashboard),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
