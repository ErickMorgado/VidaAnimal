import './style.css'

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
      <p id="lista-animais">Carregando a lista...</p>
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
