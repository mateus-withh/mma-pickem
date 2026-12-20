import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { supabase } from '@/lib/supabase'

const passwordFormSchema = z
  .object({
    password: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres.'),
    confirmation: z.string(),
  })
  .refine((values) => values.password === values.confirmation, {
    message: 'As senhas não são iguais.',
    path: ['confirmation'],
  })

type PasswordFormValues = z.infer<typeof passwordFormSchema>

interface ChangePasswordDialogProps {
  onClose: () => void
  onChanged: () => void
}

function translateAuthError(message: string): string {
  if (message.toLowerCase().includes('different from the old password')) {
    return 'A nova senha precisa ser diferente da atual.'
  }
  return message
}

export function ChangePasswordDialog({ onClose, onChanged }: ChangePasswordDialogProps) {
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: { password: '', confirmation: '' },
  })

  async function onSubmit(values: PasswordFormValues) {
    setSubmitError(null)
    const { error } = await supabase.auth.updateUser({ password: values.password })
    if (error) {
      setSubmitError(translateAuthError(error.message))
      return
    }
    onChanged()
    onClose()
  }

  return (
    <Modal title="Alterar senha" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-arena-text-muted" htmlFor="new-password">
            Nova senha
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            {...register('password')}
            className="w-full rounded-lg border border-arena-border bg-arena-bg px-3 py-2 text-sm outline-none focus:border-arena-red"
          />
          {errors.password && <p className="mt-1 text-xs text-arena-red">{errors.password.message}</p>}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-arena-text-muted" htmlFor="confirm-password">
            Repita a nova senha
          </label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            {...register('confirmation')}
            className="w-full rounded-lg border border-arena-border bg-arena-bg px-3 py-2 text-sm outline-none focus:border-arena-red"
          />
          {errors.confirmation && (
            <p className="mt-1 text-xs text-arena-red">{errors.confirmation.message}</p>
          )}
        </div>

        {submitError && <p className="text-xs text-arena-red">{submitError}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : 'Alterar senha'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
