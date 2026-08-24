import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'

export default function Login() {
  const { session, signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  if (session) return <Navigate to="/" replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErro('')
    setCarregando(true)

    const { error } = await signIn(email, password)

    setCarregando(false)
    if (error) {
      // Mensagem genérica de propósito — não revela se foi o email
      // que não existe ou a senha que está errada (evita dar pista
      // pra alguém tentando descobrir emails válidos por tentativa).
      setErro('Email ou senha incorretos.')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-5">
      <div className="w-full max-w-[380px]">
        <div className="text-center mb-8">
          <img src="/logo.png" alt="InovaLab" className="h-14 w-auto mx-auto mb-4" />
          <h1 className="text-[22px] font-extrabold text-slate-900">Painel Administrativo</h1>
          <p className="text-[14px] text-slate-500 mt-1">Acesso restrito à equipe InovaLab</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-7 shadow-sm">
          <div className="mb-4">
            <label htmlFor="email" className="block text-[13px] font-bold text-slate-700 uppercase tracking-wide mb-2">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="block w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-slate-900 font-medium text-[15px] focus:outline-none focus:border-inova-500 focus:ring-4 focus:ring-inova-500/10 transition-all bg-slate-50 focus:bg-white"
            />
          </div>

          <div className="mb-6">
            <label htmlFor="password" className="block text-[13px] font-bold text-slate-700 uppercase tracking-wide mb-2">
              Senha
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="block w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-slate-900 font-medium text-[15px] focus:outline-none focus:border-inova-500 focus:ring-4 focus:ring-inova-500/10 transition-all bg-slate-50 focus:bg-white"
            />
          </div>

          {erro && (
            <p className="text-[13px] text-rose-600 font-bold mb-4" role="alert">{erro}</p>
          )}

          <button
            type="submit"
            disabled={carregando}
            className="w-full py-3.5 rounded-xl text-white font-extrabold text-[15px] bg-inova-600 hover:bg-inova-800 disabled:opacity-60 transition-colors"
          >
            {carregando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  )
}
