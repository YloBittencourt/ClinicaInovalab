import { useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { formatCPF, isValidCPF } from '../lib/cpf'

export default function ExcluirPaciente() {
  const [cpf, setCpf] = useState('')
  const [confirmando, setConfirmando] = useState(false)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [resultado, setResultado] = useState(null)

  const handlePedirConfirmacao = (e) => {
    e.preventDefault()
    setErro('')
    if (!isValidCPF(cpf)) {
      setErro('CPF inválido — confira os dígitos.')
      return
    }
    setConfirmando(true)
  }

  const handleExcluir = async () => {
    setCarregando(true)
    setErro('')

    const { data, error } = await supabase.functions.invoke('excluir-paciente', {
      body: { cpf },
    })

    setCarregando(false)
    setConfirmando(false)

    if (error) {
      setErro('Falha ao excluir: ' + error.message)
      return
    }
    if (data?.error) {
      setErro(data.error)
      return
    }

    setResultado(data)
    setCpf('')
  }

  if (resultado) {
    return (
      <div className="max-w-[480px] mx-auto">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-inova-100 text-inova-800 flex items-center justify-center mx-auto mb-5">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-[19px] font-extrabold text-slate-900 mb-2">Dados removidos</h2>
          <p className="text-[14px] text-slate-500 mb-1">
            <strong>{resultado.nome_removido}</strong> foi excluído da base.
          </p>
          <p className="text-[13px] text-slate-400 mb-6">
            {resultado.arquivos_removidos} arquivo(s) de exame removido(s) do armazenamento.
          </p>
          <button
            onClick={() => setResultado(null)}
            className="w-full py-3 rounded-xl font-extrabold text-[14px] border-2 border-slate-200 text-slate-700 hover:border-inova-500 transition-colors"
          >
            Excluir outro paciente
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[480px] mx-auto">
      <div className="mb-6">
        <h1 className="text-[24px] font-extrabold text-slate-900">Excluir dados do paciente</h1>
        <p className="text-[14px] text-slate-500 mt-1">
          Use apenas quando o paciente solicitar remoção dos dados dele (direito da LGPD). Esta ação é <strong>irreversível</strong>.
        </p>
      </div>

      {!confirmando ? (
        <form onSubmit={handlePedirConfirmacao} className="bg-white border border-slate-200 rounded-2xl p-7 space-y-5">
          <div>
            <label className="block text-[13px] font-bold text-slate-700 uppercase tracking-wide mb-2">CPF do paciente</label>
            <input
              required
              inputMode="numeric"
              maxLength={14}
              placeholder="000.000.000-00"
              value={cpf}
              onChange={(e) => setCpf(formatCPF(e.target.value))}
              className="block w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-slate-900 font-bold text-[15px] focus:outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all bg-slate-50 focus:bg-white"
            />
          </div>

          {erro && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-[13px] font-bold rounded-xl px-4 py-3" role="alert">
              {erro}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 rounded-xl text-white font-extrabold text-[15px] bg-rose-600 hover:bg-rose-700 transition-colors"
          >
            Continuar
          </button>
        </form>
      ) : (
        <div className="bg-white border-2 border-rose-200 rounded-2xl p-7">
          <p className="text-[15px] text-slate-700 font-bold mb-2">Tem certeza?</p>
          <p className="text-[14px] text-slate-500 mb-6">
            Isso vai apagar permanentemente o cadastro do paciente com CPF <strong>{cpf}</strong>, todos os exames dele e os arquivos PDF associados. Não é possível desfazer.
          </p>

          {erro && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-[13px] font-bold rounded-xl px-4 py-3 mb-4" role="alert">
              {erro}
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => setConfirmando(false)}
              className="flex-1 py-3 rounded-xl font-extrabold text-[14px] border-2 border-slate-200 text-slate-700 hover:border-slate-400 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleExcluir}
              disabled={carregando}
              className="flex-1 py-3 rounded-xl text-white font-extrabold text-[14px] bg-rose-600 hover:bg-rose-700 disabled:opacity-60 transition-colors"
            >
              {carregando ? 'Excluindo...' : 'Sim, excluir definitivamente'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
