import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Home from '.'

afterEach(() => vi.unstubAllGlobals())

describe('Home', () => {
  it('mostra a mensagem e "API conectada" em caso de sucesso', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: 'Hello World', timestamp: '2026-12-01T12:00:00.000Z' }),
    }))
    render(<Home />)
    expect(await screen.findByText('Hello World')).toBeInTheDocument()
    expect(screen.getByText('API conectada')).toBeInTheDocument()
  })

  it('mostra erro e permite tentar novamente', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')))
    render(<Home />)
    expect(await screen.findByText(/Não foi possível falar com o backend/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2))
  })
})
