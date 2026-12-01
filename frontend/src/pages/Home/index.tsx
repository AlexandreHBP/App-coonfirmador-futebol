import { useCallback, useEffect, useState } from 'react'
import { helloService } from '../../services/helloService'
import type { HelloResponse } from '../../types/hello.types'
import styles from './Home.module.css'

type State =
  | { kind: 'loading' }
  | { kind: 'success'; data: HelloResponse }
  | { kind: 'error' }

export default function Home() {
  const [state, setState] = useState<State>({ kind: 'loading' })

  const load = useCallback(() => {
    setState({ kind: 'loading' })
    helloService
      .getHello()
      .then((data) => setState({ kind: 'success', data }))
      .catch(() => setState({ kind: 'error' }))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <main className={styles.page}>
      <section className={styles.card} role="status" aria-live="polite">
        {state.kind === 'loading' && <p className={styles.muted}>Carregando...</p>}
        {state.kind === 'success' && (
          <>
            <span className={styles.badge}>API conectada</span>
            <h1 className={styles.title}>{state.data.message}</h1>
            <p className={styles.muted}>
              Resposta do backend em{' '}
              <time dateTime={state.data.timestamp}>
                {new Date(state.data.timestamp).toLocaleString('pt-BR')}
              </time>
            </p>
          </>
        )}
        {state.kind === 'error' && (
          <>
            <h1 className={styles.titleError}>Não foi possível falar com o backend</h1>
            <button type="button" className={styles.button} onClick={load}>
              Tentar novamente
            </button>
          </>
        )}
      </section>
    </main>
  )
}
