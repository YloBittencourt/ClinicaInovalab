import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './lib/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import NovoResultado from './pages/NovoResultado'
import ExcluirPaciente from './pages/ExcluirPaciente'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/novo-resultado"
            element={
              <ProtectedRoute>
                <Layout>
                  <NovoResultado />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/excluir-paciente"
            element={
              <ProtectedRoute>
                <Layout>
                  <ExcluirPaciente />
                </Layout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
