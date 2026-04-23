import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Home from './pages/Home';
import NewsDetail from './pages/NewsDetail';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import MagazineList from './pages/MagazineList';
import MagazineViewer from './pages/MagazineViewer';
import AdminMagazines from './pages/AdminMagazines';

import { PageLoader } from './components/Loader';

// Protected route wrapper
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <PageLoader />;
  return isAuthenticated ? children : <Navigate to="/admin/login" replace />;
};

// Public admin route (redirect if already logged in)
const PublicAdminRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <PageLoader />;
  return isAuthenticated ? <Navigate to="/admin/dashboard" replace /> : children;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/news/:id" element={<NewsDetail />} />
    <Route path="/magazines" element={<MagazineList />} />
    <Route path="/magazine/:id" element={<MagazineViewer />} />
    <Route
      path="/admin/login"
      element={<PublicAdminRoute><AdminLogin /></PublicAdminRoute>}
    />
    <Route
      path="/admin/dashboard"
      element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>}
    />
    <Route
      path="/admin/magazines"
      element={<ProtectedRoute><AdminMagazines /></ProtectedRoute>}
    />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

const App = () => (
  <BrowserRouter>
    <ThemeProvider>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              borderRadius: '10px',
              fontFamily: 'Inter, sans-serif',
              fontSize: '14px',
            },
            success: {
              iconTheme: { primary: '#FF6B4A', secondary: '#fff' },
            },
          }}
        />
      </AuthProvider>
    </ThemeProvider>
  </BrowserRouter>
);

export default App;
