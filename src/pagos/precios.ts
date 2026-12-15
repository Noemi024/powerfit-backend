// Precios oficiales por plan (en Bs.)
export const PRECIOS: Record<string, number> = {
  Mensual: 200,
  Trimestral: 520,
  'Anual VIP': 1800,
};

export const PLANES = Object.keys(PRECIOS);