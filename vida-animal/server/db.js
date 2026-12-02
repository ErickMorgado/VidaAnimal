import 'dotenv/config'
import mysql from 'mysql2/promise'

// Um pool só para toda a API; o mysql2 abre e reaproveita as conexões.
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'vida_animal',
  waitForConnections: true,
  connectionLimit: 10,
  // MySQL 8 guarda a senha com caching_sha2_password; em conexão local sem TLS
  // o driver precisa pedir a chave pública do servidor para conferir a senha.
  allowPublicKeyRetrieval: true,
  // Datas voltam como texto ('2024-03-12') e não como Date, para não mudar de dia no JSON.
  dateStrings: true,
})

export default pool
