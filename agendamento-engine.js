// js/agendamento-engine.js
// Motor de Gerenciamento de Agendamentos
// Preparado para integração futura com Outlook Calendar API

class AgendamentoEngine {
    
    constructor() {
        this.STORAGE_KEY = 'crm_agendamentos';
        this.inicializar();
    }

    // ========================================
    // INICIALIZAÇÃO
    // ========================================
    inicializar() {
        if (!localStorage.getItem(this.STORAGE_KEY)) {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify([]));
        }
    }

    // ========================================
    // ESTRUTURA DE DADOS DO AGENDAMENTO
    // ========================================
    criarAgendamento(dados) {
        const agendamento = {
            id: this.gerarId(),
            protocolo: dados.protocolo || null,
            tipo: dados.tipo || 'ligacao', // ligacao, email, whatsapp, reuniao, visita
            titulo: dados.titulo || '',
            descricao: dados.descricao || '',
            data_agendada: dados.data_agendada, // ISO 8601
            hora_inicio: dados.hora_inicio || '09:00',
            hora_fim: dados.hora_fim || '10:00',
            duracao_minutos: dados.duracao_minutos || 60,
            responsavel: dados.responsavel || this.getUsuarioAtual(),
            participantes: dados.participantes || [], // array de emails
            local: dados.local || '',
            link_reuniao: dados.link_reuniao || '',
            prioridade: dados.prioridade || 'media', // baixa, media, alta, urgente
            status: 'agendado', // agendado, realizado, cancelado, reagendado
            lembrete_minutos: dados.lembrete_minutos || 30, // minutos antes
            notificado: false,
            resultado: null,
            observacao_resultado: null,
            data_criacao: new Date().toISOString(),
            data_realizacao: null,
            criado_por: this.getUsuarioAtual(),
            
            // ✅ CAMPOS PARA INTEGRAÇÃO OUTLOOK
            outlook_event_id: null, // ID do evento no Outlook
            sincronizado_outlook: false,
            ultima_sincronizacao: null,
            
            // Recorrência (futuro)
            recorrente: false,
            recorrencia_tipo: null, // diaria, semanal, mensal
            recorrencia_fim: null
        };

        return agendamento;
    }

    // ========================================
    // CRUD - CREATE
    // ========================================
    salvar(dados) {
        const agendamentos = this.listar();
        
        if (dados.id) {
            // Atualizar existente
            const index = agendamentos.findIndex(a => a.id === dados.id);
            if (index >= 0) {
                agendamentos[index] = {
                    ...agendamentos[index],
                    ...dados,
                    data_atualizacao: new Date().toISOString()
                };
            }
        } else {
            // Criar novo
            const novoAgendamento = this.criarAgendamento(dados);
            agendamentos.push(novoAgendamento);
        }

        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(agendamentos));
        return dados.id || agendamentos[agendamentos.length - 1].id;
    }

    // ========================================
    // CRUD - READ
    // ========================================
    listar(filtros = {}) {
        let agendamentos = JSON.parse(localStorage.getItem(this.STORAGE_KEY)) || [];

        // Filtro por protocolo
        if (filtros.protocolo) {
            agendamentos = agendamentos.filter(a => a.protocolo === filtros.protocolo);
        }

        // Filtro por data
        if (filtros.data_inicio && filtros.data_fim) {
            agendamentos = agendamentos.filter(a => {
                const dataAgendamento = new Date(a.data_agendada);
                const inicio = new Date(filtros.data_inicio);
                const fim = new Date(filtros.data_fim);
                return dataAgendamento >= inicio && dataAgendamento <= fim;
            });
        }

        // Filtro por status
        if (filtros.status) {
            agendamentos = agendamentos.filter(a => a.status === filtros.status);
        }

        // Filtro por responsável
        if (filtros.responsavel) {
            agendamentos = agendamentos.filter(a => a.responsavel === filtros.responsavel);
        }

        // Ordenar por data
        agendamentos.sort((a, b) => {
            const dataA = new Date(`${a.data_agendada}T${a.hora_inicio}`);
            const dataB = new Date(`${b.data_agendada}T${b.hora_inicio}`);
            return dataA - dataB;
        });

        return agendamentos;
    }

    buscar(id) {
        const agendamentos = this.listar();
        return agendamentos.find(a => a.id === id);
    }

    // ========================================
    // CRUD - DELETE
    // ========================================
    excluir(id) {
        let agendamentos = this.listar();
        agendamentos = agendamentos.filter(a => a.id !== id);
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(agendamentos));
    }

    // ========================================
    // MARCAR COMO REALIZADO
    // ========================================
    marcarRealizado(id, resultado, observacao = '') {
        const agendamento = this.buscar(id);
        if (!agendamento) return false;

        agendamento.status = 'realizado';
        agendamento.resultado = resultado;
        agendamento.observacao_resultado = observacao;
        agendamento.data_realizacao = new Date().toISOString();

        this.salvar(agendamento);
        return true;
    }

    // ========================================
    // REAGENDAR
    // ========================================
    reagendar(id, novaData, novaHora) {
        const agendamento = this.buscar(id);
        if (!agendamento) return false;

        agendamento.status = 'reagendado';
        agendamento.data_agendada = novaData;
        agendamento.hora_inicio = novaHora;
        agendamento.notificado = false;

        this.salvar(agendamento);
        return true;
    }

    // ========================================
    // OBTER AGENDAMENTOS DO DIA
    // ========================================
// ========================================
// OBTER AGENDAMENTOS DO DIA
// ========================================
listarPorDia(data) {
    // ✅ CORRIGIDO: Evitar conversão de fuso horário
    let dataISO;
    
    if (typeof data === 'string' && data.match(/^\d{4}-\d{2}-\d{2}$/)) {
        // Se já está no formato YYYY-MM-DD, usar diretamente
        dataISO = data;
    } else {
        // Se for Date object ou outro formato, converter
        const d = new Date(data);
        dataISO = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    
    return this.listar().filter(a => {
        // Comparar apenas a parte da data (ignorar hora)
        const dataAgendamento = a.data_agendada.includes('T') 
            ? a.data_agendada.split('T')[0] 
            : a.data_agendada;
        
        return dataAgendamento === dataISO;
    });
}
    // ========================================
    // OBTER AGENDAMENTOS DA SEMANA
    // ========================================
    listarPorSemana(dataInicio) {
        const inicio = new Date(dataInicio);
        const fim = new Date(inicio);
        fim.setDate(fim.getDate() + 7);

        return this.listar({
            data_inicio: inicio.toISOString(),
            data_fim: fim.toISOString()
        });
    }

    // ========================================
    // OBTER AGENDAMENTOS DO MÊS
    // ========================================
    listarPorMes(ano, mes) {
        const inicio = new Date(ano, mes - 1, 1);
        const fim = new Date(ano, mes, 0);

        return this.listar({
            data_inicio: inicio.toISOString(),
            data_fim: fim.toISOString()
        });
    }

    // ========================================
    // VERIFICAR CONFLITOS DE HORÁRIO
    // ========================================
    verificarConflito(data, horaInicio, horaFim, responsavel, idExcluir = null) {
        const agendamentos = this.listarPorDia(data);

        return agendamentos.some(a => {
            if (a.id === idExcluir) return false;
            if (a.responsavel !== responsavel) return false;
            if (a.status === 'cancelado') return false;

            const inicioA = a.hora_inicio;
            const fimA = a.hora_fim;

            // Verificar sobreposição
            return (horaInicio < fimA && horaFim > inicioA);
        });
    }

    // ========================================
    // NOTIFICAÇÕES PENDENTES
    // ========================================
    verificarNotificacoes() {
        const agora = new Date();
        const agendamentos = this.listar({ status: 'agendado' });

        const notificacoesPendentes = [];

        agendamentos.forEach(agd => {
            if (agd.notificado) return;

            const dataAgendamento = new Date(`${agd.data_agendada}T${agd.hora_inicio}`);
            const diffMinutos = (dataAgendamento - agora) / (1000 * 60);

            if (diffMinutos > 0 && diffMinutos <= agd.lembrete_minutos) {
                notificacoesPendentes.push({
                    agendamento: agd,
                    minutosRestantes: Math.round(diffMinutos)
                });

                // Marcar como notificado
                agd.notificado = true;
                this.salvar(agd);
            }
        });

        return notificacoesPendentes;
    }

    // ========================================
    // ESTATÍSTICAS
    // ========================================
    obterEstatisticas(dataInicio, dataFim) {
        const agendamentos = this.listar({ data_inicio: dataInicio, data_fim: dataFim });

        return {
            total: agendamentos.length,
            realizados: agendamentos.filter(a => a.status === 'realizado').length,
            cancelados: agendamentos.filter(a => a.status === 'cancelado').length,
            pendentes: agendamentos.filter(a => a.status === 'agendado').length,
            porTipo: this.agruparPor(agendamentos, 'tipo'),
            porPrioridade: this.agruparPor(agendamentos, 'prioridade')
        };
    }

    // ========================================
    // UTILITÁRIOS
    // ========================================
    gerarId() {
        return `AGD_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    getUsuarioAtual() {
        const usuario = sessionStorage.getItem('usuario_atual');
        if (usuario) {
            const parsed = JSON.parse(usuario);
            return parsed.nome || 'Usuário';
        }
        return 'Administrador';
    }

    agruparPor(array, campo) {
        return array.reduce((acc, item) => {
            const chave = item[campo];
            acc[chave] = (acc[chave] || 0) + 1;
            return acc;
        }, {});
    }

    // ========================================
    // PREPARAÇÃO PARA OUTLOOK (FUTURO)
    // ========================================
    prepararParaOutlook(agendamento) {
        // Formato compatível com Microsoft Graph API
        return {
            subject: agendamento.titulo,
            body: {
                contentType: 'HTML',
                content: agendamento.descricao
            },
            start: {
                dateTime: `${agendamento.data_agendada}T${agendamento.hora_inicio}:00`,
                timeZone: 'America/Sao_Paulo'
            },
            end: {
                dateTime: `${agendamento.data_agendada}T${agendamento.hora_fim}:00`,
                timeZone: 'America/Sao_Paulo'
            },
            location: {
                displayName: agendamento.local
            },
            attendees: agendamento.participantes.map(email => ({
                emailAddress: { address: email },
                type: 'required'
            })),
            isReminderOn: true,
            reminderMinutesBeforeStart: agendamento.lembrete_minutos
        };
    }
}

// Instância global
const agendamentoEngine = new AgendamentoEngine();

console.log('✅ AgendamentoEngine carregado com sucesso!');