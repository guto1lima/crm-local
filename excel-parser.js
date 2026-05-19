// js/excel-parser.js

class ExcelParser {
    static MAPEAMENTO = {
        'protocolo': ['protocolo', 'protocol', 'numero', 'id', 'número protocolo', 'numero protocolo'],
        'cnpj': ['cnpj', 'cpf_cnpj', 'documento', 'cpf/cnpj'],
        'status': ['status', 'situacao', 'estado', 'status protocolo', 'situação'],
        'data_abertura': ['data_abertura', 'data abertura', 'abertura', 'dt_abertura', 'data de abertura'],
        'data_previsao': ['data_previsao', 'previsao', 'dt_previsao', 'data previsão', 'previsão'],
        'data_final': ['data_final', 'fechamento', 'dt_final', 'conclusao', 'data de fechamento', 'conclusão'],
        'usuario': ['usuario', 'responsavel', 'atendente', 'usuário', 'responsável'],
        'empresa': ['razaosocial', 'razão social', 'razao_social', 'nomefantasia', 'nome fantasia', 'nome_fantasia', 'empresa', 'cliente'],
        'contato': ['nomecompleto', 'nome completo', 'contato', 'nome_contato'],
        'telefone': ['telefone', 'fone', 'celular'],
        'categoria': ['categoria', 'tipo'],
        'ocorrencia': ['ocorrencia', 'ocorrência'],
        'descricao': ['descricao', 'observacao', 'detalhes', 'descrição'],
        'cidade': ['cidade', 'municipio', 'município'],
        'uf': ['uf', 'estado'],
        'bairro': ['bairro'],
        'endereco': ['endereco', 'endereço', 'logradouro'],
        'numero': ['numero', 'número', 'num'],
        'complemento': ['complemento'],
        'rntrc': ['rntrc']
    };

    // MOTOR DE EXTRAÇÃO: Extrair dados da coluna Descrição
    static extrairDadosDescricao(descricao) {
        if (!descricao || typeof descricao !== 'string') {
            return {
                razaoSocial: null,
                nomeFantasia: null,
                cnpj: null,
                nomeCompleto: null,
                telefone: null
            };
        }

        const dados = {};

        // Extrair RazaoSocial
        const regexRazao = /RazaoSocial:\s*([^\n]+)/i;
        const matchRazao = descricao.match(regexRazao);
        dados.razaoSocial = matchRazao ? matchRazao[1].trim() : null;

        // Extrair NomeFantasia
        const regexFantasia = /NomeFantasia:\s*([^\n]+)/i;
        const matchFantasia = descricao.match(regexFantasia);
        dados.nomeFantasia = matchFantasia ? matchFantasia[1].trim() : null;

        // Extrair CNPJ
        const regexCNPJ = /CNPJ:\s*(\d+)/i;
        const matchCNPJ = descricao.match(regexCNPJ);
        dados.cnpj = matchCNPJ ? matchCNPJ[1].trim() : null;

// Extrair NomeCompleto (VERSÃO MELHORADA - captura mais variações)
// Tenta primeiro parar antes de "RNTRC"
let regexNome = /NomeCompleto:\s*([^\n]+?)(?=\s+RNTRC|$)/i;
let matchNome = descricao.match(regexNome);

// Se não encontrou, tenta sem a restrição do "R"
if (!matchNome) {
    regexNome = /NomeCompleto:\s*(.+?)(?=\s+RNTRC|Credencia|$)/i;
    matchNome = descricao.match(regexNome);
}

dados.nomeCompleto = matchNome ? matchNome[1].trim() : null;

        // Extrair Telefone (PARAR antes de "UF")
        const regexTelefone = /Telefone:\s*([^U\n]+?)(?=\s*UF|$)/i;
        const matchTelefone = descricao.match(regexTelefone);
        dados.telefone = matchTelefone ? matchTelefone[1].trim() : null;

        console.log('🔍 Dados extraídos da Descrição:', dados);
        return dados;
    }

    static async lerArquivo(arquivo) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, {type: 'array'});
                    const primeiraAba = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[primeiraAba];
                    const jsonData = XLSX.utils.sheet_to_json(worksheet);
                    
                    console.log('📊 Total de registros lidos:', jsonData.length);
                    console.log('📋 Exemplo de registro:', jsonData[0]);
                    
                    resolve(jsonData);
                } catch (error) {
                    reject(error);
                }
            };
            
            reader.onerror = reject;
            reader.readAsArrayBuffer(arquivo);
        });
    }

    static mapearColunas(registros) {
        if (registros.length === 0) return [];

        const colunasOriginais = Object.keys(registros[0]);
        console.log('📋 Colunas encontradas:', colunasOriginais);
        console.log('🔍 DEBUG - Primeiro registro completo:', registros[0]);
        console.log('🔍 DEBUG - Colunas disponíveis:', Object.keys(registros[0]));

        const mapeamento = {};

        for (let campoSistema in this.MAPEAMENTO) {
            const variacoes = this.MAPEAMENTO[campoSistema];
            
            for (let colOriginal of colunasOriginais) {
                const colLower = colOriginal.toLowerCase().trim();
                
                if (variacoes.includes(colLower)) {
                    mapeamento[colOriginal] = campoSistema;
                    console.log(`✅ Mapeado: "${colOriginal}" → ${campoSistema}`);
                    break;
                }
            }
        }

        return registros.map((registro, index) => {
            const novoRegistro = {};

            for (let colOriginal in registro) {
                const campoSistema = mapeamento[colOriginal];
                if (campoSistema) {
                    novoRegistro[campoSistema] = registro[colOriginal];
                } else {
                    novoRegistro[colOriginal] = registro[colOriginal];
                }
            }

            // Garante protocolo
            if (!novoRegistro.protocolo) {
                for (let col in registro) {
                    if (col.toLowerCase().includes('protocolo')) {
                        novoRegistro.protocolo = registro[col];
                        break;
                    }
                }
                if (!novoRegistro.protocolo) {
                    novoRegistro.protocolo = `AUTO_${Date.now()}_${index}`;
                }
            }

            // USAR MOTOR DE EXTRAÇÃO DA DESCRIÇÃO
            const descricao = registro['Descrição'] || registro['Descricao'] || registro['descricao'] || '';
            const dadosExtraidos = this.extrairDadosDescricao(descricao);

            // CAMPO EMPRESA (SEMPRE prioriza extração da Descrição)
            if (dadosExtraidos.razaoSocial || dadosExtraidos.nomeFantasia) {
                novoRegistro.empresa = dadosExtraidos.razaoSocial || dadosExtraidos.nomeFantasia;
                console.log(`✅ Empresa extraída: ${novoRegistro.protocolo} = ${novoRegistro.empresa}`);
            } else {
                // Fallback: buscar nas colunas diretas
                const nomeEmpresa = registro['RazaoSocial'] ||
                                   registro['NomeFantasia'] ||
                                   registro['Razão Social'] ||
                                   registro['Nome Fantasia'] ||
                                   registro['Empresa'] ||
                                   registro['Cliente'];
                
                if (nomeEmpresa) {
                    novoRegistro.empresa = nomeEmpresa.trim();
                    console.warn(`⚠️ Empresa do fallback: ${novoRegistro.protocolo} = ${nomeEmpresa}`);
                } else {
                    novoRegistro.empresa = 'Sem empresa';
                    console.warn(`⚠️ Empresa não encontrada: ${novoRegistro.protocolo}`);
                }
            }

            // CAMPO CONTATO (busca APENAS da coluna Descrição)
            if (dadosExtraidos.nomeCompleto) {
                novoRegistro.contato = dadosExtraidos.nomeCompleto;
                console.log(`✅ Contato extraído da Descrição: ${novoRegistro.protocolo} = ${dadosExtraidos.nomeCompleto}`);
            } else {
                // Se não encontrar na Descrição, deixa vazio
                novoRegistro.contato = '';
                console.warn(`⚠️ Contato NÃO encontrado na Descrição: ${novoRegistro.protocolo}`);
            }

            // CAMPO CNPJ (prioriza extração da Descrição)
            if (dadosExtraidos.cnpj) {
                novoRegistro.cnpj = dadosExtraidos.cnpj;
            } else {
                novoRegistro.cnpj = registro['CNPJ'] || registro['cnpj'] || 'Sem CNPJ';
            }

            // CAMPO TELEFONE (prioriza extração da Descrição)
            if (dadosExtraidos.telefone) {
                novoRegistro.telefone = dadosExtraidos.telefone;
            } else {
                novoRegistro.telefone = registro['Telefone'] ||
                                       registro['telefone'] ||
                                       registro['Fone'] ||
                                       registro['Celular'] ||
                                       '';
            }

            // CAMPO RESPONSÁVEL (Usuario)
            novoRegistro.usuario = registro['usuario'] ||
                                  registro['Responsavel'] ||
                                  registro['Atendente'] ||
                                  '';

            // Status padrão
            if (!novoRegistro.status) {
                novoRegistro.status = registro['Status'] || registro['Situacao'] || 'Aguardando Atendimento';
            }
// Normalizar cabeçalho "Data final" -> data_final (antes do converterDatas)
if (novoRegistro['Data final'] && !novoRegistro.data_final) {
  novoRegistro.data_final = novoRegistro['Data final'];
}
this.converterDatas(novoRegistro); // já converte number -> ISO para data_final [2]

// Se quiser também popular data_fechamento para o dashboard:
if (novoRegistro.data_final && !novoRegistro.data_fechamento) {
  novoRegistro.data_fechamento = novoRegistro.data_final;
}
            this.converterDatas(novoRegistro);

            const camposSLA = SLAEngine.calcularTodos(novoRegistro);
            Object.assign(novoRegistro, camposSLA);

            return novoRegistro;
        });
    }

    static converterDatas(registro) {
        const camposDatas = ['data_abertura', 'data_previsao', 'data_final'];
        
        camposDatas.forEach(campo => {
            if (registro[campo]) {
                if (typeof registro[campo] === 'number') {
                    registro[campo] = this.excelDateToJS(registro[campo]);
                }
                else if (typeof registro[campo] === 'string') {
                    const dataConvertida = new Date(registro[campo]);
                    if (!isNaN(dataConvertida.getTime())) {
                        registro[campo] = dataConvertida.toISOString();
                    }
                }
            }
        });
    }

    static excelDateToJS(excelDate) {
        const date = new Date((excelDate - 25569) * 86400 * 1000);
        return date.toISOString();
    }
}