export interface FinancialProfile {
  monthlySalary?: number;
  monthlyBills?: number;
  monthlyInvestments?: number;
  monthlyLoans?: number;
  monthlySavings?: number;
  investmentReturns?: number;
}

export interface BudgetAlert {
  exceeded: boolean;
  alert80Percent: boolean;
  percentageSpent: number;
}

/**
 * Calculate daily budget based on monthly financial profile
 * Formula: (monthlySalary - monthlyBills - monthlyInvestments - monthlyLoans - monthlySavings + investmentReturns) ÷ 30
 */
export function calculateDailyBudget(financialProfile: FinancialProfile): number {
  const {
    monthlySalary = 0,
    monthlyBills = 0,
    monthlyInvestments = 0,
    monthlyLoans = 0,
    monthlySavings = 0,
    investmentReturns = 0
  } = financialProfile;

  // Calculate disposable monthly income
  const disposableIncome = monthlySalary - monthlyBills - monthlyInvestments - monthlyLoans - monthlySavings + investmentReturns;

  // Divide by 30 to get daily budget
  const dailyBudget = disposableIncome / 30;

  // Handle edge cases - ensure non-negative result
  return Math.max(0, dailyBudget);
}

/**
 * Check budget status and return alert information
 */
export function checkBudgetAlert(dailyBudget: number, amountSpent: number): BudgetAlert {
  const percentageSpent = dailyBudget > 0 ? (amountSpent / dailyBudget) * 100 : 0;

  return {
    exceeded: dailyBudget > 0 && amountSpent > dailyBudget,
    alert80Percent: dailyBudget > 0 && amountSpent >= (dailyBudget * 0.8),
    percentageSpent: Math.round(percentageSpent * 100) / 100 // Round to 2 decimal places
  };
}
