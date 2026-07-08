import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Header from './components/Header';
import Login from './pages/Login';
import QueuesList from './pages/QueuesList';
import QueueDetail from './pages/QueueDetail';
import Dashboard from './pages/Dashboard';

function ProtectedRoute({ children }) {
  const { manager } = useAuth();
  if (!manager) return <Navigate to="/login" replace />;
  return children;
}

function AppShell() {
  const { manager } = useAuth();
  return (
    <div className="min-h-screen">
      {manager && <Header />}
      <Routes>
        <Route path="/login" element={manager ? <Navigate to="/" replace /> : <Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <QueuesList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/queues/:id"
          element={
            <ProtectedRoute>
              <QueueDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}
