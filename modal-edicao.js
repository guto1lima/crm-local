// js/modal-edicao.js

const ModalEdicao = {
    
    protocoloAtual: null,
    callbackSucesso: null,
    
    // ========================================
    // ABRIR MODAL (FUNÇÃO UNIVERSAL)
    // ========================================
    abrir(protocoloId, callback) {
        const protocolo = db.buscarProtocolo(protocoloId);
        
        if (!protocolo) {
            alert('❌ Protocolo não encontrado');
            return;
        }
        
        this.protocoloAtual = protocolo;
        this.callbackSucesso = callback;
        
        this.renderizar(protocolo);
        
        document.getElementById('modalEdicaoUniversal').classList.remove('hidden');
    },
    
    // ========================================
    // RENDERIZAR CONTEÚDO DO MODAL
    // ========================================
    renderizar(protocolo) {
        document.getElementById('modalTituloUniversal').textContent = 
            `Editar Protocolo #${protocolo.protocolo}`;
        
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
            <form id="formEdicaoUniversal" onsubmit="ModalEdicao.salvar(event)">
                
                <!-- Campos Principais -->
                <div class="grid grid-cols-4 gap-2 mb-2 p-2 bg-blue-50 rounded border border-blue-200">
                    <div>
                        <label class="block font-semibold mb-0.5 text-xs">Status: *</label>
                        <select id="edit_status" class="border p-1 rounded w-full text-xs" required>
                            <option value="Aguardando Atendimento" ${protocolo.status === 'Aguardando Atendimento' ? 'selected' : ''}>Aguardando</option>
                            <option value="Em Atendimento" ${protocolo.status === 'Em Atendimento' ? 'selected' : ''}>Em Atendimento</option>
                            <option value="Suspenso" ${protocolo.status === 'Suspenso' ? 'selected' : ''}>Suspenso</option>
                            <option value="Fechado" ${protocolo.status === 'Fechado' ? 'selected' : ''}>Fechado</option>
                            <option value="Cancelado" ${protocolo.status === 'Cancelado' ? 'selected' : ''}>Cancelado</option>
                        </select>
                    </div>
                    <div>
                        <label class="block font-semibold mb-0.5 text-xs">Responsável:</label>
                        <input type="text" id="edit_usuario" value="${protocolo.usuario || ''}" class="border p-1 rounded w-full text-xs">
                    </div>
                    <div class="col-span-2">
                        <label class="block font-semibold mb-0.5 text-xs">Descrição:</label>
                        <input type="text" id="edit_descricao" value="${protocolo.descricao || ''}" class="border p-1 rounded w-full text-xs">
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
                
                <!-- Comentários -->
                <div class="grid grid-cols-2 gap-2 mb-2">
                    <div class="p-2 bg-green-50 rounded border border-green-200">
                        <h3 class="font-bold text-gray-800 mb-1 text-xs">💬 Comentário</h3>
                        <textarea id="novoComentario" class="border p-1 rounded w-full mb-1 text-xs" rows="2" placeholder="Digite aqui..."></textarea>
                        <button type="button" onclick="ModalEdicao.adicionarComentario()" class="bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700 text-xs w-full">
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
                
                <!-- Botões -->
                <div class="flex gap-2">
                    <button type="submit" class="flex-1 bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700 font-semibold text-xs">
                        💾 Salvar
                    </button>
                    <button type="button" onclick="ModalEdicao.fechar()" class="bg-gray-300 text-gray-700 px-3 py-1.5 rounded hover:bg-gray-400 font-semibold text-xs">
                        ❌ Cancelar
                    </button>
                </div>
            </form>
        `;
        
        document.getElementById('modalConteudoUniversal').innerHTML = conteudo;
        this.carregarComentarios();
    },
    
    // ========================================
    // SALVAR ALTERAÇÕES
    // ========================================
    salvar(event) {
        event.preventDefault();
        
        if (!this.protocoloAtual) return;
        
        const protocolo = db.buscarProtocolo(this.protocoloAtual.protocolo);
        
        if (!protocolo) {
            alert('❌ Protocolo não encontrado');
            return;
        }
        
        // Atualizar campos
        protocolo.status = document.getElementById('edit_status').value;
        protocolo.usuario = document.getElementById('edit_usuario').value;
        protocolo.descricao = document.getElementById('edit_descricao').value;
        protocolo.prazo_fechamento = document.getElementById('edit_prazo_fechamento').value || '';
        protocolo.dia_reembolso = document.getElementById('edit_dia_reembolso').value || '';
        protocolo.mdr = document.getElementById('edit_mdr').value || '';
        protocolo.antecipacao = document.getElementById('edit_antecipacao').value || '';
        
        // Recalcular SLA
        const camposSLA = SLAEngine.calcularTodos(protocolo);
        Object.assign(protocolo, camposSLA);
        
        // Salvar no banco
        db.salvarProtocolo(protocolo);
        
        // Fechar modal
        this.fechar();
        
        // Executar callback (recarregar tela de origem)
        if (this.callbackSucesso) {
            this.callbackSucesso();
        }
        
        mostrarNotificacao('✅ Protocolo atualizado com sucesso!');
    },
    
    // ========================================
    // ADICIONAR COMENTÁRIO
    // ========================================
    adicionarComentario() {
        const textoComentario = document.getElementById('novoComentario').value.trim();
        
        if (!textoComentario) {
            alert('❌ Digite um comentário antes de adicionar');
            return;
        }
        
        const comentario = {
            id: Date.now(),
            protocolo: this.protocoloAtual.protocolo,
            texto: textoComentario,
            usuario: localStorage.getItem('usuarioAtual') || 'Usuário',
            data: new Date().toISOString()
        };
        
        let comentarios = JSON.parse(localStorage.getItem('comentarios') || '[]');
        comentarios.push(comentario);
        localStorage.setItem('comentarios', JSON.stringify(comentarios));
        
        document.getElementById('novoComentario').value = '';
        this.carregarComentarios();
        mostrarNotificacao('✅ Comentário adicionado com sucesso!');
    },
    
    // ========================================
    // CARREGAR COMENTÁRIOS
    // ========================================
    carregarComentarios() {
        if (!this.protocoloAtual) return;
        
        const comentarios = JSON.parse(localStorage.getItem('comentarios') || '[]');
        const comentariosProtocolo = comentarios.filter(c => c.protocolo === this.protocoloAtual.protocolo);
        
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
    
    // ========================================
    // FORMATAR DATA/HORA
    // ========================================
    formatarDataHora(dataISO) {
        const data = new Date(dataISO);
        const dia = String(data.getDate()).padStart(2, '0');
        const mes = String(data.getMonth() + 1).padStart(2, '0');
        const ano = data.getFullYear();
        const hora = String(data.getHours()).padStart(2, '0');
        const minuto = String(data.getMinutes()).padStart(2, '0');
        return `${dia}/${mes}/${ano} às ${hora}:${minuto}`;
    },
    
    // ========================================
    // FECHAR MODAL
    // ========================================
    fechar() {
        document.getElementById('modalEdicaoUniversal').classList.add('hidden');
        this.protocoloAtual = null;
        this.callbackSucesso = null;
    }
};