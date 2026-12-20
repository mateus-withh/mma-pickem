import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

/** Só mostra o app se houver usuário logado; senão mostra a tela de login. */
export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  async function handleLogin(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) setError(error.message)
    setSubmitting(false)
  }

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center">Carregando...</div>
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-arena-bg p-4 text-arena-text">
        <form onSubmit={handleLogin} className="w-full max-w-sm space-y-5 border-t-2 border-arena-text pt-5">
          <h1 className="font-condensed text-6xl font-extrabold uppercase leading-[0.85]">
            Pick'em
            <br />
            <span className="text-arena-red">Arena</span>
          </h1>
          <input
            type="email"
            required
            placeholder="E-mail"
            aria-label="E-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-arena-border bg-arena-surface px-3 py-2.5 outline-none focus:border-arena-text-muted"
          />
          <input
            type="password"
            required
            placeholder="Senha"
            aria-label="Senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-arena-border bg-arena-surface px-3 py-2.5 outline-none focus:border-arena-text-muted"
          />
          {error && <p className="text-sm text-[#ff6a4d]">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-sm bg-arena-red px-3 py-3 font-semibold uppercase tracking-wider text-white transition-colors hover:bg-arena-red/85 disabled:opacity-50"
          >
            {submitting ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    )
  }

  return <>{children}</>
}

export async function signOut() {
  await supabase.auth.signOut()
}
