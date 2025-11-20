import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getUserFinancialProfile, createUserFinancialProfile, updateUserFinancialProfile } from '@/lib/db';

export async function GET(request: NextRequest) {
    const sessionId = request.cookies.get('sessionId')?.value;
    if (!sessionId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const session = getSession(sessionId);
    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profile = getUserFinancialProfile(session.userId);

    // Return default values if no profile exists
    const financialProfile = profile || {
        monthlySalary: 0,
        monthlyBills: 0,
        monthlyInvestments: 0,
        monthlyLoans: 0,
        monthlySavings: 0,
        investmentReturns: 0
    };

    return NextResponse.json({ financialProfile });
}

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
        const {
            monthlySalary,
            monthlyBills,
            monthlyInvestments,
            monthlyLoans,
            monthlySavings,
            investmentReturns
        } = await request.json();

        // Validate monthlySalary
        if (monthlySalary === undefined || monthlySalary === null) {
            return NextResponse.json({ error: 'Monthly salary is required' }, { status: 400 });
        }

        if (typeof monthlySalary !== 'number' || monthlySalary <= 0) {
            return NextResponse.json({ error: 'Monthly salary must be a positive number' }, { status: 400 });
        }

        // Check if profile exists
        const existingProfile = getUserFinancialProfile(session.userId);

        let result;
        if (existingProfile) {
            // Update existing profile
            const success = updateUserFinancialProfile(session.userId, {
                monthlySalary,
                monthlyBills,
                monthlyInvestments,
                monthlyLoans,
                monthlySavings,
                investmentReturns
            });

            if (!success) {
                return NextResponse.json({ error: 'Failed to update financial profile' }, { status: 500 });
            }
        } else {
            // Create new profile
            result = createUserFinancialProfile(session.userId, {
                monthlySalary,
                monthlyBills,
                monthlyInvestments,
                monthlyLoans,
                monthlySavings,
                investmentReturns
            });
        }

        // Fetch and return the updated profile
        const updatedProfile = getUserFinancialProfile(session.userId);

        return NextResponse.json({
            success: true,
            financialProfile: updatedProfile,
            message: existingProfile ? 'Financial profile updated successfully' : 'Financial profile created successfully'
        });
    } catch (error) {
        return NextResponse.json({ error: 'Failed to save financial profile' }, { status: 500 });
    }
}
