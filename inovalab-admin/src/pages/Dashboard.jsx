import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function Dashboard() {
  const [notificacoes, setNotificacoes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [copiadoId, setCopiadoId] = useState(null)

  const carregar = async () => {
    setCarregando(true)
    setErro('')
    const { data, error } = await supabase
      .from('notificacoes_admin')
      .select('*')
      .eq('status', 'pendente')
      .order('criado_em', { ascending: true })

    if (error) {
      setErro('Não foi possível carregar os pedidos. Tente recarregar a página.')
    } else {
      setNotificacoes(data)
    }
    setCarregando(false)
  }

  useEffect(() => {
    carregar()
  }, [])

  const copiarLink = (link, id) => {
    navigator.clipboard.writeText(link)
    setCopiadoId(id)
    setTimeout(() => setCopiadoId(null), 2000)
  }

  const abrirWhatsApp = (n) => {
    const mensagem = `Olá, ${n.paciente_nome.split(' ')[0]}! Aqui está o link para acessar seu resultado da InovaLab:\n\n${n.link}`
    const url = `https://wa.me/${n.paciente_whatsapp}?text=${encodeURIComponent(mensagem)}`
    window.open(url, '_blank')
  }

  const marcarComoEnviado = async (id) => {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    const { error } = await supabase
      .from('notificacoes_admin')
      .update({ status: 'enviado', enviado_por: user.id, enviado_em: new Date().toISOString() })
      .eq('id', id)

    if (!error) {
      setNotificacoes((prev) => prev.filter((n) => n.id !== id))
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-[24px] font-extrabold text-slate-900">Pedidos de reenvio pendentes</h1>
          <p className="text-[14px] text-slate-500 mt-1">
            Pacientes que pediram o link de novo. Copie e envie manualmente pelo WhatsApp Business.
          </p>
        </div>
        <button
          onClick={carregar}
          className="text-[13px] font-bold text-inova-600 hover:text-inova-800 transition-colors"
        >
          Atualizar
        </button>
      </div>

      {carregando && (
        <div className="text-center py-16 text-slate-400 text-[14px]">Carregando...</div>
      )}

      {erro && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-[14px] font-bold rounded-xl px-5 py-4">
          {erro}
        </div>
      )}

      {!carregando && !erro && notificacoes.length === 0 && (
        <div className="text-center py-16 bg-white border border-dashed border-slate-300 rounded-2xl">
          <p className="text-[15px] text-slate-500">Nenhum pedido pendente no momento.</p>
        </div>
      )}

      <div className="space-y-3">
        {notificacoes.map((n) => (
          <div
            key={n.id}
            className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center gap-4 justify-between"
          >
            <div>
              <p className="font-extrabold text-slate-900 text-[15px]">{n.paciente_nome}</p>
              <p className="text-[13px] text-slate-500">
                WhatsApp: {n.paciente_whatsapp} · Pedido em{' '}
                {new Date(n.criado_em).toLocaleString('pt-BR')}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-none">
              <button
                onClick={() => copiarLink(n.link, n.id)}
                className="px-4 py-2.5 rounded-xl text-[13px] font-bold border-2 border-slate-200 text-slate-700 hover:border-inova-500 hover:text-inova-800 transition-colors"
              >
                {copiadoId === n.id ? 'Copiado!' : 'Copiar link'}
              </button>
              <button
                onClick={() => abrirWhatsApp(n)}
                className="px-4 py-2.5 rounded-xl text-[13px] font-bold border-2 border-[#25D366]/30 text-[#128C4A] hover:border-[#25D366] hover:bg-[#25D366]/5 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.87.5 3.62 1.44 5.13L2 22l5.09-1.53a9.9 9.9 0 0 0 4.95 1.31c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.8 14.13c-.25.7-1.23 1.29-2.02 1.46-.55.11-1.26.2-3.66-.78-3.07-1.27-5.05-4.4-5.2-4.6-.15-.2-1.24-1.65-1.24-3.15s.78-2.23 1.06-2.53c.28-.3.6-.37.8-.37h.58c.19 0 .43-.07.68.52.25.6.85 2.07.92 2.22.07.15.12.33.02.53-.1.2-.15.32-.3.5-.15.17-.31.39-.44.52-.15.15-.3.31-.13.6.17.3.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.35 1.45.3.15.47.13.65-.08.18-.2.75-.87.95-1.17.2-.3.4-.25.65-.15.26.1 1.64.78 1.92.92.28.15.46.22.53.34.07.13.07.72-.18 1.42Z"/></svg>
                Abrir WhatsApp
              </button>
              <button
                onClick={() => marcarComoEnviado(n.id)}
                className="px-4 py-2.5 rounded-xl text-[13px] font-bold bg-inova-600 text-white hover:bg-inova-800 transition-colors"
              >
                Marcar como enviado
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
