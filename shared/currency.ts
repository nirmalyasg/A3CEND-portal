export const SUPPORTED_CURRENCIES = {
  USD: { symbol: '$', name: 'US Dollar', code: 'USD' },
  EUR: { symbol: '€', name: 'Euro', code: 'EUR' },
  GBP: { symbol: '£', name: 'British Pound', code: 'GBP' },
  INR: { symbol: '₹', name: 'Indian Rupee', code: 'INR' },
  JPY: { symbol: '¥', name: 'Japanese Yen', code: 'JPY' },
  CAD: { symbol: 'C$', name: 'Canadian Dollar', code: 'CAD' },
  AUD: { symbol: 'A$', name: 'Australian Dollar', code: 'AUD' },
  SGD: { symbol: 'S$', name: 'Singapore Dollar', code: 'SGD' },
} as const;

export type CurrencyCode = keyof typeof SUPPORTED_CURRENCIES;

export const DEFAULT_CURRENCY: CurrencyCode = 'USD';

export interface CurrencyPreference {
  id?: number;
  userId: number;
  userType: 'coach' | 'coaching_company' | 'admin' | 'learner';
  preferredCurrency: CurrencyCode;
  createdAt?: Date;
  updatedAt?: Date;
}

export const formatCurrency = (
  amount: number, 
  currencyCode: CurrencyCode = DEFAULT_CURRENCY,
  options: {
    showSymbol?: boolean;
    showCode?: boolean;
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
  } = {}
): string => {
  const {
    showSymbol = true,
    showCode = false,
    minimumFractionDigits = 0,
    maximumFractionDigits = 2
  } = options;

  const currency = SUPPORTED_CURRENCIES[currencyCode];
  const formattedAmount = amount.toLocaleString('en-US', {
    minimumFractionDigits,
    maximumFractionDigits
  });

  if (showSymbol && showCode) {
    return `${currency.symbol}${formattedAmount} ${currency.code}`;
  } else if (showSymbol) {
    return `${currency.symbol}${formattedAmount}`;
  } else if (showCode) {
    return `${formattedAmount} ${currency.code}`;
  } else {
    return formattedAmount;
  }
};

export const parseCurrency = (currencyString: string): { amount: number; currency: CurrencyCode } => {
  // Remove all currency symbols and codes to extract the number
  const cleanAmount = currencyString.replace(/[^\d.,]/g, '').replace(/,/g, '');
  const amount = parseFloat(cleanAmount) || 0;
  
  // Try to detect currency from the string
  for (const [code, info] of Object.entries(SUPPORTED_CURRENCIES)) {
    if (currencyString.includes(info.symbol) || currencyString.includes(info.code)) {
      return { amount, currency: code as CurrencyCode };
    }
  }
  
  return { amount, currency: DEFAULT_CURRENCY };
};

export const convertCurrency = async (
  amount: number,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode
): Promise<number> => {
  // For now, return the same amount (conversion would require external API)
  // In production, this would integrate with a currency conversion API
  if (fromCurrency === toCurrency) return amount;
  
  // Placeholder conversion rates for demo purposes
  const conversionRates: Record<string, Record<string, number>> = {
    USD: { EUR: 0.85, GBP: 0.75, INR: 83.0, JPY: 148.0, CAD: 1.35, AUD: 1.55, SGD: 1.35 },
    EUR: { USD: 1.18, GBP: 0.88, INR: 97.6, JPY: 174.0, CAD: 1.59, AUD: 1.83, SGD: 1.59 },
    GBP: { USD: 1.33, EUR: 1.14, INR: 110.4, JPY: 197.0, CAD: 1.80, AUD: 2.07, SGD: 1.80 },
    INR: { USD: 0.012, EUR: 0.010, GBP: 0.009, JPY: 1.78, CAD: 0.016, AUD: 0.019, SGD: 0.016 },
    JPY: { USD: 0.0068, EUR: 0.0057, GBP: 0.0051, INR: 0.56, CAD: 0.0091, AUD: 0.010, SGD: 0.0091 },
    CAD: { USD: 0.74, EUR: 0.63, GBP: 0.56, INR: 61.5, JPY: 110.0, AUD: 1.15, SGD: 1.00 },
    AUD: { USD: 0.65, EUR: 0.55, GBP: 0.48, INR: 53.5, JPY: 95.5, CAD: 0.87, SGD: 0.87 },
    SGD: { USD: 0.74, EUR: 0.63, GBP: 0.56, INR: 61.5, JPY: 110.0, CAD: 1.00, AUD: 1.15 }
  };
  
  const rate = conversionRates[fromCurrency]?.[toCurrency] || 1;
  return amount * rate;
};

export const getCurrencySymbol = (currencyCode: CurrencyCode): string => {
  return SUPPORTED_CURRENCIES[currencyCode]?.symbol || '$';
};

export const getCurrencyName = (currencyCode: CurrencyCode): string => {
  return SUPPORTED_CURRENCIES[currencyCode]?.name || 'US Dollar';
};