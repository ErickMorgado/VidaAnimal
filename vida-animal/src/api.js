// Cliente da API. O Vite encaminha /api para a API local (ver vite.config.ts).

const BASE = '/api'
const CHAVE_TOKEN = 'vidaanimal.token'

export class ApiError extends Error {
  constructor(mensagem, status) {
    super(mensagem)
    this.name = 'ApiError'
    this.status = status
  }
}

export function lerToken() {
  return localStorage.getItem(CHAVE_TOKEN)
}

export function guardarToken(token) {
  localStorage.setItem(CHAVE_TOKEN, token)
}

export function apagarToken() {
  localStorage.removeItem(CHAVE_TOKEN)
}

export async function pedir(caminho, { metodo = 'GET', corpo, comToken = false } = {}) {
  const cabecalhos = {}

  if (corpo !== undefined) {
    cabecalhos['Content-Type'] = 'application/json'
  }

  if (comToken) {
    const token = lerToken()
    if (token) {
      cabecalhos.Authorization = `Bearer ${token}`
    }
  }

  let resposta
  try {
    resposta = await fetch(`${BASE}${caminho}`, {
      method: metodo,
      headers: cabecalhos,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch {
    throw new ApiError('Não foi possível falar com a API. Confira se ela está no ar.', 0)
  }

  const dados = await resposta.json().catch(() => ({}))

  if (!resposta.ok) {
    throw new ApiError(dados.error || 'Não foi possível concluir a ação.', resposta.status)
  }

  return dados
}
