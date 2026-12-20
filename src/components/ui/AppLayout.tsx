import { useEffect } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, Trophy, Swords, History, Settings, Users } from 'lucide-react'
import clsx from 'clsx'
import { useProfileStore } from '@/store/profileStore'
import { useMyProfile } from '@/hooks/useMyProfile'

const NAV_ITEMS = [
  { to: '/', label: 'Início', icon: LayoutDashboard, end: true },
  { to: '/events', label: 'Eventos', icon: Swords },
  { to: '/lutadores', label: 'Lutadores', icon: Users },
  { to: '/ranking', label: 'Ranking', icon: Trophy },
  { to: '/historico', label: 'Histórico', icon: History },
  { to: '/configuracoes', label: 'Ajustes', icon: Settings },
]

export function AppLayout() {
  const init = useProfileStore((state) => state.init)
  const hasInitialized = useProfileStore((state) => state.hasInitialized)
  const { myProfile, isAdmin } = useMyProfile()
  const myWallet = useProfileStore((state) => (myProfile ? state.wallets[myProfile.id] : undefined))

  useEffect(() => {
    init()
  }, [init])

  return (
    <div className="min-h-screen bg-arena-bg text-arena-text flex">
      <aside className="hidden md:flex md:w-52 md:shrink-0 md:flex-col border-r border-arena-border bg-arena-bg px-6 py-8">
        <p className="font-condensed text-3xl font-extrabold uppercase leading-[0.9]">
          Pick'em
          <br />
          Arena
        </p>

        <nav className="mt-9 flex flex-col gap-3.5">
          {NAV_ITEMS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-2.5 text-base font-medium transition-colors',
                  isActive ? 'text-arena-text' : 'pl-[18px] text-arena-text-muted hover:text-arena-text',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="h-2 w-2 bg-arena-red" aria-hidden="true" />}
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-1 border-t border-arena-border pt-4">
          {myProfile ? (
            <>
              <p className="font-mono text-[11px] uppercase tracking-widest text-arena-text-muted">
                Saldo · {myProfile.name}
                {isAdmin && <span className="text-arena-red"> · admin</span>}
              </p>
              <p className="font-condensed text-4xl font-extrabold leading-none text-arena-gold">
                {Math.round(myWallet?.totalBalance ?? myProfile.initialBalance).toLocaleString('pt-BR')}
              </p>
            </>
          ) : (
            hasInitialized && (
              <p className="text-xs text-arena-text-faint">Login ainda sem perfil vinculado.</p>
            )
          )}
          <p className="pt-2 text-xs text-arena-text-faint">Moeda fictícia. Sem dinheiro real.</p>
        </div>
      </aside>

      <div className="flex-1 flex flex-col">
        <header className="md:hidden flex items-center justify-between border-b border-arena-border px-4 py-3">
          <div className="flex items-center gap-2">
            <p className="font-condensed text-xl font-extrabold uppercase">Pick'em Arena</p>
          </div>
          {myProfile && (
            <p className="text-xs text-arena-text-muted">
              {myProfile.name}
              {isAdmin && <span className="ml-1 text-arena-red">· Admin</span>}
            </p>
          )}
        </header>

        <main className="flex-1 p-4 md:px-10 md:py-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>

        <nav className="md:hidden sticky bottom-0 border-t border-arena-border bg-arena-bg/95 backdrop-blur flex justify-around py-2">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                clsx(
                  'flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium',
                  isActive ? 'text-arena-red' : 'text-arena-text-faint',
                )
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}
