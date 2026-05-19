// js/lista.js
// Fallback para evitar ReferenceError caso não exista em outro arquivo
if (typeof window.getCorStatus !== 'function') {
  window.getCorStatus = function(status) {
    const cores = {
      'Aguardando Atendimento': 'bg-blue-100 text-blue-700',
      'Aguardando': 'bg-blue-100 text-blue-700',
      'Em Atendimento': 'bg-orange-100 text-orange-700',
      'Suspenso': 'bg-purple-100 text-purple-700',
      'Fechado': 'bg-green-100 text-green-700',
      'Cancelado': 'bg-red-100 text-red-700'
    };
    return cores[status] || 'bg-gray-100 text-gray-700';
  };
}

const Lista = {
    protocolos: [],
    protocolosFiltrados: [],

    inicializar() {
        console.log('🚀 Inicializando Lista...');
        this.carregarProtocolos();
    },

    carregarProtocolos() {
        this.protocolos = db.listarProtocolos();
        this.protocolosFiltrados = this.protocolos;
        console.log('📊 Total de protocolos na lista:', this.protocolos.length);
        this.renderizar();
    },

    renderizar() {
        const tbody = document.getElementById('tabelaProtocolos');
        if (!tbody) {
            console.error('❌ Elemento tabelaProtocolos não encontrado');
            return;
        }

        tbody.innerHTML = '';

        if (this.protocolosFiltrados.length === 0) {
            tbody.innerHTML = '<tr><td colspan="12" class="text-center p-4 text-gray-500">Nenhum protocolo encontrado</td></tr>';
            return;
        }

        this.protocolosFiltrados.forEach(protocolo => {
            const tr = document.createElement('tr');
            tr.className = 'hover:bg-gray-50 border-b';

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

            tr.innerHTML = `
                <td class="p-3">
                    <span class="font-bold text-blue-600">#${protocolo.protocolo}</span>
                </td>
                <td class="p-3">
                    <span class="font-semibold text-gray-800">${nomeEmpresa}</span>
                </td>
                <td class="p-3 text-sm text-gray-600">${formatarCNPJ(protocolo.cnpj)}</td>
                <td class="p-3">
                    <span class="px-3 py-1 rounded-full text-xs font-semibold ${getCorStatus(protocolo.status)}">
                        ${protocolo.status}
                    </span>
                </td>
                <td class="p-3 text-sm">${protocolo.usuario || '-'}</td>
                <td class="p-3 text-sm">${formatarData(protocolo.data_abertura)}</td>
                <td class="p-3 text-center">
                    <span class="font-bold text-blue-600">${protocolo.sla_real_dias ? Math.round(protocolo.sla_real_dias) : 0}d</span>
                </td>
                <td class="p-3 text-sm text-gray-600">${protocolo.prazo_fechamento || '-'}</td>
                <td class="p-3 text-sm text-gray-600">${protocolo.dia_reembolso || '-'}</td>
                <td class="p-3 text-sm text-gray-600">${protocolo.mdr || '-'}</td>
                <td class="p-3 text-sm text-gray-600">${protocolo.antecipacao || '-'}</td>
                <td class="p-3 text-center">
                    <button onclick="Lista.abrirEdicao('${protocolo.protocolo}')"
                            class="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 text-sm">
                        ✏️ Editar
                    </button>
                </td>
            `;

            tbody.appendChild(tr);
        });
    },

    abrirEdicao(protocoloId) {
        const protocolo = db.buscarProtocolo(protocoloId);
        if (!protocolo) {
            alert('❌ Protocolo não encontrado');
            return;
        }

        document.getElementById('modalTituloLista').textContent = `Editar Protocolo #${protocolo.protocolo}`;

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

            <form onsubmit="Lista.salvarEdicao(event, '${protocolo.protocolo}')">
                <div class="grid grid-cols-4 gap-2 mb-2 p-2 bg-blue-50 rounded border border-blue-200">
                    <div>
                        <label class="block font-semibold mb-0.5 text-xs">Status: *</label>
                        <select id="edit_status_lista" class="border p-1 rounded w-full text-xs" required>
                            <option value="Aguardando Atendimento" ${protocolo.status === 'Aguardando Atendimento' ? 'selected' : ''}>Aguardando</option>
                            <option value="Em Atendimento" ${protocolo.status === 'Em Atendimento' ? 'selected' : ''}>Em Atendimento</option>
                            <option value="Suspenso" ${protocolo.status === 'Suspenso' ? 'selected' : ''}>Suspenso</option>
                            <option value="Fechado" ${protocolo.status === 'Fechado' ? 'selected' : ''}>Fechado</option>
                            <option value="Cancelado" ${protocolo.status === 'Cancelado' ? 'selected' : ''}>Cancelado</option>
                        </select>
                    </div>
                    <div>
                        <label class="block font-semibold mb-0.5 text-xs">Responsável:</label>
                        <input type="text" id="edit_usuario_lista" value="${protocolo.usuario || ''}" class="border p-1 rounded w-full text-xs">
                    </div>
                    <div class="col-span-2">
                        <label class="block font-semibold mb-0.5 text-xs">Descrição:</label>
                        <input type="text" id="edit_descricao_lista" value="${protocolo.descricao || ''}" class="border p-1 rounded w-full text-xs">
                    </div>
                </div>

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
                            <option ${protocolo.antecipacao === '0,60%' ? 'selected' : ''}>0,60%</option>
                            <option ${protocolo.antecipacao === '1,00%' ? 'selected' : ''}>1,00%</option>
                        </select>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-2 mb-2">
                    <div class="p-2 bg-green-50 rounded border border-green-200">
                        <h3 class="font-bold text-gray-800 mb-1 text-xs">💬 Comentário</h3>
                        <textarea id="novoComentario" class="border p-1 rounded w-full mb-1 text-xs" rows="2" placeholder="Digite aqui..."></textarea>
                        <button type="button" onclick="Comentarios.adicionar('${protocolo.protocolo}')" class="bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700 text-xs w-full">
                            ➕ Adicionar
                        </button>
                    </div>
                    <div class="p-2 bg-gray-50 rounded border border-gray-200">
                        <h3 class="font-bold text-gray-800 mb-1 text-xs">📋 Histórico</h3>
                        <div id="listaComentarios" class="max-h-24 overflow-y-auto text-xs">
                            <!-- Comentários aqui -->
                        </div>
                    </div>
                </div>

                <div class="flex gap-2">
                    <button type="submit" class="flex-1 bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700 font-semibold text-xs">
                        💾 Salvar
                    </button>
                    <button type="button" onclick="Lista.fecharModal()" class="bg-gray-300 text-gray-700 px-3 py-1.5 rounded hover:bg-gray-400 font-semibold text-xs">
                        ❌ Cancelar
                    </button>
                </div>
            </form>
        `;

        document.getElementById('modalConteudoLista').innerHTML = conteudo;
        document.getElementById('modalEdicaoLista').classList.remove('hidden');
        Comentarios.carregar(protocolo.protocolo);
    },

    salvarEdicao(event, protocoloId) {
        event.preventDefault();

        const protocolo = db.buscarProtocolo(protocoloId);
        if (!protocolo) {
            alert('❌ Protocolo não encontrado');
            return;
        }

        protocolo.status = document.getElementById('edit_status_lista').value;
        protocolo.usuario = document.getElementById('edit_usuario_lista').value;
        protocolo.descricao = document.getElementById('edit_descricao_lista').value;

        protocolo.prazo_fechamento = document.getElementById('edit_prazo_fechamento').value || '';
        protocolo.dia_reembolso = document.getElementById('edit_dia_reembolso').value || '';
        protocolo.mdr = document.getElementById('edit_mdr').value || '';
        protocolo.antecipacao = document.getElementById('edit_antecipacao').value || '';

        const camposSLA = SLAEngine.calcularTodos(protocolo);
        Object.assign(protocolo, camposSLA);

        db.salvarProtocolo(protocolo);

        this.fecharModal();
        this.carregarProtocolos();
        mostrarNotificacao('✅ Protocolo atualizado com sucesso!');
    },

    fecharModal() {
        document.getElementById('modalEdicaoLista').classList.add('hidden');
    }
};

const Comentarios = {
    adicionar(protocoloId) {
        const textoComentario = document.getElementById('novoComentario').value.trim();

        if (!textoComentario) {
            alert('❌ Digite um comentário antes de adicionar');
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

        document.getElementById('novoComentario').value = '';
        this.carregar(protocoloId);
        mostrarNotificacao('✅ Comentário adicionado com sucesso!');
    },

    carregar(protocoloId) {
        const comentarios = JSON.parse(localStorage.getItem('comentarios') || '[]');
        const comentariosProtocolo = comentarios.filter(c => c.protocolo === protocoloId);

        const listaComentarios = document.getElementById('listaComentarios');
        if (!listaComentarios) return;

        if (comentariosProtocolo.length === 0) {
            listaComentarios.innerHTML = '<p class="text-gray-500 text-sm italic p-4">Nenhum comentário ainda</p>';
            return;
        }

        comentariosProtocolo.sort((a, b) => new Date(b.data) - new Date(a.data));

        listaComentarios.innerHTML = comentariosProtocolo.map(c => `
            <div class="bg-white p-4 rounded-lg border-l-4 border-blue-500 shadow-sm mb-3">
                <p class="text-gray-800 mb-2">${c.texto}</p>
                <div class="flex justify-between items-center text-xs text-gray-500">
                    <span><strong>👤 ${c.usuario}</strong></span>
                    <span>📅 ${this.formatarDataHora(c.data)}</span>
                </div>
            </div>
        `).join('');
    },

    formatarDataHora(dataISO) {
        const data = new Date(dataISO);
        const dia = String(data.getDate()).padStart(2, '0');
        const mes = String(data.getMonth() + 1).padStart(2, '0');
        const ano = data.getFullYear();
        const hora = String(data.getHours()).padStart(2, '0');
        const minuto = String(data.getMinutes()).padStart(2, '0');
        return `${dia}/${mes}/${ano} às ${hora}:${minuto}`;
    }
};

// ✅ FUNÇÃO DE EXPORTAÇÃO CORRIGIDA
function exportarExcel() {
    if (!Lista.protocolosFiltrados || Lista.protocolosFiltrados.length === 0) {
        alert('❌ Nenhum protocolo para exportar');
        return;
    }

    try {
        // Preparar dados para exportação
        const dados = Lista.protocolosFiltrados.map(p => ({
            'Protocolo': p.protocolo,
            'Empresa': p.empresa || p.razaoSocial || p.nomeFantasia || 'Não informado',
            'CNPJ': p.cnpj || '-',
            'Status': p.status,
            'Responsável': p.usuario || '-',
            'Data Abertura': p.data_abertura ? new Date(p.data_abertura).toLocaleDateString('pt-BR') : '-',
            'SLA (dias)': p.sla_real_dias ? Math.round(p.sla_real_dias) : 0,
            'Prazo - Fechamento': p.prazo_fechamento || '-',
            'Dia Reembolso': p.dia_reembolso || '-',
            'MDR': p.mdr || '-',
            'Antecipação': p.antecipacao || '-'
        }));

        // Criar planilha
        const ws = XLSX.utils.json_to_sheet(dados);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Protocolos");

        // Baixar arquivo
        const dataAtual = new Date().toLocaleDateString('pt-BR').replace(/\//g, '-');
        XLSX.writeFile(wb, `crm-lista-${dataAtual}.xlsx`);

        // ✅ CORREÇÃO: Parêntese correto
        mostrarNotificacao(`✅ ${dados.length} protocolos exportados com sucesso!`);

    } catch (error) {
        console.error('❌ Erro ao exportar:', error);
        alert('❌ Erro ao exportar Excel: ' + error.message);
    }
}

// ✅ INICIALIZAÇÃO ÚNICA
if (document.getElementById('tabelaProtocolos')) {
    window.addEventListener('DOMContentLoaded', () => Lista.inicializar());
}