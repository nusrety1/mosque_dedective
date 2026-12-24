import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { AdminLayout } from '@/components/admin/AdminLayout';

/**
 * Sayfalar lazy yüklenir: Leaflet gibi ağır bağımlılıklar yalnızca
 * harita/detay ekranları açıldığında indirilir.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, lazy: async () => ({ Component: (await import('@/pages/HomePage')).HomePage }) },
      { path: 'map', lazy: async () => ({ Component: (await import('@/pages/MapPage')).MapPage }) },
      {
        path: 'mosques',
        lazy: async () => ({ Component: (await import('@/pages/MosquesListPage')).MosquesListPage }),
      },
      {
        path: 'review',
        lazy: async () => ({ Component: (await import('@/pages/ReviewPage')).ReviewPage }),
      },
      {
        path: 'mosques/new',
        lazy: async () => ({ Component: (await import('@/pages/AddMosquePage')).AddMosquePage }),
      },
      {
        path: 'mosques/:slug',
        lazy: async () => ({ Component: (await import('@/pages/MosqueDetailPage')).MosqueDetailPage }),
      },
      {
        path: 'leaderboard',
        lazy: async () => ({ Component: (await import('@/pages/LeaderboardPage')).LeaderboardPage }),
      },
      { path: 'login', lazy: async () => ({ Component: (await import('@/pages/LoginPage')).LoginPage }) },
      {
        path: 'register',
        lazy: async () => ({ Component: (await import('@/pages/RegisterPage')).RegisterPage }),
      },
      {
        path: 'profile',
        lazy: async () => ({ Component: (await import('@/pages/ProfilePage')).ProfilePage }),
      },
      { path: 'about', lazy: async () => ({ Component: (await import('@/pages/AboutPage')).AboutPage }) },
      {
        path: 'privacy',
        lazy: async () => ({ Component: (await import('@/pages/PrivacyPage')).PrivacyPage }),
      },
      {
        path: 'delete-account',
        lazy: async () => ({ Component: (await import('@/pages/DeleteAccountPage')).DeleteAccountPage }),
      },
      {
        path: '*',
        lazy: async () => ({ Component: (await import('@/pages/NotFoundPage')).NotFoundPage }),
      },
    ],
  },
  {
    path: 'admin/login',
    lazy: async () => ({ Component: (await import('@/pages/admin/AdminLoginPage')).AdminLoginPage }),
  },
  {
    path: 'admin',
    element: <AdminLayout />,
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import('@/pages/admin/AdminDashboardPage')).AdminDashboardPage,
        }),
      },
      {
        path: 'mosques',
        lazy: async () => ({ Component: (await import('@/pages/admin/AdminMosquesPage')).AdminMosquesPage }),
      },
      {
        path: 'users',
        lazy: async () => ({ Component: (await import('@/pages/admin/AdminUsersPage')).AdminUsersPage }),
      },
      {
        path: 'moderation',
        lazy: async () => ({
          Component: (await import('@/pages/admin/AdminModerationPage')).AdminModerationPage,
        }),
      },
      {
        path: 'outreach',
        lazy: async () => ({
          Component: (await import('@/pages/admin/AdminOutreachPage')).AdminOutreachPage,
        }),
      },
    ],
  },
]);
