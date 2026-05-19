// js/inatividade-engine.js
// Motor de Cálculo de Inatividade de Protocolos
// Versão 1.0 - Sistema de Alertas de Protocolos Sem Movimentação

const InatividadeEngine = {
    
    // ========================================
    // CONFIGURAÇÕES
    // ========================================
    config: {
        diasAlertaAtencao: 5,      // Alerta amarelo a partir de 5 dias
        diasAlertaCritico: 10,     // Alerta vermelho a partir de 10 dias
        statusIgnorados: ['Fechado', 'Cancelado'] // Status que não geram alerta
    },

    // ========================================
    // CALCULAR DIAS SEM MOVIMENTAÇÃO
    // ========================================
    calcularDiasInatividade(protocolo) {
        const agora = new Date();
        
        // 1. Verificar última observação
        const comentarios = JSON.parse(localStorage.getItem('comentarios') || '[]');
        const comentariosProtocolo = comentarios.filter(c => c.protocolo === protocolo.protocolo);
        
        let diasDesdeUltimaObservacao = Infinity;
        if (comentariosProtocolo.length > 0) {
            // Ordenar por data decrescente
            comentariosProtocolo.sort((a, b) => new Date(b.data) - new Date(a.data));
            const ultimaObservacao = new Date(comentariosProtocolo[0].data);
            diasDesdeUltimaObservacao = Math.floor((agora - ultimaObservacao) / (1000 * 60 * 60 * 24)); // ✅ CORRIGIDO
        }
        
        // 2. Verificar última mudança de status (se houver histórico)
        let diasDesdeUltimaMudancaStatus = Infinity;
        if (protocolo.data_ultima_atualizacao) {
            const ultimaAtualizacao = new Date(protocolo.data_ultima_atualizacao);
            diasDesdeUltimaMudancaStatus = Math.floor((agora - ultimaAtualizacao) / (1000 * 60 * 60 * 24)); // ✅ CORRIGIDO
        } else if (protocolo.data_abertura) {
            // Se não houver data de atualização, usar data de abertura
            const dataAbertura = new Date(protocolo.data_abertura);
            diasDesdeUltimaMudancaStatus = Math.floor((agora - dataAbertura) / (1000 * 60 * 60 * 24)); // ✅ CORRIGIDO
        }
        
        // 3. Retornar o MENOR valor (movimentação mais recente)
        return Math.min(diasDesdeUltimaObservacao, diasDesdeUltimaMudancaStatus);
    },

    // ========================================
    // VERIFICAR SE PROTOCOLO ESTÁ INATIVO
    // ========================================
    verificarInatividade(protocolo) {
        // Ignorar protocolos fechados ou cancelados
        if (this.config.statusIgnorados.includes(protocolo.status)) {
            return {
                inativo: false,
                diasInatividade: 0,
                nivelAlerta: null,
                mensagem: 'Protocolo finalizado'
            };
        }

        const diasInatividade = this.calcularDiasInatividade(protocolo);
        
        // Determinar nível de alerta
        let nivelAlerta = null;
        let inativo = false;
        let mensagem = '';

        if (diasInatividade >= this.config.diasAlertaCritico) {
            nivelAlerta = 'CRÍTICO';
            inativo = true;
            mensagem = `⚠️ ${diasInatividade} dias sem movimentação (CRÍTICO)`;
        } else if (diasInatividade >= this.config.diasAlertaAtencao) {
            nivelAlerta = 'ATENÇÃO';
            inativo = true;
            mensagem = `⚠️ ${diasInatividade} dias sem movimentação (ATENÇÃO)`;
        } else {
            mensagem = `✅ Última movimentação há ${diasInatividade} dia(s)`;
        }

        return {
            inativo,
            diasInatividade,
            nivelAlerta,
            mensagem,
            corAlerta: this.getCorAlerta(nivelAlerta)
        };
    },

    // ========================================
    // OBTER COR DO ALERTA
    // ========================================
    getCorAlerta(nivelAlerta) {
        const cores = {
            'CRÍTICO': {
                bg: 'bg-red-100',
                text: 'text-red-700',
                border: 'border-red-500',
                badge: 'bg-red-500'
            },
            'ATENÇÃO': {
                bg: 'bg-yellow-100',
                text: 'text-yellow-700',
                border: 'border-yellow-500',
                badge: 'bg-yellow-500'
            }
        };
        return cores[nivelAlerta] || null;
    },

    // ========================================
    // PROCESSAR TODOS OS PROTOCOLOS
    // ========================================
    processarProtocolos(protocolos) {
        return protocolos.map(protocolo => {
            const inatividade = this.verificarInatividade(protocolo);
            return {
                ...protocolo,
                inatividade
            };
        });
    },

    // ========================================
    // FILTRAR PROTOCOLOS INATIVOS
    // ========================================
    filtrarInativos(protocolos, apenasInativos = true) {
        const protocolosProcessados = this.processarProtocolos(protocolos);
        
        if (apenasInativos) {
            return protocolosProcessados.filter(p => p.inatividade.inativo);
        }
        
        return protocolosProcessados;
    },

    // ========================================
    // OBTER ESTATÍSTICAS DE INATIVIDADE
    // ========================================
    obterEstatisticas(protocolos) {
        const protocolosProcessados = this.processarProtocolos(protocolos);
        
        const totalInativos = protocolosProcessados.filter(p => p.inatividade.inativo).length;
        const criticos = protocolosProcessados.filter(p => p.inatividade.nivelAlerta === 'CRÍTICO').length;
        const atencao = protocolosProcessados.filter(p => p.inatividade.nivelAlerta === 'ATENÇÃO').length;
        
        // Agrupar por status
        const inativosPorStatus = {};
        protocolosProcessados
            .filter(p => p.inatividade.inativo)
            .forEach(p => {
                const status = p.status || 'Sem Status';
                inativosPorStatus[status] = (inativosPorStatus[status] || 0) + 1;
            });

        return {
            totalProtocolos: protocolos.length,
            totalInativos,
            criticos,
            atencao,
            percentualInatividade: ((totalInativos / protocolos.length) * 100).toFixed(1),
            inativosPorStatus,
            protocolosMaisCriticos: this.obterTop10MaisCriticos(protocolosProcessados)
        };
    },

    // ========================================
    // OBTER TOP 10 PROTOCOLOS MAIS CRÍTICOS
    // ========================================
    obterTop10MaisCriticos(protocolos) {
        return protocolos
            .filter(p => p.inatividade.inativo)
            .sort((a, b) => b.inatividade.diasInatividade - a.inatividade.diasInatividade)
            .slice(0, 10)
            .map(p => ({
                protocolo: p.protocolo,
                empresa: p.empresa || p.razaoSocial || p.nomeFantasia || 'Não informado',
                status: p.status,
                diasInatividade: p.inatividade.diasInatividade,
                nivelAlerta: p.inatividade.nivelAlerta,
                responsavel: p.usuario || 'Não atribuído'
            }));
    },

    // ========================================
    // GERAR DADOS PARA EXPORTAÇÃO
    // ========================================
    gerarDadosExportacao(protocolos) {
        const protocolosInativos = this.filtrarInativos(protocolos, true);
        
        return protocolosInativos.map(p => ({
            'Protocolo': p.protocolo,
            'Empresa': p.empresa || p.razaoSocial || p.nomeFantasia || 'Não informado',
            'CNPJ': p.cnpj || '-',
            'Status': p.status,
            'Dias sem Movimentação': p.inatividade.diasInatividade,
            'Nível de Alerta': p.inatividade.nivelAlerta,
            'Responsável': p.usuario || 'Não atribuído',
            'Data Abertura': p.data_abertura ? new Date(p.data_abertura).toLocaleDateString('pt-BR') : '-',
            'Célula Responsável': p.Responsavel || p['Célula Responsavel'] || p.CelulaResponsavel || '-'
        }));
    },

    // ========================================
    // EXPORTAR PARA CSV
    // ========================================
    exportarCSV(protocolos) {
        const dados = this.gerarDadosExportacao(protocolos);
        
        if (dados.length === 0) {
            alert('❌ Nenhum protocolo inativo para exportar');
            return;
        }

        // Criar cabeçalho
        const colunas = Object.keys(dados[0]);
        let csv = colunas.join(';') + '\n';

        // Adicionar linhas
        dados.forEach(linha => {
            const valores = colunas.map(col => {
                const valor = linha[col];
                return typeof valor === 'string' && valor.includes(';') ? `"${valor}"` : valor;
            });
            csv += valores.join(';') + '\n';
        });

        // Download do arquivo
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        const dataAtual = new Date().toLocaleDateString('pt-BR').replace(/\//g, '-');
        link.setAttribute('href', url);
        link.setAttribute('download', `protocolos-inativos-${dataAtual}.csv`);
        link.style.visibility = 'hidden';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        console.log(`✅ Exportados ${dados.length} protocolos inativos`); // ✅ CORRIGIDO
    }
};

// ========================================
// EXPORTAR PARA USO GLOBAL
// ========================================
console.log('✅ InatividadeEngine carregado com sucesso!');