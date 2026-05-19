// =========================
// 🔹 UTIL
// =========================
function listarUsuarios() {
 return JSON.parse(localStorage.getItem('usuarios') || '[]');
}

// =========================
// 🔹 SALVAR USUÁRIO
// =========================
function salvarUsuario() {

 const nomeInput = document.getElementById('nome');
 const emailInput = document.getElementById('email');
 const perfilInput = document.getElementById('perfil');

 // ✅ valida existência dos campos
 if (!nomeInput || !emailInput || !perfilInput) {
  alert('Erro: campos não encontrados');
  return;
 }

 const nome = nomeInput.value.trim();
 const email = emailInput.value.trim().toLowerCase();
 const perfil = perfilInput.value;

 // ✅ valida preenchimento
 if (!nome || !email) {
  alert('Preencha todos os campos');
  return;
 }

 // ✅ valida email simples
 if (!email.includes('@')) {
  alert('Email inválido');
  return;
 }

 let usuarios = listarUsuarios();

 // ✅ evita duplicidade
 if (usuarios.some(u => u.email === email)) {
  alert('Este email já está cadastrado');
  return;
 }

 // ✅ adiciona usuário
 usuarios.push({ nome, email, perfil });

 localStorage.setItem('usuarios', JSON.stringify(usuarios));

 // ✅ limpa formulário
 nomeInput.value = '';
 emailInput.value = '';

 // ✅ atualiza lista
 renderizarUsuarios();
}

// =========================
// 🔹 EXCLUIR
// =========================
function excluirUsuario(email) {

 let usuarios = listarUsuarios();

 usuarios = usuarios.filter(u => u.email !== email);

 localStorage.setItem('usuarios', JSON.stringify(usuarios));

 renderizarUsuarios();
}

// =========================
// 🔹 LISTAR NA TELA
// =========================
function renderizarUsuarios() {

 const lista = listarUsuarios();
 const container = document.getElementById('listaUsuarios');

 if (!container) return;

 if (lista.length === 0) {
  container.innerHTML = '<p>Nenhum usuário cadastrado</p>';
  return;
 }

 container.innerHTML = lista.map(u => `
  <div class="flex justify-between items-center border p-3 mb-2 rounded">

   <div>
    <strong>${u.nome}</strong><br>
    <span>${u.email}</span><br>
    <span class="text-sm text-gray-500">${u.perfil}</span>
   </div>

   <button onclick="excluirUsuario('${u.email}')"
    class="bg-red-600 text-white px-3 py-1 rounded">
    Excluir
   </button>

  </div>
 `).join('');
}

// =========================
// 🔹 LOGOUT
// =========================
function logout() {
 localStorage.removeItem('usuarioLogado');
 window.location.href = 'login.html';
}

// =========================
// 🔹 INIT
// =========================
window.onload = function () {
 renderizarUsuarios();
}
``