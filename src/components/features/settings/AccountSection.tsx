import { useEffect, useState } from 'react'
import { KeyRound } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { ChangePasswordDialog } from './ChangePasswordDialog'

export function AccountSection() {
  const [email, setEmail] = useState<string | null>(null)
  const [isChanging, setIsChanging] = useState(false)
  const [changed, setChanged] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? null))
  }, [])

  return (
    <div className="space-y-3">
      {email && (
        <p className="text-sm text-arena-text-muted">
          Login: <span className="font-medium text-arena-text">{email}</span>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => setIsChanging(true)}>
          <KeyRound size={14} /> Alterar senha
        </Button>
        {changed && <p className="text-xs text-arena-green">Senha alterada com sucesso.</p>}
      </div>

      {isChanging && (
        <ChangePasswordDialog onClose={() => setIsChanging(false)} onChanged={() => setChanged(true)} />
      )}
    </div>
  )
}
