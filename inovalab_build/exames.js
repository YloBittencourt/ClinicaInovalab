/**
 * Arquivo: exames.js
 * Descrição: Banco de dados local e lógica de busca da Central de Preparo.
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Banco de Dados de Exames (Fácil de expandir futuramente)
    const examsDatabase = [
      {
        id: "hemograma",
        name: "Hemograma Completo",
        fasting: "Não obrigatório (recomendado 3h)",
        instructions: "Não é necessário jejum absoluto, porém recomenda-se evitar refeições pesadas antes da coleta. Evitar atividade física intensa 24h antes."
      },
      {
        id: "glicemia",
        name: "Glicemia em Jejum",
        fasting: "8 a 14 horas de jejum",
        instructions: "Jejum rigoroso obrigatório. Permitido apenas ingestão de água moderada. Não mascar chiclete ou consumir balas durante o jejum."
      },
      {
        id: "colesterol",
        name: "Colesterol / Perfil Lipídico",
        fasting: "Não obrigatório (ou 12h se exigido pelo médico)",
        instructions: "O jejum de 12 horas não é mais obrigatório por consenso médico, mas consulte seu pedido. Manter dieta habitual 5 dias antes. Evitar bebida alcoólica 72h antes."
      },
      {
        id: "urina eas",
        name: "Exame de Urina (EAS)",
        fasting: "Não se aplica",
        instructions: "Recomenda-se a primeira urina da manhã. Fazer higiene íntima local com água e sabão. Desprezar o primeiro jato e coletar o jato médio no frasco estéril."
      },
      {
        id: "tsh tireoide",
        name: "TSH / Hormônios da Tireoide",
        fasting: "Recomendado 4 horas",
        instructions: "Coleta preferencialmente pela manhã. Informar ao laboratório o uso de qualquer medicamento para a tireoide."
      }
      // Basta adicionar novos blocos separados por vírgula aqui
    ];
  
    // 2. Elementos do DOM
    const searchInput = document.getElementById('searchExam');
    const examResult = document.getElementById('examResult');
    const examFallback = document.getElementById('examFallback');
    const examTags = document.querySelectorAll('.exam-tag');
  
    // 3. Função para renderizar o resultado na tela
    const renderExam = (exam) => {
      examResult.classList.remove('hidden');
      examFallback.classList.add('hidden');
      examResult.innerHTML = `
        <div class="relative z-10">
          <h3 class="font-extrabold text-[22px] text-slate-900 mb-3 flex items-center gap-2">
            <svg class="w-6 h-6 text-inova-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            ${exam.name}
          </h3>
          <div class="mb-4">
            <span class="inline-block px-3 py-1 bg-amber-100 text-amber-800 text-[13px] font-bold rounded-md">Tempo de Jejum: ${exam.fasting}</span>
          </div>
          <p class="text-slate-600 text-[15px] leading-relaxed"><strong>Orientações:</strong> ${exam.instructions}</p>
        </div>
      `;
    };
  
    // 4. Lógica de Pesquisa
    const searchLogic = (query) => {
      if (!query || query.length < 2) {
        examResult.classList.add('hidden');
        examFallback.classList.add('hidden');
        return;
      }
      const lowerQuery = query.toLowerCase();
      const match = examsDatabase.find(e => e.name.toLowerCase().includes(lowerQuery) || e.id.includes(lowerQuery));
      
      if (match) {
        renderExam(match);
      } else {
        examResult.classList.add('hidden');
        examFallback.classList.remove('hidden');
      }
    };
  
    // 5. Listeners (Escutadores de Eventos)
    if(searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchLogic(e.target.value);
      });
    }
  
    examTags.forEach(tag => {
      tag.addEventListener('click', () => {
        const query = tag.getAttribute('data-exam');
        searchInput.value = tag.innerText;
        searchLogic(query);
        searchInput.focus(); // Foca no input para melhor UX
      });
    });
});