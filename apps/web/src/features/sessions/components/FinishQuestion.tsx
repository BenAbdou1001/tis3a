import { useMatchRoute } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { useFinishPromptStore } from '@/shared/stores/finish-prompt-store'
import type { FinishPrompt } from '@/shared/stores/finish-prompt-store'
import { useFinishTask } from '../api/mutations'

/** "ليس بعد" / "نعم، أنجزتها": the session is already saved, the answer only marks the task done or not. */
function Answers({
  prompt,
  focus = false,
}: {
  prompt: FinishPrompt
  /** Inline, the stop button that had focus is gone: focus moves here instead of to the page. */
  focus?: boolean
}) {
  const answer = useFinishPromptStore((state) => state.answer)
  const finish = useFinishTask()
  const notYet = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (focus) {
      notYet.current?.focus()
    }
  }, [focus])
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          ref={notYet}
          variant="outline"
          className="min-h-11"
          onClick={answer}
        >
          {t('sessions.finish.notYet')}
        </Button>
        <Button
          className="min-h-11"
          disabled={finish.isPending}
          onClick={() => finish.mutate(prompt.taskId)}
        >
          <Check aria-hidden="true" />
          {t('sessions.finish.yes')}
        </Button>
      </div>
      {finish.error ? (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(finish.error)}
        </p>
      ) : null}
    </div>
  )
}

/** Inline in Today's saved line (W2.6), while the question is open. */
export function FinishQuestion() {
  const pending = useFinishPromptStore((state) => state.pending)
  if (!pending) {
    return null
  }
  return (
    <div className="flex w-full flex-col gap-2 rounded-xl bg-success/10 px-4 py-3">
      <p className="text-sm font-medium">
        {t('sessions.finish.question', { task: pending.taskTitle })}
      </p>
      <Answers prompt={pending} focus />
    </div>
  )
}

/** The same question as a dialog when the stop happened on another page; on Today it is inline. */
export function FinishPromptDialog() {
  const pending = useFinishPromptStore((state) => state.pending)
  const answer = useFinishPromptStore((state) => state.answer)
  const onToday = Boolean(useMatchRoute()({ to: '/today' }))
  if (!pending || onToday) {
    return null
  }
  return (
    <FormDialog
      title={t('sessions.finish.question', { task: pending.taskTitle })}
      description={t('sessions.finish.description')}
      // Escape or a click outside answers "not yet", as the prototype.
      onOpenChange={(open) => (open ? undefined : answer())}
    >
      <Answers prompt={pending} />
    </FormDialog>
  )
}
