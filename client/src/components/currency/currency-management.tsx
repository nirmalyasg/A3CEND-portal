import React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CurrencySelector } from "@/components/ui/currency-selector";
import { useCurrency } from "@/hooks/use-currency";
import { Settings, Globe, DollarSign } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function CurrencyManagement() {
  const { 
    preferredCurrency, 
    currencySymbol, 
    currencyName,
    updateCurrency, 
    isUpdating, 
    isLoading,
    formatAmount 
  } = useCurrency();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Currency Preferences
          </CardTitle>
          <CardDescription>Customize how financial information is displayed</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-[120px]" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-[100px]" />
            <Skeleton className="h-6 w-[80px]" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="h-5 w-5" />
          Currency Preferences
        </CardTitle>
        <CardDescription>
          Customize how financial information is displayed across your dashboard
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Currency Selector */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Display Currency</label>
          <CurrencySelector
            value={preferredCurrency}
            onValueChange={updateCurrency}
            disabled={isUpdating}
          />
        </div>

        {/* Current Settings Display */}
        <div className="p-4 bg-muted/50 rounded-lg space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Settings className="h-4 w-4" />
            Current Settings
          </div>
          
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Currency:</span>
              <div className="font-medium">{currencyName}</div>
            </div>
            <div>
              <span className="text-muted-foreground">Symbol:</span>
              <div className="font-medium">{currencySymbol}</div>
            </div>
          </div>

          <div className="pt-2 border-t">
            <div className="text-xs text-muted-foreground mb-1">Sample Formatting:</div>
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                <DollarSign className="h-3 w-3" />
                <span>{formatAmount(1234.56)}</span>
              </div>
              <div className="flex items-center gap-1">
                <DollarSign className="h-3 w-3" />
                <span>{formatAmount(1000000)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Information Note */}
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="text-sm text-blue-800">
            <strong>Note:</strong> This setting affects how all monetary values are displayed throughout your dashboard, including revenue, invoices, and financial reports. The underlying data remains unchanged.
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default CurrencyManagement;