# Mobile forms

Same library, schemas and product rules as the web ([frontend forms-and-tables](../frontend/forms-and-tables.md)): **TanStack Form** +
Zod, error messages as catalogue keys, server errors mapped by `statusCodeKey`.

## Mobile specifics

- Field components in `src/shared/components/common` (`TextField`, `TextareaField`, `SelectField` as a sheet list, `SwitchField`,
  `StepperField`, `SegmentedField`) wire `accessibilityLabel`, `accessibilityState={{ invalid }}` and the error text.
- Keyboard types: `email-address` + `autoComplete="email"` for email, `secureTextEntry` + `textContentType="password"` for passwords,
  `number-pad` for minutes, plain text with `keyboardType="numbers-and-punctuation"` for clock times (the flexible `14:05` / `1405` parser
  from the sessions feature, same tests as web).
- `returnKeyType="next"` moves focus to the next field; the last field submits.
- Forms in sheets use `useDirtyGuard(form.state.isDirty)`: swipe-down, back gesture and Android hardware back ask "تجاهل التغييرات؟".
- The submit button sits in a footer above the keyboard, disabled while invalid or submitting.

Related: [react-native](react-native.md), [ui](ui.md). Community depth: skills `tanstack-form`, `zod`.
