import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Spin } from 'antd';
import { useAuth } from './auth/AuthContext';
import AdminLayout from './components/AdminLayout';
import LoginPage from './pages/LoginPage';
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const UsersPage = lazy(() => import('./pages/UsersPage'));
const UserDetailPage = lazy(() => import('./pages/UserDetailPage'));
const PetsPage = lazy(() => import('./pages/PetsPage'));
const PetDetailPage = lazy(() => import('./pages/PetDetailPage'));
const SittersPage = lazy(() => import('./pages/SittersPage'));
const SitterDetailPage = lazy(() => import('./pages/SitterDetailPage'));
const PlacesPage = lazy(() => import('./pages/PlacesPage'));
const CommunityPage = lazy(() => import('./pages/CommunityPage'));
const MarketplacePage = lazy(() => import('./pages/MarketplacePage'));
const AiPage = lazy(() => import('./pages/AiPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

export default function App() {
  const { admin } = useAuth();

  // still checking the saved Firebase session
  if (admin === undefined) {
    return (
      <div className="login-page">
        <Spin size="large" />
      </div>
    );
  }

  if (!admin) {
    return (
      <Routes>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    );
  }

  // each page is its own chunk (the map SDKs are only loaded by the pages that show a map) ,
  // AdminLayout shows a spinner while one loads
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="users/:id" element={<UserDetailPage />} />
        <Route path="pets" element={<PetsPage />} />
        <Route path="pets/:id" element={<PetDetailPage />} />
        <Route path="sitters" element={<SittersPage />} />
        <Route path="sitters/:id" element={<SitterDetailPage />} />
        <Route path="places" element={<PlacesPage />} />
        <Route path="community" element={<CommunityPage />} />
        <Route path="marketplace" element={<MarketplacePage />} />
        <Route path="ai" element={<AiPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
