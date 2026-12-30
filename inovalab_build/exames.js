/**
 * Arquivo: exames.js
 * Central de Preparo 2.0 e ferramenta "Montar Meu Preparo" da InovaLab.
 * 100% estático (sem backend) — consolida jejum máximo e gera lista pronta pro WhatsApp.
 */

document.addEventListener('DOMContentLoaded', () => {
  const WHATSAPP_NUMBER = '5573999191982';

  const CATEGORIES = [
    'Todos',
    'Sangue & Rotina',
    'Hormônios & Vitaminas',
    'Urina & Fezes',
    'Toxicológico & Especiais',
  ];

  const DEFAULT_FEATURED_IDS = [
    'hemograma',
    'glicemia',
    'colesterol',
    'tsh',
    'urina',
    'toxicologico',
  ];

  const examsDatabase = [
    {
      id: 'hemograma',
      name: 'Hemograma Completo',
      category: 'Sangue & Rotina',
      aliases: ['sangue', 'anemia', 'plaquetas', 'leucocitos', 'hemoglobina', 'rotina'],
      fasting: 'Não obrigatório (recomendado 3h)',
      fastingLevel: 'recommended',
      hoursMin: 3,
      hoursMax: 3,
      instructions:
        'Não exige jejum absoluto, mas evite refeições muito gordurosas antes da coleta e atividades físicas intensas nas 24h anteriores.',
    },
    {
      id: 'glicemia',
      name: 'Glicemia em Jejum',
      category: 'Sangue & Rotina',
      aliases: ['glicose', 'acucar', 'diabetes', 'sangue', 'jejum'],
      fasting: '8 a 12 horas de jejum',
      fastingLevel: 'required',
      hoursMin: 8,
      hoursMax: 12,
      instructions:
        'Jejum obrigatório. É permitido beber água em quantidade moderada. Não masque chiclete, não chupe balas e não tome café ou chá com açúcar.',
    },
    {
      id: 'totg',
      name: 'Teste Oral de Tolerância à Glicose (TOTG / Curva Glicêmica)',
      category: 'Toxicológico & Especiais',
      aliases: ['curva glicemica', 'glicose oral', 'gestante', 'diabetes gestacional', 'totg'],
      fasting: '8 a 12 horas de jejum',
      fastingLevel: 'required',
      hoursMin: 8,
      hoursMax: 12,
      instructions:
        'Reserve de 2 a 3 horas no laboratório para as coletas seriadas. Mantenha alimentação habitual nos 3 dias anteriores e permaneça em repouso durante o teste.',
    },
    {
      id: 'hba1c',
      name: 'Hemoglobina Glicada (HbA1c)',
      category: 'Sangue & Rotina',
      aliases: ['glicada', 'diabetes', 'a1c', 'hemoglobina'],
      fasting: 'Não obrigatório',
      fastingLevel: 'none',
      hoursMin: 0,
      hoursMax: 0,
      instructions:
        'Pode ser coletado em qualquer horário, sem jejum obrigatório, salvo se solicitado junto a outros exames que exijam jejum.',
    },
    {
      id: 'colesterol',
      name: 'Colesterol Total e Frações (Perfil Lipídico)',
      category: 'Sangue & Rotina',
      aliases: ['lipidico', 'ldl', 'hdl', 'vldl', 'gordura no sangue', 'colesterol'],
      fasting: 'Não obrigatório (ou 12h se pedido médico)',
      fastingLevel: 'recommended',
      hoursMin: 0,
      hoursMax: 12,
      instructions:
        'O jejum prolongado só é obrigatório se o médico solicitar expressamente. Mantenha a dieta habitual nos 5 dias anteriores e evite bebida alcoólica por 72h.',
    },
    {
      id: 'triglicerideos',
      name: 'Triglicerídeos',
      category: 'Sangue & Rotina',
      aliases: ['trigliceride', 'lipidico', 'gordura', 'colesterol'],
      fasting: 'Recomendado 8 a 12 horas (conforme pedido)',
      fastingLevel: 'recommended',
      hoursMin: 8,
      hoursMax: 12,
      instructions:
        'Evite refeições pesadas e alimentos gordurosos na véspera e não consuma bebida alcoólica nas 72h que antecedem a coleta.',
    },
    {
      id: 'funcao-renal',
      name: 'Ureia e Creatinina (Função Renal)',
      category: 'Sangue & Rotina',
      aliases: ['rim', 'rins', 'renal', 'ureia', 'creatinina'],
      fasting: 'Recomendado 3 a 4 horas',
      fastingLevel: 'recommended',
      hoursMin: 3,
      hoursMax: 4,
      instructions:
        'Evite excesso de carne vermelha na véspera e exercícios físicos intensos antes da coleta. Hidrate-se normalmente com água.',
    },
    {
      id: 'funcao-hepatica',
      name: 'TGO / TGP (Função Hepática)',
      category: 'Sangue & Rotina',
      aliases: ['figado', 'hepatico', 'transaminases', 'tgo', 'tgp', 'ast', 'alt'],
      fasting: 'Recomendado 4 horas',
      fastingLevel: 'recommended',
      hoursMin: 4,
      hoursMax: 4,
      instructions:
        'Evite bebidas alcoólicas nas 48h anteriores e informe medicamentos de uso contínuo ao laboratório.',
    },
    {
      id: 'acido-urico',
      name: 'Ácido Úrico',
      category: 'Sangue & Rotina',
      aliases: ['gota', 'articulacao', 'acido urico'],
      fasting: 'Recomendado 4 horas',
      fastingLevel: 'recommended',
      hoursMin: 4,
      hoursMax: 4,
      instructions:
        'Evite álcool nas 24h anteriores e informe o uso de diuréticos ou anti-inflamatórios no momento da coleta.',
    },
    {
      id: 'ferritina',
      name: 'Ferritina e Ferro Sérico',
      category: 'Sangue & Rotina',
      aliases: ['ferro', 'anemia', 'ferritina', 'cansaco'],
      fasting: '4 a 8 horas (coleta pela manhã)',
      fastingLevel: 'required',
      hoursMin: 4,
      hoursMax: 8,
      instructions:
        'Realize a coleta preferencialmente no início da manhã, antes de tomar suplementos de ferro ou polivitamínicos.',
    },
    {
      id: 'pcr-vhs',
      name: 'PCR e VHS (Marcadores Inflamatórios)',
      category: 'Sangue & Rotina',
      aliases: ['inflamacao', 'infeccao', 'proteina c reativa', 'pcr', 'vhs'],
      fasting: 'Recomendado 4 horas',
      fastingLevel: 'recommended',
      hoursMin: 4,
      hoursMax: 4,
      instructions:
        'Não há preparo complexo. Informe se está com febre, quadro infeccioso recente ou fazendo uso de anti-inflamatórios.',
    },
    {
      id: 'tsh',
      name: 'TSH e T4 Livre (Tireoide)',
      category: 'Hormônios & Vitaminas',
      aliases: ['tireoide', 'tsh', 't4', 'hormonio', 'hipotireoidismo', 'hipertireoidismo'],
      fasting: 'Recomendado 4 horas',
      fastingLevel: 'recommended',
      hoursMin: 4,
      hoursMax: 4,
      instructions:
        'Coleta preferencialmente pela manhã. Se usa hormônio para a tireoide (ex.: levotiroxina), informe a equipe e pergunte se deve tomar após a coleta.',
    },
    {
      id: 'vitamina-d',
      name: 'Vitamina D (25-OH)',
      category: 'Hormônios & Vitaminas',
      aliases: ['vitamina', 'vit d', '25oh', 'sol', 'imunidade'],
      fasting: 'Não obrigatório (recomendado 4h)',
      fastingLevel: 'recommended',
      hoursMin: 4,
      hoursMax: 4,
      instructions:
        'Pode ser feito sem jejum rigoroso, mas 4h de pausa alimentar costuma ser recomendado quando associado a outros exames.',
    },
    {
      id: 'vitamina-b12',
      name: 'Vitamina B12',
      category: 'Hormônios & Vitaminas',
      aliases: ['vitamina', 'b12', 'cobalamina', 'memoria', 'fadiga'],
      fasting: 'Recomendado 4 horas',
      fastingLevel: 'recommended',
      hoursMin: 4,
      hoursMax: 4,
      instructions:
        'Informe se utiliza suplementação oral ou injetável de vitamina B12 ou polivitamínicos com biotina.',
    },
    {
      id: 'testosterona',
      name: 'Testosterona Total e Livre',
      category: 'Hormônios & Vitaminas',
      aliases: ['hormonio masculino', 'testosterona', 'treino', 'libido'],
      fasting: 'Recomendado 4h (coleta até 10h da manhã)',
      fastingLevel: 'recommended',
      hoursMin: 4,
      hoursMax: 4,
      instructions:
        'Por causa do ritmo biológico natural do hormônio, o ideal é coletar pela manhã, preferencialmente entre 7h e 10h.',
    },
    {
      id: 'psa',
      name: 'PSA (Antígeno Prostático Específico)',
      category: 'Hormônios & Vitaminas',
      aliases: ['prostata', 'checkup masculino', 'psa', 'homem'],
      fasting: 'Recomendado 4h + preparo específico',
      fastingLevel: 'recommended',
      hoursMin: 4,
      hoursMax: 4,
      instructions:
        'Mantenha abstinência sexual (sem ejaculação) por 48h, evite andar de bicicleta, moto ou cavalo por 48h e aguarde 72h após toque retal ou biópsia recente conforme orientação médica.',
    },
    {
      id: 'prolactina',
      name: 'Prolactina',
      category: 'Hormônios & Vitaminas',
      aliases: ['hormonio', 'prolactina', 'repouso', 'feminino'],
      fasting: '4 horas + repouso de 30 min no laboratório',
      fastingLevel: 'required',
      hoursMin: 4,
      hoursMax: 4,
      instructions:
        'Chegue com 30 minutos de antecedência para descansar calmamente no laboratório antes da coleta. Evite exercícios físicos e estresse na manhã do exame.',
    },
    {
      id: 'beta-hcg',
      name: 'Beta-hCG (Teste de Gravidez)',
      category: 'Hormônios & Vitaminas',
      aliases: ['gravidez', 'gestacao', 'bhcg', 'hcg', 'positivo'],
      fasting: 'Não obrigatório',
      fastingLevel: 'none',
      hoursMin: 0,
      hoursMax: 0,
      instructions:
        'Não requer jejum e pode ser feito em qualquer horário do dia. Informe a data da última menstruação no atendimento.',
    },
    {
      id: 'urina',
      name: 'Exame de Urina (EAS)',
      category: 'Urina & Fezes',
      aliases: ['urina', 'sumario', 'eas', 'infeccao urinaria'],
      fasting: 'Não se aplica',
      fastingLevel: 'none',
      hoursMin: 0,
      hoursMax: 0,
      instructions:
        'Prefira a primeira urina da manhã (ou retenção urinária de 2 a 4h). Faça higiene íntima com água e sabão, despreze o primeiro jato e colha o jato médio em frasco limpo.',
    },
    {
      id: 'urocultura',
      name: 'Urocultura com Antibiograma',
      category: 'Urina & Fezes',
      aliases: ['cultura de urina', 'infeccao urinaria', 'bacteria', 'antibiotico', 'urocultura'],
      fasting: 'Não se aplica',
      fastingLevel: 'none',
      hoursMin: 0,
      hoursMax: 0,
      instructions:
        'Use frasco estéril fornecido pelo laboratório ou farmácia. Faça higiene íntima rigorosa, despreze o primeiro jato e colha o jato médio. Informe se usou antibióticos nos últimos 7 dias.',
    },
    {
      id: 'fezes',
      name: 'Parasitológico de Fezes (EPF)',
      category: 'Urina & Fezes',
      aliases: ['fezes', 'parasitologico', 'epf', 'verme', 'intestino'],
      fasting: 'Não se aplica',
      fastingLevel: 'none',
      hoursMin: 0,
      hoursMax: 0,
      instructions:
        'Colete em frasco apropriado sem misturar com urina ou água do vaso sanitário. Entregue ao laboratório em até 2 horas (ou mantenha refrigerado conforme orientação da recepção).',
    },
    {
      id: 'toxicologico',
      name: 'Exame Toxicológico (CNH / Concursos / Admissional)',
      category: 'Toxicológico & Especiais',
      aliases: ['cnh', 'detran', 'motorista', 'cabelo', 'concurso', 'admissional', 'drogas', 'toxicologico'],
      fasting: 'Não precisa de jejum',
      fastingLevel: 'none',
      hoursMin: 0,
      hoursMax: 0,
      instructions:
        'Coleta rápida e indolor de pequena amostra de cabelo ou pelos (larga janela de detecção). Leve documento oficial com foto ou CNH e evite aplicar produtos químicos fortes no dia da coleta.',
    },
  ];

  // Utilitário: remove acentos e padroniza caixa para busca confortável
  const normalizeText = (text) =>
    (text || '')
      .toString()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  // Escapa texto para evitar HTML indevido em atributos/conteúdo
  const escapeHtml = (str) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  // Referências do DOM
  const searchInput = document.getElementById('searchExam');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const categoryContainer = document.getElementById('prepCategories');
  const examGrid = document.getElementById('prepExamGrid');
  const examCountEl = document.getElementById('prepResultCount');
  const showAllBtn = document.getElementById('prepShowAllBtn');
  const emptyState = document.getElementById('prepEmptyState');
  const summaryPanel = document.getElementById('prepSummaryPanel');
  const summaryCountEl = document.getElementById('prepSummaryCount');
  const summaryChips = document.getElementById('prepSummaryChips');
  const summaryFastingBadge = document.getElementById('prepSummaryFasting');
  const summaryFastingNote = document.getElementById('prepSummaryFastingNote');
  const summaryInstructions = document.getElementById('prepSummaryInstructions');
  const summaryWhatsAppBtn = document.getElementById('prepSummaryWhatsApp');
  const summaryClearBtn = document.getElementById('prepSummaryClear');

  if (!examGrid || !searchInput) return;

  // Estado
  let activeCategory = 'Todos';
  let searchQuery = '';
  let showAll = false;
  const selectedIds = new Set();

  // Retorna classes Tailwind LITERAIS conforme o nível de jejum (nunca interpoladas)
  const getFastingBadgeClasses = (level) => {
    if (level === 'required') {
      return 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-bold bg-rubi-50 text-rubi-700 border border-rubi-100';
    }
    if (level === 'recommended') {
      return 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-bold bg-amber-50 text-amber-800 border border-amber-200';
    }
    return 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-bold bg-inova-50 text-inova-700 border border-inova-100';
  };

  const renderCategories = () => {
    if (!categoryContainer) return;
    categoryContainer.innerHTML = '';
    CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive = cat === activeCategory;
      btn.textContent = cat;
      btn.className = isActive
        ? 'px-4 py-2 rounded-full text-[13px] font-bold bg-inova-600 text-white border border-inova-600 shadow-soft transition-colors whitespace-nowrap'
        : 'px-4 py-2 rounded-full text-[13px] font-semibold bg-white text-ink-600 border border-inova-100 hover:border-inova-300 hover:text-inova-700 transition-colors whitespace-nowrap';
      btn.setAttribute('aria-pressed', String(isActive));
      btn.addEventListener('click', () => {
        activeCategory = cat;
        showAll = cat !== 'Todos';
        renderCategories();
        renderExamGrid();
      });
      categoryContainer.appendChild(btn);
    });
  };

  const getFilteredExams = () => {
    const q = normalizeText(searchQuery);
    return examsDatabase.filter((exam) => {
      const matchesCategory = activeCategory === 'Todos' || exam.category === activeCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      const haystack = normalizeText(
        `${exam.name} ${exam.category} ${exam.aliases.join(' ')} ${exam.instructions}`
      );
      return haystack.includes(q);
    });
  };

  const renderExamGrid = () => {
    const filtered = getFilteredExams();
    const isFiltering = normalizeText(searchQuery).length > 0 || activeCategory !== 'Todos';

    let visible = filtered;
    if (!isFiltering && !showAll) {
      visible = DEFAULT_FEATURED_IDS.map((id) => examsDatabase.find((e) => e.id === id)).filter(Boolean);
    }

    if (clearSearchBtn) {
      clearSearchBtn.classList.toggle('hidden', searchQuery.length === 0);
    }

    if (examCountEl) {
      if (isFiltering) {
        examCountEl.textContent =
          filtered.length === 1
            ? '1 exame encontrado'
            : `${filtered.length} exames encontrados`;
      } else if (showAll) {
        examCountEl.textContent = `Mostrando todos os ${examsDatabase.length} exames`;
      } else {
        examCountEl.textContent = `Principais exames (${visible.length} de ${examsDatabase.length})`;
      }
    }

    if (showAllBtn) {
      const shouldHide = isFiltering;
      showAllBtn.classList.toggle('hidden', shouldHide);
      showAllBtn.textContent = showAll
        ? 'Mostrar apenas os principais'
        : `Ver todos os ${examsDatabase.length} exames`;
    }

    if (filtered.length === 0) {
      examGrid.innerHTML = '';
      if (emptyState) emptyState.classList.remove('hidden');
      return;
    }

    if (emptyState) emptyState.classList.add('hidden');

    examGrid.innerHTML = visible
      .map((exam) => {
        const isSelected = selectedIds.has(exam.id);
        const cardClasses = isSelected
          ? 'bg-inova-50/70 border-2 border-inova-600 rounded-2xl p-5 flex flex-col justify-between transition-all shadow-soft'
          : 'bg-white border border-inova-100 hover:border-inova-300 rounded-2xl p-5 flex flex-col justify-between transition-all hover:shadow-soft';
        const btnClasses = isSelected
          ? 'mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold bg-inova-600 text-white hover:bg-inova-700 transition-colors'
          : 'mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold bg-surface-tint text-inova-700 border border-inova-200 hover:bg-inova-600 hover:text-white hover:border-inova-600 transition-colors';
        const btnLabel = isSelected ? 'Adicionado ao preparo' : '+ Adicionar ao meu preparo';
        const btnIcon = isSelected
          ? '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>'
          : '';

        return `
          <article class="${cardClasses}" data-exam-card="${escapeHtml(exam.id)}">
            <div>
              <span class="block text-[11px] font-bold uppercase tracking-wider text-ink-500 mb-2">${escapeHtml(exam.category)}</span>
              <h3 class="text-[17px] font-bold text-ink-900 leading-snug mb-2.5">${escapeHtml(exam.name)}</h3>
              <div class="mb-3">
                <span class="${getFastingBadgeClasses(exam.fastingLevel)}">
                  ${escapeHtml(exam.fasting)}
                </span>
              </div>
              <p class="text-[13.5px] text-ink-600 leading-relaxed">${escapeHtml(exam.instructions)}</p>
            </div>
            <button type="button" class="${btnClasses}" data-toggle-exam="${escapeHtml(exam.id)}" aria-pressed="${String(isSelected)}">
              ${btnIcon}
              <span>${btnLabel}</span>
            </button>
          </article>
        `;
      })
      .join('');

    examGrid.querySelectorAll('[data-toggle-exam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-toggle-exam');
        if (!id) return;
        if (selectedIds.has(id)) {
          selectedIds.delete(id);
        } else {
          selectedIds.add(id);
        }
        renderExamGrid();
        renderSummary();
      });
    });
  };

  const renderSummary = () => {
    if (!summaryPanel) return;

    const selectedExams = Array.from(selectedIds)
      .map((id) => examsDatabase.find((e) => e.id === id))
      .filter(Boolean);

    if (selectedExams.length === 0) {
      summaryPanel.classList.add('hidden');
      return;
    }

    summaryPanel.classList.remove('hidden');

    if (summaryCountEl) {
      summaryCountEl.textContent =
        selectedExams.length === 1
          ? '1 exame selecionado'
          : `${selectedExams.length} exames selecionados`;
    }

    if (summaryChips) {
      summaryChips.innerHTML = selectedExams
        .map(
          (exam) => `
          <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-inova-200 text-[13px] font-semibold text-ink-900">
            <span>${escapeHtml(exam.name)}</span>
            <button type="button" data-remove-exam="${escapeHtml(exam.id)}" class="text-ink-500 hover:text-rubi-600 font-bold leading-none ml-0.5" aria-label="Remover ${escapeHtml(exam.name)}">&times;</button>
          </span>
        `
        )
        .join('');

      summaryChips.querySelectorAll('[data-remove-exam]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-remove-exam');
          if (id) selectedIds.delete(id);
          renderExamGrid();
          renderSummary();
        });
      });
    }

    // Cálculo consolidado do jejum: prioriza maior obrigatório; senão maior recomendado; senão sem jejum
    const requiredExams = selectedExams.filter((e) => e.fastingLevel === 'required');
    const recommendedExams = selectedExams.filter((e) => e.fastingLevel === 'recommended' && e.hoursMax > 0);

    let fastingText = 'Sem jejum obrigatório';
    let fastingNote = 'Nenhum dos exames escolhidos exige jejum rigoroso — siga apenas as orientações específicas abaixo.';
    let fastingClasses =
      'inline-flex items-center px-3.5 py-1.5 rounded-full text-[13.5px] font-extrabold bg-inova-100 text-inova-800';

    if (requiredExams.length > 0) {
      const driver = requiredExams.reduce((best, cur) =>
        cur.hoursMax > best.hoursMax ? cur : best
      );
      const range =
        driver.hoursMin > 0 && driver.hoursMin !== driver.hoursMax
          ? `${driver.hoursMin} a ${driver.hoursMax} horas de jejum obrigatório`
          : `${driver.hoursMax} horas de jejum obrigatório`;
      fastingText = range;
      fastingNote = `Definido pelo exame "${driver.name}". Água em quantidade moderada costuma ser permitida.`;
      fastingClasses =
        'inline-flex items-center px-3.5 py-1.5 rounded-full text-[13.5px] font-extrabold bg-rubi-50 text-rubi-700 border border-rubi-100';
    } else if (recommendedExams.length > 0) {
      const driver = recommendedExams.reduce((best, cur) =>
        cur.hoursMax > best.hoursMax ? cur : best
      );
      const range =
        driver.hoursMin > 0 && driver.hoursMin !== driver.hoursMax
          ? `Jejum recomendado: ${driver.hoursMin} a ${driver.hoursMax} horas`
          : `Jejum recomendado: até ${driver.hoursMax} horas`;
      fastingText = range;
      fastingNote = `Orientação mais abrangente entre os exames marcados ("${driver.name}"). Confirme no seu pedido médico se o jejum foi exigido.`;
      fastingClasses =
        'inline-flex items-center px-3.5 py-1.5 rounded-full text-[13.5px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200';
    }

    if (summaryFastingBadge) {
      summaryFastingBadge.className = fastingClasses;
      summaryFastingBadge.textContent = fastingText;
    }
    if (summaryFastingNote) {
      summaryFastingNote.textContent = fastingNote;
    }

    if (summaryInstructions) {
      summaryInstructions.innerHTML = selectedExams
        .map(
          (exam) => `
          <li class="flex items-start gap-2.5 text-[13.5px] text-ink-700 leading-relaxed">
            <span class="w-1.5 h-1.5 rounded-full bg-inova-500 mt-2 flex-none" aria-hidden="true"></span>
            <span><strong class="text-ink-900">${escapeHtml(exam.name)}:</strong> ${escapeHtml(exam.instructions)}</span>
          </li>
        `
        )
        .join('');
    }

    if (summaryWhatsAppBtn) {
      const lista = selectedExams.map((e) => `• ${e.name}`).join('\n');
      const mensagem = `Olá, equipe InovaLab! Montei minha lista de exames no site e gostaria de confirmar o preparo e orçamento:\n\n${lista}\n\nResumo do preparo visto no site: ${fastingText}.`;
      summaryWhatsAppBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensagem)}`;
    }
  };

  // Listeners
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderExamGrid();
  });

  if (clearSearchBtn) {
    clearSearchBtn.addEventListener('click', () => {
      searchQuery = '';
      searchInput.value = '';
      searchInput.focus();
      renderExamGrid();
    });
  }

  if (showAllBtn) {
    showAllBtn.addEventListener('click', () => {
      showAll = !showAll;
      renderExamGrid();
    });
  }

  if (summaryClearBtn) {
    summaryClearBtn.addEventListener('click', () => {
      selectedIds.clear();
      renderExamGrid();
      renderSummary();
    });
  }

  // API pública para a vitrine de Check-ups pré-carregar exames no resumo
  window.InovaLabPrep = {
    selectExams(ids, scrollToSection = true) {
      selectedIds.clear();
      (ids || []).forEach((id) => {
        if (examsDatabase.some((e) => e.id === id)) {
          selectedIds.add(id);
        }
      });
      activeCategory = 'Todos';
      searchQuery = '';
      searchInput.value = '';
      showAll = true;
      renderCategories();
      renderExamGrid();
      renderSummary();

      if (scrollToSection && summaryPanel) {
        setTimeout(() => {
          summaryPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 80);
      }
    },
  };

  // Inicializa
  renderCategories();
  renderExamGrid();
  renderSummary();
});