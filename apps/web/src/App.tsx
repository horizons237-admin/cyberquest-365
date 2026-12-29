import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { I18nProvider } from './context/I18nContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';
import { CertificatePage } from './pages/CertificatePage';
import { LegalPage } from './pages/LegalPage';
import { AddFriendPage } from './pages/AddFriendPage';
import { QuestPage } from './pages/QuestPage';
import { VerifyPage } from './pages/VerifyPage';
import { GoogleCallbackPage } from './pages/GoogleCallbackPage';
import { AdminPage } from './pages/admin/AdminPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="leaderboard" element={<LeaderboardPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="certificate" element={<CertificatePage />} />
              <Route path="legal/:kind?" element={<LegalPage />} />
              <Route path="add/:pseudo" element={<AddFriendPage />} />
              <Route path="quest/:id" element={<QuestPage />} />
              <Route path="verify/:code" element={<VerifyPage />} />
              <Route path="auth/google" element={<GoogleCallbackPage />} />
              <Route path="admin" element={<AdminPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  );
}
