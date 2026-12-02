// Cliente da API. O Vite encaminha /api para a API local (ver vite.config.ts).

const BASE = '/api'

export class ApiError extends Error {
  constructor(mensagem, status) {
    super(mensagem)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function pedir(caminho, { metodo = 'GET' } = {}) {
  let resposta
  try {
    resposta = await fetch(`${BASE}${caminho}`, { method: metodo })
  } catch {
    throw new ApiError('Não foi possível falar com a API. Confira se ela está no ar.', 0)
  }

  const dados = await resposta.json().catch(() => ({}))

  if (!resposta.ok) {
    throw new ApiError(dados.error || 'Não foi possível carregar os dados.', resposta.status)
  }

  return dados
}
