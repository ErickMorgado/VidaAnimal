import { pedir } from './api.js'

export function paginaTipos() {
  return `
    <section class="bloco">
      <p class="etiqueta">Área interna</p><h1>Tipos de animal</h1>
      <p class="introducao">Mantenha as categorias de animais atendidos pela ONG.</p>
      <p class="aviso" id="aviso-tipos" role="status"></p>
      <form class="formulario" id="form-tipo">
        <input type="hidden" name="id_animal_tipo" />
        <label for="tipo-nome">Nome</label><input id="tipo-nome" name="nome" maxlength="80" required />
        <label for="tipo-descricao">Descrição</label><input id="tipo-descricao" name="descricao" maxlength="255" />
        <div class="acoes-formulario"><button id="salvar-tipo">Cadastrar tipo</button><button type="button" class="secundario" id="cancelar-tipo" hidden>Cancelar edição</button></div>
      </form>
      <h2 class="titulo-lista">Tipos cadastrados</h2>
      <div class="tabela-wrap"><table><thead><tr><th>Nome</th><th>Descrição</th><th>Ações</th></tr></thead><tbody id="linhas-tipos"><tr><td colspan="3">Carregando...</td></tr></tbody></table></div>
    </section>`
}

export function paginaRacas() {
  return `
    <section class="bloco">
      <p class="etiqueta">Área interna</p><h1>Raças</h1>
      <p class="introducao">Cada raça pertence a um tipo de animal.</p>
      <p class="aviso" id="aviso-racas" role="status"></p>
      <form class="formulario" id="form-raca">
        <input type="hidden" name="id_animal_raca" />
        <label for="raca-tipo">Tipo</label><select id="raca-tipo" name="id_animal_tipo" required><option value="">Carregando tipos...</option></select>
        <label for="raca-nome">Nome</label><input id="raca-nome" name="nome" maxlength="100" required />
        <label for="raca-descricao">Descrição</label><input id="raca-descricao" name="descricao" maxlength="255" />
        <div class="acoes-formulario"><button id="salvar-raca">Cadastrar raça</button><button type="button" class="secundario" id="cancelar-raca" hidden>Cancelar edição</button></div>
      </form>
      <h2 class="titulo-lista">Raças cadastradas</h2>
      <div class="tabela-wrap"><table><thead><tr><th>Nome</th><th>Tipo</th><th>Descrição</th><th>Ações</th></tr></thead><tbody id="linhas-racas"><tr><td colspan="4">Carregando...</td></tr></tbody></table></div>
    </section>`
}

export function paginaAnimaisAdmin() {
  return `
    <section class="bloco">
      <p class="etiqueta">Área interna</p><h1>Animais do abrigo</h1>
      <p class="introducao">Cadastre e atualize os animais. Os que têm data de saída continuam nesta lista interna.</p>
      <p class="aviso" id="aviso-animais-admin" role="status"></p>
      <form class="formulario" id="form-animal">
        <input type="hidden" name="id_animal" />
        <label for="animal-nome">Nome</label><input id="animal-nome" name="nome" maxlength="100" required />
        <label for="animal-tipo">Tipo</label><select id="animal-tipo" name="id_animal_tipo" required><option value="">Carregando tipos...</option></select>
        <label for="animal-raca">Raça</label><select id="animal-raca" name="id_animal_raca"><option value="">Sem raça definida / não informada</option></select>
        <label for="animal-descricao">Descrição</label><textarea id="animal-descricao" name="descricao" rows="3"></textarea>
        <label for="animal-imagem">Link da imagem</label><input id="animal-imagem" name="imagem_url" type="url" maxlength="255" placeholder="https://..." />
        <label for="animal-entrada">Data de entrada</label><input id="animal-entrada" name="data_entrada" type="date" required />
        <label for="animal-saida">Data de saída (opcional)</label><input id="animal-saida" name="data_saida" type="date" />
        <label class="linha-checkbox"><input id="animal-ativo" name="ativo" type="checkbox" checked /> Cadastro ativo</label>
        <div class="acoes-formulario"><button id="salvar-animal">Cadastrar animal</button><button type="button" class="secundario" id="cancelar-animal" hidden>Cancelar edição</button></div>
      </form>
      <h2 class="titulo-lista">Todos os animais</h2>
      <div class="tabela-wrap"><table><thead><tr><th>Nome</th><th>Tipo / raça</th><th>Entrada</th><th>Saída</th><th>Status</th><th>Ações</th></tr></thead><tbody id="linhas-animais-admin"><tr><td colspan="6">Carregando...</td></tr></tbody></table></div>
    </section>`
}

export function paginaApadrinhamentos() {
  return `
    <section class="bloco">
      <p class="etiqueta">Área interna</p><h1>Apadrinhamentos</h1>
      <p class="introducao">Vincule doadores a animais disponíveis e encerre o vínculo quando necessário.</p>
      <p class="aviso" id="aviso-apadrinhamentos" role="status"></p>
      <form class="formulario" id="form-apadrinhamento">
        <label for="apadrinhamento-doador">Doador</label><select id="apadrinhamento-doador" name="id_doador" required><option value="">Carregando doadores...</option></select>
        <label for="apadrinhamento-animal">Animal disponível</label><select id="apadrinhamento-animal" name="id_animal" required><option value="">Carregando animais...</option></select>
        <label for="apadrinhamento-inicio">Data de início</label><input id="apadrinhamento-inicio" name="data_inicio" type="date" required />
        <div class="acoes-formulario"><button type="submit" id="salvar-apadrinhamento">Registrar apadrinhamento</button></div>
      </form>
      <h2 class="titulo-lista">Vínculos cadastrados</h2>
      <div class="tabela-wrap"><table><thead><tr><th>Doador</th><th>Animal</th><th>Início</th><th>Fim</th><th>Status</th><th>Ações</th></tr></thead><tbody id="linhas-apadrinhamentos"><tr><td colspan="6">Carregando...</td></tr></tbody></table></div>
    </section>`
}

export function iniciarTipos(aoExpirar) {
  const form = document.querySelector('#form-tipo')
  if (!form) return
  const aviso = document.querySelector('#aviso-tipos')
  const corpo = document.querySelector('#linhas-tipos')
  const campoId = form.elements.namedItem('id_animal_tipo')
  const botaoSalvar = document.querySelector('#salvar-tipo')
  const botaoCancelar = document.querySelector('#cancelar-tipo')
  let itens = []
  let editando = null

  async function carregar() {
    try {
      itens = await pedir('/tipos', { comToken: true })
      corpo.innerHTML = itens.length ? itens.map((item) => `<tr><td>${esc(item.nome)}</td><td>${esc(item.descricao || '—')}</td><td class="acoes-linha"><button class="secundario pequeno" data-acao="editar" data-id="${item.id_animal_tipo}">Editar</button> <button class="perigo pequeno" data-acao="excluir" data-id="${item.id_animal_tipo}">Excluir</button></td></tr>`).join('') : '<tr><td colspan="3">Nenhum tipo cadastrado.</td></tr>'
    } catch (erro) { if (erro.status === 401) return aoExpirar(); aviso.textContent = erro.message }
  }
  function resetar() { form.reset(); campoId.value = ''; editando = null; botaoSalvar.textContent = 'Cadastrar tipo'; botaoCancelar.hidden = true }
  botaoCancelar.addEventListener('click', () => { resetar(); aviso.textContent = '' })
  form.addEventListener('submit', async (evento) => {
    evento.preventDefault()
    const dados = Object.fromEntries(new FormData(form))
    if (!dados.nome.trim()) { aviso.textContent = 'Informe o nome do tipo.'; return }
    botaoSalvar.disabled = true
    try {
      await pedir(editando ? `/tipos/${editando}` : '/tipos', { metodo: editando ? 'PUT' : 'POST', corpo: dados, comToken: true })
      notificar(aviso, editando ? 'Tipo atualizado.' : 'Tipo cadastrado.', true); resetar(); await carregar()
    } catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
    finally { botaoSalvar.disabled = false }
  })
  corpo.addEventListener('click', async (evento) => {
    const botao = evento.target.closest('[data-acao]'); if (!botao) return
    const id = botao.dataset.id
    if (botao.dataset.acao === 'editar') {
      try { const item = await pedir(`/tipos/${id}`, { comToken: true }); editando = id; campoId.value = id; form.elements.namedItem('nome').value = item.nome; form.elements.namedItem('descricao').value = item.descricao || ''; botaoSalvar.textContent = 'Salvar alterações'; botaoCancelar.hidden = false; form.elements.namedItem('nome').focus() }
      catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
      return
    }
    const item = itens.find((registro) => String(registro.id_animal_tipo) === id)
    if (!window.confirm(`Excluir o tipo ${item?.nome || 'selecionado'}?`)) return
    try { await pedir(`/tipos/${id}`, { metodo: 'DELETE', comToken: true }); notificar(aviso, 'Tipo excluído.', true); await carregar() }
    catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
  })
  carregar()
}

export function iniciarRacas(aoExpirar) {
  const form = document.querySelector('#form-raca')
  if (!form) return
  const aviso = document.querySelector('#aviso-racas')
  const corpo = document.querySelector('#linhas-racas')
  const campoId = form.elements.namedItem('id_animal_raca')
  const campoTipo = form.elements.namedItem('id_animal_tipo')
  const botaoSalvar = document.querySelector('#salvar-raca')
  const botaoCancelar = document.querySelector('#cancelar-raca')
  let tipos = []; let itens = []; let editando = null

  async function carregar() {
    try {
      [tipos, itens] = await Promise.all([pedir('/tipos', { comToken: true }), pedir('/racas', { comToken: true })])
      preencherTipos(campoTipo, tipos, 'Selecione um tipo')
      corpo.innerHTML = itens.length ? itens.map((item) => `<tr><td>${esc(item.nome)}</td><td>${esc(item.tipo)}</td><td>${esc(item.descricao || '—')}</td><td class="acoes-linha"><button class="secundario pequeno" data-acao="editar" data-id="${item.id_animal_raca}">Editar</button> <button class="perigo pequeno" data-acao="excluir" data-id="${item.id_animal_raca}">Excluir</button></td></tr>`).join('') : '<tr><td colspan="4">Nenhuma raça cadastrada.</td></tr>'
    } catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
  }
  function resetar() { form.reset(); campoId.value = ''; editando = null; botaoSalvar.textContent = 'Cadastrar raça'; botaoCancelar.hidden = true }
  botaoCancelar.addEventListener('click', () => { resetar(); aviso.textContent = '' })
  form.addEventListener('submit', async (evento) => {
    evento.preventDefault(); const dados = Object.fromEntries(new FormData(form))
    if (!dados.nome.trim() || !dados.id_animal_tipo) { aviso.textContent = 'Informe o tipo e o nome da raça.'; return }
    botaoSalvar.disabled = true
    try { await pedir(editando ? `/racas/${editando}` : '/racas', { metodo: editando ? 'PUT' : 'POST', corpo: dados, comToken: true }); notificar(aviso, editando ? 'Raça atualizada.' : 'Raça cadastrada.', true); resetar(); await carregar() }
    catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
    finally { botaoSalvar.disabled = false }
  })
  corpo.addEventListener('click', async (evento) => {
    const botao = evento.target.closest('[data-acao]'); if (!botao) return
    const id = botao.dataset.id
    if (botao.dataset.acao === 'editar') {
      try { const item = await pedir(`/racas/${id}`, { comToken: true }); editando = id; campoId.value = id; campoTipo.value = item.id_animal_tipo; form.elements.namedItem('nome').value = item.nome; form.elements.namedItem('descricao').value = item.descricao || ''; botaoSalvar.textContent = 'Salvar alterações'; botaoCancelar.hidden = false; form.elements.namedItem('nome').focus() }
      catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
      return
    }
    const item = itens.find((registro) => String(registro.id_animal_raca) === id)
    if (!window.confirm(`Excluir a raça ${item?.nome || 'selecionada'}?`)) return
    try { await pedir(`/racas/${id}`, { metodo: 'DELETE', comToken: true }); notificar(aviso, 'Raça excluída.', true); await carregar() }
    catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
  })
  carregar()
}

export function iniciarAnimaisAdmin(aoExpirar) {
  const form = document.querySelector('#form-animal')
  if (!form) return
  const aviso = document.querySelector('#aviso-animais-admin')
  const corpo = document.querySelector('#linhas-animais-admin')
  const campoId = form.elements.namedItem('id_animal')
  const campoTipo = form.elements.namedItem('id_animal_tipo')
  const campoRaca = form.elements.namedItem('id_animal_raca')
  const botaoSalvar = document.querySelector('#salvar-animal')
  const botaoCancelar = document.querySelector('#cancelar-animal')
  let tipos = []; let racas = []; let itens = []; let editando = null

  function preencherRacas(tipoId, selecionada = '') {
    const disponiveis = racas.filter((raca) => String(raca.id_animal_tipo) === String(tipoId))
    campoRaca.innerHTML = '<option value="">Sem raça definida / não informada</option>' + disponiveis.map((raca) => `<option value="${raca.id_animal_raca}">${esc(raca.nome)}</option>`).join('')
    campoRaca.value = selecionada ? String(selecionada) : ''
  }
  async function carregar() {
    try {
      [tipos, racas, itens] = await Promise.all([
        pedir('/tipos', { comToken: true }), pedir('/racas', { comToken: true }), pedir('/animais/gerenciar', { comToken: true }),
      ])
      preencherTipos(campoTipo, tipos, 'Selecione um tipo')
      preencherRacas(campoTipo.value)
      corpo.innerHTML = itens.length ? itens.map((item) => `<tr><td>${esc(item.nome)}${item.imagem_url ? `<br><a href="${esc(item.imagem_url)}" target="_blank" rel="noopener noreferrer">Abrir foto</a>` : ''}</td><td>${esc(item.tipo)}${item.raca ? ` · ${esc(item.raca)}` : ''}</td><td>${dataBR(item.data_entrada)}</td><td>${dataBR(item.data_saida)}</td><td>${item.ativo ? 'Ativo' : 'Inativo'}</td><td class="acoes-linha"><button class="secundario pequeno" data-acao="editar" data-id="${item.id_animal}">Editar</button> <button class="perigo pequeno" data-acao="excluir" data-id="${item.id_animal}">Excluir</button></td></tr>`).join('') : '<tr><td colspan="6">Nenhum animal cadastrado.</td></tr>'
    } catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
  }
  campoTipo.addEventListener('change', () => preencherRacas(campoTipo.value))
  function resetar() { form.reset(); campoId.value = ''; editando = null; form.elements.namedItem('ativo').checked = true; botaoSalvar.textContent = 'Cadastrar animal'; botaoCancelar.hidden = true; preencherRacas(campoTipo.value) }
  botaoCancelar.addEventListener('click', () => { resetar(); aviso.textContent = '' })
  form.addEventListener('submit', async (evento) => {
    evento.preventDefault()
    const dados = Object.fromEntries(new FormData(form))
    dados.id_animal_tipo = Number(dados.id_animal_tipo)
    dados.id_animal_raca = dados.id_animal_raca ? Number(dados.id_animal_raca) : null
    dados.descricao = dados.descricao.trim() || null
    dados.imagem_url = dados.imagem_url.trim() || null
    dados.data_saida = dados.data_saida || null
    dados.ativo = form.elements.namedItem('ativo').checked
    if (dados.data_saida && dados.data_saida < dados.data_entrada) { notificar(aviso, 'A data de saída não pode ser anterior à data de entrada.'); return }
    botaoSalvar.disabled = true
    try { await pedir(editando ? `/animais/${editando}` : '/animais', { metodo: editando ? 'PUT' : 'POST', corpo: dados, comToken: true }); notificar(aviso, editando ? 'Animal atualizado.' : 'Animal cadastrado.', true); resetar(); await carregar() }
    catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
    finally { botaoSalvar.disabled = false }
  })
  corpo.addEventListener('click', async (evento) => {
    const botao = evento.target.closest('[data-acao]'); if (!botao) return
    const id = botao.dataset.id
    if (botao.dataset.acao === 'editar') {
      try { const animal = await pedir(`/animais/${id}`, { comToken: true }); editando = id; campoId.value = id; form.elements.namedItem('nome').value = animal.nome; campoTipo.value = animal.id_animal_tipo; preencherRacas(animal.id_animal_tipo, animal.id_animal_raca); form.elements.namedItem('descricao').value = animal.descricao || ''; form.elements.namedItem('imagem_url').value = animal.imagem_url || ''; form.elements.namedItem('data_entrada').value = String(animal.data_entrada).slice(0, 10); form.elements.namedItem('data_saida').value = animal.data_saida ? String(animal.data_saida).slice(0, 10) : ''; form.elements.namedItem('ativo').checked = Boolean(animal.ativo); botaoSalvar.textContent = 'Salvar alterações'; botaoCancelar.hidden = false; form.elements.namedItem('nome').focus() }
      catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
      return
    }
    const animal = itens.find((registro) => String(registro.id_animal) === id)
    if (!window.confirm(`Excluir o cadastro de ${animal?.nome || 'este animal'}? Vínculos de apadrinhamento relacionados também serão removidos.`)) return
    try { await pedir(`/animais/${id}`, { metodo: 'DELETE', comToken: true }); notificar(aviso, 'Animal excluído.', true); await carregar() }
    catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
  })
  carregar()
}

export function iniciarApadrinhamentos(aoExpirar) {
  const form = document.querySelector('#form-apadrinhamento')
  if (!form) return
  const aviso = document.querySelector('#aviso-apadrinhamentos')
  const corpo = document.querySelector('#linhas-apadrinhamentos')
  const campoDoador = form.elements.namedItem('id_doador')
  const campoAnimal = form.elements.namedItem('id_animal')
  const botaoSalvar = document.querySelector('#salvar-apadrinhamento')
  let itens = []

  async function carregar() {
    try {
      const [doadores, animais, vinculos] = await Promise.all([
        pedir('/doadores', { comToken: true }), pedir('/animais', { comToken: false }), pedir('/apadrinhamentos', { comToken: true }),
      ])
      campoDoador.innerHTML = '<option value="">Selecione um doador</option>' + doadores.map((d) => `<option value="${d.id_doador}">${esc(d.nome)}</option>`).join('')
      campoAnimal.innerHTML = '<option value="">Selecione um animal</option>' + animais.map((a) => `<option value="${a.id_animal}">${esc(a.nome)} · ${esc(a.tipo)}</option>`).join('')
      if (!doadores.length) campoDoador.innerHTML = '<option value="">Cadastre um doador primeiro</option>'
      if (!animais.length) campoAnimal.innerHTML = '<option value="">Nenhum animal disponível no abrigo</option>'
      itens = vinculos
      corpo.innerHTML = itens.length ? itens.map((v) => `<tr><td>${esc(v.doador)}</td><td>${esc(v.animal)}</td><td>${dataBR(v.data_inicio)}</td><td>${dataBR(v.data_fim)}</td><td>${v.ativo ? 'Ativo' : 'Encerrado'}</td><td class="acoes-linha">${v.ativo ? `<button class="secundario pequeno" data-acao="encerrar" data-doador="${v.id_doador}" data-animal="${v.id_animal}">Encerrar</button>` : ''} <button class="perigo pequeno" data-acao="excluir" data-doador="${v.id_doador}" data-animal="${v.id_animal}">Excluir</button></td></tr>`).join('') : '<tr><td colspan="6">Nenhum apadrinhamento cadastrado.</td></tr>'
    } catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
  }
  form.addEventListener('submit', async (evento) => {
    evento.preventDefault(); const dados = Object.fromEntries(new FormData(form))
    botaoSalvar.disabled = true
    try { await pedir('/apadrinhamentos', { metodo: 'POST', corpo: dados, comToken: true }); notificar(aviso, 'Apadrinhamento registrado.', true); form.reset(); await carregar() }
    catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
    finally { botaoSalvar.disabled = false }
  })
  corpo.addEventListener('click', async (evento) => {
    const botao = evento.target.closest('[data-acao]'); if (!botao) return
    const idDoador = botao.dataset.doador; const idAnimal = botao.dataset.animal
    if (botao.dataset.acao === 'encerrar') {
      const dataFim = window.prompt('Informe a data de encerramento (AAAA-MM-DD):', hojeISO())
      if (!dataFim) return
      try { await pedir(`/apadrinhamentos/${idDoador}/${idAnimal}`, { metodo: 'PUT', corpo: { data_fim: dataFim }, comToken: true }); notificar(aviso, 'Apadrinhamento encerrado.', true); await carregar() }
      catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
      return
    }
    const item = itens.find((v) => String(v.id_doador) === idDoador && String(v.id_animal) === idAnimal)
    if (!window.confirm(`Excluir o apadrinhamento de ${item?.doador || 'este doador'} para ${item?.animal || 'este animal'}?`)) return
    try { await pedir(`/apadrinhamentos/${idDoador}/${idAnimal}`, { metodo: 'DELETE', comToken: true }); notificar(aviso, 'Apadrinhamento excluído.', true); await carregar() }
    catch (erro) { if (erro.status === 401) return aoExpirar(); notificar(aviso, erro.message) }
  })
  carregar()
}

function preencherTipos(select, tipos, placeholder) {
  select.innerHTML = `<option value="">${esc(placeholder)}</option>` + tipos.map((tipo) => `<option value="${tipo.id_animal_tipo}">${esc(tipo.nome)}</option>`).join('')
}
function notificar(elemento, texto, sucesso = false) {
  elemento.textContent = texto
  elemento.classList.toggle('aviso-sucesso', sucesso)
}
function esc(valor) {
  return String(valor ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}
function dataBR(valor) {
  if (!valor) return '—'
  const [ano, mes, dia] = String(valor).slice(0, 10).split('-')
  return `${dia}/${mes}/${ano}`
}
function hojeISO() {
  const hoje = new Date()
  const local = new Date(hoje.getTime() - hoje.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}
