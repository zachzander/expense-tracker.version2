import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '../../../lib/auth';
import { getUserFinancialProfile, getExpenses } from '../../../lib/db';
import { calculateDailyBudget } from '../../../lib/budget';
import { GoogleGenerativeAI } from '@google/generative-ai';


export async function POST(request: NextRequest) {
  try {
    const sessionId = request.cookies.get('sessionId')?.value;
    if (!sessionId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const session = getSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get period from request (default 7 days)
    const { period } = await request.json();
    const days = period === 'month' ? 30 : 7;

    // Calculate date range
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const startDateStr = startDate.toISOString().split('T')[0];

    // Get expenses for period
    const expenses = getExpenses(session.userId, startDateStr, endDate);

    if (!expenses || expenses.length === 0) {
      return NextResponse.json({
        error: 'No expenses found',
        message: 'Add some expenses first to get insights!'
      }, { status: 400 });
    }

    // Get financial profile
    const financialProfile = getUserFinancialProfile(session.userId) as { monthlySalary?: number } | undefined;
    const dailyBudget = financialProfile ? calculateDailyBudget(financialProfile) : 0;

    // Calculate summary stats only (no individual expenses sent to AI)
    const totalSpent = expenses.reduce((sum: number, exp: any) => sum + exp.amount, 0);
    const dailyAverage = totalSpent / days;

    // Get top 3 categories only
    const categoryTotals: { [key: string]: number } = {};
    expenses.forEach((exp: any) => {
      categoryTotals[exp.category_name] = (categoryTotals[exp.category_name] || 0) + exp.amount;
    });

    const topCategories = Object.entries(categoryTotals)
      .map(([name, amount]) => ({
        name,
        amount: amount as number,
        percentage: ((amount as number / totalSpent) * 100).toFixed(1)
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 3); // Only top 3

    const expenseCount = expenses.length;

    // Call Gemini API
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    // Super minimal prompt with only key stats
    const prompt = `You are a financial advisor. Analyze this ${days}-day spending summary and respond with JSON only.

Stats:
- Total: ₹${totalSpent.toFixed(0)}
- Daily avg: ₹${dailyAverage.toFixed(0)}
- Budget: ₹${dailyBudget.toFixed(0)}/day
- Top category: ${topCategories[0]?.name} (${topCategories[0]?.percentage}%)
- Expenses: ${expenseCount} transactions

JSON format (no markdown):
{
  "summary": "Brief 2-sentence spending analysis",
  "recommendations": ["actionable tip 1", "actionable tip 2", "actionable tip 3"],
  "positive_notes": ["positive observation 1"]
}

Keep it under 150 words. Be encouraging.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let aiText = response.text();

    console.log("Raw AI Text:", aiText);

    // Clean up response - remove markdown code blocks if present
    aiText = aiText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    let aiInsights;
    try {
      aiInsights = JSON.parse(aiText);
    } catch (parseError) {
      // Fallback insights if JSON parsing fails
      aiInsights = {
        summary: "Based on your spending patterns, you're tracking your expenses well.",
        recommendations: [
          `Your top spending category is ${topCategories[0].name} at ${topCategories[0].percentage}% of total spending`,
          dailyAverage > dailyBudget
            ? `Try to reduce daily spending by ₹${(dailyAverage - dailyBudget).toFixed(2)} to stay within budget`
            : `Great job! You're staying under your daily budget`,
          "Continue tracking all expenses to maintain good financial awareness"
        ],
        positive_notes: [
          `You've tracked ${expenses.length} expenses in the last ${days} days - excellent consistency!`
        ]
      };
    }

    // Return insights
    return NextResponse.json({
      period: days === 30 ? 'month' : 'week',
      stats: {
        total_spent: totalSpent,
        daily_average: dailyAverage,
        daily_budget: dailyBudget,
        budget_difference: dailyAverage - dailyBudget,
        top_categories: topCategories,
        expense_count: expenses.length
      },
      ai_insights: aiInsights
    });

  } catch (error) {
    console.error('Insights API Error:', error);
    return NextResponse.json({
      error: 'Failed to generate insights',
      message: 'Please try again later'
    }, { status: 500 });
  }
}
