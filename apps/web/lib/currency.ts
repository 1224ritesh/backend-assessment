type CountryCode = 'INDIA' | 'AMERICA' | null | undefined;

const CURRENCY_CONFIG: Record<'INDIA' | 'AMERICA', { locale: string; currency: string }> = {
  INDIA: { locale: 'en-IN', currency: 'INR' },
  AMERICA: { locale: 'en-US', currency: 'USD' },
};

export function formatCurrency(amount: number, country: CountryCode) {
  const config = country ? CURRENCY_CONFIG[country] : CURRENCY_CONFIG.INDIA;

  return new Intl.NumberFormat(config.locale, {
    style: 'currency',
    currency: config.currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
