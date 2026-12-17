const keys = new Map<string, string>();

/** Se conserva hasta confirmar la recepción, incluso tras refrescar o reintentar. */
export function submissionIdFor(form: string) {
  const key = `zyteron:submission:${form}`;
  try {
    const stored = sessionStorage.getItem(key);
    if (stored && /^[a-f0-9-]{36}$/.test(stored)) return stored;
  } catch {
    /* El formulario también funciona sin almacenamiento del navegador. */
  }
  const id = keys.get(key) || crypto.randomUUID();
  keys.set(key, id);
  try {
    sessionStorage.setItem(key, id);
  } catch {
    /* Acceso opcional. */
  }
  return id;
}

export function finishSubmission(form: string) {
  const key = `zyteron:submission:${form}`;
  keys.delete(key);
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* Acceso opcional. */
  }
}
