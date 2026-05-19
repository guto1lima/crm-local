// js/sla-engine.js
class SLAEngine {
    static SLA_PADRAO = 30; // dias

    static calcularTodos(protocolo) {
        const dataAbertura = protocolo.data_abertura ? new Date(protocolo.data_abertura) : null;
        const dataFinal = protocolo.data_final ? new Date(protocolo.data_final) : null;
        const status = protocolo.status || 'Aguardando';

        const slaReal = this.calcularSLAReal(dataAbertura, dataFinal, status);
        const classificacao = this.classificarSLA(slaReal);
        const faixaAtraso = this.definirFaixaAtraso(slaReal);
        const situacao = this.definirSituacao(status);

        const anoAbertura = dataAbertura ? dataAbertura.getFullYear() : null;
        const mesAbertura = dataAbertura ? dataAbertura.getMonth() + 1 : null;
        const anoMes = anoAbertura && mesAbertura ? `${anoAbertura}.${String(mesAbertura).padStart(2, '0')}` : null;

        return {
            sla_real_dias: slaReal,
            classificacao: classificacao,
            faixa_atraso: faixaAtraso,
            situacao_ocorrencia: situacao,
            ano_abertura: anoAbertura,
            mes_abertura: mesAbertura,
            ano_mes_abertura: anoMes,
            sla_padrao: this.SLA_PADRAO
        };
    }

    static calcularSLAReal(dataAbertura, dataFinal, status) {
        if (!dataAbertura) return null;

        let dataCalculo;
        if (['Fechado', 'Cancelado'].includes(status) && dataFinal) {
            dataCalculo = dataFinal;
        } else {
            dataCalculo = new Date();
        }

        const diffTime = dataCalculo - dataAbertura;
        const diffDays = diffTime / (1000 * 60 * 60 * 24); // ← CORRIGIDO

        return Math.round(diffDays * 100) / 100;
    }

    static classificarSLA(slaReal) {
        if (slaReal === null) return null;
        return slaReal <= this.SLA_PADRAO ? 'DP' : 'FP';
    }

    static definirFaixaAtraso(slaReal) {
        if (slaReal === null) return null;

        if (slaReal <= this.SLA_PADRAO) {
            return 'Dentro do Prazo';
        } else if (slaReal <= this.SLA_PADRAO + 5) {
            return 'Até 5 Dias';
        } else if (slaReal <= this.SLA_PADRAO + 10) {
            return 'De 6 Até 10 Dias';
        } else if (slaReal <= this.SLA_PADRAO + 15) {
            return 'De 11 Até 15 Dias';
        } else if (slaReal <= this.SLA_PADRAO + 20) {
            return 'De 16 Até 20 Dias';
        } else {
            return 'Mais de 30 Dias';
        }
    }

    static definirSituacao(status) {
        const mapa = {
            'Fechado': 'Fechado',
            'Cancelado': 'Fechado',
            'Suspenso': 'Em Aberto',
            'Aguardando': 'Em Aberto',
            'Em Atendimento': 'Em Aberto'
        };
        return mapa[status] || 'Em Aberto';
    }

    static recalcularTodos() {
        const protocolos = db.listarProtocolos();
        
        protocolos.forEach(protocolo => {
            const camposSLA = this.calcularTodos(protocolo);
            Object.assign(protocolo, camposSLA);
            db.salvarProtocolo(protocolo);
        });

        console.log(`✅ ${protocolos.length} protocolos recalculados`); // ← CORRIGIDO
    }
}