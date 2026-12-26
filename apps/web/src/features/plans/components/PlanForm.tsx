import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { useForm, useStore } from '@tanstack/react-form'
import { FOCUS_POINTS, GOAL_MIN_LENGTH } from '@tis3a/contracts'
import type { PlanCreateRequest, PlanDto, Swatch } from '@tis3a/contracts'
import { Dot } from '@/shared/components/common/Dot'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Textarea } from '@/shared/components/ui/textarea'
import { errorMessage, t } from '@/shared/i18n/t'
import { dayRange, duration } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { weekLength } from '@/shared/lib/week'
import { toast } from '@/shared/stores/toast-store'
import { ApiError } from '@/shared/types'
import type { PlanFormValues } from '@/shared/types'
import { toFormValues } from '../api/mappers'
import { useCreatePlan } from '../api/mutations'
import { usePlanFormData } from '../api/queries'
import { nextSwatch, plannedMinutes, totalPoints } from '../lib/allocation'
import { planDays } from '../lib/calendar'
import { GUIDE_STEPS, REVIEW_STEPS } from '../lib/guide'
import { GOAL_MAX_LENGTH, planFormSchema } from '../lib/schema'
import type { Plan, PlanFormData, PlanFormMode, PlanRow } from '../types'
import { GoalTasksPicker } from './GoalTasksPicker'
import { PlanAreas } from './PlanAreas'
import { PlanCalendar } from './PlanCalendar'
import { PlanFormSkeleton } from './PlanFormSkeleton'
import { PlanGuide } from './PlanGuide'
import { PlanLeftovers } from './PlanLeftovers'
import { PlanSection } from './PlanSection'
import { TargetChoice } from './TargetChoice'
import { WeekStartSelect } from './WeekStartSelect'

interface PlanFormProps {
  mode: PlanFormMode
  /** `YYYY-MM-DD`: the week being planned. */
  weekStart: string
  onSaved?: (plan: Plan) => void
  /** Sends the plan instead of `POST /v1/plans/create` (the wrap-up's review); errors show as the form's own. */
  send?: (body: PlanCreateRequest) => Promise<PlanDto>
  /** Beside the submit button, on its line (the wrap-up's Back). */
  back?: ReactNode
  /** The habits, between the calendar and the button (habits feature); outside the form, which they do not belong to. */
  habits?: ReactNode
  /** A failed send that another part of the page shows; the form leaves it out. */
  isShownElsewhere?: (error: unknown) => boolean
  /** Values to start from instead of the defaults: a draft kept from an earlier visit (wrap-up). */
  draft?: PlanFormValues | null
  /** Each change of the values, so the page can keep them as a draft. */
  onDraftChange?: (values: PlanFormValues) => void
  /** The review: minutes each area got in the week it closes, and the open tasks that come along. */
  worked?: Readonly<Record<string, number>>
  /** That week had less than half its hours: fewer are offered for the next ones. */
  light?: boolean
  along?: readonly { id: string; title: string; swatch: Swatch }[]
  /**
   * The guide of a first plan: the page opens step by step, and the bar says what each one is for. In a first review the
   * whole page is there, after the `before` steps of the review.
   */
  guide?: {
    step: number
    before?: number
    onStep: (step: number) => void
    onLater: () => void
  }
}

/** The calendar stands a moment before the week fills. */
const FILL_DELAY_MS = 700

/** The plan of a week on one page: areas and their 9 points, goal, open tasks, calendar; saved in one request. */
export function PlanForm({
  mode,
  weekStart,
  onSaved,
  send,
  back,
  habits,
  isShownElsewhere,
  draft,
  onDraftChange,
  worked,
  light = false,
  along = [],
  guide,
}: PlanFormProps) {
  const { data, error, retry } = usePlanFormData(weekStart)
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
    return <PlanFormSkeleton />
  }
  return (
    <PlanFormBody
      mode={mode}
      weekStart={weekStart}
      data={data}
      onSaved={onSaved}
      send={send}
      back={back}
      habits={habits}
      isShownElsewhere={isShownElsewhere}
      draft={draft}
      onDraftChange={onDraftChange}
      worked={worked}
      light={light}
      along={along}
      guide={guide}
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
  habits,
  isShownElsewhere,
  draft,
  onDraftChange,
  worked,
  light = false,
  along = [],
  guide,
}: PlanFormProps & { data: PlanFormData }) {
  const goalId = useId()
  const goalNoteId = useId()
  const formId = useId()
  const create = useCreatePlan(weekStart, data.areas, send)
  // Once, at mount: new defaults on a later render would reset an untouched form, and the draft it reports back
  // would loop through the page's store.
  const [leftOut, setLeftOut] = useState<string[]>([])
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
        const { plan, allLeft } = await create.mutateAsync({
          values: value,
          // A task picked for the goal stays in the week.
          leftOut: leftOut.filter((id) => !value.goalTaskIds.includes(id)),
        })
        onSaved?.(plan)
        if (!allLeft) {
          toast(t('plans.leftovers.failed'))
        }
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
  const guideSteps = mode === 'next' ? REVIEW_STEPS : GUIDE_STEPS
  const isGuided = guide !== undefined && guide.step <= guideSteps.length
  // Only the first plan opens part by part.
  const step = mode === 'first' ? guide?.step : undefined
  // Closed after it ended, the week before leaves this one already under way.
  const isLate = data.now.date >= weekStart
  // Once: taking fewer hours must not take the offer away.
  const [wasLight] = useState(light && weekLength(data.week) === 7)
  const hasCalendar = !step || step >= 4
  const [filled, setFilled] = useState(!step)
  useEffect(() => {
    if (hasCalendar && !filled) {
      const timer = setTimeout(() => setFilled(true), FILL_DELAY_MS)
      return () => clearTimeout(timer)
    }
  }, [hasCalendar, filled])
  // A part of the page comes in at its step, and rests while the guide speaks of another one.
  const part = (...steps: number[]) =>
    cn(
      step && 'transition-opacity duration-(--motion-large)',
      step &&
        !steps.includes(1) &&
        'animate-in fade-in-0 slide-in-from-bottom-6',
      step &&
        isGuided &&
        !steps.includes(step) &&
        'opacity-35 focus-within:opacity-100 hover:opacity-100',
    )
  const ready = planFormSchema.safeParse(values).success
  const total = totalPoints(values.points)
  const goalLength = values.goalText.trim().length
  const goalShort = goalLength < GOAL_MIN_LENGTH
  // The wrap-up asks about these tasks in its own step.
  const leftovers =
    mode === 'first' && data.previous
      ? data.tasks.filter(
          (task) =>
            task.thisWeek &&
            !values.goalTaskIds.includes(task.id) &&
            data.areas.some((area) => area.id === task.areaId),
        )
      : []
  const rows: PlanRow[] = [
    ...data.areas.map((area) => ({
      key: area.id,
      name: area.name,
      swatch: area.swatch,
      draft: false,
    })),
    ...values.drafts.map((draft) => ({ ...draft, draft: true })),
  ]
  /** What the first day opens with: said at the end of a first review. */
  const opening = (() => {
    if (!guide || mode === 'first' || values.scheduleMode === 'own') {
      return null
    }
    const cell = planDays(
      data.days,
      data.blocks,
      rows.map(({ key }) => ({
        key,
        minutes: plannedMinutes(
          values.points[key] ?? 0,
          data.weeklyTargetMinutes,
        ),
      })),
      data.now,
    )[0]?.cells.find(({ slot }) => slot)
    const area = rows.find(({ key }) => key === cell?.slot?.key)?.name
    return cell && area ? { area, block: t(`blocks.${cell.block}`) } : null
  })()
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
  const addDraft = (name: string) =>
    form.setFieldValue('drafts', (drafts) => [
      ...drafts,
      {
        // Unique within the form: never reused, even after a draft is removed.
        key: `draft-${Date.now()}-${drafts.length}`,
        name,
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
    // A control reached by keyboard stops above the bar, not under it.
    <div className="flex grow flex-col gap-6 [&_:is(button,input,textarea)]:scroll-mb-44 sm:[&_:is(button,input,textarea)]:scroll-mb-28">
      {weekLength(data.week) < 7 && !step ? (
        <p className="rounded-[20px] bg-primary/8 px-5 py-4 sm:px-8">
          {t('plans.form.shortWeek', {
            days: dayRange(data.week.start, data.week.end),
            target: duration(data.weeklyTargetMinutes),
          })}
        </p>
      ) : null}
      <form
        id={formId}
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault()
          // Enter in a field of the guide is not the end of the plan.
          if (!isGuided) {
            void form.handleSubmit()
          }
        }}
      >
        <div className="flex flex-col gap-8 rounded-[24px] bg-card p-5 lg:gap-10 lg:rounded-[28px] lg:p-10">
          <div data-guide-part="1 2" className={part(1, 2)}>
            <PlanAreas
              rows={rows}
              points={values.points}
              total={total}
              weeklyTargetMinutes={data.weeklyTargetMinutes}
              previous={data.previous?.points ?? null}
              worked={worked}
              suggest={data.areas.length === 0}
              guideStep={step}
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
            {wasLight ? (
              <div className="mt-8">
                <TargetChoice value={data.weeklyTargetMinutes} />
              </div>
            ) : null}
          </div>
          {failureField === 'points' ? (
            <p role="alert" className="text-destructive">
              {failureText}
            </p>
          ) : null}
          {!step || step >= 3 ? (
            <div
              data-guide-part="3"
              className={cn(
                'flex flex-col gap-5 border-t pt-8 lg:pt-10',
                part(3),
              )}
            >
              <form.Field name="goalText">
                {(field) => (
                  <div className="flex flex-col gap-2">
                    <label htmlFor={goalId} className="text-xl font-medium">
                      {t(
                        mode === 'next' && !isLate
                          ? 'plans.goal.labelNext'
                          : 'plans.goal.label',
                      )}
                    </label>
                    <Textarea
                      id={goalId}
                      data-guide="goal"
                      rows={1}
                      maxLength={GOAL_MAX_LENGTH}
                      placeholder={t('plans.goal.placeholder')}
                      aria-describedby={goalNoteId}
                      aria-invalid={failureField === 'goal' ? true : undefined}
                      className="min-h-14 resize-none rounded-none border-0 border-b-2 border-foreground/25 bg-transparent! px-0 text-xl font-medium shadow-none focus-visible:border-primary focus-visible:ring-0 md:text-2xl"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                    />
                    <p
                      id={goalNoteId}
                      aria-live="polite"
                      className={cn(
                        'min-h-6 text-sm',
                        failureField === 'goal'
                          ? 'text-destructive'
                          : 'text-muted-foreground',
                      )}
                    >
                      {failureField === 'goal'
                        ? failureText
                        : goalLength > 0 && goalShort
                          ? t('plans.goal.tooShort')
                          : data.previous
                            ? t(
                                mode === 'next'
                                  ? 'plans.goal.ending'
                                  : 'plans.goal.last',
                                { goal: data.previous.goal },
                              )
                            : t('plans.goal.example')}
                    </p>
                    {(step || worked) && !field.state.value ? (
                      <div className="flex flex-wrap gap-2">
                        {rows
                          .filter(({ key }) => values.points[key])
                          .slice(0, 3)
                          .map(({ key, name }) => {
                            const goal = t('plans.goal.idea', {
                              area: name.trim(),
                            })
                            return (
                              <Button
                                key={key}
                                type="button"
                                variant="outline"
                                className="min-h-11 rounded-full px-4"
                                onClick={() => {
                                  field.handleChange(goal)
                                  document.getElementById(goalId)?.focus()
                                }}
                              >
                                {goal}
                              </Button>
                            )
                          })}
                      </div>
                    ) : null}
                  </div>
                )}
              </form.Field>
              <GoalTasksPicker
                areas={data.areas}
                tasks={data.tasks}
                pickedIds={values.goalTaskIds}
                newTitles={values.newGoalTasks}
                onPickedChange={(ids) => form.setFieldValue('goalTaskIds', ids)}
                onNewChange={(titles) =>
                  form.setFieldValue('newGoalTasks', titles)
                }
              />
              {along.length > 0 ? (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
                  <h3 className="text-muted-foreground">{t('plans.along')}</h3>
                  <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                    {along.map(({ id, title, swatch }) => (
                      <li
                        key={id}
                        className="flex min-h-11 items-center gap-2 rounded-full border px-4 break-words"
                      >
                        <Dot swatch={swatch} />
                        {title}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
        {leftovers.length > 0 ? (
          <PlanLeftovers
            areas={data.areas}
            tasks={leftovers}
            leftOut={leftOut}
            onChange={setLeftOut}
          />
        ) : null}
        {hasCalendar ? (
          <div data-guide-part="4" className={part(4)}>
            <PlanCalendar
              mode={values.scheduleMode}
              onModeChange={(next) => form.setFieldValue('scheduleMode', next)}
              rows={rows}
              points={filled ? values.points : {}}
              weeklyTargetMinutes={data.weeklyTargetMinutes}
              days={data.days}
              blocks={data.blocks}
              now={data.now}
              weekStart={
                step ? (
                  <WeekStartSelect
                    value={data.weekStartDow}
                    weekStart={weekStart}
                  />
                ) : undefined
              }
            />
          </div>
        ) : null}
      </form>
      {habits && (!step || step >= 5) ? (
        <div data-guide-part="5" className={part(5)}>
          <PlanSection title={t('plans.habits')}>{habits}</PlanSection>
        </div>
      ) : null}
      {failure && !failureField ? (
        <Alert variant="destructive">
          <AlertDescription>{failureText}</AlertDescription>
        </Alert>
      ) : null}
      {/* In reach all the way down: what is left to do, then the button. */}
      {guide ? (
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <PlanGuide
              steps={guideSteps}
              step={guide.step}
              before={guide.before}
              ready={
                mode === 'next'
                  ? {
                      title: t('plans.page.ready'),
                      text: isLate
                        ? t('plans.guide.readyLate')
                        : opening
                          ? t('plans.guide.readyNext', opening)
                          : t('plans.guide.readyOwn'),
                      part: 4,
                    }
                  : undefined
              }
              facts={{ areas: rows.length, unnamed, total, goalShort }}
              onNext={() => guide.onStep(guide.step + 1)}
              onLater={guide.onLater}
              formId={formId}
              sending={isSubmitting}
            />
          )}
        </form.Subscribe>
      ) : (
        <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[22px] border border-foreground/20 bg-popover p-3 ps-5 text-popover-foreground shadow-lg sm:ps-7">
          <p aria-live="polite" className="min-w-40 flex-1 font-medium">
            {total !== FOCUS_POINTS
              ? t('plans.bar.points', { count: FOCUS_POINTS - total })
              : unnamed
                ? t('plans.points.unnamed')
                : goalShort
                  ? t('plans.bar.goal')
                  : t('plans.bar.ready')}
          </p>
          <div className="flex gap-2 *:min-h-12 *:rounded-[14px] max-sm:flex-1 max-sm:*:flex-1">
            {back}
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <Button
                  type="submit"
                  form={formId}
                  className="px-6 text-base disabled:opacity-60"
                  disabled={!ready || isSubmitting}
                >
                  {isSubmitting ? t('common.pending') : t('plans.form.start')}
                </Button>
              )}
            </form.Subscribe>
          </div>
        </div>
      )}
    </div>
  )
}
