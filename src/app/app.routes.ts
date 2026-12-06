import { Routes } from '@angular/router';
import { environment } from '../environments/environment';
import { authGuard, guestGuard, roleGuard } from './core/guards/auth.guards';


export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Rent a car by the day',
    loadComponent: () => import('./features/home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'cars',
    title: 'Fleet',
    loadComponent: () => import('./features/catalog/catalog.page').then((m) => m.CatalogPage),
  },
  {
    path: 'cars/:id',
    title: 'Car',
    loadComponent: () => import('./features/car-detail/car-detail.page').then((m) => m.CarDetailPage),
  },
  {
    path: 'login',
    title: 'Sign in',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    title: 'Create account',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register.page').then((m) => m.RegisterPage),
  },
  {
    path: 'account',
    canActivate: [authGuard],
    loadComponent: () => import('./features/account/account-layout').then((m) => m.AccountLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'rentals' },
      {
        path: 'rentals',
        title: 'My rentals',
        loadComponent: () => import('./features/account/rentals.page').then((m) => m.RentalsPage),
      },
      {
        path: 'payments',
        title: 'Payments',
        loadComponent: () => import('./features/account/payments.page').then((m) => m.PaymentsPage),
      },
      {
        path: 'profile',
        title: 'Profile',
        loadComponent: () => import('./features/account/profile.page').then((m) => m.ProfilePage),
      },
    ],
  },
  {
    path: 'payments/success',
    title: 'Payment received',
    loadComponent: () => import('./features/payments/payment-result.pages').then((m) => m.PaymentSuccessPage),
  },
  {
    path: 'payments/cancel',
    title: 'Checkout cancelled',
    loadComponent: () => import('./features/payments/payment-result.pages').then((m) => m.PaymentCancelPage),
  },
  {
    path: 'manager',
    canActivate: [roleGuard('ROLE_MANAGER')],
    loadComponent: () => import('./features/manager/manager-layout').then((m) => m.ManagerLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'cars' },
      {
        path: 'cars',
        title: 'Manage fleet',
        loadComponent: () => import('./features/manager/manage-cars.page').then((m) => m.ManageCarsPage),
      },
      {
        path: 'rentals',
        title: 'All rentals',
        loadComponent: () => import('./features/manager/manage-rentals.page').then((m) => m.ManageRentalsPage),
      },
      {
        path: 'users',
        title: 'User roles',
        loadComponent: () => import('./features/manager/manage-users.page').then((m) => m.ManageUsersPage),
      },
    ],
  },
  ...(environment.production
    ? []
    : [
        {
          path: '_styleguide',
          title: 'Design system',
          loadComponent: () =>
            import('./features/styleguide/styleguide.page').then((m) => m.StyleguidePage),
        },
      ]),
  {
    path: 'forbidden',
    title: 'Managers only',
    loadComponent: () => import('./features/errors/error.pages').then((m) => m.ForbiddenPage),
  },
  {
    path: '**',
    title: 'Page not found',
    loadComponent: () => import('./features/errors/error.pages').then((m) => m.NotFoundPage),
  },
];
