# Forms and tables

Forms use **TanStack Form** (`@tanstack/react-form`) with Zod schemas; tables use **TanStack Table** through the shared `DataTable`.

## 1. Form shape

```tsx
// features/areas/components/AreaForm.tsx
const areaFormSchema = z.object({
  name: z.string().trim().min(1, 'areas.errors.nameRequired').max(40, 'areas.errors.nameTooLong'),
  swatch: z.enum(SWATCHES),
  subCategories: z.array(z.object({ id: z.uuid().optional(), name: z.string().trim().min(1).max(40) })),
})
type AreaFormValues = z.infer<typeof areaFormSchema>

export function AreaForm({ initial, onSaved }: AreaFormProps) {
  const save = useSaveArea()
  const form = useForm({
    defaultValues: initial satisfies AreaFormValues,
    validators: { onChange: areaFormSchema },
    onSubmit: async ({ value }) => {
      const area = await save.mutateAsync(value)
      onSaved(area)
    },
  })
  useDirtyGuard(form.state.isDirty)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void form.handleSubmit()
      }}
      noValidate
    >
      <form.Field name="name">{(field) => <TextField field={field} label={t('areas.name')} />}</form.Field>
      {/* … */}
      <form.Subscribe selector={(s) => [s.canSubmit, s.isSubmitting]}>
        {([canSubmit, isSubmitting]) => (
          <Button type="submit" disabled={!canSubmit || isSubmitting}>
            {t('common.save')}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
```

- One Zod schema per form, in the component file or `lib/` when shared; error messages are **catalogue keys**, translated by the field.
- Validate on change for local rules; the server is still the authority: map API errors to fields by `statusCodeKey`
  (`areas.nameTaken` → `name`), everything else to a form-level message.
- Field components (`TextField`, `TextareaField`, `SelectField`, `SwitchField`, `StepperField`) live in `src/shared/components/common`
  and wire label, `aria-invalid`, `aria-describedby` and the error text.
- Dialogs with a form use `useDirtyGuard(form.state.isDirty)` ([ui-brand](ui-brand.md)).
- Submit: disabled while invalid or submitting; Enter submits single-line forms (quick add).

## 2. Product forms and their rules

| Form             | Rules ([domain-rules](../general/domain-rules.md))                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Plan form        | goal ≥ 10 chars; points are integers summing to **exactly 9** (Save disabled otherwise); a draft area needs a name; schedule mode required |
| Rebalance        | 9 points and different from the current set                                                                                                |
| Log work         | area required; day within this week and ≤ 7 days back; end > start; end ≤ now; no overlap (server)                                         |
| Area             | name 1–40, unique (server), swatch from the 8                                                                                              |
| Task             | title 1–200, notes ≤ 2000, sub-category belongs to the area                                                                                |
| Habit            | name 1–40, block, length 30/60/90                                                                                                          |
| Close            | note ≤ 280                                                                                                                                 |
| Register / login | email, password 10–128 (register only)                                                                                                     |

## 3. Time inputs

The log form accepts `14:05`, `14.05`, `1405`, `9:5`. Parsing is one pure function, `parseClockInput(text): number | null` (minute of
day), in `src/features/sessions/lib/time-input.ts`, tested with a table. Never use a native `<input type="time">` (it rejects these forms
and renders 12-hour in some locales).

## 4. Tables

- `src/shared/components/common/DataTable.tsx` wraps TanStack Table v9; features pass `columns` (module scope or `useMemo`) and `data`.
- tis3a has few tables (Insights breakdowns, export preview); most lists are rows of cards. Use a table only for comparable columns.
- Every table has a caption (visually hidden if needed), header cells with `scope`, and numbers in `font-num`, aligned to the end.

Related: [react](react.md), [data-layer](data-layer.md). Community depth: skills `tanstack-form`, `tanstack-table`, `zod`.
