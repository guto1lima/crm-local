// js/kanban.js
const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado'));

function usuarioSomenteLeitura() {
    return usuarioLogado && usuarioLogado.perfil === 'LEITURA';
}

function obterUsuarios() {
    return JSON.parse(localStorage.getItem('usuarios') || '[]');
}

let protocolos = [];
let protocolosFiltrados = [];
let protocoloAtualEmEdicao = null;

// ========================================
// INICIALIZAÇÃO
// ========================================
function inicializarKanban() {
    console.log('🚀 Inicializando Kanban...');
    carregarProtocolos();
    inicializarDragAndDrop();
}

// ========================================
// CARREGAR PROTOCOLOS
// ========================================
function carregarProtocolos() {
    protocolos = db.listarProtocolos();
    protocolosFiltrados = protocolos;
    console.log('📊 Total de protocolos:', protocolos.length);

    if (protocolos.length > 0) {
        console.log('📋 Exemplo de protocolo:', protocolos[0]);
        console.log('🏢 Campos disponíveis:', Object.keys(protocolos[0]));
    }

    carregarFiltros();
    renderizarKanban();
}

// ========================================
// CARREGAR FILTROS DINAMICAMENTE
// ========================================
function carregarFiltros() {
    console.log('🔄 Iniciando carregamento de filtros...');
    const usuarios = JSON.parse(localStorage.getItem('usuarios') || '[]');
    const responsaveis = usuarios.map(u => u.nome);

    const selectResponsavel = document.getElementById('filtroResponsavel');
    if (selectResponsavel) {
        selectResponsavel.innerHTML = '<option value="">Todos</option>';
        if (responsaveis.length > 0) {
            responsaveis.sort();
            responsaveis.forEach(r => {
                selectResponsavel.innerHTML += `<option value="${r}">${r}</option>`;
            });
            console.log(`✅ ${responsaveis.length} responsáveis carregados no filtro`);
        }
    }

    const celulas = [...new Set(protocolos.map(p => {
        return p.Responsavel || p['Célula Responsavel'] || p.CelulaResponsavel || null;
    }).filter(Boolean))];

    const selectCelula = document.getElementById('filtroCelulaResponsavel');
    if (selectCelula) {
        selectCelula.innerHTML = '<option value="">Todas</option>';
        if (celulas.length > 0) {
            celulas.sort();
            celulas.forEach(c => {
                selectCelula.innerHTML += `<option value="${c}">${c}</option>`;
            });
            console.log(`✅ ${celulas.length} células carregadas no filtro`);
        }
    }
}

// ========================================
// FILTRAR COM DATAS
// ========================================
function filtrarKanban() {
    const busca = document.getElementById('busca').value.toLowerCase().trim();
    const responsavel = document.getElementById('filtroResponsavel').value;
    const classificacao = document.getElementById('filtroClassificacao').value;
    const celulaResponsavel = document.getElementById('filtroCelulaResponsavel').value;
    const dataInicialInput = document.getElementById('filtroDataInicial');
    const dataFinalInput = document.getElementById('filtroDataFinal');
    const dataInicial = dataInicialInput ? dataInicialInput.value : '';
    const dataFinal = dataFinalInput ? dataFinalInput.value : '';

    console.log('🔍 Filtrando:', { busca, responsavel, classificacao, celulaResponsavel, dataInicial, dataFinal });

    if (!busca && !responsavel && !classificacao && !celulaResponsavel && !dataInicial && !dataFinal) {
        protocolosFiltrados = protocolos;
        renderizarKanban();
        return;
    }

    protocolosFiltrados = protocolos.filter(p => {
        const matchBusca = !busca ||
            (p.protocolo && String(p.protocolo).toLowerCase().includes(busca)) ||
            (p.cnpj && String(p.cnpj).toLowerCase().includes(busca)) ||
            (p.empresa && String(p.empresa).toLowerCase().includes(busca)) ||
            (p.nome && String(p.nome).toLowerCase().includes(busca));

        const matchResponsavel = !responsavel ||
            (p.usuario || '').toLowerCase().trim() === responsavel.toLowerCase().trim();

        const matchClassificacao = !classificacao || p.classificacao === classificacao;

        const matchCelula = !celulaResponsavel ||
            p.Responsavel === celulaResponsavel ||
            p['Célula Responsavel'] === celulaResponsavel ||
            p.CelulaResponsavel === celulaResponsavel;

        let matchData = true;
        if (dataInicial || dataFinal) {
            const dataAbertura = p.data_abertura ? new Date(p.data_abertura) : null;
            if (dataAbertura) {
                if (dataInicial) {
                    const dtInicio = new Date(dataInicial);
                    matchData = matchData && dataAbertura >= dtInicio;
                }
                if (dataFinal) {
                    const dtFim = new Date(dataFinal);
                    dtFim.setHours(23, 59, 59, 999);
                    matchData = matchData && dataAbertura <= dtFim;
                }
            } else {
                matchData = false;
            }
        }

        return matchBusca && matchResponsavel && matchClassificacao && matchCelula && matchData;
    });

    console.log('✅ Protocolos após filtro:', protocolosFiltrados.length);
    renderizarKanban();
}

// ========================================
// LIMPAR FILTROS
// ========================================
function limparFiltros() {
    document.getElementById('busca').value = '';
    document.getElementById('filtroResponsavel').value = '';
    document.getElementById('filtroClassificacao').value = '';
    document.getElementById('filtroCelulaResponsavel').value = '';
    const dataInicialInput = document.getElementById('filtroDataInicial');
    const dataFinalInput = document.getElementById('filtroDataFinal');
    if (dataInicialInput) dataInicialInput.value = '';
    if (dataFinalInput) dataFinalInput.value = '';
    protocolosFiltrados = protocolos;
    renderizarKanban();
}

// ========================================
// SALVAR/CARREGAR FILTROS
// ========================================
function salvarFiltrosAtuais() {
    const nomeFiltro = prompt('Digite um nome para este filtro:');
    if (!nomeFiltro) {
        alert('❌ Nome do filtro não pode ser vazio');
        return;
    }

    const filtro = {
        nome: nomeFiltro,
        data: new Date().toLocaleString('pt-BR'),
        valores: {
            busca: document.getElementById('busca').value,
            responsavel: document.getElementById('filtroResponsavel').value,
            classificacao: document.getElementById('filtroClassificacao').value,
            celulaResponsavel: document.getElementById('filtroCelulaResponsavel').value,
            dataInicial: document.getElementById('filtroDataInicial') ? document.getElementById('filtroDataInicial').value : '',
            dataFinal: document.getElementById('filtroDataFinal') ? document.getElementById('filtroDataFinal').value : ''
        }
    };

    let filtrosSalvos = JSON.parse(localStorage.getItem('filtrosKanban') || '[]');
    filtrosSalvos.push(filtro);
    localStorage.setItem('filtrosKanban', JSON.stringify(filtrosSalvos));
    mostrarNotificacao(`✅ Filtro "${nomeFiltro}" salvo com sucesso!`);
}

function abrirModalFiltrosSalvos() {
    const filtrosSalvos = JSON.parse(localStorage.getItem('filtrosKanban') || '[]');
    const lista = document.getElementById('listaFiltrosSalvos');
    if (!lista) {
        alert('❌ Modal de filtros não encontrado no HTML');
        return;
    }

    if (filtrosSalvos.length === 0) {
        lista.innerHTML = '<p class="text-gray-500 text-center p-4">Nenhum filtro salvo ainda</p>';
    } else {
        lista.innerHTML = filtrosSalvos.map((filtro, index) => `
            <div class="flex justify-between items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                <div class="flex-1">
                    <p class="font-semibold text-gray-800">${filtro.nome}</p>
                    <p class="text-xs text-gray-500">Salvo em: ${filtro.data}</p>
                </div>
                <div class="flex space-x-2">
                    <button onclick="carregarFiltro(${index})" class="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 text-sm">
                        📂 Carregar
                    </button>
                    <button onclick="excluirFiltro(${index})" class="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700 text-sm">
                        🗑️
                    </button>
                </div>
            </div>
        `).join('');
    }

    document.getElementById('modalFiltrosSalvos').classList.remove('hidden');
}

function carregarFiltro(index) {
    const filtrosSalvos = JSON.parse(localStorage.getItem('filtrosKanban') || '[]');
    const filtro = filtrosSalvos[index];
    if (!filtro) {
        alert('❌ Filtro não encontrado');
        return;
    }

    document.getElementById('busca').value = filtro.valores.busca || '';
    document.getElementById('filtroResponsavel').value = filtro.valores.responsavel || '';
    document.getElementById('filtroClassificacao').value = filtro.valores.classificacao || '';
    document.getElementById('filtroCelulaResponsavel').value = filtro.valores.celulaResponsavel || '';
    if (document.getElementById('filtroDataInicial')) {
        document.getElementById('filtroDataInicial').value = filtro.valores.dataInicial || '';
    }
    if (document.getElementById('filtroDataFinal')) {
        document.getElementById('filtroDataFinal').value = filtro.valores.dataFinal || '';
    }

    fecharModalFiltrosSalvos();
    filtrarKanban();
    mostrarNotificacao(`✅ Filtro "${filtro.nome}" carregado!`);
}

function excluirFiltro(index) {
    if (!confirm('Deseja realmente excluir este filtro?')) return;
    let filtrosSalvos = JSON.parse(localStorage.getItem('filtrosKanban') || '[]');
    const nomeExcluido = filtrosSalvos[index].nome;
    filtrosSalvos.splice(index, 1);
    localStorage.setItem('filtrosKanban', JSON.stringify(filtrosSalvos));
    mostrarNotificacao(`✅ Filtro "${nomeExcluido}" excluído!`);
    abrirModalFiltrosSalvos();
}

function fecharModalFiltrosSalvos() {
    const modal = document.getElementById('modalFiltrosSalvos');
    if (modal) modal.classList.add('hidden');
}

// ========================================
// RENDERIZAR KANBAN
// ========================================
function renderizarKanban() {
    console.log('🎨 INICIANDO renderizarKanban()');
    console.log('📊 protocolosFiltrados.length:', protocolosFiltrados.length);

    const colunas = ['Aguardando Atendimento', 'Em Atendimento', 'Suspenso', 'Fechado', 'Cancelado'];

    colunas.forEach(status => {
        const colId = status.toLowerCase().replace(/ /g, '-');
        const coluna = document.getElementById(`col-${colId}`);
        const count = document.getElementById(`count-${colId}`);

        if (!coluna) {
            console.warn(`⚠️ Coluna não encontrada: col-${colId}`);
            return;
        }

        const protocolosColuna = protocolosFiltrados.filter(p => {
            const statusProtocolo = (p.status || '').toLowerCase().trim();
            const statusColuna = status.toLowerCase().trim();
            return statusProtocolo === statusColuna;
        });

        console.log(`📊 Protocolos com status "${status}":`, protocolosColuna.length);

        if (count) count.textContent = protocolosColuna.length;

        coluna.innerHTML = '';

        if (protocolosColuna.length === 0) {
            coluna.innerHTML = '<p class="text-gray-400 text-sm text-center p-4">Nenhum protocolo</p>';
            return;
        }

        protocolosColuna.forEach(protocolo => {
            const card = criarCard(protocolo);
            coluna.appendChild(card);
        });
    });

    console.log('✅ renderizarKanban() CONCLUÍDO');
}

// ========================================
// CRIAR CARD
// ========================================
function criarCard(protocolo) {
    const div = document.createElement('div');
    div.className = 'kanban-card bg-white p-4 rounded-lg shadow-sm border-l-4 cursor-pointer hover:shadow-md transition';
    div.dataset.protocolo = protocolo.protocolo;

    const corBorda = protocolo.classificacao === 'FP' ? 'border-red-500' : 'border-green-500';
    div.classList.add(corBorda);

    // Inatividade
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
            nomeEmpresa = partes[0].trim();
        } else {
            nomeEmpresa = protocolo.empresa;
        }
    } else if (protocolo.razaoSocial) {
        nomeEmpresa = protocolo.razaoSocial;
    } else if (protocolo.nomeFantasia) {
        nomeEmpresa = protocolo.nomeFantasia;
    }

    div.innerHTML = `
        <div class="flex justify-between items-start mb-2">
            <span class="text-xs font-bold text-gray-500">#${protocolo.protocolo}</span>
            <span class="px-2 py-1 rounded text-xs font-semibold ${getCorStatus(protocolo.status)}">
                ${protocolo.status}
            </span>
        </div>
        <h3 class="font-bold text-gray-800 mb-2 text-sm truncate" title="${nomeEmpresa}">
            ${nomeEmpresa}
        </h3>
        <div class="flex justify-between items-center text-xs text-gray-600 mb-1">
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
        ${renderizarBadgeAgendamento(protocolo)}
    `;

    div.onclick = () => abrirDetalhes(protocolo.protocolo);
    return div;
}

// ========================================
// DRAG AND DROP
// ========================================
function inicializarDragAndDrop() {
    const colunas = document.querySelectorAll('.kanban-cards');
    colunas.forEach(coluna => {
        new Sortable(coluna, {
            group: 'kanban',
            animation: 150,
            ghostClass: 'sortable-ghost',
            dragClass: 'sortable-drag',
            onEnd: function(evt) {
                const protocoloId = evt.item.dataset.protocolo;
                const novoStatus = evt.to.parentElement.dataset.status;
                console.log(`📦 Movendo protocolo ${protocoloId} para ${novoStatus}`);
                atualizarStatus(protocoloId, novoStatus);
            }
        });
    });
}

// ========================================
// ATUALIZAR STATUS
// ========================================
function atualizarStatus(protocoloId, novoStatus) {
    const protocolo = db.buscarProtocolo(protocoloId);
    if (!protocolo) {
        alert('❌ Protocolo não encontrado');
        return;
    }

    protocolo.status = novoStatus;
    const camposSLA = SLAEngine.calcularTodos(protocolo);
    Object.assign(protocolo, camposSLA);
    db.salvarProtocolo(protocolo);
    mostrarNotificacao(`✅ Protocolo #${protocoloId} movido para ${novoStatus}`);
    carregarProtocolos();
}
// ========================================
// ABRIR DETALHES (MODAL COMPLETO)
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

            <!-- Campos Financeiros -->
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
                        <option ${protocolo.dia_reembolso === '+1 dia' ? 'selected' : ''}>+1 dia</option>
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
                        <option ${protocolo.antecipacao === '0,60%' ? 'selected' : ''}>0,60%</option>
                    </select>
                </div>
            </div>

            <!-- ✅ SEÇÃO COMPLETA: NOVO AGENDAMENTO + HISTÓRICO -->
            <div class="mb-2 p-3 bg-purple-50 rounded border-2 border-purple-200">
                <div class="flex justify-between items-center mb-2">
                    <h3 class="font-bold text-gray-800 text-sm">📅 Agendamentos</h3>
                    <div class="flex gap-2">
                        <button type="button" 
                                onclick="toggleFormularioAgendamento()"
                                id="btnToggleAgendamento"
                                class="bg-indigo-600 text-white px-3 py-1 rounded hover:bg-indigo-700 text-xs font-semibold">
                            ➕ Novo Agendamento
                        </button>
                        <button type="button" 
                                onclick="toggleHistoricoAgendamentos('${protocolo.protocolo}')"
                                id="btnToggleHistorico"
                                class="bg-purple-600 text-white px-3 py-1 rounded hover:bg-purple-700 text-xs font-semibold">
                            📋 Histórico Completo
                        </button>
                    </div>
                </div>

                <!-- Formulário de Novo Agendamento (oculto por padrão) -->
                <div id="formularioAgendamento" class="hidden mt-3 p-3 bg-white rounded border border-indigo-200">
                <h4 class="font-semibold text-gray-700 text-xs mb-2">📝 Criar Novo Agendamento</h4>
                <div class="grid grid-cols-2 gap-2 mb-2">
                    <div>
                        <label class="block text-xs font-semibold mb-1">Tipo:</label>
                        <select id="agd_tipo" class="border p-1 rounded w-full text-xs">
                            <option value="ligacao">📞 Ligação</option>
                            <option value="email">📧 E-mail</option>
                            <option value="whatsapp">💬 WhatsApp</option>
                            <option value="reuniao">👥 Reunião</option>
                            <option value="visita">🚗 Visita</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold mb-1">Prioridade:</label>
                        <select id="agd_prioridade" class="border p-1 rounded w-full text-xs">
                            <option value="baixa">Baixa</option>
                            <option value="media" selected>Média</option>
                            <option value="alta">Alta</option>
                        </select>
                    </div>
                </div>
                <div class="mb-2">
                    <label class="block text-xs font-semibold mb-1">Título: *</label>
                    <input type="text" id="agd_titulo" class="border p-1 rounded w-full text-xs" placeholder="Ex: Retorno sobre proposta" required>
                </div>
                <div class="mb-2">
                    <label class="block text-xs font-semibold mb-1">Descrição:</label>
                    <textarea id="agd_descricao" class="border p-1 rounded w-full text-xs" rows="2" placeholder="Detalhes do agendamento..."></textarea>
                </div>
                <div class="grid grid-cols-3 gap-2 mb-2">
                    <div>
                        <label class="block text-xs font-semibold mb-1">Data: *</label>
                        <input type="date" id="agd_data" class="border p-1 rounded w-full text-xs" required>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold mb-1">Hora Início: *</label>
                        <input type="time" id="agd_hora_inicio" class="border p-1 rounded w-full text-xs" value="09:00" required>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold mb-1">Hora Fim: *</label>
                        <input type="time" id="agd_hora_fim" class="border p-1 rounded w-full text-xs" value="10:00" required>
                    </div>
                </div>
                <div class="flex gap-2">
                    <button type="button" 
                            onclick="salvarAgendamentoKanban('${protocolo.protocolo}')"
                            class="flex-1 bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700 text-xs font-semibold">
                        💾 Salvar Agendamento
                    </button>
                    <button type="button"
                            onclick="cancelarAgendamentoKanban()"
                            class="bg-gray-300 text-gray-700 px-3 py-1 rounded hover:bg-gray-400 text-xs">
                        Cancelar
                    </button>
                </div>
            </div>

            <!-- Histórico de Agendamentos (oculto por padrão) -->
            <div id="historicoAgendamentosLista" class="hidden mt-3">
                <!-- Será preenchido dinamicamente -->
            </div>

            <!-- Lista de Agendamentos Recentes (sempre visível) -->
            <div id="listaAgendamentosProtocolo" class="mt-3">
                <!-- Será preenchido dinamicamente -->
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
    carregarAgendamentosProtocolo(protocolo.protocolo);
}

// ========================================
// ✅ SISTEMA COMPLETO DE AGENDAMENTOS
// ========================================

function toggleFormularioAgendamento() {
    const form = document.getElementById('formularioAgendamento');
    const btn = document.getElementById('btnToggleAgendamento');
    const historico = document.getElementById('historicoAgendamentosLista');
    
    if (!form || !btn) return;
    
    if (historico && !historico.classList.contains('hidden')) {
        toggleHistoricoAgendamentos(protocoloAtualEmEdicao?.protocolo);
    }
    
    if (form.classList.contains('hidden')) {
        form.classList.remove('hidden');
        btn.textContent = '❌ Cancelar';
        btn.classList.remove('bg-indigo-600', 'hover:bg-indigo-700');
        btn.classList.add('bg-gray-500', 'hover:bg-gray-600');
    } else {
        form.classList.add('hidden');
        btn.textContent = '➕ Novo Agendamento';
        btn.classList.remove('bg-gray-500', 'hover:bg-gray-600');
        btn.classList.add('bg-indigo-600', 'hover:bg-indigo-700');
        limparFormularioAgendamento();
    }
}

function salvarAgendamentoKanban(protocoloId) {
    const tipo = document.getElementById('agd_tipo').value;
    const titulo = document.getElementById('agd_titulo').value.trim();
    const data = document.getElementById('agd_data').value;
    const horaInicio = document.getElementById('agd_hora_inicio').value;
    const horaFim = document.getElementById('agd_hora_fim').value;
    
    if (!titulo || !data || !horaInicio || !horaFim) {
        alert('❌ Preencha todos os campos obrigatórios');
        return;
    }
    
    const agendamento = {
        protocolo: protocoloId,
        tipo: tipo,
        titulo: titulo,
        descricao: document.getElementById('agd_descricao').value,
        data_agendada: data,
        hora_inicio: horaInicio,
        hora_fim: horaFim,
        prioridade: document.getElementById('agd_prioridade').value,
        lembrete_minutos: 30
    };
    
    agendamentoEngine.salvar(agendamento);
    mostrarNotificacao('✅ Agendamento criado com sucesso!');
    limparFormularioAgendamento();
    toggleFormularioAgendamento();
    carregarAgendamentosProtocolo(protocoloId);
    carregarProtocolos();
}

function cancelarAgendamentoKanban() {
    limparFormularioAgendamento();
    toggleFormularioAgendamento();
}

function limparFormularioAgendamento() {
    document.getElementById('agd_titulo').value = '';
    document.getElementById('agd_descricao').value = '';
    document.getElementById('agd_tipo').value = 'ligacao';
    document.getElementById('agd_prioridade').value = 'media';
    document.getElementById('agd_data').value = new Date().toISOString().split('T')[0];
    document.getElementById('agd_hora_inicio').value = '09:00';
    document.getElementById('agd_hora_fim').value = '10:00';
}

function carregarAgendamentosProtocolo(protocoloId) {
    const agendamentos = agendamentoEngine.listar({ protocolo: protocoloId });
    const container = document.getElementById('listaAgendamentosProtocolo');
    if (!container) return;
    
    if (agendamentos.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-xs italic mt-2">Nenhum agendamento registrado</p>';
        return;
    }
    
    agendamentos.sort((a, b) => new Date(b.data_agendada) - new Date(a.data_agendada));
    const agendamentosRecentes = agendamentos.slice(0, 3);
    
    const html = `
        <div class="mt-3">
            <h4 class="font-semibold text-gray-700 text-xs mb-2">📋 Últimos Agendamentos:</h4>
            ${agendamentosRecentes.map(a => {
                const cores = {
                    'ligacao': 'border-blue-500 bg-blue-50',
                    'email': 'border-green-500 bg-green-50',
                    'whatsapp': 'border-green-600 bg-green-50',
                    'reuniao': 'border-purple-500 bg-purple-50',
                    'visita': 'border-orange-500 bg-orange-50'
                };
                const statusCores = {
                    'agendado': 'bg-blue-100 text-blue-700',
                    'realizado': 'bg-green-100 text-green-700',
                    'cancelado': 'bg-red-100 text-red-700'
                };
                const icones = {
                    'ligacao': '📞',
                    'email': '📧',
                    'whatsapp': '💬',
                    'reuniao': '👥',
                    'visita': '🚗'
                };
                
                return `
                    <div class="border-l-4 ${cores[a.tipo]} p-2 mb-2 rounded text-xs">
                        <div class="flex justify-between items-start">
                            <div class="flex-1">
                                <p class="font-semibold text-gray-800">${icones[a.tipo]} ${a.titulo}</p>
                                <p class="text-gray-600 text-xs">${formatarData(a.data_agendada)} às ${a.hora_inicio}</p>
                                ${a.descricao ? `<p class="text-gray-500 text-xs mt-1">${a.descricao}</p>` : ''}
                            </div>
                            <span class="px-2 py-1 rounded text-xs font-semibold ${statusCores[a.status]}">${a.status}</span>
                        </div>
                    </div>
                `;
            }).join('')}
            ${agendamentos.length > 3 ? `<p class="text-xs text-gray-500 text-center mt-2">+ ${agendamentos.length - 3} agendamentos. Clique em "Histórico Completo".</p>` : ''}
        </div>
    `;
    
    container.innerHTML = html;
}

function toggleHistoricoAgendamentos(protocoloId) {
    const container = document.getElementById('historicoAgendamentosLista');
    const btn = document.getElementById('btnToggleHistorico');
    const form = document.getElementById('formularioAgendamento');
    
    if (!container || !btn) return;
    
    if (form && !form.classList.contains('hidden')) {
        toggleFormularioAgendamento();
    }
    
    if (container.classList.contains('hidden')) {
        container.classList.remove('hidden');
        btn.textContent = '❌ Fechar Histórico';
        btn.classList.remove('bg-purple-600', 'hover:bg-purple-700');
        btn.classList.add('bg-gray-500', 'hover:bg-gray-600');
        carregarHistoricoAgendamentos(protocoloId);
    } else {
        container.classList.add('hidden');
        btn.textContent = '📋 Histórico Completo';
        btn.classList.remove('bg-gray-500', 'hover:bg-gray-600');
        btn.classList.add('bg-purple-600', 'hover:bg-purple-700');
    }
}

function carregarHistoricoAgendamentos(protocoloId) {
    if (typeof agendamentoEngine === 'undefined') return;

    const todosAgendamentos = agendamentoEngine.listar({});
    const agendamentosProtocolo = todosAgendamentos.filter(a => String(a.protocolo) === String(protocoloId));

    const container = document.getElementById('historicoAgendamentosLista');
    if (!container) return;

    if (agendamentosProtocolo.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-xs italic text-center p-4">Nenhum agendamento registrado</p>';
        return;
    }

    const agendados = agendamentosProtocolo.filter(a => a.status === 'agendado');
    const realizados = agendamentosProtocolo.filter(a => a.status === 'realizado');
    const cancelados = agendamentosProtocolo.filter(a => a.status === 'cancelado');

    let html = `
        <div class="grid grid-cols-3 gap-2 mb-3 p-2 bg-white rounded border border-gray-200">
            <div class="text-center">
                <p class="text-xl font-bold text-gray-800">${agendamentosProtocolo.length}</p>
                <p class="text-xs text-gray-500">Total</p>
            </div>
            <div class="text-center">
                <p class="text-xl font-bold text-green-600">${realizados.length}</p>
                <p class="text-xs text-gray-500">Realizados</p>
            </div>
            <div class="text-center">
                <p class="text-xl font-bold text-blue-600">${agendados.length}</p>
                <p class="text-xs text-gray-500">Pendentes</p>
            </div>
        </div>
    `;

    if (agendados.length > 0) html += renderizarGrupoAgendamentos('🔵 Pendentes', agendados, 'blue');
    if (realizados.length > 0) html += renderizarGrupoAgendamentos('✅ Realizados', realizados, 'green');
    if (cancelados.length > 0) html += renderizarGrupoAgendamentos('❌ Cancelados', cancelados, 'red');

    container.innerHTML = html;
}

function renderizarGrupoAgendamentos(titulo, agendamentos, cor) {
    const cores = {
        'blue': { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700' },
        'green': { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700' },
        'red': { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700' }
    };

    const corConfig = cores[cor];
    agendamentos.sort((a, b) => new Date(b.data_agendada) - new Date(a.data_agendada));

    let html = `<div class="mb-3 p-2 ${corConfig.bg} rounded border ${corConfig.border}">
        <h4 class="font-bold ${corConfig.text} mb-2 text-xs">${titulo} (${agendamentos.length})</h4>
        <div class="space-y-2">`;

    agendamentos.forEach(agd => {
        const icones = { 'ligacao': '📞', 'email': '📧', 'whatsapp': '💬', 'reuniao': '👥', 'visita': '🚗' };
        const icone = icones[agd.tipo] || '📅';

        html += `<div class="bg-white p-2 rounded border border-gray-200 text-xs">
            <p class="font-semibold text-gray-800">${icone} ${agd.titulo}</p>
            <p class="text-gray-600 text-xs">📅 ${formatarData(agd.data_agendada)} às ${agd.hora_inicio}</p>
            ${agd.descricao ? `<p class="text-gray-500 text-xs">${agd.descricao}</p>` : ''}
        </div>`;
    });

    html += `</div></div>`;
    return html;
}

// ========================================
// SALVAR EDIÇÃO
// ========================================
function salvarEdicaoKanban(event) {
    event.preventDefault();
    const protocoloId = document.getElementById('edit_protocolo_kanban').value;
    const protocolo = db.buscarProtocolo(protocoloId);

    if (!protocolo) {
        alert('❌ Protocolo não encontrado');
        return;
    }

    protocolo.status = document.getElementById('edit_status_kanban').value;
    protocolo.usuario = document.getElementById('edit_usuario_kanban').value;
    protocolo.descricao = document.getElementById('edit_descricao_kanban').value;
    protocolo.prazo_fechamento = document.getElementById('edit_prazo_fechamento').value || '';
    protocolo.dia_reembolso = document.getElementById('edit_dia_reembolso').value || '';
    protocolo.mdr = document.getElementById('edit_mdr').value || '';
    protocolo.antecipacao = document.getElementById('edit_antecipacao').value || '';

    const camposSLA = SLAEngine.calcularTodos(protocolo);
    Object.assign(protocolo, camposSLA);

    db.salvarProtocolo(protocolo);
    fecharModal();
    carregarProtocolos();
    mostrarNotificacao('✅ Protocolo atualizado com sucesso!');
}

function fecharModal() {
    document.getElementById('modalDetalhes').classList.add('hidden');
    protocoloAtualEmEdicao = null;
}

// ========================================
// FUNÇÕES AUXILIARES
// ========================================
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

function formatarDataHora(dataISO) {
    if (!dataISO) return 'N/A';
    const data = new Date(dataISO);
    const dia = String(data.getDate()).padStart(2, '0');
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const ano = data.getFullYear();
    const hora = String(data.getHours()).padStart(2, '0');
    const minuto = String(data.getMinutes()).padStart(2, '0');
    return `${dia}/${mes}/${ano} ${hora}:${minuto}`;
}

// ========================================
// SISTEMA DE OBSERVAÇÕES
// ========================================
function adicionarComentarioKanban(protocoloId) {
    const textoComentario = document.getElementById('novoComentarioKanban').value.trim();

    if (!textoComentario) {
        alert('❌ Digite uma observação antes de adicionar');
        return;
    }

    const comentario = {
        id: Date.now(),
        protocolo: protocoloId,
        texto: textoComentario,
        usuario: localStorage.getItem('usuarioAtual') || 'Usuário',
        data: new Date().toISOString()
    };

    let comentarios = JSON.parse(localStorage.getItem('comentarios') || '[]');
    comentarios.push(comentario);
    localStorage.setItem('comentarios', JSON.stringify(comentarios));

    document.getElementById('novoComentarioKanban').value = '';
    carregarComentariosKanban(protocoloId);
    mostrarNotificacao('✅ Observação adicionada com sucesso!');
}

function carregarComentariosKanban(protocoloId) {
    const comentarios = JSON.parse(localStorage.getItem('comentarios') || '[]');
    const comentariosProtocolo = comentarios.filter(c => c.protocolo === protocoloId);

    const listaComentarios = document.getElementById('listaComentariosKanban');

    if (!listaComentarios) return;

    if (comentariosProtocolo.length === 0) {
        listaComentarios.innerHTML = '<p class="text-gray-500 text-sm italic p-4">Nenhuma observação ainda</p>';
        return;
    }

    comentariosProtocolo.sort((a, b) => new Date(b.data) - new Date(a.data));

    listaComentarios.innerHTML = comentariosProtocolo.map(c => `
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
    const dia = String(data.getDate()).padStart(2, '0');
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const ano = data.getFullYear();
    const hora = String(data.getHours()).padStart(2, '0');
    const minuto = String(data.getMinutes()).padStart(2, '0');
    return `${dia}/${mes}/${ano} às ${hora}:${minuto}`;
}

// ========================================
// INTEGRAÇÃO COM AGENDAMENTOS
// ========================================
function obterAgendamentosProtocolo(protocoloId) {
    if (typeof agendamentoEngine === 'undefined') {
        return [];
    }

    const protocoloStr = String(protocoloId);
    const todosAgendamentos = agendamentoEngine.listar({ status: 'agendado' });
    return todosAgendamentos.filter(a => String(a.protocolo) === protocoloStr);
}

function renderizarBadgeAgendamento(protocolo) {
    const agendamentos = obterAgendamentosProtocolo(protocolo.protocolo);

    if (agendamentos.length === 0) {
        return '';
    }

    agendamentos.sort((a, b) => {
        const dataA = new Date(`${a.data_agendada}T${a.hora_inicio}`);
        const dataB = new Date(`${b.data_agendada}T${b.hora_inicio}`);
        return dataA - dataB;
    });

    const proximoAgendamento = agendamentos[0];
    const hoje = new Date();
    const amanha = new Date(hoje);
    amanha.setDate(amanha.getDate() + 1);

    let classeUrgencia = 'bg-blue-100 text-blue-700';
    let textoData = '';

    const dataAgendamentoStr = proximoAgendamento.data_agendada;
    const hojeStr = hoje.toISOString().split('T')[0];
    const amanhaStr = amanha.toISOString().split('T')[0];

    if (dataAgendamentoStr === hojeStr) {
        classeUrgencia = 'bg-red-100 text-red-700 animate-pulse';
        textoData = 'Hoje';
    } else if (dataAgendamentoStr === amanhaStr) {
        classeUrgencia = 'bg-yellow-100 text-yellow-700';
        textoData = 'Amanhã';
    } else {
        textoData = formatarData(proximoAgendamento.data_agendada);
    }

    const icones = {
        'ligacao': '📞',
        'email': '📧',
        'whatsapp': '💬',
        'reuniao': '👥',
        'visita': '🚗'
    };

    const icone = icones[proximoAgendamento.tipo] || '📅';

    let html = `
        <div class="mt-2 pt-2 border-t border-gray-200">
            <div class="flex items-center justify-between text-xs ${classeUrgencia} px-2 py-1 rounded cursor-pointer hover:opacity-80 transition"
                 onclick="abrirAgendamentoDoKanban('${protocolo.protocolo}'); event.stopPropagation();">
                <span class="font-semibold">
                    ${icone} ${textoData} ${proximoAgendamento.hora_inicio}
                </span>
    `;

    if (agendamentos.length > 1) {
        html += `
                <span class="bg-white px-1.5 py-0.5 rounded-full text-xs font-bold">
                    +${agendamentos.length - 1}
                </span>
        `;
    }

    html += `
            </div>
        </div>
    `;

    return html;
}

function abrirAgendamentoDoKanban(protocoloId) {
    window.location.href = `agenda.html?protocolo=${protocoloId}`;
}

// ========================================
// INICIALIZAÇÃO
// ========================================
window.onload = inicializarKanban;