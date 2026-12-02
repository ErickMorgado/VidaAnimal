import { pedir } from './api.js'

export function paginaDoadores() {
  return `
    <section class="bloco">
      <p class="etiqueta">Área interna</p>
      <h1>Doadores</h1>
      <p class="introducao">Cadastre e mantenha os contatos de quem apoia a ONG.</p>
      <p class="aviso" id="aviso-doadores" role="status"></p>
      <form class="formulario formulario-grade" id="form-doador">
        <input type="hidden" name="id_doador" />
        <label for="doador-nome">Nome</label>
        <input id="doador-nome" name="nome" maxlength="150" required />
        <label for="doador-email">E-mail</label>
        <input id="doador-email" name="email" type="email" maxlength="150" />
        <label for="doador-telefone">Telefone</label>
        <input id="doador-telefone" name="telefone" type="tel" maxlength="20" />
        <div class="acoes-formulario">
          <button type="submit" id="salvar-doador">Cadastrar doador</button>
          <button type="button" class="secundario" id="cancelar-doador" hidden>Cancelar edição</button>
        </div>
      </form>
      <h2 class="titulo-lista">Lista de doadores</h2>
      <div class="tabela-wrap">
        <table>
          <thead><tr><th>Nome</th><th>E-mail</th><th>Telefone</th><th>Ações</th></tr></thead>
          <tbody id="linhas-doadores"><tr><td colspan="4">Carregando doadores...</td></tr></tbody>
        </table>
      </div>
    </section>
  `
}

export function paginaDoacoes() {
  return `
    <section class="bloco">
      <p class="etiqueta">Área interna</p>
      <h1>Doações</h1>
      <p class="introducao">Registre cada contribuição e associe-a a um doador cadastrado.</p>
      <p class="aviso" id="aviso-doacoes" role="status"></p>
      <form class="formulario formulario-grade" id="form-doacao">
        <input type="hidden" name="id_doacao" />
        <label for="doacao-doador">Doador</label>
        <select id="doacao-doador" name="id_doador" required>
          <option value="">Carregando doadores...</option>
        </select>
        <label for="doacao-data">Data da doação</label>
        <input id="doacao-data" name="data_doacao" type="date" required />
        <label for="doacao-valor">Valor (R$)</label>
        <input id="doacao-valor" name="valor" type="number" min="0" step="0.01" required />
        <label for="doacao-descricao">Descrição</label>
        <textarea id="doacao-descricao" name="descricao" rows="3" maxlength="60000"></textarea>
        <div class="acoes-formulario">
          <button type="submit" id="salvar-doacao">Cadastrar doação</button>
          <button type="button" class="secundario" id="cancelar-doacao" hidden>Cancelar edição</button>
        </div>
      </form>
      <h2 class="titulo-lista">Lista de doações</h2>
      <div class="tabela-wrap">
        <table>
          <thead><tr><th>Data</th><th>Doador</th><th>Valor</th><th>Descrição</th><th>Ações</th></tr></thead>
          <tbody id="linhas-doacoes"><tr><td colspan="5">Carregando doações...</td></tr></tbody>
        </table>
      </div>
    </section>
  `
}

export function iniciarDoadores(aoExpirar) {
  const formulario = document.querySelector('#form-doador')
  const aviso = document.querySelector('#aviso-doadores')
  const corpo = document.querySelector('#linhas-doadores')
  if (!formulario || !aviso || !corpo) return

  const campoId = formulario.elements.namedItem('id_doador')
  const botaoSalvar = document.querySelector('#salvar-doador')
  const botaoCancelar = document.querySelector('#cancelar-doador')
  let doadores = []
  let editando = null

  async function carregar() {
    try {
      doadores = await pedir('/doadores', { comToken: true })
      desenharTabela()
    } catch (erro) {
      if (erro.status === 401) return aoExpirar()
      aviso.textContent = erro.message
      corpo.innerHTML = '<tr><td colspan="4">Não foi possível carregar os doadores.</td></tr>'
    }
  }

  function desenharTabela() {
    if (doadores.length === 0) {
      corpo.innerHTML = '<tr><td colspan="4">Nenhum doador cadastrado.</td></tr>'
      return
    }
    corpo.innerHTML = doadores.map((doador) => `
      <tr>
        <td>${escapar(doador.nome)}</td>
        <td>${escapar(doador.email || '—')}</td>
        <td>${escapar(doador.telefone || '—')}</td>
        <td class="acoes-linha">
          <button type="button" class="secundario pequeno" data-acao="editar" data-id="${doador.id_doador}">Editar</button>
          <button type="button" class="perigo pequeno" data-acao="excluir" data-id="${doador.id_doador}">Excluir</button>
        </td>
      </tr>
    `).join('')
  }

  function limparFormulario() {
    formulario.reset()
    campoId.value = ''
    editando = null
    botaoSalvar.textContent = 'Cadastrar doador'
    botaoCancelar.hidden = true
  }

  botaoCancelar.addEventListener('click', () => {
    limparFormulario()
    aviso.textContent = ''
  })

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault()
    const dados = Object.fromEntries(new FormData(formulario))
    dados.nome = dados.nome.trim()
    dados.email = dados.email.trim()
    dados.telefone = dados.telefone.trim()
    if (!dados.nome) {
      aviso.textContent = 'Informe o nome do doador.'
      return
    }

    botaoSalvar.disabled = true
    try {
      await pedir(editando ? `/doadores/${editando}` : '/doadores', {
        metodo: editando ? 'PUT' : 'POST', corpo: dados, comToken: true,
      })
      aviso.textContent = editando ? 'Doador atualizado.' : 'Doador cadastrado.'
      limparFormulario()
      await carregar()
    } catch (erro) {
      if (erro.status === 401) return aoExpirar()
      aviso.textContent = erro.message
    } finally {
      botaoSalvar.disabled = false
    }
  })

  corpo.addEventListener('click', async (evento) => {
    const botao = evento.target.closest('button[data-acao]')
    if (!botao) return
    const id = botao.dataset.id
    aviso.textContent = ''

    if (botao.dataset.acao === 'editar') {
      try {
        const doador = await pedir(`/doadores/${id}`, { comToken: true })
        editando = id
        campoId.value = id
        formulario.elements.namedItem('nome').value = doador.nome || ''
        formulario.elements.namedItem('email').value = doador.email || ''
        formulario.elements.namedItem('telefone').value = doador.telefone || ''
        botaoSalvar.textContent = 'Salvar alterações'
        botaoCancelar.hidden = false
        formulario.elements.namedItem('nome').focus()
      } catch (erro) {
        if (erro.status === 401) return aoExpirar()
        aviso.textContent = erro.message
      }
      return
    }

    const doador = doadores.find((item) => String(item.id_doador) === id)
    if (!window.confirm(`Excluir o cadastro de ${doador?.nome || 'este doador'}?`)) return
    try {
      await pedir(`/doadores/${id}`, { metodo: 'DELETE', comToken: true })
      aviso.textContent = 'Doador excluído.'
      await carregar()
    } catch (erro) {
      if (erro.status === 401) return aoExpirar()
      aviso.textContent = erro.message
    }
  })

  carregar()
}

export function iniciarDoacoes(aoExpirar) {
  const formulario = document.querySelector('#form-doacao')
  const aviso = document.querySelector('#aviso-doacoes')
  const corpo = document.querySelector('#linhas-doacoes')
  if (!formulario || !aviso || !corpo) return

  const campoId = formulario.elements.namedItem('id_doacao')
  const campoDoador = formulario.elements.namedItem('id_doador')
  const botaoSalvar = document.querySelector('#salvar-doacao')
  const botaoCancelar = document.querySelector('#cancelar-doacao')
  let doacoes = []
  let editando = null

  async function carregarDoadores() {
    try {
      const doadores = await pedir('/doadores', { comToken: true })
      campoDoador.innerHTML = '<option value="">Selecione um doador</option>'
        + doadores.map((doador) => `<option value="${doador.id_doador}">${escapar(doador.nome)}</option>`).join('')
      if (doadores.length === 0) {
        campoDoador.innerHTML = '<option value="">Cadastre um doador primeiro</option>'
      }
    } catch (erro) {
      if (erro.status === 401) return aoExpirar()
      aviso.textContent = erro.message
      campoDoador.innerHTML = '<option value="">Não foi possível carregar doadores</option>'
    }
  }

  async function carregar() {
    try {
      doacoes = await pedir('/doacoes', { comToken: true })
      desenharTabela()
    } catch (erro) {
      if (erro.status === 401) return aoExpirar()
      aviso.textContent = erro.message
      corpo.innerHTML = '<tr><td colspan="5">Não foi possível carregar as doações.</td></tr>'
    }
  }

  function desenharTabela() {
    if (doacoes.length === 0) {
      corpo.innerHTML = '<tr><td colspan="5">Nenhuma doação cadastrada.</td></tr>'
      return
    }
    corpo.innerHTML = doacoes.map((doacao) => `
      <tr>
        <td>${formatarData(doacao.data_doacao)}</td>
        <td>${escapar(doacao.doador)}</td>
        <td>${formatarValor(doacao.valor)}</td>
        <td>${escapar(doacao.descricao || '—')}</td>
        <td class="acoes-linha">
          <button type="button" class="secundario pequeno" data-acao="editar" data-id="${doacao.id_doacao}">Editar</button>
          <button type="button" class="perigo pequeno" data-acao="excluir" data-id="${doacao.id_doacao}">Excluir</button>
        </td>
      </tr>
    `).join('')
  }

  function limparFormulario() {
    formulario.reset()
    campoId.value = ''
    editando = null
    botaoSalvar.textContent = 'Cadastrar doação'
    botaoCancelar.hidden = true
  }

  botaoCancelar.addEventListener('click', () => {
    limparFormulario()
    aviso.textContent = ''
  })

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault()
    const dados = Object.fromEntries(new FormData(formulario))
    dados.valor = String(dados.valor).replace(',', '.')
    if (!dados.id_doador || !dados.data_doacao || dados.valor === '' || Number(dados.valor) < 0) {
      aviso.textContent = 'Preencha o doador, a data e um valor igual ou maior que zero.'
      return
    }

    botaoSalvar.disabled = true
    try {
      await pedir(editando ? `/doacoes/${editando}` : '/doacoes', {
        metodo: editando ? 'PUT' : 'POST', corpo: dados, comToken: true,
      })
      aviso.textContent = editando ? 'Doação atualizada.' : 'Doação cadastrada.'
      limparFormulario()
      await carregar()
    } catch (erro) {
      if (erro.status === 401) return aoExpirar()
      aviso.textContent = erro.message
    } finally {
      botaoSalvar.disabled = false
    }
  })

  corpo.addEventListener('click', async (evento) => {
    const botao = evento.target.closest('button[data-acao]')
    if (!botao) return
    const id = botao.dataset.id
    aviso.textContent = ''

    if (botao.dataset.acao === 'editar') {
      try {
        const doacao = await pedir(`/doacoes/${id}`, { comToken: true })
        editando = id
        campoId.value = id
        campoDoador.value = doacao.id_doador
        formulario.elements.namedItem('data_doacao').value = String(doacao.data_doacao).slice(0, 10)
        formulario.elements.namedItem('valor').value = doacao.valor
        formulario.elements.namedItem('descricao').value = doacao.descricao || ''
        botaoSalvar.textContent = 'Salvar alterações'
        botaoCancelar.hidden = false
        formulario.elements.namedItem('id_doador').focus()
      } catch (erro) {
        if (erro.status === 401) return aoExpirar()
        aviso.textContent = erro.message
      }
      return
    }

    const doacao = doacoes.find((item) => String(item.id_doacao) === id)
    if (!window.confirm(`Excluir a doação de ${formatarValor(doacao?.valor)}?`)) return
    try {
      await pedir(`/doacoes/${id}`, { metodo: 'DELETE', comToken: true })
      aviso.textContent = 'Doação excluída.'
      await carregar()
    } catch (erro) {
      if (erro.status === 401) return aoExpirar()
      aviso.textContent = erro.message
    }
  })

  carregarDoadores()
  carregar()
}

function escapar(texto) {
  return String(texto ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function formatarData(valor) {
  if (!valor) return '—'
  const [ano, mes, dia] = String(valor).slice(0, 10).split('-')
  return `${dia}/${mes}/${ano}`
}

function formatarValor(valor) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(valor) || 0)
}
