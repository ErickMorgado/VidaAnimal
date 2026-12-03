import './style.css'
import { pedir, lerToken, guardarToken, apagarToken } from './api.js'
import { paginaDoadores, paginaDoacoes, iniciarDoadores, iniciarDoacoes } from './cadastros.js'
import {
  paginaTipos, paginaRacas, paginaAnimaisAdmin, paginaApadrinhamentos,
  iniciarTipos, iniciarRacas, iniciarAnimaisAdmin, iniciarApadrinhamentos,
} from './cadastros-animais.js'

const app = document.querySelector('#app')

const paginas = {
  inicio: paginaInicio,
  animais: paginaAnimais,
  ajudar: paginaAjudar,
  login: paginaLogin,
  painel: paginaPainel,
  doadores: paginaDoadores,
  doacoes: paginaDoacoes,
  tipos: paginaTipos,
  racas: paginaRacas,
  'animais-admin': paginaAnimaisAdmin,
  apadrinhamentos: paginaApadrinhamentos,
}

// Mensagem que aparece em cima do formulário de login.
let mensagemLogin = ''

window.addEventListener('hashchange', desenhar)
desenhar()

function paginaAtual() {
  const nome = location.hash.replace('#', '')
  return paginas[nome] ? nome : 'inicio'
}

function desenhar() {
  const nome = paginaAtual()
  const conectado = Boolean(lerToken())

  // O painel é área interna: sem token, manda para o login.
  if (['painel', 'doadores', 'doacoes', 'tipos', 'racas', 'animais-admin', 'apadrinhamentos'].includes(nome) && !conectado) {
    mensagemLogin = 'Entre com o usuário da ONG para abrir o painel.'
    location.hash = '#login'
    return
  }

  // Já conectado não precisa ver o formulário de novo.
  if (nome === 'login' && conectado) {
    location.hash = '#painel'
    return
  }

  app.innerHTML = `
    <header class="topo">
      <a class="marca" href="#inicio">Vida Animal</a>
      <nav>
        <a href="#inicio" class="${nome === 'inicio' ? 'ativo' : ''}">Início</a>
        <a href="#animais" class="${nome === 'animais' ? 'ativo' : ''}">Animais</a>
        <a href="#ajudar" class="${nome === 'ajudar' ? 'ativo' : ''}">Como ajudar</a>
        ${menuConta(nome, conectado)}
      </nav>
    </header>
    <main>
      ${paginas[nome]()}
    </main>
    <footer class="rodape">
      <p>Vida Animal · proteção e adoção responsável</p>
    </footer>
  `

  if (nome === 'animais') {
    carregarAnimais()
  } else if (nome === 'login') {
    iniciarLogin()
  } else if (nome === 'painel') {
    carregarPainel()
  } else if (nome === 'doadores') {
    iniciarDoadores(sessaoExpirada)
  } else if (nome === 'doacoes') {
    iniciarDoacoes(sessaoExpirada)
  } else if (nome === 'tipos') {
    iniciarTipos(sessaoExpirada)
  } else if (nome === 'racas') {
    iniciarRacas(sessaoExpirada)
  } else if (nome === 'animais-admin') {
    iniciarAnimaisAdmin(sessaoExpirada)
  } else if (nome === 'apadrinhamentos') {
    iniciarApadrinhamentos(sessaoExpirada)
  }

  const botaoSair = document.querySelector('#sair')
  if (botaoSair) {
    botaoSair.addEventListener('click', sair)
  }
}

function menuConta(nome, conectado) {
  if (!conectado) {
    return `<a href="#login" class="${nome === 'login' ? 'ativo' : ''}">Entrar</a>`
  }
  return `
    <a href="#painel" class="${nome === 'painel' ? 'ativo' : ''}">Painel</a>
    <a href="#doadores" class="${nome === 'doadores' ? 'ativo' : ''}">Doadores</a>
    <a href="#doacoes" class="${nome === 'doacoes' ? 'ativo' : ''}">Doações</a>
    <a href="#tipos" class="${nome === 'tipos' ? 'ativo' : ''}">Tipos</a>
    <a href="#racas" class="${nome === 'racas' ? 'ativo' : ''}">Raças</a>
    <a href="#animais-admin" class="${nome === 'animais-admin' ? 'ativo' : ''}">Animais (gestão)</a>
    <a href="#apadrinhamentos" class="${nome === 'apadrinhamentos' ? 'ativo' : ''}">Apadrinhamentos</a>
    <button type="button" class="sair" id="sair">Sair</button>
  `
}

function sessaoExpirada() {
  apagarToken()
  mensagemLogin = 'Sua sessão expirou. Entre de novo.'
  location.hash = '#login'
  desenhar()
}

function sair() {
  apagarToken()
  mensagemLogin = ''
  location.hash = '#inicio'
  desenhar()
}

function paginaInicio() {
  return `
    <section class="bloco">
      <p class="etiqueta">ONG</p>
      <h1>Cuidar de quem não tem voz</h1>
      <p>
        A Vida Animal acolhe cães e gatos em situação de abandono, cuida da saúde
        deles e procura um lar responsável. Também falamos de vacinação, castração
        e dos maus-tratos, porque prevenir evita muito sofrimento.
      </p>
    </section>
    <section class="cards">
      <article>
        <h2>Acolhimento</h2>
        <p>O animal chega, é avaliado e fica registrado enquanto espera um adotante.</p>
      </article>
      <article>
        <h2>Cuidado</h2>
        <p>Vacina, castração e um lugar seguro fazem parte do tempo que ele passa com a gente.</p>
      </article>
      <article>
        <h2>Adoção</h2>
        <p>Quando sai, a data fica anotada. A ideia é um lar, não um abrigo para sempre.</p>
      </article>
    </section>
  `
}

function paginaAnimais() {
  return `
    <section class="bloco">
      <h1>Animais</h1>
      <p class="introducao">
        Estes são os animais que estão no abrigo e procuram um lar. A lista vem
        do banco de dados da ONG.
      </p>
      <p class="aviso" id="aviso-animais"></p>
      <div class="grade-animais" id="lista-animais">
        <p class="carregando">Carregando a lista...</p>
      </div>
    </section>
  `
}

function paginaAjudar() {
  return `
    <section class="bloco">
      <h1>Como ajudar</h1>
      <p>
        A ONG se mantém com doação em dinheiro e com o apadrinhamento de um animal.
        Quem ajuda fica cadastrado para a gente saber de onde veio cada contribuição.
      </p>
      <ul class="lista-simples">
        <li>Doar ração, medicamento ou um valor em dinheiro.</li>
        <li>Apadrinhar um animal que ainda não foi adotado.</li>
        <li>Divulgar um animal que está à espera de um lar.</li>
      </ul>
    </section>
  `
}

function paginaLogin() {
  return `
    <section class="bloco bloco-estreito">
      <p class="etiqueta">Área da equipe</p>
      <h1>Entrar</h1>
      <p class="introducao">Só quem cuida dos cadastros da ONG entra aqui.</p>
      <form class="formulario" id="form-login" novalidate>
        <p class="aviso" id="aviso-login">${escapar(mensagemLogin)}</p>
        <label for="email">E-mail</label>
        <input id="email" name="email" type="email" autocomplete="username" required />
        <label for="senha">Senha</label>
        <input id="senha" name="senha" type="password" autocomplete="current-password" required />
        <button type="submit">Entrar</button>
      </form>
      <p class="dica-demo">
        Usuário de demonstração: voluntario@vidaanimal.org · senha vidaanimal123
      </p>
    </section>
  `
}

function paginaPainel() {
  return `
    <section class="bloco">
      <p class="etiqueta">Área interna</p>
      <h1>Painel</h1>
      <p class="aviso" id="aviso-painel"></p>
      <div id="dados-painel">
        <p class="carregando">Carregando seus dados...</p>
      </div>
      <h2>Cadastros</h2>
      <p>Gerencie os doadores, as contribuições, os animais acolhidos e os vínculos de apadrinhamento.</p>
      <div class="atalhos-painel">
        <a class="botao-link" href="#doadores">Gerenciar doadores</a>
        <a class="botao-link" href="#doacoes">Gerenciar doações</a>
        <a class="botao-link" href="#tipos">Tipos de animal</a>
        <a class="botao-link" href="#racas">Raças</a>
        <a class="botao-link" href="#animais-admin">Gerenciar animais</a>
        <a class="botao-link" href="#apadrinhamentos">Apadrinhamentos</a>
      </div>
    </section>
  `
}

function iniciarLogin() {
  const formulario = document.querySelector('#form-login')
  if (!formulario) return

  const aviso = document.querySelector('#aviso-login')
  const botao = formulario.querySelector('button')

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault()

    const email = formulario.email.value.trim()
    const senha = formulario.senha.value

    if (!email || !senha) {
      aviso.textContent = 'Preencha o e-mail e a senha.'
      return
    }

    botao.disabled = true
    botao.textContent = 'Entrando...'

    try {
      const dados = await pedir('/login', { metodo: 'POST', corpo: { email, senha } })
      guardarToken(dados.token)
      mensagemLogin = ''
      location.hash = '#painel'
    } catch (erro) {
      aviso.textContent = erro.message
      botao.disabled = false
      botao.textContent = 'Entrar'
    }
  })
}

async function carregarPainel() {
  const alvo = document.querySelector('#dados-painel')
  const aviso = document.querySelector('#aviso-painel')
  if (!alvo) return

  try {
    const { usuario } = await pedir('/eu', { comToken: true })
    if (paginaAtual() !== 'painel') return

    alvo.innerHTML = `
      <p class="saudacao">Olá, ${escapar(usuario.nome)}.</p>
      <p>
        Você está conectado como <strong>${escapar(usuario.email)}</strong>.
        Este dado veio da rota protegida <code>GET /api/eu</code>, que só responde
        com o token de login.
      </p>
    `
  } catch (erro) {
    if (erro.status === 401) {
      apagarToken()
      mensagemLogin = 'Sua sessão expirou. Entre de novo.'
      location.hash = '#login'
      desenhar()
      return
    }
    aviso.textContent = erro.message
    alvo.innerHTML = ''
  }
}

async function carregarAnimais() {
  const lista = document.querySelector('#lista-animais')
  const aviso = document.querySelector('#aviso-animais')
  if (!lista || !aviso) return

  try {
    const animais = await pedir('/animais')
    if (paginaAtual() !== 'animais') return

    if (animais.length === 0) {
      lista.innerHTML = '<p class="vazio">Nenhum animal disponível para adoção no momento.</p>'
      return
    }

    lista.innerHTML = animais.map(cardAnimal).join('')
  } catch (erro) {
    if (paginaAtual() !== 'animais') return
    lista.innerHTML = ''
    aviso.textContent = erro.message
  }
}

function cardAnimal(animal) {
  const foto = animal.imagem_url
    ? `<img src="${escapar(animal.imagem_url)}" alt="Foto de ${escapar(animal.nome)}" loading="lazy" />`
    : '<p class="sem-foto">Sem foto</p>'
  const raca = animal.raca ? ` · ${escapar(animal.raca)}` : ''

  return `
    <article class="card-animal">
      ${foto}
      <div class="card-animal-texto">
        <h2>${escapar(animal.nome)}</h2>
        <p class="etiqueta">${escapar(animal.tipo)}${raca}</p>
        ${animal.descricao ? `<p>${escapar(animal.descricao)}</p>` : ''}
        <p class="data">No abrigo desde ${formatarData(animal.data_entrada)}</p>
      </div>
    </article>
  `
}

function formatarData(valor) {
  if (!valor) return '—'
  const [ano, mes, dia] = String(valor).slice(0, 10).split('-')
  return `${dia}/${mes}/${ano}`
}

function escapar(texto) {
  return String(texto ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
