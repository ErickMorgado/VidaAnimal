import './style.css'
import { pedir } from './api.js'

const app = document.querySelector('#app')

const paginas = {
  inicio: paginaInicio,
  animais: paginaAnimais,
  ajudar: paginaAjudar,
}

window.addEventListener('hashchange', desenhar)
desenhar()

function paginaAtual() {
  const nome = location.hash.replace('#', '')
  return paginas[nome] ? nome : 'inicio'
}

function desenhar() {
  const nome = paginaAtual()
  app.innerHTML = `
    <header class="topo">
      <a class="marca" href="#inicio">Vida Animal</a>
      <nav>
        <a href="#inicio" class="${nome === 'inicio' ? 'ativo' : ''}">Início</a>
        <a href="#animais" class="${nome === 'animais' ? 'ativo' : ''}">Animais</a>
        <a href="#ajudar" class="${nome === 'ajudar' ? 'ativo' : ''}">Como ajudar</a>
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
  }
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
