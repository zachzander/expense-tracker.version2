import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  getUserFinancialProfile,
  getGoalFundTotal,
  getGoalFundTransactions,
  getDailyExpenses
} from '@/lib/db';
import { calculateDailyBudget } from '@/lib/budget';

export async function GET(request: NextRequest) {
  const sessionId = request.cookies.get('sessionId')?.value;
  if (!sessionId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const session = getSession(sessionId);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Get user's financial profile
    const financialProfile = getUserFinancialProfile(session.userId);

    // Calculate current daily budget
    const currentDailyBudget = financialProfile ? calculateDailyBudget(financialProfile) : 0;

    // Get total accumulated savings
    const totalSaved = getGoalFundTotal(session.userId);

    // Get transaction history
    const transactionHistory = getGoalFundTransactions(session.userId);

    // Get today's expenses
    const today = new Date().toISOString().split('T')[0];
    const todayExpenses: any = getDailyExpenses(session.userId, today);
    const todaySpent = todayExpenses?.total || 0;

    // Calculate today's potential saving
    const todayPotentialSaving = Math.max(0, currentDailyBudget - todaySpent);

    return NextResponse.json({
      total_saved: totalSaved,
      transaction_history: transactionHistory,
      current_daily_budget: currentDailyBudget,
      today_spent: todaySpent,
      today_potential_saving: todayPotentialSaving
    });
  } catch (error) {
    console.error('Error fetching goal fund data:', error);
    return NextResponse.json({ error: 'Failed to fetch goal fund data' }, { status: 500 });
  }
}
