/** Valores monetários são sempre inteiros em centavos de USD. */
export function formatUSD(cents: number): string {
  if (!Number.isInteger(cents)) {
    throw new Error("Valor monetário deve ser um inteiro em centavos.");
  }
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const whole = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const fraction = String(abs % 100).padStart(2, "0");
  return `${sign}US$ ${whole},${fraction}`;
}

export const NOT_INFORMED = "Não informado";

export function formatOptionalUSD(cents: number | null): string {
  return cents === null ? NOT_INFORMED : formatUSD(cents);
}
