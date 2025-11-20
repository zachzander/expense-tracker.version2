import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { updateExpense, deleteExpense } from '@/lib/db';

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sessionId = request.cookies.get('sessionId')?.value;
  if (!sessionId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const session = getSession(sessionId);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const expenseId = parseInt(id);
  if (isNaN(expenseId)) {
    return NextResponse.json({ error: 'Invalid expense ID' }, { status: 400 });
  }

  try {
    const { amount, categoryId, description } = await request.json();

    // Validate that at least one field is provided
    if (amount === undefined && categoryId === undefined && description === undefined) {
      return NextResponse.json({ error: 'At least one field must be provided for update' }, { status: 400 });
    }

    // Validate amount if provided
    if (amount !== undefined && (typeof amount !== 'number' || amount <= 0)) {
      return NextResponse.json({ error: 'Amount must be a positive number' }, { status: 400 });
    }

    // Validate categoryId if provided
    if (categoryId !== undefined && (typeof categoryId !== 'number' || categoryId <= 0)) {
      return NextResponse.json({ error: 'Category ID must be a positive number' }, { status: 400 });
    }

    const updates: { amount?: number; categoryId?: number; description?: string } = {};

    if (amount !== undefined) updates.amount = amount;
    if (categoryId !== undefined) updates.categoryId = categoryId;
    if (description !== undefined) updates.description = description;

    const updatedExpense = updateExpense(expenseId, session.userId, updates);

    if (!updatedExpense) {
      return NextResponse.json({ error: 'Expense not found or does not belong to user' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      expense: updatedExpense,
      message: 'Expense updated successfully'
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update expense' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sessionId = request.cookies.get('sessionId')?.value;
  if (!sessionId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const session = getSession(sessionId);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const expenseId = parseInt(id);
  if (isNaN(expenseId)) {
    return NextResponse.json({ error: 'Invalid expense ID' }, { status: 400 });
  }

  try {
    const result = deleteExpense(expenseId, session.userId);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Expense not found or does not belong to user' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Expense deleted successfully'
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete expense' }, { status: 500 });
  }
}
