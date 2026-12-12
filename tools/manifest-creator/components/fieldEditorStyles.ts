export const styles = {
  fieldItem: {
    padding: '1rem',
    border: '1px solid var(--str-color-outline-variant)',
    borderRadius: 'var(--str-radius-sm)',
    background: 'var(--str-color-surface-container-low)',
  },
  fieldHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    flexWrap: 'wrap' as const,
    gap: '0.5rem',
    alignItems: 'center',
    marginBottom: '0.75rem',
  },
  fieldTitle: {
    fontWeight: 600,
    color: 'var(--str-color-on-surface)',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 12rem), 1fr))',
    gap: '0.75rem',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '0.25rem',
  },
  label: {
    fontSize: 'var(--str-text-md)',
    fontWeight: 500,
    color: 'var(--str-color-on-surface)',
  },
  input: {
    padding: '0.5rem',
    border: '1px solid var(--str-color-outline-variant)',
    borderRadius: 'var(--str-radius-sm)',
    fontSize: 'var(--str-text-md)',
  },
  select: {
    padding: '0.5rem',
    border: '1px solid var(--str-color-outline-variant)',
    borderRadius: 'var(--str-radius-sm)',
    fontSize: 'var(--str-text-md)',
  },
  checkbox: {
    width: '1rem',
    height: '1rem',
  },
  helperText: {
    fontSize: 'var(--str-text-sm)',
    color: 'var(--str-color-on-surface-variant)',
  },
  mappingCard: {
    border: '1px dashed var(--str-color-outline-variant)',
    borderRadius: 'var(--str-radius-sm)',
    padding: '0.75rem',
    background: 'var(--str-color-surface-container-lowest)',
  },
} as const;
