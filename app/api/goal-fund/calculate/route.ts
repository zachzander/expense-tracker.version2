import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  getUserFinancialProfile,
  getDailyExpenses,
  createGoalFundTransaction,
  getGoalFundTransactionDates,
  getUserProfileCreationDate,
  getGoalFundTotal
} from '@/lib/db';
import { calculateDailyBudget } from '@/lib/budget';

export async function POST(request: NextRequest) {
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
    if (!financialProfile) {
      return NextResponse.json({ error: 'Financial profile not found' }, { status: 400 });
    }

    // Calculate current daily budget
    const dailyBudget = calculateDailyBudget(financialProfile);

    // Get the date when user first set their financial profile
    const profileCreationDate = getUserProfileCreationDate(session.userId);
    if (!profileCreationDate) {
      return NextResponse.json({ error: 'Profile creation date not found' }, { status: 400 });
    }

    // Get existing goal fund transaction dates
    const existingDates = getGoalFundTransactionDates(session.userId);

    // Calculate date range from profile creation to yesterday
    const startDate = new Date(profileCreationDate);
    const endDate = new Date();
    endDate.setDate(endDate.getDate() - 1); // Yesterday

    const transactionsCreated = [];

    // Loop through each day from profile creation to yesterday
    for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
      const dateString = date.toISOString().split('T')[0];

      // Skip if transaction already exists for this date
      if (existingDates.includes(dateString)) {
        continue;
      }

      // Get expenses for this date
      const dailyExpenses: any = getDailyExpenses(session.userId, dateString);
      const spent = dailyExpenses?.total || 0;

      // Calculate saved amount (only positive savings)
      const saved = Math.max(0, dailyBudget - spent);

      // Only create transaction if there's positive savings
      if (saved > 0) {
        createGoalFundTransaction(session.userId, dateString, dailyBudget, spent, saved);
        transactionsCreated.push({
          date: dateString,
          daily_budget: dailyBudget,
          spent: spent,
          saved: saved
        });
      }
    }

    // Get updated total
    const totalAccumulated = getGoalFundTotal(session.userId);

    return NextResponse.json({
      success: true,
      message: `Processed ${transactionsCreated.length} days`,
      total_accumulated: totalAccumulated,
      transactions_created: transactionsCreated
    });
  } catch (error) {
    console.error('Error calculating goal fund:', error);
    return NextResponse.json({ error: 'Failed to calculate goal fund' }, { status: 500 });
  }
}
