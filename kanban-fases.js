// js/kanban-fases.js
// Kanban organizado por Fases do Processo (idêntico ao kanban.js na estrutura pública)

let protocolos = [];
let protocolosFiltrados = [];
let protocoloAtualEmEdicao = null;

// Mapeamento explícito: Nome da fase -> ID usado no HTML (col-... / count-...)
const COLUNAS_FASES = {
    'NÃO DEFINIDO': 'nao-definido',
    'PLANEJAMENTO REDE ABASTECIMENTO': 'planejamento',
    'CREDENCIAMENTO ETF PAGBEM': 'credenciamento',
    'CADASTRO': 'cadastro',
    'TREINAMENTOS': 'treinamentos',
    'FECHADO': 'fechado',
    'CANCELADO': 'cancelado'
};

// Lista de fases em ordem para renderização
const FASES_ORDEM = [
    'NÃO DEFINIDO',
    'PLANEJAMENTO REDE ABASTECIMENTO',
    'CREDENCIAMENTO ETF PAGBEM',
    'CADASTRO',
    'TREINAMENTOS',
    'FECHADO',
    'CANCELADO'
];

// Inicialização (mantém o nome original para compatibilidade com kanban.js)
function inicializarKanban() {
    carregarProtocolos();
    inicializarDragAndDrop();
}

// Alias para compatibilidade com chamadas existentes no HTML (se houver)
function inicializarKanbanFases() { inicializarKanban(); }

// Carregar protocolos do "banco"
function carregarProtocolos() {
    protocolos = db.listarProtocolos();
    protocolosFiltrados = protocolos;
    carregarFiltros();
    renderizarKanban();
}

// Carregar filtros dinamicamente
function carregarFiltros() {
    const selectResponsavel = document.getElementById('filtroResponsavel');
    const responsaveis = [...new Set(protocolos.map(p => p.usuario).filter(Boolean))].sort();
    if (selectResponsavel) {
        selectResponsavel.innerHTML = '<option value="">Todos</option>';
        responsaveis.forEach(r => {
            selectResponsavel.innerHTML += `<option value="${r}">${r}</option>`;
        });
    }

    const selectCelula = document.getElementById('filtroCelulaResponsavel');
    const celulas = [...new Set(protocolos.map(p =>
        p.Responsavel || p['Célula Responsavel'] || p.CelulaResponsavel || null
    ).filter(Boolean))].sort();
    if (selectCelula) {
        selectCelula.innerHTML = '<option value="">Todas</option>';
        celulas.forEach(c => {
            selectCelula.innerHTML += `<option value="${c}">${c}</option>`;
        });
    }
}

// Filtro (mantém nome original do kanban.js)
function filtrarKanban() {
    const busca = (document.getElementById('busca')?.value || '').toLowerCase().trim();
    const responsavel = document.getElementById('filtroResponsavel')?.value || '';
    const classificacao = document.getElementById('filtroClassificacao')?.value || '';
    const celulaResponsavel = document.getElementById('filtroCelulaResponsavel')?.value || '';
    const dataInicial = document.getElementById('filtroDataInicial')?.value || '';
    const dataFinal = document.getElementById('filtroDataFinal')?.value || '';

    if (!busca && !responsavel && !classificacao && !celulaResponsavel && !dataInicial && !dataFinal) {
        protocolosFiltrados = protocolos;
        renderizarKanban();
        return;
    }

    protocolosFiltrados = protocolos.filter(p => {
        const matchBusca =
            !busca ||
            (p.protocolo && String(p.protocolo).toLowerCase().includes(busca)) ||
            (p.cnpj && String(p.cnpj).toLowerCase().includes(busca)) ||
            (p.empresa && String(p.empresa).toLowerCase().includes(busca)) ||
            (p.nome && String(p.nome).toLowerCase().includes(busca));

        const matchResponsavel = !responsavel || (p.usuario || '').toLowerCase().trim() === responsavel.toLowerCase().trim();
        const matchClassificacao = !classificacao || p.classificacao === classificacao;
        const matchCelula =
            !celulaResponsavel ||
            p.Responsavel === celulaResponsavel ||
            p['Célula Responsavel'] === celulaResponsavel ||
            p.CelulaResponsavel === celulaResponsavel;

        let matchData = true;
        if (dataInicial || dataFinal) {
            const dataAbertura = p.data_abertura ? new Date(p.data_abertura) : null;
            if (dataAbertura) {
                if (dataInicial) {
                    const dtInicio = new Date(dataInicial);
                    if (dataAbertura < dtInicio) matchData = false;
                }
                if (dataFinal) {
                    const dtFim = new Date(dataFinal);
                    dtFim.setHours(23, 59, 59, 999);
                    if (dataAbertura > dtFim) matchData = false;
                }
            } else {
                matchData = false;
            }
        }

        return matchBusca && matchResponsavel && matchClassificacao && matchCelula && matchData;
    });

    renderizarKanban();
}

// Alias para compatibilidade (se HTML estiver chamando filtrarKanbanFases)
function filtrarKanbanFases() { filtrarKanban(); }

// Limpar filtros (mantém nome original)
function limparFiltros() {
    const ids = ['busca', 'filtroResponsavel', 'filtroClassificacao', 'filtroCelulaResponsavel', 'filtroDataInicial', 'filtroDataFinal'];
    ids.forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    protocolosFiltrados = protocolos;
    renderizarKanban();
}

// Salvar/Carregar filtros
function salvarFiltrosAtuais() {
    const nomeFiltro = prompt('Digite um nome para este filtro:');
    if (!nomeFiltro) return;

    const filtro = {
        nome: nomeFiltro,
        data: new Date().toLocaleString('pt-BR'),
        valores: {
            busca: document.getElementById('busca')?.value || '',
            responsavel: document.getElementById('filtroResponsavel')?.value || '',
            classificacao: document.getElementById('filtroClassificacao')?.value || '',
            celulaResponsavel: document.getElementById('filtroCelulaResponsavel')?.value || '',
            dataInicial: document.getElementById('filtroDataInicial')?.value || '',
            dataFinal: document.getElementById('filtroDataFinal')?.value || ''
        }
    };

    const chave = 'filtrosKanbanFases';
    const filtros = JSON.parse(localStorage.getItem(chave) || '[]');
    filtros.push(filtro);
    localStorage.setItem(chave, JSON.stringify(filtros));
    mostrarNotificacao(`✅ Filtro "${nomeFiltro}" salvo com sucesso!`);
}

function abrirModalFiltrosSalvos() {
    const chave = 'filtrosKanbanFases';
    const filtros = JSON.parse(localStorage.getItem(chave) || '[]');
    const lista = document.getElementById('listaFiltrosSalvos');
    if (!lista) return;

    if (filtros.length === 0) {
        lista.innerHTML = '<p class="text-gray-500 text-center p-4">Nenhum filtro salvo ainda</p>';
    } else {
        lista.innerHTML = filtros.map((filtro, index) => `
            <div class="flex justify-between items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                <div class="flex-1">
                    <p class="font-semibold text-gray-800">${filtro.nome}</p>
                    <p class="text-xs text-gray-500">Salvo em: ${filtro.data}</p>
                </div>
                <div class="flex space-x-2">
                    <button onclick="carregarFiltro(${index})" class="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 text-sm">📂 Carregar</button>
                    <button onclick="excluirFiltro(${index})" class="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700 text-sm">🗑️</button>
                </div>
            </div>
        `).join('');
    }

    document.getElementById('modalFiltrosSalvos')?.classList.remove('hidden');
}

function carregarFiltro(index) {
    const chave = 'filtrosKanbanFases';
    const filtros = JSON.parse(localStorage.getItem(chave) || '[]');
    const filtro = filtros[index];
    if (!filtro) return;

    document.getElementById('busca').value = filtro.valores.busca || '';
    document.getElementById('filtroResponsavel').value = filtro.valores.responsavel || '';
    document.getElementById('filtroClassificacao').value = filtro.valores.classificacao || '';
    document.getElementById('filtroCelulaResponsavel').value = filtro.valores.celulaResponsavel || '';
    if (document.getElementById('filtroDataInicial')) document.getElementById('filtroDataInicial').value = filtro.valores.dataInicial || '';
    if (document.getElementById('filtroDataFinal')) document.getElementById('filtroDataFinal').value = filtro.valores.dataFinal || '';

    fecharModalFiltrosSalvos();
    filtrarKanban();
    mostrarNotificacao(`✅ Filtro "${filtro.nome}" carregado!`);
}

function excluirFiltro(index) {
    if (!confirm('Deseja realmente excluir este filtro?')) return;
    const chave = 'filtrosKanbanFases';
    const filtros = JSON.parse(localStorage.getItem(chave) || '[]');
    const nomeExcluido = filtros[index]?.nome || '';
    filtros.splice(index, 1);
    localStorage.setItem(chave, JSON.stringify(filtros));
    mostrarNotificacao(`✅ Filtro "${nomeExcluido}" excluído!`);
    abrirModalFiltrosSalvos();
}

function fecharModalFiltrosSalvos() {
    document.getElementById('modalFiltrosSalvos')?.classList.add('hidden');
}

// Determina se um protocolo pertence à fase
function pertenceAFase(protocolo, fase) {
    const area = (protocolo.Responsavel || protocolo['Célula Responsavel'] || protocolo.CelulaResponsavel || '').toUpperCase();
    const status = (protocolo.status || '').toLowerCase();

    if (fase === 'NÃO DEFINIDO') {
        if (status === 'fechado' || status === 'cancelado') return false;
        const areasEspecificas = [
            'PLANEJAMENTO REDE ABASTECIMENTO',
            'CREDENCIAMENTO ETF PAGBEM',
            'CADASTRO REPOM',
            'CADASTRO PAGBEM',
            'SUPORTE ETF PAGBEM',
            'TREINAMENTO REDE FRETE'
        ];
        return !areasEspecificas.some(a => area.includes(a));
    }

    if (fase === 'PLANEJAMENTO REDE ABASTECIMENTO') {
        return area.includes('PLANEJAMENTO REDE ABASTECIMENTO') && status !== 'fechado' && status !== 'cancelado';
    }

    if (fase === 'CREDENCIAMENTO ETF PAGBEM') {
        return area.includes('CREDENCIAMENTO ETF PAGBEM') && status !== 'fechado' && status !== 'cancelado';
    }

    if (fase === 'CADASTRO') {
        return (area.includes('CADASTRO REPOM') || area.includes('CADASTRO PAGBEM')) && status !== 'fechado' && status !== 'cancelado';
    }

    if (fase === 'TREINAMENTOS') {
        return (area.includes('SUPORTE ETF PAGBEM') || area.includes('TREINAMENTO REDE FRETE')) && status !== 'fechado' && status !== 'cancelado';
    }

    if (fase === 'FECHADO') return status === 'fechado';
    if (fase === 'CANCELADO') return status === 'cancelado';
    return false;
}

// Renderização (mantém o nome original do kanban.js)
function renderizarKanban() {
    FASES_ORDEM.forEach(fase => {
        const idCol = COLUNAS_FASES[fase];
        const coluna = document.getElementById(`col-${idCol}`);
        const count = document.getElementById(`count-${idCol}`);
        if (!coluna) return;

        const lista = protocolosFiltrados.filter(p => pertenceAFase(p, fase));
        if (count) count.textContent = lista.length;

        coluna.innerHTML = '';
        if (lista.length === 0) {
            coluna.innerHTML = '<p class="text-gray-400 text-sm text-center p-4">Nenhum protocolo</p>';
        } else {
            lista.forEach(p => coluna.appendChild(criarCard(p)));
        }
    });
}

// Criação do card (idêntico ao estilo do kanban.js)
function criarCard(protocolo) {
    const div = document.createElement('div');
    div.className = 'kanban-card bg-white p-4 rounded-lg shadow-sm border-l-4 cursor-pointer hover:shadow-md transition';
    div.dataset.protocolo = protocolo.protocolo;

    const corBorda = protocolo.classificacao === 'FP' ? 'border-red-500' : 'border-green-500';
    div.classList.add(corBorda);

    // Inatividade (se disponível)
    if (typeof InatividadeEngine !== 'undefined') {
        const inatividade = InatividadeEngine.verificarInatividade(protocolo);
        if (inatividade?.inativo) {
            if (inatividade.nivelAlerta === 'CRÍTICO') div.classList.add('border-pulse-red');
            else if (inatividade.nivelAlerta === 'ATENÇÃO') div.classList.add('border-pulse-yellow');
        }
    }

    let nomeEmpresa = 'Empresa não informada';
    if (protocolo.empresa) {
        if (protocolo.empresa.includes('NomeFantasia:') || protocolo.empresa.includes('CNPJ:')) {
            const partes = protocolo.empresa.split('NomeFantasia:');
            nomeEmpresa = partes[0].replace('Empresa:', '').trim();
        } else {
            nomeEmpresa = protocolo.empresa.trim();
        }
    } else if (protocolo.razaoSocial) {
        nomeEmpresa = protocolo.razaoSocial.trim();
    } else if (protocolo.nomeFantasia) {
        nomeEmpresa = protocolo.nomeFantasia.trim();
    }

    div.innerHTML = `
        <div class="flex justify-between items-start mb-3">
            <span class="font-bold text-blue-600 text-lg">#${protocolo.protocolo}</span>
            <span class="text-xs px-2 py-1 rounded font-semibold ${protocolo.classificacao === 'FP' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}">
                ${protocolo.classificacao || 'N/A'}
            </span>
        </div>
        <p class="text-base font-bold text-gray-900 mb-3 leading-tight">${nomeEmpresa}</p>
        <div class="flex justify-between items-center text-xs text-gray-600 mb-2">
            <span class="flex items-center">
                <svg class="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clip-rule="evenodd"/>
                </svg>
                ${formatarData(protocolo.data_abertura)}
            </span>
            <span class="font-bold text-blue-600">${protocolo.sla_real_dias ? Math.round(protocolo.sla_real_dias) : 0}d</span>
        </div>
        ${protocolo.usuario ? `
        <div class="flex items-center text-xs text-gray-600 mt-2 pt-2 border-t border-gray-200">
            <svg class="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd"/>
            </svg>
            ${protocolo.usuario}
        </div>
        ` : ''}
    `;

    div.onclick = () => abrirDetalhes(protocolo.protocolo);

    return div;
}

// Drag and Drop
function inicializarDragAndDrop() {
    const colunas = document.querySelectorAll('.kanban-cards');
    colunas.forEach(coluna => {
        new Sortable(coluna, {
            group: 'kanban-fases',
            animation: 150,
            ghostClass: 'sortable-ghost',
            dragClass: 'sortable-drag',
            onEnd: function(evt) {
                const protocoloId = evt.item.dataset.protocolo;
                const novaFase = evt.to.parentElement?.dataset?.fase || '';
                if (!novaFase) return;
                atualizarFase(protocoloId, novaFase);
            }
        });
    });
}

// Atualizar fase -> atualiza área e/ou status conforme regra
function atualizarFase(protocoloId, novaFase) {
    const protocolo = db.buscarProtocolo(protocoloId);
    if (!protocolo) { alert('❌ Protocolo não encontrado'); return; }

    const areaMap = {
        'NÃO DEFINIDO': '',
        'PLANEJAMENTO REDE ABASTECIMENTO': 'PLANEJAMENTO REDE ABASTECIMENTO',
        'CREDENCIAMENTO ETF PAGBEM': 'CREDENCIAMENTO ETF PAGBEM',
        'CADASTRO': 'CADASTRO REPOM',
        'TREINAMENTOS': 'SUPORTE ETF PAGBEM',
        'FECHADO': protocolo.Responsavel || protocolo['Célula Responsavel'] || protocolo.CelulaResponsavel,
        'CANCELADO': protocolo.Responsavel || protocolo['Célula Responsavel'] || protocolo.CelulaResponsavel
    };

    // Atualiza status quando FECHADO/CANCELADO
    if (novaFase === 'FECHADO') protocolo.status = 'Fechado';
    else if (novaFase === 'CANCELADO') protocolo.status = 'Cancelado';

    // Atualiza área (célula) conforme fase
    const novaArea = areaMap[novaFase];
    if (typeof novaArea !== 'undefined') {
        protocolo.Responsavel = novaArea;
        protocolo['Célula Responsavel'] = novaArea;
        protocolo.CelulaResponsavel = novaArea;
    }

    // Recalcular SLA
    if (typeof SLAEngine !== 'undefined' && SLAEngine?.calcularTodos) {
        const camposSLA = SLAEngine.calcularTodos(protocolo);
        Object.assign(protocolo, camposSLA);
    }

    db.salvarProtocolo(protocolo);
    mostrarNotificacao(`✅ Protocolo #${protocoloId} movido para ${novaFase}`);
    carregarProtocolos();
}

// ========================================
// MODAL DE DETALHES (VERSÃO COMPLETA COM CAMPOS FINANCEIROS)
// ========================================
function abrirDetalhes(protocoloId) {
    const protocolo = db.buscarProtocolo(protocoloId);
    
    if (!protocolo) { 
        alert('❌ Protocolo não encontrado'); 
        return; 
    }
    
    protocoloAtualEmEdicao = protocolo;
    document.getElementById('modalTitulo').textContent = `Editar Protocolo #${protocolo.protocolo}`;
    
    // Determinar nome da empresa
    let nomeEmpresa = 'Empresa não informada';
    if (protocolo.empresa && (protocolo.empresa.includes('NomeFantasia:') || protocolo.empresa.includes('CNPJ:'))) {
        const partes = protocolo.empresa.split('NomeFantasia:');
        nomeEmpresa = partes[0].trim();
    } else if (protocolo.razaoSocial) {
        nomeEmpresa = protocolo.razaoSocial;
    } else if (protocolo.nomeFantasia) {
        nomeEmpresa = protocolo.nomeFantasia;
    } else if (protocolo.empresa) {
        nomeEmpresa = protocolo.empresa;
    }
    
    const conteudo = `
        <!-- Informações Básicas (Somente Leitura) -->
        <div class="grid grid-cols-4 gap-2 mb-3 p-2 bg-gray-50 rounded text-xs">
            <div>
                <label class="font-semibold text-gray-600">Empresa:</label>
                <p class="text-gray-800 truncate">${nomeEmpresa}</p>
            </div>
            <div>
                <label class="font-semibold text-gray-600">CNPJ:</label>
                <p class="text-gray-800">${formatarCNPJ(protocolo.cnpj)}</p>
            </div>
            <div>
                <label class="font-semibold text-gray-600">Status:</label>
                <span class="px-2 py-0.5 rounded text-xs font-semibold ${getCorStatus(protocolo.status)}">${protocolo.status}</span>
            </div>
            <div>
                <label class="font-semibold text-gray-600">SLA:</label>
                <p class="text-gray-800 font-bold">${protocolo.sla_real_dias ? Math.round(protocolo.sla_real_dias) : 0}d</p>
            </div>
        </div>

        <!-- Formulário de Edição -->
        <form id="formEdicaoKanban" onsubmit="salvarEdicaoKanban(event)">
            <input type="hidden" id="edit_protocolo_kanban" value="${protocolo.protocolo}">

            <!-- Campos Principais -->
            <div class="grid grid-cols-4 gap-2 mb-2 p-2 bg-blue-50 rounded border border-blue-200">
                <div>
                    <label class="block font-semibold mb-0.5 text-xs">Status: *</label>
                    <select id="edit_status_kanban" class="border p-1 rounded w-full text-xs" required>
                        <option value="Aguardando Atendimento" ${protocolo.status === 'Aguardando Atendimento' ? 'selected' : ''}>Aguardando</option>
                        <option value="Em Atendimento" ${protocolo.status === 'Em Atendimento' ? 'selected' : ''}>Em Atendimento</option>
                        <option value="Suspenso" ${protocolo.status === 'Suspenso' ? 'selected' : ''}>Suspenso</option>
                        <option value="Fechado" ${protocolo.status === 'Fechado' ? 'selected' : ''}>Fechado</option>
                        <option value="Cancelado" ${protocolo.status === 'Cancelado' ? 'selected' : ''}>Cancelado</option>
                    </select>
                </div>
                <div>
                    <label class="block font-semibold mb-0.5 text-xs">Responsável:</label>
                    <input type="text" id="edit_usuario_kanban" value="${protocolo.usuario || ''}" class="border p-1 rounded w-full text-xs">
                </div>
                <div class="col-span-2">
                    <label class="block font-semibold mb-0.5 text-xs">Descrição:</label>
                    <input type="text" id="edit_descricao_kanban" value="${protocolo.descricao || ''}" class="border p-1 rounded w-full text-xs">
                </div>
            </div>

            <!-- ✅ CAMPOS FINANCEIROS (IGUAL À LISTA E KANBAN) -->
            <div class="grid grid-cols-4 gap-2 mb-2 p-2 bg-yellow-50 rounded border border-yellow-200">
                <div class="col-span-4 mb-1">
                    <h3 class="font-bold text-gray-700 text-xs">💰 Informações Financeiras</h3>
                </div>
                <div>
                    <label class="block font-semibold mb-0.5 text-xs">Prazo - Fechamento:</label>
                    <select id="edit_prazo_fechamento" class="border p-1 rounded w-full text-xs">
                        <option value="">Selecione</option>
                        <option ${protocolo.prazo_fechamento === 'Diário' ? 'selected' : ''}>Diário</option>
                        <option ${protocolo.prazo_fechamento === 'Semanal' ? 'selected' : ''}>Semanal</option>
                    </select>
                </div>
                <div>
                    <label class="block font-semibold mb-0.5 text-xs">Dia de reembolso:</label>
                    <select id="edit_dia_reembolso" class="border p-1 rounded w-full text-xs">
                        <option value="">Selecione</option>
                        <option ${protocolo.dia_reembolso === '+ 1 dia' ? 'selected' : ''}>+ 1 dia</option>
                        <option ${protocolo.dia_reembolso === 'Semana+1 (segunda)' ? 'selected' : ''}>Semana+1</option>
                        <option ${protocolo.dia_reembolso === 'Semana+2 (terça)' ? 'selected' : ''}>Semana+2</option>
                        <option ${protocolo.dia_reembolso === 'Semana+3 (quarta)' ? 'selected' : ''}>Semana+3</option>
                        <option ${protocolo.dia_reembolso === 'Semana+4 (quinta)' ? 'selected' : ''}>Semana+4</option>
                        <option ${protocolo.dia_reembolso === 'Semana+5 (sexta)' ? 'selected' : ''}>Semana+5</option>
                        <option ${protocolo.dia_reembolso === 'Semana+8 (Segunda)' ? 'selected' : ''}>Semana+8</option>
                        <option ${protocolo.dia_reembolso === 'Semana+9 (Segunda)' ? 'selected' : ''}>Semana+9</option>
                        <option ${protocolo.dia_reembolso === 'Semana+10 (Segunda)' ? 'selected' : ''}>Semana+10</option>
                    </select>
                </div>
                <div>
                    <label class="block font-semibold mb-0.5 text-xs">MDR:</label>
                    <select id="edit_mdr" class="border p-1 rounded w-full text-xs">
                        <option value="">Selecione</option>
                        <option ${protocolo.mdr === '2,50%' ? 'selected' : ''}>2,50%</option>
                        <option ${protocolo.mdr === '2,55%' ? 'selected' : ''}>2,55%</option>
                        <option ${protocolo.mdr === '2,60%' ? 'selected' : ''}>2,60%</option>
                        <option ${protocolo.mdr === '2,65%' ? 'selected' : ''}>2,65%</option>
                        <option ${protocolo.mdr === '2,70%' ? 'selected' : ''}>2,70%</option>
                        <option ${protocolo.mdr === '2,80%' ? 'selected' : ''}>2,80%</option>
                        <option ${protocolo.mdr === '2,90%' ? 'selected' : ''}>2,90%</option>
                        <option ${protocolo.mdr === '3,00%' ? 'selected' : ''}>3,00%</option>
                    </select>
                </div>
                <div>
                    <label class="block font-semibold mb-0.5 text-xs">Antecipação:</label>
                    <select id="edit_antecipacao" class="border p-1 rounded w-full text-xs">
                        <option value="">Selecione</option>
                        <option ${protocolo.antecipacao === '0,00%' ? 'selected' : ''}>0,00%</option>
                        <option ${protocolo.antecipacao === '0,19%' ? 'selected' : ''}>0,19%</option>
                        <option ${protocolo.antecipacao === '0,40%' ? 'selected' : ''}>0,40%</option>
                        <option ${protocolo.antecipacao === '0,50%' ? 'selected' : ''}>0,50%</option>
                        <option ${protocolo.antecipacao === '0,60%' ? 'selected' : ''}>0,60%
                        <option ${protocolo.antecipacao === '0,60%' ? 'selected' : ''}>0,60%</option>
                        <option ${protocolo.antecipacao === '1,00%' ? 'selected' : ''}>1,00%</option>
                    </select>
                </div>
            </div>

            <!-- Comentários -->
            <div class="grid grid-cols-2 gap-2 mb-2">
                <div class="p-2 bg-green-50 rounded border border-green-200">
                    <h3 class="font-bold text-gray-800 mb-1 text-xs">💬 Comentário</h3>
                    <textarea id="novoComentarioKanban" class="border p-1 rounded w-full mb-1 text-xs" rows="2" placeholder="Digite aqui..."></textarea>
                    <button type="button" onclick="adicionarComentarioKanban('${protocolo.protocolo}')" class="bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700 text-xs w-full">
                        ➕ Adicionar
                    </button>
                </div>
                <div class="p-2 bg-gray-50 rounded border border-gray-200">
                    <h3 class="font-bold text-gray-800 mb-1 text-xs">📋 Histórico</h3>
                    <div id="listaComentariosKanban" class="max-h-24 overflow-y-auto text-xs">
                        <!-- Comentários aqui -->
                    </div>
                </div>
            </div>

            <!-- Botões -->
            <div class="flex gap-2">
                <button type="submit" class="flex-1 bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700 font-semibold text-xs">
                    💾 Salvar
                </button>
                <button type="button" onclick="fecharModal()" class="bg-gray-300 text-gray-700 px-3 py-1.5 rounded hover:bg-gray-400 font-semibold text-xs">
                    ❌ Cancelar
                </button>
            </div>
        </form>
    `;
    
    document.getElementById('modalConteudo').innerHTML = conteudo;
    document.getElementById('modalDetalhes').classList.remove('hidden');
    carregarComentariosKanban(protocolo.protocolo);
}

// Edição
function salvarEdicaoKanban(event) {
    event.preventDefault();
    
    const protocoloId = document.getElementById('edit_protocolo_kanban').value;
    const protocolo = db.buscarProtocolo(protocoloId);
    
    if (!protocolo) { 
        alert('❌ Protocolo não encontrado'); 
        return; 
    }
    
    // Atualizar campos básicos
    protocolo.status = document.getElementById('edit_status_kanban').value;
    protocolo.usuario = document.getElementById('edit_usuario_kanban').value;
    protocolo.descricao = document.getElementById('edit_descricao_kanban').value;
    
    // ✅ ATUALIZAR CAMPOS FINANCEIROS
    protocolo.prazo_fechamento = document.getElementById('edit_prazo_fechamento').value || '';
    protocolo.dia_reembolso = document.getElementById('edit_dia_reembolso').value || '';
    protocolo.mdr = document.getElementById('edit_mdr').value || '';
    protocolo.antecipacao = document.getElementById('edit_antecipacao').value || '';
    
    // Recalcular SLA
    if (typeof SLAEngine !== 'undefined' && SLAEngine?.calcularTodos) {
        const camposSLA = SLAEngine.calcularTodos(protocolo);
        Object.assign(protocolo, camposSLA);
    }
    
    db.salvarProtocolo(protocolo);
    fecharModal();
    carregarProtocolos();
    mostrarNotificacao('✅ Protocolo atualizado com sucesso!');
}

function fecharModal() {
    document.getElementById('modalDetalhes')?.classList.add('hidden');
    protocoloAtualEmEdicao = null;
}

// Observações (comentários)
function adicionarComentarioKanban(protocoloId) {
    const texto = document.getElementById('novoComentarioKanban').value.trim();
    if (!texto) { alert('❌ Digite uma observação'); return; }
    
    const comentario = {
        id: Date.now(),
        protocolo: protocoloId,
        texto,
        usuario: localStorage.getItem('usuarioAtual') || 'Usuário',
        data: new Date().toISOString()
    };
    
    const chave = 'comentarios';
    const comentarios = JSON.parse(localStorage.getItem(chave) || '[]');
    comentarios.push(comentario);
    localStorage.setItem(chave, JSON.stringify(comentarios));
    
    document.getElementById('novoComentarioKanban').value = '';
    carregarComentariosKanban(protocoloId);
    mostrarNotificacao('✅ Observação adicionada com sucesso!');
}

function carregarComentariosKanban(protocoloId) {
    const comentarios = JSON.parse(localStorage.getItem('comentarios') || '[]')
        .filter(c => c.protocolo === protocoloId)
        .sort((a, b) => new Date(b.data) - new Date(a.data));
    
    const lista = document.getElementById('listaComentariosKanban');
    if (!lista) return;
    
    if (comentarios.length === 0) {
        lista.innerHTML = '<p class="text-gray-500 text-sm italic p-4">Nenhuma observação ainda</p>';
        return;
    }
    
    lista.innerHTML = comentarios.map(c => `
        <div class="bg-white p-4 rounded-lg border-l-4 border-blue-500 shadow-sm mb-3">
            <p class="text-gray-800 mb-2">${c.texto}</p>
            <div class="flex justify-between items-center text-xs text-gray-500">
                <span><strong>👤 ${c.usuario}</strong></span>
                <span>📅 ${formatarDataHoraComentario(c.data)}</span>
            </div>
        </div>
    `).join('');
}

function formatarDataHoraComentario(dataISO) {
    const data = new Date(dataISO);
    const dd = String(data.getDate()).padStart(2, '0');
    const mm = String(data.getMonth() + 1).padStart(2, '0');
    const yyyy = data.getFullYear();
    const hh = String(data.getHours()).padStart(2, '0');
    const mi = String(data.getMinutes()).padStart(2, '0');
    return `${dd}/${mm}/${yyyy} às ${hh}:${mi}`;
}

// Auxiliares
function getCorStatus(status) {
    const cores = {
        'Aguardando Atendimento': 'bg-blue-100 text-blue-700',
        'Aguardando': 'bg-blue-100 text-blue-700',
        'Em Atendimento': 'bg-orange-100 text-orange-700',
        'Suspenso': 'bg-purple-100 text-purple-700',
        'Fechado': 'bg-green-100 text-green-700',
        'Cancelado': 'bg-red-100 text-red-700'
    };
    return cores[status] || 'bg-gray-100 text-gray-700';
}

function mostrarNotificacao(mensagem) {
    const notif = document.createElement('div');
    notif.className = 'fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
    notif.textContent = mensagem;
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 3000);
}

// Inicialização automática (mantém compatibilidade com kanban.js)
window.onload = inicializarKanban;