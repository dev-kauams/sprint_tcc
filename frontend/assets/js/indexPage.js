// ============================================================
// portal (index.html) — JavaScript dinâmico COESIVO
// ============================================================

// ── Navegação entre seções ────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const links    = document.querySelectorAll('nav a.icon:not(#btnLogout)');
  const sections = document.querySelectorAll('main section.content-section');

  links.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const id = link.getAttribute('href').replace('#','');
      sections.forEach(s => s.classList.add('disable-section'));
      const target = document.getElementById(id);
      if (target) target.classList.remove('disable-section');
    });
  });
});

// ── Toast ─────────────────────────────────────────────────────
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[character]));
}

function toast(msg) {
  const el = document.getElementById('toast');
  if (el) {
    el.textContent  = msg;
    el.style.display = 'block';
    setTimeout(() => { el.style.display = 'none'; }, 3000);
  } else {
    alert(msg);
  }
}

// -- Recursos específicos do professor -- 
function inicializarRecursosProfessor() {
  if (usuarioLogado.id_nivel === 2) {
    // Botão de Criar Aula
    const containerAulas = document.querySelector('#aulas');
    if (containerAulas && !document.getElementById('btnCriarAulaTrigger')) {
      const btnAula = `<button id="btnCriarAulaTrigger" style="margin-bottom:20px; margin-right:10px; padding:10px 18px; background:#532B88; color:#fff; border:none; border-radius:8px; cursor:pointer; font-weight:bold;" onclick="abrirModalCriarAula()">Publicar Nova Aula</button>`;
      containerAulas.insertBefore(document.createRange().createContextualFragment(btnAula), containerAulas.firstChild);
    }

    // Botão de Criar Atividade
    const containerAtividades = document.querySelector('#atividades');
    if (containerAtividades && !document.getElementById('btnCriarAtividadeTrigger')) {
      const btnAtiv = `<button id="btnCriarAtividadeTrigger" style="margin-bottom:20px; padding:10px 18px; background: var(--bg-component-d); color:#fff; border:none; border-radius:8px; cursor:pointer; font-weight:bold;" onclick="abrirModalCriarAtividade()">Criar Nova Atividade</button>`;
      containerAtividades.insertBefore(document.createRange().createContextualFragment(btnAtiv), containerAtividades.firstChild);
    }

    const btnInscricao = document.getElementById('btnIngresso');
    if (btnInscricao) btnInscricao.style.display = 'none'; // Professor não se inscreve em turmas
  }
}

// ── Verificar sessão ──────────────────────────────────────────
let usuarioLogado = null;

async function init() {
  try {
    const resp = await fetch('/api/sessao', { credentials: 'include' });
    if (!resp.ok) { window.location.href = '/login'; return; }
    const data = await resp.json();
    if (!data.user) { window.location.href = '/login'; return; }
    
    if (data.user.id_nivel === 3) { window.location.href = '/dashboard'; return; }
    usuarioLogado = data.user;
    document.getElementById('username-info').textContent = data.user.nome;
    
    inicializarRecursosProfessor();
    carregarTurmas();
    carregarAulas();
    carregarAtividades();
    iniciarCalendario();
    carregarTarefas();
    
    // Regras estritas de exibição baseadas no nível
    const btnIngresso = document.getElementById('btnIngresso');
    if (usuarioLogado.id_nivel === 1) {
      if (btnIngresso) btnIngresso.style.display = 'block'; 
    }
  } catch { window.location.href = '/frontend/views/login.html'; }
}

// ── Logout ────────────────────────────────────────────────────
document.getElementById('btnLogout').addEventListener('click', async (e) => {
  e.preventDefault();
  await fetch('/api/logout', { method: 'POST', credentials: 'include' });
  window.location.href = '/login';
});

// ── TURMAS ────────────────────────────────────────────────────
async function carregarTurmas() {
  try {
    const resp   = await fetch('/api/turmas', { credentials: 'include' });
    const turmas = await resp.json();
    const grid   = document.getElementById('gridTurmas');

    if (!turmas.length) {
      grid.innerHTML = '<p style="color:#888;">Você não está matriculado em nenhuma turma.</p>';
      return;
    }

    grid.innerHTML = turmas.map(t => `
      <div class="card card-class">
      <img src="../assets/img/1920x1080.jpg" alt="Imagem da turma" class="card-class-image">
        <h3>${escapeHtml(t.nome_turma)}</h3>
        <p>${escapeHtml(t.descricao || 'Sem descrição')}</p>
        <p>Prof: ${escapeHtml(t.nome_professor || 'A definir')}</p>
        <button class="card-class-button">Ver mais informações</button>
      </div>`
    ).join('');
  } catch { toast('Erro ao carregar turmas.'); }

  const allCardClass = document.querySelectorAll('.card-class');
  allCardClass.forEach(card => {
    card.addEventListener('click', (event) => {
        if (event.target.tagName === 'BUTTON') { return; }
        card.classList.toggle('expanded');
    });
  });
}

// ── Modal ingresso  ──────
document.getElementById('btnIngresso').addEventListener('click', async () => {
  try {
    const resp   = await fetch('/api/turmas/disponiveis', { credentials: 'include' });
    const turmas = await resp.json();
    const select = document.getElementById('selectTurmaIngresso');
    select.innerHTML = '<option value="">Selecione...</option>' +
      turmas.map(t => `<option value="${t.id_turma}">${t.nome_turma}</option>`).join('');
    document.getElementById('modalIngresso').classList.add('open');
  } catch { toast('Erro ao carregar turmas.'); }
});

function fecharModalIngresso() {
  document.getElementById('modalIngresso').classList.remove('open');
}

document.getElementById('btnConfirmarIngresso').addEventListener('click', async () => {
  const id = document.getElementById('selectTurmaIngresso').value;
  if (!id) { toast('Selecione uma turma.'); return; }
  
  const btn = document.getElementById('btnConfirmarIngresso');
  const txtOriginal = btn.innerText;
  btn.disabled = true;
  btn.innerText = "⌛ Processando...";

  try {
    const resp = await fetch('/api/turmas/ingressar', {
      method: 'POST', 
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' }, 
      body: JSON.stringify({ id_turma: id }) 
    });
    
    const data = await resp.json();
    if (resp.ok) {
      alert(data.message || '🎉 Confirmado! Inscrição realizada com sucesso.');
      fecharModalIngresso();
      window.location.reload(); // Recarrega para mostrar novas lições e aulas da classe ingressada
    } else {
      alert(data.erro || 'Erro ao ingressar.');
    }
  } catch { 
    alert('Erro de comunicação.'); 
  } finally {
    btn.disabled = false;
    btn.innerText = txtOriginal;
  }
});

// ── AULAS ─────────────────────────────────────────────────────
async function carregarAulas() {
  try {
    const resp  = await fetch('/api/aulas', { credentials: 'include' });
    const lessons = await resp.json();
    const lista = document.getElementById('listaAulas');

    if (!lessons.length) {
      lista.innerHTML = '<p style="color:#888;">Nenhuma aula disponível.</p>';
      return;
    }

    lista.innerHTML = lessons.map(a => {
      const data = new Date(a.data_aula).toLocaleString('pt-BR');
      let acaoHtml = `
        <div class="buttons">
            <button onclick="ingressarAula()">Ingressar</button>
            <button onclick="adicionarCalendario()">Adicionar ao calendário</button>
        </div>`;
      if (usuarioLogado.id_nivel === 2) {
        acaoHtml += `<button style="background-color:#532B88; color:#fff; border:none; padding:10px; margin-top:10px; border-radius:5px; cursor:pointer;" onclick="fazerChamada(${a.id_aula}, '${escapeHtml(a.titulo)}')">Fazer Chamada</button>`;
      }

      return `
        <div class="card aula-card">
          <h3>${escapeHtml(a.titulo)}</h3>
          <div class="meta">
            <span>${data}</span>
            <span>${escapeHtml(a.nome_turma || '—')}</span>
          </div>
          <p class="conteudo">${escapeHtml(a.conteudo)}</p>
          ${acaoHtml}
        </div>`;
    }).join('');
  } catch { toast('Erro ao carregar aulas.'); }
}

function ingressarAula() {
  toast('Abrindo sala virtual... (Em desenvolvimento)');
}
function adicionarCalendario() {
  toast('Aula adicionada ao seu calendário!');
}

async function fazerChamada(idAula, titulo) {
  try {
    const [rPresenca, rAula] = await Promise.all([
      fetch(`/api/aulas/${idAula}/presencas`, { credentials: 'include' }),
      fetch(`/api/aulas/${idAula}`, { credentials: 'include' })
    ]);
    const listaPresenca = await rPresenca.json();
    const infoAula = await rAula.json();

    const rAlunos = await fetch(`/api/turmas/${infoAula.id_turma}/alunos`, { credentials: 'include' });
    const alunos = await rAlunos.json();

    document.getElementById('tituloModalPresenca').innerText = `Chamada: ${titulo}`;
    const tabela = document.getElementById('corpoTabelaPresenca');

    if (!alunos.length) {
      tabela.innerHTML = '<tr><td colspan="2" style="text-align:center; padding:15px; color:#999;">Nenhum aluno nesta turma.</td></tr>';
    } else {
      tabela.innerHTML = alunos.map(a => {
        const presencaAluno = listaPresenca.find(p => p.id_aluno === a.id_usuario);
        const status = presencaAluno ? presencaAluno.status : '';
        const btnPresenteCor = status === 'Presente' ? 'background-color:#2E7D32; color:white;' : 'background-color:#eee; color:#333;';
        const btnFaltaCor = status === 'Ausente' ? 'background-color:#E53935; color:white;' : 'background-color:#eee; color:#333;';
        
        return `
          <tr style="border-bottom: 1px solid #eee;">
            <td style="padding: 10px;"><strong>${escapeHtml(a.nome)}</strong></td>
            <td style="padding: 10px; display:flex; gap:10px;">
              <button onclick="salvarPresenca(${idAula}, ${a.id_usuario}, 'Presente', this)" style="border:none; border-radius:5px; padding:5px 12px; cursor:pointer; ${btnPresenteCor}">Presente</button>
              <button onclick="salvarPresenca(${idAula}, ${a.id_usuario}, 'Ausente', this)" style="border:none; border-radius:5px; padding:5px 12px; cursor:pointer; ${btnFaltaCor}">Falta</button>
            </td>
          </tr>`;
      }).join('');
    }

    document.getElementById('modalPresenca').style.display = 'block';
  } catch(e) {
    console.error(e);
    toast('Erro ao carregar dados da chamada.');
  }
}

async function salvarPresenca(idAula, idAluno, status, btn) {
  try {
    const resp = await fetch(`/api/aulas/${idAula}/presenca`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ id_aluno: idAluno, status: status })
    });
    if (resp.ok) {
      toast('Presença registrada!');
      const row = btn.parentNode;
      Array.from(row.querySelectorAll('button')).forEach(b => {
         b.style.backgroundColor = '#eee';
         b.style.color = '#333';
      });
      btn.style.backgroundColor = status === 'Presente' ? '#2E7D32' : '#E53935';
      btn.style.color = 'white';
    } else {
      toast('Erro ao registrar.');
    }
  } catch {
    toast('Erro de comunicação.');
  }
}

// ── ATIVIDADES ────────────────────────────────────────────────
async function carregarAtividades() {
  try {
    const resp       = await fetch('/api/atividades', { credentials: 'include' });
    const atividades = await resp.json();
    const lista      = document.getElementById('listaAtividades');

    if (!atividades.length) {
      lista.innerHTML = '<p style="color:#888;">Nenhuma atividade disponível.</p>';
      return;
    }

    lista.innerHTML = atividades.map(at => {
      const prazo = new Date(at.prazo).toLocaleDateString('pt-BR');
      const vencida = new Date(at.prazo) < new Date();
      const atividadeCard = document.querySelector('atividade-card')

      let acaoHtml = '';

      if (usuarioLogado.id_nivel === 1) { 
        if (at.entregue === 1) {
          acaoHtml = '<span class="text-concluido" style="color:#2E7D32; font-weight:700;">Concluída</span>';
        } else if (vencida) {
          acaoHtml = ''
        } else {
          
          acaoHtml = `<button style="background-color: var(--bg-component-d); color: white; padding: 10px 14px; border: none; border-radius: var(--br-base); cursor: pointer;" onclick="marcarComoConcluida(${at.id_atividade}, this)">Marcar como Concluída</button>`;
          
          
        }
      } else if (usuarioLogado.id_nivel === 2) {
        acaoHtml = `<button style="background-color:#532B88; color:#fff;" onclick="verRelatorioEntregas(${at.id_atividade}, '${at.titulo}')">Ver Entregas</button>`;
      } else {
        acaoHtml = '<span style="color:#666; font-size:0.85rem;">Modo Visualização</span>';
      }

      return `
        <div class="atividade-card" style="border: 1px solid ${vencida ? '#E53935' : '#2E7D32 '}">
          <h3>${escapeHtml(at.titulo)}</h3>
          <div class="meta">
            <div class="meta-info">
              <span>Prazo: ${prazo}</span>
              <span>Matéria: ${escapeHtml(at.nome_materia || '—')}</span>
              <span>Turma: ${escapeHtml(at.nome_turma || '—')}</span>
            </div>
            ${acaoHtml}
          </div>
          ${at.descricao ? `<p class="conteudo">${escapeHtml(at.descricao)}</p>` : ''}
          ${(vencida && usuarioLogado.id_nivel === 1 && at.entregue !== 1) ? '<span style="font-size:.75rem;color:#E53935;font-weight:700;">PRAZO ENCERRADO</span>' : ''}
        </div>`;

        
    }).join('');
  } catch { toast('Erro ao carregar atividades.'); }
}


async function marcarComoConcluida(id_atividade, botaoElemento) {
  if (!confirm("Deseja marcar esta atividade como concluída?")) return;


  const textoOriginal = botaoElemento.innerText;
  botaoElemento.disabled = true;
  botaoElemento.innerText = "Salvando...";
  botaoElemento.style.backgroundColor = "#777";

  try {
    const resp = await fetch(`/api/atividades/${id_atividade}/entregar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include' 
    });

    const d = await resp.json();

    if (resp.ok || d.success) {
      alert("✅ CONFIRMAÇÃO: Atividade marcada como concluída com sucesso!");
      carregarAtividades(); // Atualiza a tela na hora
    } else {
      alert(d.erro || "Erro ao computar conclusão.");
      botaoElemento.disabled = false;
      botaoElemento.innerText = textoOriginal;
      botaoElemento.style.backgroundColor = "#2b5788";
    }
  } catch (err) {
    console.error(err);
    alert("Erro de conexão ao salvar.");
    // Destrava o botão em caso de erro de rede/servidor fora do ar
    botaoElemento.disabled = false;
    botaoElemento.innerText = textoOriginal;
    botaoElemento.style.backgroundColor = "#2b5788";
  }
}

// ── TAREFAS NA SIDEBAR DO CALENDÁRIO ─────────────────────────
async function carregarTarefas() {
  try {
    const resp       = await fetch('/api/atividades', { credentials: 'include' });
    const atividades = await resp.json();
    const lista      = document.getElementById('listaTarefas');

    if (!atividades.length) { lista.innerHTML = '<li style="opacity:.6;">Nenhuma tarefa.</li>'; return; }

    lista.innerHTML = atividades.slice(0, 6).map(at => {
      const prazo = new Date(at.prazo).toLocaleDateString('pt-BR');
      return `<li>${escapeHtml(at.titulo)} | ${prazo}</li>`;
    }).join('');
  } catch { /* silencioso */ }
}

// ── CALENDÁRIO DINÂMICO ───────────────────────────────────────
let calMes, calAno;

function iniciarCalendario() {
  const hoje = new Date();
  calMes = hoje.getMonth();
  calAno = hoje.getFullYear();
  renderizarCalendario();
}

function renderizarCalendario() {
  const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho',
                 'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  document.getElementById('labelMes').textContent = `${meses[calMes]} ${calAno}`;

  const corpo = document.getElementById('corpoCalendario');
  const hoje  = new Date();
  const primeiro = new Date(calAno, calMes, 1).getDay();
  const diasNoMes = new Date(calAno, calMes + 1, 0).getDate();

  let html = '<tr>';
  let dia  = 1;
  let col = primeiro;

  for (let i = 0; i < primeiro; i++) html += '<td class="prev-month"></td>';

  while (dia <= diasNoMes) {
    const isHoje = dia === hoje.getDate() && calMes === hoje.getMonth() && calAno === hoje.getFullYear();
    html += `<td class="${isHoje ? 'today' : ''}">${dia}</td>`;
    col++;
    if (col === 7 && dia < diasNoMes) { html += '</tr><tr>'; col = 0; }
    dia++;
  }
  while (col < 7 && col > 0) { html += '<td class="prev-month"></td>'; col++; }
  html += '</tr>';

  corpo.innerHTML = html;
}

document.getElementById('btnPrevMes').addEventListener('click', () => {
  calMes--; if (calMes < 0) { calMes = 11; calAno--; }
  renderizarCalendario();
});
document.getElementById('btnProxMes').addEventListener('click', () => {
  calMes++; if (calMes > 11) { calMes = 0; calAno++; }
  renderizarCalendario();
});

// ── CHAT ─────────────────────────────────────────────────────
let idGurupoSelecionado = null;

document.getElementById('btnEnviarMsg').addEventListener('click', enviarMensagem);
document.getElementById('chatInput').addEventListener('keypress', e => {
  if (e.key === 'Enter') enviarMensagem();
});

document.getElementById('buttonSidebar').addEventListener('click', () => {
  const sidebar = document.querySelector('.gurupos-sidebar');
  sidebar.classList.toggle('open-sidebar');
});

async function enviarMensagem() {
  const input = document.getElementById('chatInput');
  const texto = input.value.trim();
  if (!texto || !idGurupoSelecionado) return;
  try {
    const resp = await fetch(`/api/gurupos/${idGurupoSelecionado}/mensagens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ mensagem: texto })
    });
    const data = await resp.json();
    if (!resp.ok) return toast(data.erro || 'Erro ao enviar mensagem.');
    input.value = '';
    await carregarMensagensGurupo();
  } catch { toast('Erro de comunicação com o servidor.'); }
}

async function carregarMensagensGurupo() {
  if (!idGurupoSelecionado) return;
  try {
    const resp = await fetch(`/api/gurupos/${idGurupoSelecionado}/mensagens`, { credentials: 'include' });
    const mensagens = await resp.json();
    if (!resp.ok) return toast(mensagens.erro || 'Erro ao carregar mensagens.');
    const content = document.getElementById('chatContent');
    content.innerHTML = mensagens.length ? mensagens.map(mensagem => `
      <div class="message ${mensagem.id_usuario === usuarioLogado.id_usuario ? 'outgoing' : 'incoming'}">
        <div class="bubble-group">
          <span class="username">${escapeHtml(mensagem.nome)}</span>
          <div class="bubble">${escapeHtml(mensagem.mensagem)}</div>
        </div>
      </div>`).join('') : '<p class="text-center text-muted small">Nenhuma mensagem ainda.</p>';
    content.scrollTop = content.scrollHeight;
  } catch { toast('Erro de comunicação com o servidor.'); }
}

async function carregarMeusGurupos() {
  try {
    const resp = await fetch('/api/gurupos', { credentials: 'include' });
    const gurupos = await resp.json();
    const container = document.getElementById('listaDeGurupos');
    if (!container) return;
    container.innerHTML = '';

    if (!gurupos || gurupos.length === 0) {
      container.innerHTML = '<p class="text-muted small text-center p-3">Você não faz parte de nenhum Gurupo.</p>';
      return;
    }

    gurupos.forEach(g => {
      container.innerHTML += `
        <button class="btn btn-sm btn-light text-start p-2 border-bottom d-flex justify-content-between align-items-center" 
                data-id="${escapeHtml(g.id_gurupo)}"
                style="width: 100%; text-align: left; margin-bottom: 2px; border: 1px solid #eee; border-radius:4px;">
          <div>
            <span style="display:block; font-weight:600; font-size:13px;"># ${escapeHtml(g.nome)}</span>
            <small style="font-size:10px; color:#999;">Cód: ${escapeHtml(g.codigo_acesso)}</small>
          </div>
          <i class="bi bi-chevron-right small text-muted"></i>
        </button>`;
      container.lastElementChild.addEventListener('click', () => selecionarGurupo(g.id_gurupo, g.nome, g.codigo_acesso));
    });
  } catch (err) {
    console.error('Erro ao buscar Gurupos:', err);
  }
}

function selecionarGurupo(id, nome, codigo) {
  idGurupoSelecionado = id;
  document.getElementById('nomeGurupoAtivo').innerText = `# ${nome} (Código: ${codigo})`;

  const inputChat = document.getElementById('chatInput');
  const btnEnviar = document.getElementById('btnEnviarMsg');

  inputChat.disabled = false;
  inputChat.placeholder = `Conversar em # ${nome}...`;
  btnEnviar.disabled = false;

  const chatContent = document.getElementById('chatContent');
  chatContent.innerHTML = `
    <div class="text-center text-muted small my-3">Você entrou no canal de conversa histórico de ${escapeHtml(nome)}</div>
    <div class="message incoming">
      <img src="/assets/img/profile-pic-card.jpg" alt="Avatar" class="avatar">
      <div class="bubble-group">
        <span class="username">Sistema Gurus</span>
        <div class="bubble">Bem-vindo ao canal privado! Use o código <strong>${escapeHtml(codigo)}</strong> para convidar seus amigos da turma.</div>
      </div>
    </div>`;
  carregarMensagensGurupo();
}

async function entrarEmGurupo() {
  const codigo = document.getElementById('inputCodigoGurupo').value.trim();
  if (!codigo) {
    toast('Digite um código para entrar no Gurupo.');
    return;
  }

  try {
    const resp = await fetch('/api/gurupos/entrar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ codigo })
    });

    const data = await resp.json();
    if (resp.ok) {
      toast('Você entrou no Gurupo!');
      document.getElementById('inputCodigoGurupo').value = '';
      carregarMeusGurupos();
    } else {
      toast(data.erro || 'Código inválido ou expirado.');
    }
  } catch {
    toast('Erro ao conectar ao servidor.');
  }
}

async function criarNovoGurupo() {
  const nome = document.getElementById('inputNomeGurupo').value.trim();
  if (!nome) {
    toast('Digite um nome para o Gurupo.');
    return;
  }

  try {
    const resp = await fetch('/api/gurupos/criar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ nome })
    });

    const data = await resp.json();
    if (resp.ok) {
      toast('Gurupo criado com sucesso!');
      document.getElementById('inputNomeGurupo').value = '';
      carregarMeusGurupos();
    } else {
      toast(data.erro || 'Erro ao criar Gurupo.');
    }
  } catch {
    toast('Erro de comunicação com o servidor.');
  }
}

// ── OPERAÇÕES DE AULA DO PROFESSOR ───────────────────────────
async function abrirModalCriarAula() {
  try {
    const resp = await fetch('/api/turmas', { credentials: 'include' });
    const turmas = await resp.json();
    
    const select = document.getElementById('regAulaTurma');
    select.innerHTML = '<option value="">Selecione uma de suas turmas...</option>' + 
      turmas.map(t => `<option value="${t.id_turma}">${t.nome_turma}</option>`).join('');
    
    document.getElementById('modalCriarAula').style.display = 'block';
  } catch {
    toast('Erro ao preparar formulário de criação.');
  }
}

async function salvarNovaAula() {
  const btnSalvar = document.querySelector("#modalCriarAula button[onclick='salvarNovaAula()']");
  const body = {
    id_turma:  document.getElementById('regAulaTurma').value,
    titulo:    document.getElementById('regAulaTitulo').value.trim(),
    conteudo:  document.getElementById('regAulaConteudo').value.trim(),
    data_aula: document.getElementById('regAulaData').value
  };

  if (!body.id_turma || !body.titulo || !body.data_aula) {
    alert('Por favor, preencha todos os campos obrigatórios.');
    return;
  }

  const textoOriginal = btnSalvar.innerText;
  btnSalvar.disabled = true;
  btnSalvar.innerText = "⌛ Publicando aula...";

  try {
    const resp = await fetch('/api/aulas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await resp.json();
    
    if (resp.ok) {
      alert('✅ CONFIRMAÇÃO: Aula publicada com sucesso!');
      document.getElementById('modalCriarAula').style.display = 'none';
      document.getElementById('regAulaTitulo').value = "";
      document.getElementById('regAulaConteudo').value = "";
      document.getElementById('regAulaData').value = "";
      carregarAulas();
    } else {
      alert(data.erro || 'Erro ao publicar aula.');
    }
  } catch {
    alert('Erro de comunicação.');
  } finally {
    btnSalvar.disabled = false;
    btnSalvar.innerText = textoOriginal;
  }
}

// ── OPERAÇÕES DE ATIVIDADE DO PROFESSOR ─────────────────
async function abrirModalCriarAtividade() {
  try {
    const [respTurmas, respMaterias] = await Promise.all([
      fetch('/api/turmas', { credentials: 'include' }),
      fetch('/api/materias', { credentials: 'include' })
    ]);
    const turmas = await respTurmas.json();
    const materias = await respMaterias.json();
    
    const selectT = document.getElementById('regAtivTurma');
    selectT.innerHTML = '<option value="">Selecione uma turma...</option>' + 
      turmas.map(t => `<option value="${t.id_turma}">${t.nome_turma}</option>`).join('');

    const selectM = document.getElementById('regAtivMateria');
    if (selectM) {
      selectM.innerHTML = '<option value="">Selecione a matéria...</option>' + 
        materias.map(m => `<option value="${m.id_materia}">${m.nome_materia}</option>`).join('');
    }
    
    document.getElementById('modalCriarAtividade').style.display = 'block';
  } catch {
    toast('Erro ao preparar formulário.');
  }
}

async function salvarNovaAtividade() {
  const btnSalvar = document.querySelector("#modalCriarAtividade button[onclick='salvarNovaAtividade()']");
  const body = {
    id_turma:   document.getElementById('regAtivTurma').value,
    titulo:     document.getElementById('regAtivTitulo').value.trim(),
    descricao:  document.getElementById('regAtivDesc').value.trim(),
    prazo:      document.getElementById('regAtivPrazo').value,
    id_materia: document.getElementById('regAtivMateria') ? document.getElementById('regAtivMateria').value : 1 
  };

  if (!body.id_turma || !body.titulo || !body.prazo || !body.id_materia) {
    alert('Por favor, preencha todos os campos obrigatórios.');
    return;
  }

  const textoOriginal = btnSalvar.innerText;
  btnSalvar.disabled = true;
  btnSalvar.innerText = "⌛ Criando Atividade...";

  try {
    const resp = await fetch('/api/atividades', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await resp.json();
    
    if (resp.ok) {
      alert('✅ CONFIRMAÇÃO: Atividade criada e anexada à turma!');
      document.getElementById('modalCriarAtividade').style.display = 'none';
      document.getElementById('regAtivTitulo').value = "";
      document.getElementById('regAtivDesc').value = "";
      document.getElementById('regAtivPrazo').value = "";
      carregarAtividades();
    } else {
      alert(data.erro || 'Erro ao criar atividade.');
    }
  } catch {
    alert('Erro ao se conectar com o servidor.');
  } finally {
    btnSalvar.disabled = false;
    btnSalvar.innerText = textoOriginal;
  }
}

async function verRelatorioEntregas(idAtividade, tituloAtividade) {
  try {
    const resp = await fetch(`/api/atividades/${idAtividade}/entregas`, { credentials: 'include' });
    const entregas = await resp.json();

    document.getElementById('tituloModalRelatorio').innerText = `Entregas de: ${tituloAtividade}`;
    const tabela = document.getElementById('corpoTabelaRelatorio');

    if (!entregas.length) {
      tabela.innerHTML = '<tr><td colspan="3" style="text-align:center; padding:15px; color:#999;">Nenhum aluno vinculado ou com entregas.</td></tr>';
    } else {
      tabela.innerHTML = entregas.map(e => {
        const badgeStatus = e.entregue === 1 
          ? `<span style="color:#2E7D32; font-weight:bold;">🟢 Concluído</span>` 
          : `<span style="color:#E53935; font-weight:bold;">🔴 Pendente</span>`;
        const dataStatus = e.entregue_em ? new Date(e.entregue_em).toLocaleString('pt-BR') : '—';
        
        return `
          <tr style="border-bottom: 1px solid #eee;">
            <td style="padding: 10px;"><strong>${e.nome_aluno}</strong><br><small style="color:#777;">${e.email_aluno}</small></td>
            <td style="padding: 10px;">${badgeStatus}</td>
            <td style="padding: 10px;">${dataStatus}</td>
          </tr>`;
      }).join('');
    }

    document.getElementById('modalRelatorioEntregas').style.display = 'block';
  } catch {
    toast('Erro ao buscar o relatório consolidado.');
  }
}

// ── Iniciar ───────────────────────────────────────────────────
init();