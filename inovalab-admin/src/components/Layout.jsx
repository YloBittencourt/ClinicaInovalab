import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'

export default function Layout({ children }) {
  const { staffNome, signOut } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const linkClass = ({ isActive }) =>
    `px-4 py-2.5 rounded-xl text-[14px] font-bold transition-colors ${
      isActive ? 'bg-inova-600 text-white' : 'text-slate-600 hover:bg-slate-100'
    }`

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-[1100px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="InovaLab" className="h-8 w-auto" />
            <span className="font-extrabold text-slate-900 text-[15px] hidden sm:block">Painel Administrativo</span>
          </div>
          <div className="flex items-center gap-4">
            {staffNome && (
              <span className="text-[13px] text-slate-500 hidden md:block">
                Olá, <strong className="text-slate-700">{staffNome}</strong>
              </span>
            )}
            <button
              onClick={handleLogout}
              className="text-[13px] font-bold text-slate-500 hover:text-rose-600 transition-colors"
            >
              Sair
            </button>
          </div>
        </div>
        <nav className="max-w-[1100px] mx-auto px-5 md:px-8 pb-3 flex gap-2">
          <NavLink to="/" end className={linkClass}>Pedidos pendentes</NavLink>
          <NavLink to="/novo-resultado" className={linkClass}>Novo resultado</NavLink>
          <NavLink
            to="/excluir-paciente"
            className={({ isActive }) =>
              `px-4 py-2.5 rounded-xl text-[14px] font-bold transition-colors ${
                isActive ? 'bg-rose-600 text-white' : 'text-rose-500 hover:bg-rose-50'
              }`
            }
          >
            Excluir paciente (LGPD)
          </NavLink>
        </nav>
      </header>
      <main className="max-w-[1100px] mx-auto px-5 md:px-8 py-8">
        {children}
      </main>
    </div>
  )
}
