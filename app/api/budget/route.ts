import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getUserFinancialProfile, getDailyExpenses } from '@/lib/db';
import { calculateDailyBudget, checkBudgetAlert } from '@/lib/budget';

export async function GET(request: NextRequest) {
    const sessionId = request.cookies.get('sessionId')?.value;
    if (!sessionId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const session = getSession(sessionId);
    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];

    // Get user's financial profile
    const financialProfile = getUserFinancialProfile(session.userId);

    // Calculate daily budget from financial profile
    const dailyBudget = financialProfile ? calculateDailyBudget(financialProfile) : 0;

    // Get today's expenses
    const expenses: any = getDailyExpenses(session.userId, date);
    const spent = expenses?.total || 0;

    // Calculate budget status
    const budgetAlert = checkBudgetAlert(dailyBudget, spent);
    const remaining = dailyBudget - spent;

    return NextResponse.json({
        dailyBudget,
        spent,
        remaining,
        exceeded: budgetAlert.exceeded,
        alert80Percent: budgetAlert.alert80Percent,
        percentageSpent: budgetAlert.percentageSpent
    });
}

// DEPRECATED: Users no longer set daily limits manually
// Budget is now auto-calculated from financial profile
/*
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
        const { limitAmount, date } = await request.json();

        if (!limitAmount) {
            return NextResponse.json({ error: 'Limit amount is required' }, { status: 400 });
        }

        const targetDate = date || new Date().toISOString().split('T')[0];

        setDailyLimit(session.userId, parseFloat(limitAmount), targetDate);

        return NextResponse.json({
            success: true,
            message: 'Daily limit set successfully'
        });
    } catch (error) {
        return NextResponse.json({ error: 'Failed to set daily limit' }, { status: 500 });
    }
}
*/
