export const areasKeys = {
  all: ['areas'] as const,
  list: () => [...areasKeys.all, 'list'] as const,
}

// A saved area renames or recolours what these show (data-layer: "area save" row).
export const staleAfterAreaSave = [
  ['areas'],
  ['tasks'],
  ['plans'],
  ['weeks'],
] as const
