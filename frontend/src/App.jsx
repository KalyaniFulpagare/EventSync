import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import Dashboard from "./pages/Dashboard";
import EventDetail from "./pages/EventDetail";
import Login from "./pages/Login";
import MyTasks from "./pages/MyTasks";
import Register from "./pages/Register";
import Settings from "./pages/Settings";

function RedirectIfAuthenticated({ children }) {
  const { token, ready } = useAuth();

  if (!ready) {
    return <div className="page-shell centered-panel">Loading...</div>;
  }

  if (token) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <RedirectIfAuthenticated>
            <Login />
          </RedirectIfAuthenticated>
        }
      />
      <Route
        path="/register"
        element={
          <RedirectIfAuthenticated>
            <Register />
          </RedirectIfAuthenticated>
        }
      />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/events/:eventId" element={<EventDetail />} />
        <Route path="/tasks" element={<MyTasks />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}
