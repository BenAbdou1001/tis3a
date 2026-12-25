import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { useForm, useStore } from '@tanstack/react-form'
import { CheckCircle } from 'lucide-react'
import { GOAL_MIN_LENGTH } from '@tis3a/contracts'
import type { PlanCreateRequest, PlanDto, ScheduleMode } from '@tis3a/contracts'
import { CardSkeleton } from '@/shared/components/common/CardSkeleton'
import { Segmented } from '@/shared/components/common/Segmented'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { errorMessage, t } from '@/shared/i18n/t'
import { dayRange, duration } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { weekLength, weekNumber } from '@/shared/lib/week'
import { ApiError } from '@/shared/types'
import type { PlanFormValues } from '@/shared/types'
import { toFormValues } from '../api/mappers'
import { useCreatePlan } from '../api/mutations'
import { usePlanFormData } from '../api/queries'
import { nextSwatch, totalPoints } from '../lib/allocation'
import { GOAL_MAX_LENGTH, planFormSchema } from '../lib/schema'
import type { Plan, PlanFormData, PlanFormMode, PlanRow } from '../types'
import { GoalTasksPicker } from './GoalTasksPicker'
import { PlanSection } from './PlanSection'
import { PointsList } from './PointsList'
import { SchedulePreview } from './SchedulePreview'

interface PlanFormProps {
  mode: PlanFormMode
  /** `YYYY-MM-DD`: the week being planned. */
  weekStart: string
  onSaved: (plan: Plan) => void
  /** Sends the plan instead of `POST /v1/plans/create` (the wrap-up's review); errors show as the form's own. */
  send?: (body: PlanCreateRequest) => Promise<PlanDto>
  /** Beside the submit button, on its line (the wrap-up's Back). */
  back?: ReactNode
  /** A failed send that another part of the page shows; the form leaves it out. */
  isShownElsewhere?: (error: unknown) => boolean
  /** Values to start from instead of the defaults: a draft kept from an earlier visit (wrap-up). */
  draft?: PlanFormValues | null
  /** Each change of the values, so the page can keep them as a draft. */
  onDraftChange?: (values: PlanFormValues) => void
}

/** Goal, goal tasks, 9 points and the schedule mode of a week, saved in one request (onboarding and wrap-up). */
export function PlanForm({
  mode,
  weekStart,
  onSaved,
  send,
  back,
  isShownElsewhere,
  draft,
  onDraftChange,
}: PlanFormProps) {
  const { data, error, retry } = usePlanFormData(weekStart, mode)
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription className="flex flex-col items-start gap-3">
          <span>
            {t('plans.form.loadFailed')} {errorMessage(error)}
          </span>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={retry}
          >
            {t('common.retry')}
          </Button>
        </AlertDescription>
      </Alert>
    )
  }
  if (!data) {
    return (
      <output
        aria-busy="true"
        aria-label={t('common.pending')}
        className="flex flex-col gap-6"
      >
        <CardSkeleton rows={1} />
        <CardSkeleton rows={4} />
      </output>
    )
  }
  return (
    <PlanFormBody
      mode={mode}
      weekStart={weekStart}
      data={data}
      onSaved={onSaved}
      send={send}
      back={back}
      isShownElsewhere={isShownElsewhere}
      draft={draft}
      onDraftChange={onDraftChange}
    />
  )
}

// Where a save error shows: next to the part it is about, else above the Save button.
const FIELD_OF_ERROR: Readonly<Record<string, 'goal' | 'points'>> = {
  goalTooShort: 'goal',
  pointsNotNine: 'points',
  nameTaken: 'points',
}

function PlanFormBody({
  mode,
  weekStart,
  data,
  onSaved,
  send,
  back,
  isShownElsewhere,
  draft,
  onDraftChange,
}: PlanFormProps & { data: PlanFormData }) {
  const goalId = useId()
  const goalNoteId = useId()
  const create = useCreatePlan(weekStart, data.areas, send)
  // Once, at mount: new defaults on a later render would reset an untouched form, and the draft it reports back
  // would loop through the page's store.
  const [defaultValues] = useState(() =>
    draft
      ? {
          ...draft,
          // A goal task done or deleted since the draft was kept is no longer offered.
          goalTaskIds: draft.goalTaskIds.filter((id) =>
            data.tasks.some((task) => task.id === id),
          ),
        }
      : toFormValues(data.areas, data.previous),
  )
  const form = useForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      try {
        onSaved(await create.mutateAsync(value))
      } catch {
        // Shown from `create.error`, next to its field.
      }
    },
  })
  const values = useStore(form.store, (state) => state.values)
  // The draft outlives the form (the wrap-up's store): hand it each new set of values.
  useEffect(() => {
    onDraftChange?.(values)
  }, [values, onDraftChange])
  const ready = planFormSchema.safeParse(values).success
  const total = totalPoints(values.points)
  const goalLength = values.goalText.trim().length
  const goalShort = goalLength < GOAL_MIN_LENGTH
  const rows: PlanRow[] = [
    ...data.areas.map((area) => ({
      key: area.id,
      name: area.name,
      swatch: area.swatch,
      draft: false,
    })),
    ...values.drafts.map((draft) => ({ ...draft, draft: true })),
  ]
  const unnamed = values.drafts.some((draft) => !draft.name.trim())
  const failure =
    create.error && !isShownElsewhere?.(create.error) ? create.error : null
  const failureField =
    failure instanceof ApiError
      ? FIELD_OF_ERROR[failure.statusCodeKey ?? '']
      : undefined
  const failureText = failure ? errorMessage(failure) : null

  const setPoints = (key: string, points: number) =>
    form.setFieldValue('points', (current) => ({ ...current, [key]: points }))
  const addDraft = () =>
    form.setFieldValue('drafts', (drafts) => [
      ...drafts,
      {
        // Unique within the form: never reused, even after a draft is removed.
        key: `draft-${Date.now()}-${drafts.length}`,
        name: '',
        swatch: nextSwatch([
          ...data.areas.map((area) => area.swatch),
          ...drafts.map((draft) => draft.swatch),
        ]),
      },
    ])
  const removeDraft = (key: string) => {
    form.setFieldValue('drafts', (drafts) =>
      drafts.filter((draft) => draft.key !== key),
    )
    form.setFieldValue('points', (current) => {
      const { [key]: _removed, ...rest } = current
      return rest
    })
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      {weekLength(data.week) < 7 ? (
        <p className="rounded-2xl border bg-card px-6 py-4 text-foreground">
          {t('plans.form.shortWeek', {
            days: dayRange(data.week.start, data.week.end),
            target: duration(data.weeklyTargetMinutes),
          })}
        </p>
      ) : null}
      <PlanSection title={t('plans.goal.title')}>
        <form.Field name="goalText">
          {(field) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor={goalId}>{t('plans.goal.label')}</Label>
              {data.previous ? (
                <p className="text-sm text-muted-foreground">
                  {t('plans.goal.previous', { goal: data.previous.goal })}
                </p>
              ) : null}
              <Textarea
                id={goalId}
                rows={2}
                maxLength={GOAL_MAX_LENGTH}
                placeholder={t('plans.goal.placeholder')}
                aria-describedby={goalNoteId}
                aria-invalid={failureField === 'goal' ? true : undefined}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
              <p
                id={goalNoteId}
                aria-live="polite"
                className={cn(
                  'text-xs',
                  failureField === 'goal'
                    ? 'text-destructive'
                    : goalShort
                      ? 'text-warning'
                      : 'text-muted-foreground',
                )}
              >
                {failureField === 'goal'
                  ? failureText
                  : `${goalShort ? `${t('plans.goal.tooShort')} ` : ''}${t('plans.goal.counter', { count: goalLength })}`}
              </p>
            </div>
          )}
        </form.Field>
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-medium">{t('plans.goalTasks.title')}</h3>
          <p className="text-xs text-muted-foreground">
            {t('plans.goalTasks.hint')}
          </p>
        </div>
        <GoalTasksPicker
          areas={data.areas}
          tasks={data.tasks}
          pickedIds={values.goalTaskIds}
          newTitles={values.newGoalTasks}
          onPickedChange={(ids) => form.setFieldValue('goalTaskIds', ids)}
          onNewChange={(titles) => form.setFieldValue('newGoalTasks', titles)}
        />
      </PlanSection>

      <PlanSection
        title={t('plans.points.title')}
        hint={t('plans.points.hint')}
        action={
          <output
            aria-label={t('plans.points.totalLabel')}
            className={cn(
              'shrink-0 rounded-full px-3 py-1 text-sm font-medium tabular-nums',
              total === 9
                ? 'bg-success/10 text-success'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {t('plans.points.total', { total })}
          </output>
        }
      >
        <PointsList
          rows={rows}
          points={values.points}
          total={total}
          weeklyTargetMinutes={data.weeklyTargetMinutes}
          previous={data.previous?.points ?? null}
          onPointsChange={setPoints}
          onDraftRename={(key, name) =>
            form.setFieldValue('drafts', (drafts) =>
              drafts.map((draft) =>
                draft.key === key ? { ...draft, name } : draft,
              ),
            )
          }
          onDraftRemove={removeDraft}
          onDraftAdd={addDraft}
        />
        {failureField === 'points' ? (
          <p role="alert" className="text-sm text-destructive">
            {failureText}
          </p>
        ) : unnamed ? (
          <p className="text-sm text-warning">{t('plans.points.unnamed')}</p>
        ) : total !== 9 ? (
          <p className="text-sm text-muted-foreground">
            {t('plans.points.notNine')}
          </p>
        ) : null}
      </PlanSection>

      <PlanSection
        title={t('plans.schedule.title')}
        hint={
          values.scheduleMode === 'arrange'
            ? t('plans.schedule.arrangeHint')
            : t('plans.schedule.ownHint')
        }
      >
        <Segmented<ScheduleMode>
          label={t('plans.schedule.title')}
          value={values.scheduleMode}
          onValueChange={(next) => form.setFieldValue('scheduleMode', next)}
          options={[
            { value: 'arrange', label: t('plans.schedule.arrange') },
            { value: 'own', label: t('plans.schedule.own') },
          ]}
        />
        <SchedulePreview
          mode={values.scheduleMode}
          rows={rows}
          points={values.points}
          total={total}
          days={data.days}
          weeklyTargetMinutes={data.weeklyTargetMinutes}
        />
      </PlanSection>

      {failure && !failureField ? (
        <Alert variant="destructive">
          <AlertDescription>{failureText}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-wrap justify-between gap-3">
        {back ?? <span />}
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button
              type="submit"
              className="min-h-11"
              disabled={!ready || isSubmitting}
            >
              <CheckCircle aria-hidden="true" />
              {isSubmitting
                ? t('common.pending')
                : mode === 'next'
                  ? t('plans.form.startNext', { n: weekNumber(weekStart) })
                  : t('plans.form.startFirst')}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  )
}
