import { useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { formatCPF, isValidCPF, formatWhatsAppE164 } from '../lib/cpf'

const ETAPA_INICIAL = 'form'
const ETAPA_ENVIANDO = 'enviando'
const ETAPA_SUCESSO = 'sucesso'

export default function NovoResultado() {
  const [nomeCompleto, setNomeCompleto] = useState('')
  const [cpf, setCpf] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [nomeExame, setNomeExame] = useState('')
  const [dataExame, setDataExame] = useState('')
  const [arquivo, setArquivo] = useState(null)

  const [etapa, setEtapa] = useState(ETAPA_INICIAL)
  const [erro, setErro] = useState('')
  const [linkGerado, setLinkGerado] = useState('')
  const [copiado, setCopiado] = useState(false)

  const validarFormulario = () => {
    if (!isValidCPF(cpf)) return 'CPF inválido — confira os dígitos.'
    if (whatsapp.replace(/\D/g, '').length < 10) return 'WhatsApp incompleto — inclua DDD (ex: 73 99999-9999).'
    if (!arquivo) return 'Selecione o arquivo PDF do resultado.'
    if (arquivo.type !== 'application/pdf') return 'O arquivo precisa ser um PDF.'
    if (arquivo.size > 15 * 1024 * 1024) return 'Arquivo muito grande (máximo 15MB).'
    return ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErro('')

    const mensagemValidacao = validarFormulario()
    if (mensagemValidacao) {
      setErro(mensagemValidacao)
      return
    }

    setEtapa(ETAPA_ENVIANDO)

    try {
      // 1. Cadastra o paciente (ou reaproveita se o CPF já existir —
      // a Edge Function faz esse upsert do lado do servidor, onde o
      // hash do CPF é calculado com o pepper que só ela conhece).
      const { data: pacienteData, error: pacienteError } = await supabase.functions.invoke(
        'cadastrar-paciente',
        { body: { nome_completo: nomeCompleto, cpf, whatsapp: formatWhatsAppE164(whatsapp) } }
      )
      if (pacienteError) throw new Error('Falha ao cadastrar paciente: ' + pacienteError.message)
      if (pacienteData?.error) throw new Error(pacienteData.error)

      const pacienteId = pacienteData.id

      // 2. Sobe o PDF pro bucket privado. Caminho inclui o paciente_id
      // pra organizar por pasta e evitar colisão de nome de arquivo
      // entre pacientes diferentes.
      const nomeArquivo = `${pacienteId}/${Date.now()}-${arquivo.name}`
      const { error: uploadError } = await supabase.storage
        .from('resultados')
        .upload(nomeArquivo, arquivo, { contentType: 'application/pdf' })
      if (uploadError) throw new Error('Falha ao subir o PDF: ' + uploadError.message)

      // 3. Cria o registro do exame apontando pro arquivo recém-enviado
      const {
        data: { user },
      } = await supabase.auth.getUser()

      const { data: exameData, error: exameError } = await supabase
        .from('exames')
        .insert({
          paciente_id: pacienteId,
          nome_exame: nomeExame,
          data_exame: dataExame,
          arquivo_path: nomeArquivo,
          enviado_por: user.id,
        })
        .select('id')
        .single()
      if (exameError) throw new Error('Falha ao registrar exame: ' + exameError.message)

      // 4. Gera o link de acesso (token de 256 bits, válido por 90 dias)
      const { data: linkData, error: linkError } = await supabase.functions.invoke(
        'gerar-link-resultado',
        { body: { exame_id: exameData.id } }
      )
      if (linkError) throw new Error('Falha ao gerar link: ' + linkError.message)
      if (linkData?.error) throw new Error(linkData.error)

      setLinkGerado(linkData.link)
      setEtapa(ETAPA_SUCESSO)
    } catch (err) {
      setErro(err.message)
      setEtapa(ETAPA_INICIAL)
    }
  }

  const copiarLink = () => {
    navigator.clipboard.writeText(linkGerado)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }

  const novoRegistro = () => {
    setNomeCompleto('')
    setCpf('')
    setWhatsapp('')
    setNomeExame('')
    setDataExame('')
    setArquivo(null)
    setLinkGerado('')
    setEtapa(ETAPA_INICIAL)
  }

  if (etapa === ETAPA_SUCESSO) {
    return (
      <div className="max-w-[560px] mx-auto">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-inova-100 text-inova-800 flex items-center justify-center mx-auto mb-5">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-[19px] font-extrabold text-slate-900 mb-2">Link gerado com sucesso</h2>
          <p className="text-[14px] text-slate-500 mb-6">
            Copie o link abaixo e envie manualmente pelo WhatsApp Business da clínica pro paciente.
          </p>

          <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 text-[13px] text-slate-700 font-mono break-all mb-4 text-left">
            {linkGerado}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={copiarLink}
              className="flex-1 py-3 rounded-xl text-white font-extrabold text-[14px] bg-inova-600 hover:bg-inova-800 transition-colors"
            >
              {copiado ? 'Copiado!' : 'Copiar link'}
            </button>
            <button
              onClick={() => {
                const mensagem = `Olá, ${nomeCompleto.split(' ')[0]}! Aqui está o link para acessar seu resultado da InovaLab:\n\n${linkGerado}`
                const url = `https://wa.me/${formatWhatsAppE164(whatsapp)}?text=${encodeURIComponent(mensagem)}`
                window.open(url, '_blank')
              }}
              className="flex-1 py-3 rounded-xl font-extrabold text-[14px] border-2 border-[#25D366]/30 text-[#128C4A] hover:border-[#25D366] hover:bg-[#25D366]/5 transition-colors flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.87.5 3.62 1.44 5.13L2 22l5.09-1.53a9.9 9.9 0 0 0 4.95 1.31c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.8 14.13c-.25.7-1.23 1.29-2.02 1.46-.55.11-1.26.2-3.66-.78-3.07-1.27-5.05-4.4-5.2-4.6-.15-.2-1.24-1.65-1.24-3.15s.78-2.23 1.06-2.53c.28-.3.6-.37.8-.37h.58c.19 0 .43-.07.68.52.25.6.85 2.07.92 2.22.07.15.12.33.02.53-.1.2-.15.32-.3.5-.15.17-.31.39-.44.52-.15.15-.3.31-.13.6.17.3.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.35 1.45.3.15.47.13.65-.08.18-.2.75-.87.95-1.17.2-.3.4-.25.65-.15.26.1 1.64.78 1.92.92.28.15.46.22.53.34.07.13.07.72-.18 1.42Z"/></svg>
              Abrir WhatsApp
            </button>
          </div>
          <button
            onClick={novoRegistro}
            className="w-full mt-3 py-3 rounded-xl font-extrabold text-[14px] border-2 border-slate-200 text-slate-700 hover:border-inova-500 transition-colors"
          >
            Cadastrar outro resultado
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[560px] mx-auto">
      <div className="mb-6">
        <h1 className="text-[24px] font-extrabold text-slate-900">Novo resultado</h1>
        <p className="text-[14px] text-slate-500 mt-1">
          Se o CPF já existir na base, o cadastro do paciente é reaproveitado automaticamente.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-7 space-y-5">
        <div>
          <label className="block text-[13px] font-bold text-slate-700 uppercase tracking-wide mb-2">
            Nome completo do paciente
          </label>
          <input
            required
            value={nomeCompleto}
            onChange={(e) => setNomeCompleto(e.target.value)}
            className="block w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-slate-900 font-medium text-[15px] focus:outline-none focus:border-inova-500 focus:ring-4 focus:ring-inova-500/10 transition-all bg-slate-50 focus:bg-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[13px] font-bold text-slate-700 uppercase tracking-wide mb-2">CPF</label>
            <input
              required
              inputMode="numeric"
              maxLength={14}
              placeholder="000.000.000-00"
              value={cpf}
              onChange={(e) => setCpf(formatCPF(e.target.value))}
              className="block w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-slate-900 font-medium text-[15px] focus:outline-none focus:border-inova-500 focus:ring-4 focus:ring-inova-500/10 transition-all bg-slate-50 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[13px] font-bold text-slate-700 uppercase tracking-wide mb-2">WhatsApp</label>
            <input
              required
              inputMode="numeric"
              placeholder="73 99999-9999"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="block w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-slate-900 font-medium text-[15px] focus:outline-none focus:border-inova-500 focus:ring-4 focus:ring-inova-500/10 transition-all bg-slate-50 focus:bg-white"
            />
          </div>
        </div>
        <p className="text-[12px] text-slate-400 -mt-3">
          Se o paciente já existir, o nome e WhatsApp cadastrados originalmente são mantidos — estes campos servem só pra identificação e pro caso de cadastro novo.
        </p>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[13px] font-bold text-slate-700 uppercase tracking-wide mb-2">Exame</label>
            <input
              required
              placeholder="Ex: Hemograma completo"
              value={nomeExame}
              onChange={(e) => setNomeExame(e.target.value)}
              className="block w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-slate-900 font-medium text-[15px] focus:outline-none focus:border-inova-500 focus:ring-4 focus:ring-inova-500/10 transition-all bg-slate-50 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[13px] font-bold text-slate-700 uppercase tracking-wide mb-2">Data do exame</label>
            <input
              required
              type="date"
              value={dataExame}
              onChange={(e) => setDataExame(e.target.value)}
              className="block w-full px-4 py-3 border-2 border-slate-200 rounded-xl text-slate-900 font-medium text-[15px] focus:outline-none focus:border-inova-500 focus:ring-4 focus:ring-inova-500/10 transition-all bg-slate-50 focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-[13px] font-bold text-slate-700 uppercase tracking-wide mb-2">
            Arquivo PDF do resultado
          </label>
          <input
            required
            type="file"
            accept="application/pdf"
            onChange={(e) => setArquivo(e.target.files[0] ?? null)}
            className="block w-full text-[14px] text-slate-600 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:font-bold file:bg-inova-100 file:text-inova-800 hover:file:bg-inova-500 hover:file:text-white file:transition-colors file:cursor-pointer"
          />
        </div>

        {erro && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-[13px] font-bold rounded-xl px-4 py-3" role="alert">
            {erro}
          </div>
        )}

        <button
          type="submit"
          disabled={etapa === ETAPA_ENVIANDO}
          className="w-full py-3.5 rounded-xl text-white font-extrabold text-[15px] bg-inova-600 hover:bg-inova-800 disabled:opacity-60 transition-colors"
        >
          {etapa === ETAPA_ENVIANDO ? 'Enviando...' : 'Cadastrar e gerar link'}
        </button>
      </form>
    </div>
  )
}
