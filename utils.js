// js/utils.js

// ===== FORMATAÇÃO DE DATAS =====

function formatarData(data) {
    if (!data) return 'N/A';
    
    const d = new Date(data);
    if (isNaN(d.getTime())) return 'Data inválida';
    
    const dia = String(d.getDate()).padStart(2, '0');
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const ano = d.getFullYear();
    
    return `${dia}/${mes}/${ano}`;
}

function formatarDataHora(data) {
    if (!data) return 'N/A';
    
    const d = new Date(data);
    if (isNaN(d.getTime())) return 'Data inválida';
    
    const dia = String(d.getDate()).padStart(2, '0');
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const ano = d.getFullYear();
    const hora = String(d.getHours()).padStart(2, '0');
    const minuto = String(d.getMinutes()).padStart(2, '0');
    
    return `${dia}/${mes}/${ano} ${hora}:${minuto}`;
}

// ===== FORMATAÇÃO DE CNPJ/CPF =====

function formatarCNPJ(cnpj) {
    if (!cnpj) return 'N/A';
    
    cnpj = cnpj.replace(/\D/g, '');
    
    if (cnpj.length === 14) {
        return cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
    }
    
    if (cnpj.length === 11) {
        return cnpj.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
    }
    
    return cnpj;
}

function limparCNPJ(cnpj) {
    if (!cnpj) return '';
    return cnpj.replace(/\D/g, '');
}

// ===== VALIDAÇÕES =====

function validarCNPJ(cnpj) {
    cnpj = limparCNPJ(cnpj);
    
    if (cnpj.length !== 14) return false;
    if (/^(\d)\1+$/.test(cnpj)) return false;
    
    let tamanho = cnpj.length - 2;
    let numeros = cnpj.substring(0, tamanho);
    let digitos = cnpj.substring(tamanho);
    let soma = 0;
    let pos = tamanho - 7;
    
    for (let i = tamanho; i >= 1; i--) {
        soma += numeros.charAt(tamanho - i) * pos--;
        if (pos < 2) pos = 9;
    }
    
    let resultado = soma % 11 < 2 ? 0 : 11 - soma % 11;
    if (resultado != digitos.charAt(0)) return false;
    
    tamanho = tamanho + 1;
    numeros = cnpj.substring(0, tamanho);
    soma = 0;
    pos = tamanho - 7;
    
    for (let i = tamanho; i >= 1; i--) {
        soma += numeros.charAt(tamanho - i) * pos--;
        if (pos < 2) pos = 9;
    }
    
    resultado = soma % 11 < 2 ? 0 : 11 - soma % 11;
    if (resultado != digitos.charAt(1)) return false;
    
    return true;
}

// ===== FORMATAÇÃO DE NÚMEROS =====

function formatarMoeda(valor) {
    if (valor === null || valor === undefined) return 'R$ 0,00';
    
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(valor);
}

function formatarNumero(valor, casasDecimais = 2) {
    if (valor === null || valor === undefined) return '0';
    
    return Number(valor).toLocaleString('pt-BR', {
        minimumFractionDigits: casasDecimais,
        maximumFractionDigits: casasDecimais
    });
}

// ===== MANIPULAÇÃO DE STRINGS =====

function capitalize(texto) {
    if (!texto) return '';
    return texto.charAt(0).toUpperCase() + texto.slice(1).toLowerCase();
}

function truncarTexto(texto, tamanho = 50) {
    if (!texto) return '';
    if (texto.length <= tamanho) return texto;
    return texto.substring(0, tamanho) + '...';
}

// ===== CÁLCULOS DE DATAS =====

function calcularDiferencaDias(dataInicio, dataFim) {
    if (!dataInicio || !dataFim) return null;
    
    const d1 = new Date(dataInicio);
    const d2 = new Date(dataFim);
    
    const diffTime = Math.abs(d2 - d1);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
}

function adicionarDias(data, dias) {
    const resultado = new Date(data);
    resultado.setDate(resultado.getDate() + dias);
    return resultado.toISOString();
}

function obterDataAtual() {
    return new Date().toISOString();
}

// ===== MANIPULAÇÃO DE ARRAYS =====

function agruparPor(array, chave) {
    return array.reduce((resultado, item) => {
        const grupo = item[chave];
        if (!resultado[grupo]) {
            resultado[grupo] = [];
        }
        resultado[grupo].push(item);
        return resultado;
    }, {});
}

function ordenarPor(array, chave, ordem = 'asc') {
    return array.sort((a, b) => {
        if (a[chave] < b[chave]) return ordem === 'asc' ? -1 : 1;
        if (a[chave] > b[chave]) return ordem === 'asc' ? 1 : -1;
        return 0;
    });
}

// ===== UTILITÁRIOS DE UI =====

function copiarParaClipboard(texto) {
    navigator.clipboard.writeText(texto).then(() => {
        mostrarNotificacao('✅ Copiado para a área de transferência');
    }).catch(err => {
        console.error('Erro ao copiar:', err);
    });
}

function baixarArquivo(conteudo, nomeArquivo, tipo = 'text/plain') {
    const blob = new Blob([conteudo], { type: tipo });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = nomeArquivo;
    link.click();
    URL.revokeObjectURL(url);
}

function mostrarNotificacao(mensagem, tipo = 'sucesso') {
    const cores = {
        'sucesso': 'bg-green-500',
        'erro': 'bg-red-500',
        'aviso': 'bg-yellow-500',
        'info': 'bg-blue-500'
    };

    const notificacao = document.createElement('div');
    notificacao.className = `fixed top-4 right-4 ${cores[tipo]} text-white px-6 py-3 rounded-lg shadow-lg z-50`;
    notificacao.textContent = mensagem;
    
    document.body.appendChild(notificacao);
    
    setTimeout(() => {
        notificacao.remove();
    }, 3000);
}

// ===== GERAÇÃO DE IDs =====

function gerarId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function gerarProtocolo() {
    const ano = new Date().getFullYear();
    const timestamp = Date.now();
    return `${ano}${timestamp}`;
}

