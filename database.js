// js/database.js

class LocalDatabase { 

 constructor() { 
  this.STORAGE_KEY = 'crm_protocolos'; 
  this.HISTORICO_KEY = 'crm_historico'; 
  this.OBSERVACOES_KEY = 'crm_observacoes'; 
  this.ANEXOS_KEY = 'crm_anexos'; 
  this.USUARIOS_KEY = 'crm_usuarios'; 
  this.inicializar(); 
 } 

 inicializar() { 
  if (!localStorage.getItem(this.STORAGE_KEY)) { 
   localStorage.setItem(this.STORAGE_KEY, JSON.stringify([])); 
  } 

  if (!localStorage.getItem(this.HISTORICO_KEY)) { 
   localStorage.setItem(this.HISTORICO_KEY, JSON.stringify([])); 
  } 

  if (!localStorage.getItem(this.OBSERVACOES_KEY)) { 
   localStorage.setItem(this.OBSERVACOES_KEY, JSON.stringify([])); 
  } 

  if (!localStorage.getItem(this.ANEXOS_KEY)) { 
   localStorage.setItem(this.ANEXOS_KEY, JSON.stringify([])); 
  } 

  if (!localStorage.getItem(this.USUARIOS_KEY)) { 
   localStorage.setItem(this.USUARIOS_KEY, JSON.stringify([ 
    {id: 1, username: 'admin', nome: 'Administrador', area: 'Geral'} 
   ])); 
  } 
 } 

 listarProtocolos() { 
  return JSON.parse(localStorage.getItem(this.STORAGE_KEY)) || []; 
 } 

 // ✅ ALTERAÇÃO: retorno com CLONE
 buscarProtocolo(protocolo) { 
  const protocolos = this.listarProtocolos(); 

  const protocoloBusca = String(protocolo).trim(); 

  const encontrado = protocolos.find(p => 
   String(p.protocolo).trim() === protocoloBusca
  ); 

  if (!encontrado) { 
   console.warn(`⚠️ Protocolo "${protocoloBusca}" não encontrado`); 
  } 

  return encontrado ? JSON.parse(JSON.stringify(encontrado)) : null; 
 } 

 salvarProtocolo(dados) { 

  const protocolos = this.listarProtocolos(); 
  const index = protocolos.findIndex(p => p.protocolo === dados.protocolo); 
  const agora = new Date().toISOString(); 

  // ✅ CORRIGIDO: bloco único (sem duplicação)
  if (index >= 0) { 

   const protocoloAntigo = {...protocolos[index]}; 

   protocolos[index] = { 
    ...protocolos[index], 
    ...dados, 
    ultima_atualizacao: agora, 
    data_ultima_atualizacao: agora 
   }; 

   this.registrarHistorico(dados.protocolo, protocoloAntigo, dados); 
  } 

  else { 

   dados.id = Date.now(); 
   dados.data_criacao = agora; 
   dados.criado_manualmente = dados.criado_manualmente || false; 

   // ✅ ALTERAÇÃO: salvar clone
   protocolos.push(JSON.parse(JSON.stringify(dados))); 
  } 

  localStorage.setItem(this.STORAGE_KEY, JSON.stringify(protocolos)); 

  return dados; 
 } 

 excluirProtocolo(protocolo) { 
  let protocolos = this.listarProtocolos(); 
  protocolos = protocolos.filter(p => p.protocolo !== protocolo); 
  localStorage.setItem(this.STORAGE_KEY, JSON.stringify(protocolos)); 
 } 

 registrarHistorico(protocolo, dadosAntigos, dadosNovos) { 

  const historico = JSON.parse(localStorage.getItem(this.HISTORICO_KEY)) || []; 
  const usuario = this.getUsuarioAtual(); 

  for (let campo in dadosNovos) { 

   if (dadosAntigos[campo] !== dadosNovos[campo]) { 

    historico.push({ 
     id: Date.now() + Math.random(), 
     protocolo: protocolo, 
     campo: campo, 
     valor_anterior: dadosAntigos[campo], 
     valor_novo: dadosNovos[campo], 
     usuario: usuario.nome, 
     data: new Date().toISOString() 
    }); 

   } 
  } 

  localStorage.setItem(this.HISTORICO_KEY, JSON.stringify(historico)); 
 } 

 listarHistorico(protocolo) { 
  const historico = JSON.parse(localStorage.getItem(this.HISTORICO_KEY)) || []; 
  return historico
   .filter(h => h.protocolo === protocolo)
   .sort((a, b) => new Date(b.data) - new Date(a.data)); 
 } 

 adicionarObservacao(protocolo, texto) { 
  const observacoes = JSON.parse(localStorage.getItem(this.OBSERVACOES_KEY)) || []; 
  const usuario = this.getUsuarioAtual(); 

  observacoes.push({ 
   id: Date.now(), 
   protocolo: protocolo, 
   texto: texto, 
   usuario: usuario.nome, 
   data: new Date().toISOString() 
  }); 

  localStorage.setItem(this.OBSERVACOES_KEY, JSON.stringify(observacoes)); 
 } 

 listarObservacoes(protocolo) { 
  const observacoes = JSON.parse(localStorage.getItem(this.OBSERVACOES_KEY)) || []; 
  return observacoes
   .filter(o => o.protocolo === protocolo)
   .sort((a, b) => new Date(b.data) - new Date(a.data)); 
 } 

 getUsuarioAtual() { 
  const usuarioAtual = sessionStorage.getItem('usuario_atual'); 
  if (usuarioAtual) { 
   return JSON.parse(usuarioAtual); 
  } 
  return {id: 1, username: 'admin', nome: 'Administrador', area: 'Geral'}; 
 } 

 setUsuarioAtual(usuario) { 
  sessionStorage.setItem('usuario_atual', JSON.stringify(usuario)); 
 } 

 importarProtocolos(registros) { 

  let novos = 0; 
  let atualizados = 0; 

  registros.forEach(registro => { 

   const existe = this.buscarProtocolo(registro.protocolo); 

   if (existe) { 

    const camposAtualizaveis = ['status', 'data_final', 'usuario', 'data_previsao']; 

    let atualizar = false; 

    camposAtualizaveis.forEach(campo => { 

     if (registro[campo] && registro[campo] !== existe[campo]) { 
      existe[campo] = registro[campo]; 
      atualizar = true; 
     } 

    }); 

    if (atualizar) { 
     this.salvarProtocolo(existe); 
     atualizados++; 
    } 

   } else { 
    this.salvarProtocolo(registro); 
    novos++; 
   } 

  }); 

  return { novos, atualizados }; 
 } 

 exportarBackup() { 

  const backup = { 
   protocolos: this.listarProtocolos(), 
   historico: JSON.parse(localStorage.getItem(this.HISTORICO_KEY)), 
   observacoes: JSON.parse(localStorage.getItem(this.OBSERVACOES_KEY)), 
   anexos: JSON.parse(localStorage.getItem(this.ANEXOS_KEY)), 
   data_backup: new Date().toISOString() 
  }; 

  const blob = new Blob([JSON.stringify(backup, null, 2)], {type: 'application/json'}); 
  const url = URL.createObjectURL(blob); 
  const link = document.createElement('a'); 
  link.href = url; 
  link.download = `crm-backup-${new Date().toISOString().split('T')[0]}.json`; 
  link.click(); 
 } 

 importarBackup(arquivo) { 

  return new Promise((resolve, reject) => { 

   const reader = new FileReader(); 

   reader.onload = (e) => { 
    try { 
     const backup = JSON.parse(e.target.result); 
     localStorage.setItem(this.STORAGE_KEY, JSON.stringify(backup.protocolos)); 
     localStorage.setItem(this.HISTORICO_KEY, JSON.stringify(backup.historico)); 
     localStorage.setItem(this.OBSERVACOES_KEY, JSON.stringify(backup.observacoes)); 
     localStorage.setItem(this.ANEXOS_KEY, JSON.stringify(backup.anexos)); 
     resolve(backup); 
    } catch (error) { 
     reject(error); 
    } 
   }; 

   reader.onerror = reject; 
   reader.readAsText(arquivo); 
  }); 
 } 
} 

const db = new LocalDatabase();
``