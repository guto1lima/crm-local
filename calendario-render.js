// js/calendario-render.js
// Motor de Renderização do Calendário Visual - VERSÃO EXPANDIDA COM FILTROS E ALERTAS

class CalendarioRender {
    constructor() {
        this.mesAtual = new Date().getMonth();
        this.anoAtual = new Date().getFullYear();
        this.visualizacao = 'mes';
        this.diaAtual = new Date().getDate();
        this.dataAtualVisualizacao = new Date();
        
        // Sistema de filtros
        this.filtros = {
            busca: '',
            responsavel: '',
            status: '',
            tipo: '',
            data: ''
        };
    }

    // ========================================
    // ✅ INICIALIZAR CALENDÁRIO
    // ========================================
    inicializar() {
        console.log('🚀 Inicializando Calendário...');
        
        // Configurar eventos dos filtros
        this.configurarEventosFiltros();
        
        // Renderizar calendário inicial
        this.renderizarVisualizacaoAtual();
        
        // Carregar responsáveis nos filtros
        this.carregarFiltrosResponsaveis();
    }

    // ========================================
    // ✅ CONFIGURAR EVENTOS DOS FILTROS
    // ========================================
    configurarEventosFiltros() {
        const filtros = [
            'filtro_busca_agenda',
            'filtro_responsavel_agenda',
            'filtro_status_agenda',
            'filtro_tipo_agenda',
            'filtro_data_agenda'
        ];

        filtros.forEach(id => {
            const elemento = document.getElementById(id);
            if (elemento) {
                elemento.addEventListener('change', () => this.aplicarFiltrosUI());
                elemento.addEventListener('keyup', () => this.aplicarFiltrosUI());
            }
        });
    }

    // ========================================
    // ✅ APLICAR FILTROS DA UI
    // ========================================
    aplicarFiltrosUI() {
        this.filtros.busca = document.getElementById('filtro_busca_agenda')?.value || '';
        this.filtros.responsavel = document.getElementById('filtro_responsavel_agenda')?.value || '';
        this.filtros.status = document.getElementById('filtro_status_agenda')?.value || '';
        this.filtros.tipo = document.getElementById('filtro_tipo_agenda')?.value || '';
        this.filtros.data = document.getElementById('filtro_data_agenda')?.value || '';

        this.renderizarVisualizacaoAtual();
    }

    // ========================================
    // ✅ CARREGAR RESPONSÁVEIS NO FILTRO
    // ========================================
    carregarFiltrosResponsaveis() {
        const select = document.getElementById('filtro_responsavel_agenda');
        if (!select) return;

        const protocolos = db.listarProtocolos();
        const responsaveis = [...new Set(protocolos.map(p => p.usuario).filter(Boolean))].sort();

        select.innerHTML = '<option value="">Todos</option>';
        responsaveis.forEach(r => {
            select.innerHTML += `<option value="${r}">${r}</option>`;
        });
    }

    // ========================================
    // ✅ RENDERIZAR VISUALIZAÇÃO ATUAL
    // ========================================
    renderizarVisualizacaoAtual() {
        const container = document.getElementById('calendarioContainer');
        if (!container) return;

        if (this.visualizacao === 'mes') {
            this.renderizarMes(container, this.anoAtual, this.mesAtual);
        } else if (this.visualizacao === 'semana') {
            this.renderizarSemana(container, this.dataAtualVisualizacao);
        } else if (this.visualizacao === 'dia') {
            this.renderizarDia(container, this.dataAtualVisualizacao.toISOString().split('T')[0]);
        }
    }

    // ========================================
    // ✅ ALTERNAR VISUALIZAÇÃO
    // ========================================
    alternarVisualizacao(tipo) {
        this.visualizacao = tipo;
        this.renderizarVisualizacaoAtual();
    }

    // ========================================
    // ✅ LIMPAR FILTROS
    // ========================================
    limparFiltros() {
        document.getElementById('filtro_busca_agenda').value = '';
        document.getElementById('filtro_responsavel_agenda').value = '';
        document.getElementById('filtro_status_agenda').value = '';
        document.getElementById('filtro_tipo_agenda').value = '';
        document.getElementById('filtro_data_agenda').value = '';

        this.filtros = {
            busca: '',
            responsavel: '',
            status: '',
            tipo: '',
            data: ''
        };

        this.renderizarVisualizacaoAtual();
    }

    // ========================================
    // ✅ FILTRAR POR ALERTA (ATRASADO/HOJE/FUTURO)
    // ========================================
    filtrarPorAlerta(tipo) {
        const hoje = new Date().toISOString().split('T')[0];
        
        if (tipo === 'atrasado') {
            this.filtros.data = '';
            this.filtros.status = 'agendado';
            // Filtro customizado será aplicado no aplicarFiltros()
        } else if (tipo === 'hoje') {
            this.filtros.data = hoje;
            this.filtros.status = 'agendado';
        } else if (tipo === 'futuro') {
            this.filtros.data = '';
            this.filtros.status = 'agendado';
        }

        this.renderizarVisualizacaoAtual();
    }

    // ========================================
    // APLICAR FILTROS UNIFICADOS
    // ========================================
    aplicarFiltros(agendamentos) {
        return agendamentos.filter(a => {
            // Filtro por busca (protocolo/empresa)
            if (this.filtros.busca) {
                const protocolo = db.buscarProtocolo(a.protocolo);
                const buscaLower = this.filtros.busca.toLowerCase();
                
                const matchProtocolo = String(a.protocolo).toLowerCase().includes(buscaLower);
                const matchEmpresa = protocolo?.empresa?.toLowerCase().includes(buscaLower) || false;
                
                if (!matchProtocolo && !matchEmpresa) return false;
            }

            // Filtro por responsável
            if (this.filtros.responsavel && a.responsavel !== this.filtros.responsavel) {
                return false;
            }

            // Filtro por status
            if (this.filtros.status && a.status !== this.filtros.status) {
                return false;
            }

            // Filtro por tipo
            if (this.filtros.tipo && a.tipo !== this.filtros.tipo) {
                return false;
            }

            // Filtro por data
            if (this.filtros.data && a.data_agendada !== this.filtros.data) {
                return false;
            }

            return true;
        });
    }

    // ========================================
    // OBTER CLASSE DE ALERTA
    // ========================================
    obterClasseAlerta(agendamento) {
        const hoje = new Date().toISOString().split('T')[0];
        const dataAgendamento = agendamento.data_agendada;

        if (agendamento.status === 'agendado') {
            if (dataAgendamento < hoje) {
                return 'alerta-atrasado';
            } else if (dataAgendamento === hoje) {
                return 'alerta-hoje';
            } else {
                return 'alerta-futuro';
            }
        }
        return '';
    }

    // ========================================
    // OBTER CLASSE DE STATUS
    // ========================================
    obterClasseStatus(status) {
        const classes = {
            'agendado': 'bg-blue-100 text-blue-700',
            'realizado': 'bg-green-100 text-green-700',
            'reagendado': 'bg-yellow-100 text-yellow-700',
            'cancelado': 'bg-red-100 text-red-700'
        };
        return classes[status] || 'bg-gray-100 text-gray-700';
    }

    // ========================================
    // OBTER TEXTO DO STATUS
    // ========================================
    obterTextoStatus(status) {
        const textos = {
            'agendado': '🔵 Agendado',
            'realizado': '✅ Realizado',
            'reagendado': '🔄 Reagendado',
            'cancelado': '❌ Cancelado'
        };
        return textos[status] || status;
    }
    // ========================================
    // RENDERIZAR CALENDÁRIO MENSAL
    // ========================================
    renderizarMes(container, ano, mes) {
        this.mesAtual = mes;
        this.anoAtual = ano;
        this.visualizacao = 'mes';

        const primeiroDia = new Date(ano, mes, 1).getDay();
        const ultimoDia = new Date(ano, mes + 1, 0).getDate();
        const ultimoDiaMesAnterior = new Date(ano, mes, 0).getDate();

        const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
            'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

        let html = `
            <div class="calendario-header">
                <button onclick="calendario.mesAnterior()" class="btn-nav">◀ Anterior</button>
                <h2 class="mes-ano">${meses[mes]} ${ano}</h2>
                <button onclick="calendario.proximoMes()" class="btn-nav">Próximo ▶</button>
            </div>
            <div class="calendario-grid">
                <div class="dia-semana">Dom</div>
                <div class="dia-semana">Seg</div>
                <div class="dia-semana">Ter</div>
                <div class="dia-semana">Qua</div>
                <div class="dia-semana">Qui</div>
                <div class="dia-semana">Sex</div>
                <div class="dia-semana">Sáb</div>
        `;

        // Dias do mês anterior
        for (let i = primeiroDia - 1; i >= 0; i--) {
            const dia = ultimoDiaMesAnterior - i;
            html += `<div class="dia-celula outro-mes">${dia}</div>`;
        }

// Dias do mês atual
for (let dia = 1; dia <= ultimoDia; dia++) {
    const dataCompleta = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    
    const agendamentosDia = agendamentoEngine.listarPorDia(dataCompleta);
    const agendamentosFiltrados = this.aplicarFiltros(agendamentosDia);

            const ehHoje = (dia === this.diaAtual && mes === new Date().getMonth() && ano === new Date().getFullYear());
            const classeHoje = ehHoje ? 'hoje' : '';

            html += `
                <div class="dia-celula ${classeHoje}" onclick="calendario.abrirDia('${dataCompleta}')">
                    <div class="numero-dia">${dia}</div>
                    ${this.renderizarBadgesAgendamentos(agendamentosFiltrados)}
                </div>
            `;
        }

        // Completar semana final
        const totalCelulas = primeiroDia + ultimoDia;
        const celulasRestantes = 7 - (totalCelulas % 7);
        if (celulasRestantes < 7) {
            for (let i = 1; i <= celulasRestantes; i++) {
                html += `<div class="dia-celula outro-mes">${i}</div>`;
            }
        }

        html += `</div>`;
        container.innerHTML = html;
    }

    // ========================================
    // BADGES DE AGENDAMENTOS NO DIA
    // ========================================
    renderizarBadgesAgendamentos(agendamentos) {
        if (agendamentos.length === 0) return '';

        const cores = {
            'ligacao': 'bg-blue-500',
            'email': 'bg-green-500',
            'whatsapp': 'bg-green-600',
            'reuniao': 'bg-purple-500',
            'visita': 'bg-orange-500'
        };

        let html = '<div class="badges-container">';
        const mostrar = agendamentos.slice(0, 3);

        mostrar.forEach(agd => {
            const cor = cores[agd.tipo] || 'bg-gray-500';
            const classeAlerta = this.obterClasseAlerta(agd);
            
            html += `
                <div class="badge-agendamento ${cor} ${classeAlerta}" title="${agd.titulo}">
                    ${this.getIconeTipo(agd.tipo)} ${agd.hora_inicio}
                </div>
            `;
        });

        if (agendamentos.length > 3) {
            html += `<div class="badge-mais">+${agendamentos.length - 3}</div>`;
        }

        html += '</div>';
        return html;
    }

    // ========================================
    // RENDERIZAR VISÃO SEMANAL
    // ========================================
    renderizarSemana(container, dataInicio) {
        this.visualizacao = 'semana';
        this.dataAtualVisualizacao = new Date(dataInicio);

        const inicio = new Date(dataInicio);
        const dias = [];

        for (let i = 0; i < 7; i++) {
            const dia = new Date(inicio);
            dia.setDate(inicio.getDate() + i);
            dias.push(dia);
        }

        let html = `
            <div class="calendario-header">
                <button onclick="calendario.semanaAnterior()" class="btn-nav">◀ Anterior</button>
                <h2 class="mes-ano">Semana de ${this.formatarData(dias[0])}</h2>
                <button onclick="calendario.proximaSemana()" class="btn-nav">Próximo ▶</button>
            </div>
            <div class="semana-grid">
        `;

        dias.forEach(dia => {
            const dataISO = dia.toISOString().split('T')[0];
            
            const agendamentosDia = agendamentoEngine.listarPorDia(dataISO);
            const agendamentosFiltrados = this.aplicarFiltros(agendamentosDia);
            
            const diaSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][dia.getDay()];

            html += `
                <div class="dia-semana-coluna">
                    <div class="dia-semana-header">
                        <div>${diaSemana}</div>
                        <div class="numero-dia-grande">${dia.getDate()}</div>
                    </div>
                    <div class="agendamentos-lista">
                        ${this.renderizarAgendamentosDia(agendamentosFiltrados)}
                    </div>
                </div>
            `;
        });

        html += '</div>';
        container.innerHTML = html;
    }

    // ========================================
    // RENDERIZAR VISÃO DIÁRIA
    // ========================================
    renderizarDia(container, data) {
        this.visualizacao = 'dia';
        this.dataAtualVisualizacao = new Date(data);
        
        const dataObj = new Date(data);
        const agendamentosDia = agendamentoEngine.listarPorDia(data);
        const agendamentosFiltrados = this.aplicarFiltros(agendamentosDia);
        
        let html = `
        <div class="calendario-header">
            <button onclick="calendario.diaAnterior()" class="btn-nav">◀ Anterior</button>
            <h2 class="mes-ano">${this.formatarDataCompleta(dataObj)}</h2>
            <button onclick="calendario.proximoDia()" class="btn-nav">Próximo ▶</button>
        </div>
        
        <div class="dia-timeline">
        `;
        
        for (let hora = 8; hora <= 20; hora++) {
            const horaStr = String(hora).padStart(2, '0');
            const agendamentosHora = agendamentosFiltrados.filter(a => 
                a.hora_inicio.startsWith(horaStr)
            );
            
            const temAgendamento = agendamentosHora.length > 0;
            const classeHora = temAgendamento ? 'bg-blue-50' : 'bg-white';
            
            html += `
            <div class="hora-linha ${classeHora}">
                <div class="hora-label">
                    <div class="font-bold text-lg">${horaStr}:00</div>
                    ${temAgendamento ? `<div class="text-xs text-gray-500">${agendamentosHora.length} agend.</div>` : ''}
                </div>
                <div class="hora-conteudo">
                    ${temAgendamento 
                        ? agendamentosHora.map(a => this.renderizarAgendamentoCardCompacto(a)).join('') 
                        : '<div class="text-gray-400 text-sm italic p-2">Horário livre</div>'
                    }
                </div>
            </div>
            `;
        }
        
        html += '</div>';
        container.innerHTML = html;
    }

    // ========================================
    // CARD COMPACTO PARA VISÃO DIÁRIA
    // ========================================
    renderizarAgendamentoCardCompacto(agendamento) {
        const protocolo = db.buscarProtocolo(agendamento.protocolo);
        const nomeEmpresa = protocolo?.empresa || 'Empresa não informada';
        
        const classeAlerta = this.obterClasseAlerta(agendamento);
        const classeStatus = this.obterClasseStatus(agendamento.status);
        
        const icones = {
            'ligacao': '📞',
            'email': '📧',
            'whatsapp': '💬',
            'reuniao': '👥',
            'visita': '🚗'
        };
        
        return `
        <div class="agendamento-card ${classeAlerta} cursor-pointer hover:shadow-lg transition-all"
             onclick="calendario.abrirDetalhesAgendamento('${agendamento.id}')">
            
            <div class="flex items-center justify-between mb-2">
                <div class="flex items-center gap-2">
                    <span class="text-2xl">${icones[agendamento.tipo]}</span>
                    <div>
                        <div class="font-bold text-gray-800">${agendamento.titulo}</div>
                        <div class="text-xs text-gray-500">
                            ${agendamento.hora_inicio} - ${agendamento.hora_fim}
                        </div>
                    </div>
                </div>
                <span class="px-2 py-1 rounded-full text-xs font-bold ${classeStatus}">
                    ${this.obterTextoStatus(agendamento.status)}
                </span>
            </div>
            
            <div class="text-sm text-gray-600">
                <div>📋 #${agendamento.protocolo}</div>
                <div class="truncate">🏢 ${nomeEmpresa}</div>
            </div>
        </div>
        `;
    }

    // ========================================
    // CARD MELHORADO COM ALERTAS E STATUS
    // ========================================
    renderizarAgendamentoCardMelhorado(agendamento) {
        const protocolo = db.buscarProtocolo(agendamento.protocolo);
        const nomeEmpresa = protocolo?.empresa || protocolo?.razaoSocial || 'Empresa não informada';
        
        const classeAlerta = this.obterClasseAlerta(agendamento);
        const classeStatus = this.obterClasseStatus(agendamento.status);
        const textoStatus = this.obterTextoStatus(agendamento.status);
        
        const prioridades = {
            'baixa': '🟢',
            'media': '🟡',
            'alta': '🔴',
            'urgente': '🔴🔴'
        };

        return `
            <div class="agendamento-card ${classeAlerta}" onclick="calendario.abrirDetalhesAgendamento('${agendamento.id}')">
                <div class="flex justify-between items-start mb-2">
                    <div class="flex-1">
                        <div class="flex items-center gap-2 mb-1">
                            <span class="text-lg">${this.getIconeTipo(agendamento.tipo)}</span>
                            <h4 class="font-bold text-gray-800">${agendamento.titulo}</h4>
                        </div>
                        <p class="text-sm text-gray-600">
                            📋 Protocolo: <strong>#${agendamento.protocolo}</strong>
                        </p>
                        <p class="text-sm text-gray-600 truncate" title="${nomeEmpresa}">
                            🏢 ${nomeEmpresa}
                        </p>
                        <p class="text-sm text-gray-600">
                            ⏰ ${agendamento.hora_inicio} - ${agendamento.hora_fim}
                        </p>
                        ${agendamento.responsavel ? `<p class="text-sm text-gray-600">👤 ${agendamento.responsavel}</p>` : ''}
                    </div>
                    <div class="flex flex-col items-end gap-2">
                        <span class="px-3 py-1 rounded-full text-xs font-bold ${classeStatus}">
                            ${textoStatus}
                        </span>
                        <span class="text-2xl">${prioridades[agendamento.prioridade] || '⚪'}</span>
                    </div>
                </div>
                ${agendamento.descricao ? `<p class="text-sm text-gray-500 mt-2">${agendamento.descricao}</p>` : ''}
            </div>
        `;
    }

    // ========================================
    // RENDERIZAR LISTA DE AGENDAMENTOS
    // ========================================
    renderizarAgendamentosDia(agendamentos) {
        if (agendamentos.length === 0) {
            return '<div class="text-gray-400 text-sm p-2">Nenhum agendamento</div>';
        }
        return agendamentos.map(a => this.renderizarAgendamentoCardMelhorado(a)).join('');
    }

    // ========================================
    // ABRIR DETALHES DO AGENDAMENTO
    // ========================================
abrirDetalhesAgendamento(agendamentoId) {
    // Chamar modal de edição (já existe no agenda.html)
    if (typeof abrirModalEditarAgendamento === 'function') {
        abrirModalEditarAgendamento(agendamentoId);
    } else {
        // Fallback: mostrar alerta simples
        const agendamento = agendamentoEngine.buscar(agendamentoId);
        if (!agendamento) return;
        
        const protocolo = db.buscarProtocolo(agendamento.protocolo);
        
        alert(`📅 Detalhes do Agendamento

Título: ${agendamento.titulo}
Tipo: ${this.getIconeTipo(agendamento.tipo)} ${agendamento.tipo}
Status: ${this.obterTextoStatus(agendamento.status)}

📋 Protocolo: #${agendamento.protocolo}
🏢 Empresa: ${protocolo?.empresa || 'Não informado'}
📅 Data: ${formatarData(agendamento.data_agendada)}
⏰ Horário: ${agendamento.hora_inicio} - ${agendamento.hora_fim}
👤 Responsável: ${agendamento.responsavel || 'Não atribuído'}

${agendamento.descricao ? `📝 Descrição:\n${agendamento.descricao}` : ''}`);
    }
}    // ========================================
    // NAVEGAÇÃO - MÊS
    // ========================================
    mesAnterior() {
        this.mesAtual--;
        if (this.mesAtual < 0) {
            this.mesAtual = 11;
            this.anoAtual--;
        }
        this.renderizarMes(document.getElementById('calendarioContainer'), this.anoAtual, this.mesAtual);
    }

    proximoMes() {
        this.mesAtual++;
        if (this.mesAtual > 11) {
            this.mesAtual = 0;
            this.anoAtual++;
        }
        this.renderizarMes(document.getElementById('calendarioContainer'), this.anoAtual, this.mesAtual);
    }

    // ========================================
    // NAVEGAÇÃO - SEMANA
    // ========================================
    semanaAnterior() {
        this.dataAtualVisualizacao.setDate(this.dataAtualVisualizacao.getDate() - 7);
        this.renderizarSemana(document.getElementById('calendarioContainer'), this.dataAtualVisualizacao);
    }

    proximaSemana() {
        this.dataAtualVisualizacao.setDate(this.dataAtualVisualizacao.getDate() + 7);
        this.renderizarSemana(document.getElementById('calendarioContainer'), this.dataAtualVisualizacao);
    }

    // ========================================
    // NAVEGAÇÃO - DIA
    // ========================================
    diaAnterior() {
        this.dataAtualVisualizacao.setDate(this.dataAtualVisualizacao.getDate() - 1);
        const dataISO = this.dataAtualVisualizacao.toISOString().split('T')[0];
        this.renderizarDia(document.getElementById('calendarioContainer'), dataISO);
    }

    proximoDia() {
        this.dataAtualVisualizacao.setDate(this.dataAtualVisualizacao.getDate() + 1);
        const dataISO = this.dataAtualVisualizacao.toISOString().split('T')[0];
        this.renderizarDia(document.getElementById('calendarioContainer'), dataISO);
    }

    // ========================================
    // ABRIR DIA
    // ========================================
    abrirDia(data) {
        this.visualizacao = 'dia';
        this.dataAtualVisualizacao = new Date(data);
        this.renderizarDia(document.getElementById('calendarioContainer'), data);
    }

    voltarMes() {
        this.visualizacao = 'mes';
        this.renderizarMes(document.getElementById('calendarioContainer'), this.anoAtual, this.mesAtual);
    }

    // ========================================
    // UTILITÁRIOS
    // ========================================
    getIconeTipo(tipo) {
        const icones = {
            'ligacao': '📞',
            'email': '📧',
            'whatsapp': '💬',
            'reuniao': '👥',
            'visita': '🚗'
        };
        return icones[tipo] || '📅';
    }

    formatarData(data) {
        return data.toLocaleDateString('pt-BR', { 
            day: '2-digit', 
            month: '2-digit', 
            year: 'numeric' 
        });
    }

    formatarDataCompleta(data) {
        return data.toLocaleDateString('pt-BR', {
            weekday: 'long',
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    }
}

// ========================================
// INSTÂNCIA GLOBAL
// ========================================
const calendario = new CalendarioRender();

console.log('✅ CalendarioRender EXPANDIDO carregado com sucesso!');