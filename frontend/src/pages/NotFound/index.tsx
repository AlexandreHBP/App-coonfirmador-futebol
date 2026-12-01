import { Link } from 'react-router'

export default function NotFound() {
  return (
    <main style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
      <h1>Página não encontrada</h1>
      <p><Link to="/">Voltar ao início</Link></p>
    </main>
  )
}
