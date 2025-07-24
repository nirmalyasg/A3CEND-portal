import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { getCurrencySymbol, getCurrencyName } from "@/components/ui/currency-selector";

interface CurrencyPreference {
  id?: number;
  userId: number;
  userType: string;
  preferredCurrency: string;
  createdAt?: string;
  updatedAt?: string;
}

export function useCurrency() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Get user's currency preference
  const { data: currencyData, isLoading, error } = useQuery({
    queryKey: ["currency-preference", user?.id, user?.userType],
    queryFn: async () => {
      if (!user) return null;
      
      const response = await apiRequest({
        url: `/api/currency-preferences?userType=${user.userType}`,
        method: "GET",
      });
      
      return response.data as CurrencyPreference;
    },
    enabled: !!user,
  });

  // Update currency preference
  const updateCurrencyMutation = useMutation({
    mutationFn: async (currency: string) => {
      if (!user) throw new Error("User not authenticated");
      
      const response = await apiRequest({
        url: "/api/currency-preferences",
        method: "PUT",
        data: {
          currency,
          userType: user.userType,
        },
      });
      
      return response.data as CurrencyPreference;
    },
    onSuccess: () => {
      // Invalidate currency preference query
      queryClient.invalidateQueries({
        queryKey: ["currency-preference", user?.id, user?.userType],
      });
    },
  });

  const preferredCurrency = currencyData?.preferredCurrency || "USD";
  const currencySymbol = getCurrencySymbol(preferredCurrency);
  const currencyName = getCurrencyName(preferredCurrency);

  // Format amount with preferred currency
  const formatAmount = (amount: number | string, options?: {
    showSymbol?: boolean;
    showCode?: boolean;
    decimals?: number;
  }) => {
    const {
      showSymbol = true,
      showCode = false,
      decimals = 2,
    } = options || {};

    const numAmount = typeof amount === "string" ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return "0.00";

    const formatted = numAmount.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

    let result = formatted;
    
    if (showSymbol) {
      result = `${currencySymbol}${result}`;
    }
    
    if (showCode) {
      result = `${result} ${preferredCurrency}`;
    }

    return result;
  };

  // Convert amount from one currency to another (placeholder for future currency conversion API)
  const convertAmount = (amount: number, fromCurrency: string, toCurrency: string) => {
    // For now, return the same amount since we don't have a currency conversion API
    // In the future, this could integrate with a real-time currency conversion service
    if (fromCurrency === toCurrency) return amount;
    
    // Placeholder conversion rates (would be replaced with real API)
    const conversionRates: Record<string, Record<string, number>> = {
      USD: { EUR: 0.85, GBP: 0.73, INR: 83.0, JPY: 110.0, CAD: 1.25, AUD: 1.35, SGD: 1.35 },
      EUR: { USD: 1.18, GBP: 0.86, INR: 97.6, JPY: 129.4, CAD: 1.47, AUD: 1.59, SGD: 1.59 },
      GBP: { USD: 1.37, EUR: 1.16, INR: 113.7, JPY: 150.7, CAD: 1.71, AUD: 1.85, SGD: 1.85 },
      INR: { USD: 0.012, EUR: 0.010, GBP: 0.009, JPY: 1.33, CAD: 0.015, AUD: 0.016, SGD: 0.016 },
      JPY: { USD: 0.009, EUR: 0.008, GBP: 0.007, INR: 0.75, CAD: 0.011, AUD: 0.012, SGD: 0.012 },
      CAD: { USD: 0.80, EUR: 0.68, GBP: 0.58, INR: 66.4, JPY: 88.0, AUD: 1.08, SGD: 1.08 },
      AUD: { USD: 0.74, EUR: 0.63, GBP: 0.54, INR: 61.5, JPY: 81.5, CAD: 0.93, SGD: 1.00 },
      SGD: { USD: 0.74, EUR: 0.63, GBP: 0.54, INR: 61.5, JPY: 81.5, CAD: 0.93, AUD: 1.00 },
    };

    const rate = conversionRates[fromCurrency]?.[toCurrency] || 1;
    return amount * rate;
  };

  return {
    preferredCurrency,
    currencySymbol,
    currencyName,
    isLoading,
    error,
    formatAmount,
    convertAmount,
    updateCurrency: updateCurrencyMutation.mutate,
    isUpdating: updateCurrencyMutation.isPending,
    updateError: updateCurrencyMutation.error,
  };
}