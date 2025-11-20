import Database from 'better-sqlite3';
import { hashSync } from 'bcryptjs';
import path from 'path';

const db = new Database(path.join(process.cwd(), 'expense-tracker.db'));

// Initialize database tables
export function initDatabase() {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      pin_hash TEXT NOT NULL,
      security_answer_hash TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // User financial profile table
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_financial_profile (
      user_id INTEGER PRIMARY KEY,
      monthly_salary REAL NOT NULL,
      monthly_bills REAL DEFAULT 0,
      monthly_investments REAL DEFAULT 0,
      monthly_loans REAL DEFAULT 0,
      monthly_savings REAL DEFAULT 0,
      investment_returns REAL DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Categories table
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Expenses table
  db.exec(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      category_id INTEGER NOT NULL,
      description TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `);

  // Daily limits table
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_limits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      limit_amount REAL NOT NULL,
      date DATE NOT NULL,
      UNIQUE(user_id, date),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Sessions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      session_id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      username TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Goal fund transactions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS goal_fund_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      date DATE NOT NULL,
      daily_budget REAL NOT NULL,
      spent REAL NOT NULL,
      saved REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      UNIQUE(user_id, date)
    )
  `);

  // Create default categories for new users
  console.log('Database initialized successfully');
}

// User operations
export function createUser(username: string, pin: string, securityAnswer?: string) {
  const hashedPin = hashSync(pin, 10);
  const hashedAnswer = securityAnswer ? hashSync(securityAnswer.toLowerCase().trim(), 10) : null;
  const stmt = db.prepare('INSERT INTO users (username, pin_hash, security_answer_hash) VALUES (?, ?, ?)');
  const result = stmt.run(username, hashedPin, hashedAnswer);
  return result.lastInsertRowid;
}

export function resetUserPin(username: string, newPin: string) {
  const hashedPin = hashSync(newPin, 10);
  const stmt = db.prepare('UPDATE users SET pin_hash = ? WHERE username = ?');
  const result = stmt.run(hashedPin, username);
  return result.changes > 0;
}

export function verifySecurityAnswer(username: string, answer: string): boolean {
  const user: any = getUserByUsername(username);
  if (!user || !user.security_answer_hash) {
    return false;
  }
  const { compareSync } = require('bcryptjs');
  return compareSync(answer.toLowerCase().trim(), user.security_answer_hash);
}

export function getUserByUsername(username: string) {
  const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
  return stmt.get(username);
}

export function getUserById(id: number) {
  const stmt = db.prepare('SELECT id, username, created_at FROM users WHERE id = ?');
  return stmt.get(id);
}

export function getUserFinancialProfile(userId: number) {
  const stmt = db.prepare(`
    SELECT
      monthly_salary as monthlySalary,
      monthly_bills as monthlyBills,
      monthly_investments as monthlyInvestments,
      monthly_loans as monthlyLoans,
      monthly_savings as monthlySavings,
      investment_returns as investmentReturns
    FROM user_financial_profile WHERE user_id = ?
  `);
  return stmt.get(userId);
}

export function createUserFinancialProfile(userId: number, financialData: {
  monthlySalary: number;
  monthlyBills?: number;
  monthlyInvestments?: number;
  monthlyLoans?: number;
  monthlySavings?: number;
  investmentReturns?: number;
}) {
  const stmt = db.prepare(`
    INSERT INTO user_financial_profile (
      user_id, monthly_salary, monthly_bills, monthly_investments,
      monthly_loans, monthly_savings, investment_returns
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(
    userId,
    financialData.monthlySalary,
    financialData.monthlyBills || 0,
    financialData.monthlyInvestments || 0,
    financialData.monthlyLoans || 0,
    financialData.monthlySavings || 0,
    financialData.investmentReturns || 0
  );
  return result.lastInsertRowid;
}

export function updateUserFinancialProfile(userId: number, financialData: {
  monthlySalary?: number;
  monthlyBills?: number;
  monthlyInvestments?: number;
  monthlyLoans?: number;
  monthlySavings?: number;
  investmentReturns?: number;
}) {
  const stmt = db.prepare(`
    UPDATE user_financial_profile SET
      monthly_salary = ?,
      monthly_bills = ?,
      monthly_investments = ?,
      monthly_loans = ?,
      monthly_savings = ?,
      investment_returns = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE user_id = ?
  `);
  const result = stmt.run(
    financialData.monthlySalary || null,
    financialData.monthlyBills || null,
    financialData.monthlyInvestments || null,
    financialData.monthlyLoans || null,
    financialData.monthlySavings || null,
    financialData.investmentReturns || null,
    userId
  );
  return result.changes > 0;
}

// Category operations
export function createCategory(userId: number, name: string) {
  const stmt = db.prepare('INSERT INTO categories (user_id, name) VALUES (?, ?)');
  const result = stmt.run(userId, name);
  return result.lastInsertRowid;
}

export function getCategories(userId: number) {
  const stmt = db.prepare('SELECT * FROM categories WHERE user_id = ? ORDER BY name');
  return stmt.all(userId);
}

export function getCategoryById(id: number) {
  const stmt = db.prepare('SELECT * FROM categories WHERE id = ?');
  return stmt.get(id);
}

// Expense operations
export function createExpense(userId: number, amount: number, categoryId: number, description: string = '') {
  // Get current timestamp in ISO format (local time)
  const now = new Date().toISOString();
  const stmt = db.prepare('INSERT INTO expenses (user_id, amount, category_id, description, timestamp) VALUES (?, ?, ?, ?, ?)');
  const result = stmt.run(userId, amount, categoryId, description, now);
  return result.lastInsertRowid;
}

export function getExpenses(userId: number, startDate?: string, endDate?: string) {
  let query = `
    SELECT e.*, c.name as category_name
    FROM expenses e
    JOIN categories c ON e.category_id = c.id
    WHERE e.user_id = ?
  `;
  const params: any[] = [userId];

  if (startDate) {
    query += ' AND date(e.timestamp) >= ?';
    params.push(startDate);
  }
  if (endDate) {
    query += ' AND date(e.timestamp) <= ?';
    params.push(endDate);
  }

  query += ' ORDER BY e.timestamp DESC';

  const stmt = db.prepare(query);
  return stmt.all(...params);
}

export function updateExpense(id: number, userId: number, updates: { amount?: number, categoryId?: number, description?: string }) {
  // First verify the expense exists and belongs to the user
  const existingExpense = db.prepare('SELECT * FROM expenses WHERE id = ? AND user_id = ?').get(id, userId);
  if (!existingExpense) {
    return null; // Expense not found or doesn't belong to user
  }

  // Build dynamic update query
  const updateFields: string[] = [];
  const values: any[] = [];

  if (updates.amount !== undefined) {
    updateFields.push('amount = ?');
    values.push(updates.amount);
  }

  if (updates.categoryId !== undefined) {
    updateFields.push('category_id = ?');
    values.push(updates.categoryId);
  }

  if (updates.description !== undefined) {
    updateFields.push('description = ?');
    values.push(updates.description);
  }

  if (updateFields.length === 0) {
    // No updates provided, return existing expense
    return existingExpense;
  }

  // Add updated_at timestamp
  updateFields.push('timestamp = CURRENT_TIMESTAMP');

  const query = `UPDATE expenses SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`;
  values.push(id, userId);

  const result = db.prepare(query).run(...values);

  if (result.changes > 0) {
    // Return the updated expense
    return db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
  }

  return null;
}

export function deleteExpense(id: number, userId: number) {
  const stmt = db.prepare('DELETE FROM expenses WHERE id = ? AND user_id = ?');
  return stmt.run(id, userId);
}

// Daily limit operations
export function setDailyLimit(userId: number, limitAmount: number, date: string) {
  const stmt = db.prepare(`
    INSERT INTO daily_limits (user_id, limit_amount, date) 
    VALUES (?, ?, ?)
    ON CONFLICT(user_id, date) DO UPDATE SET limit_amount = excluded.limit_amount
  `);
  return stmt.run(userId, limitAmount, date);
}

export function getDailyLimit(userId: number, date: string) {
  const stmt = db.prepare('SELECT * FROM daily_limits WHERE user_id = ? AND date = ?');
  return stmt.get(userId, date);
}

export function getDailyExpenses(userId: number, date: string) {
  const stmt = db.prepare(`
    SELECT SUM(amount) as total
    FROM expenses
    WHERE user_id = ? AND date(timestamp) = ?
  `);
  return stmt.get(userId, date);
}

// Statistics operations
export function getExpenseStats(userId: number, startDate: string, endDate: string, groupBy: 'day' | 'week' | 'month' = 'day') {
  let dateFormat = '%Y-%m-%d';
  if (groupBy === 'week') {
    dateFormat = '%Y-W%W';
  } else if (groupBy === 'month') {
    dateFormat = '%Y-%m';
  }

  const stmt = db.prepare(`
    SELECT
      strftime('${dateFormat}', timestamp) as period,
      c.name as category_name,
      SUM(amount) as total_amount,
      COUNT(*) as transaction_count
    FROM expenses e
    JOIN categories c ON e.category_id = c.id
    WHERE e.user_id = ? AND date(e.timestamp) BETWEEN ? AND ?
    GROUP BY period, c.name
    ORDER BY period, total_amount DESC
  `);

  return stmt.all(userId, startDate, endDate);
}

// Goal fund operations
export function createGoalFundTransaction(userId: number, date: string, dailyBudget: number, spent: number, saved: number) {
  const stmt = db.prepare(`
    INSERT INTO goal_fund_transactions (user_id, date, daily_budget, spent, saved)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, date) DO UPDATE SET
      daily_budget = excluded.daily_budget,
      spent = excluded.spent,
      saved = excluded.saved
  `);
  return stmt.run(userId, date, dailyBudget, spent, saved);
}

export function getGoalFundTransactions(userId: number, startDate?: string, endDate?: string) {
  let query = `
    SELECT date, daily_budget, spent, saved, created_at
    FROM goal_fund_transactions
    WHERE user_id = ?
  `;
  const params: any[] = [userId];

  if (startDate) {
    query += ' AND date >= ?';
    params.push(startDate);
  }
  if (endDate) {
    query += ' AND date <= ?';
    params.push(endDate);
  }

  query += ' ORDER BY date DESC';

  const stmt = db.prepare(query);
  return stmt.all(...params);
}

export function getGoalFundTotal(userId: number) {
  const stmt = db.prepare(`
    SELECT SUM(saved) as total_saved
    FROM goal_fund_transactions
    WHERE user_id = ?
  `);
  const result: any = stmt.get(userId);
  return result?.total_saved || 0;
}

export function getGoalFundTransactionDates(userId: number) {
  const stmt = db.prepare(`
    SELECT date
    FROM goal_fund_transactions
    WHERE user_id = ?
    ORDER BY date
  `);
  return stmt.all(userId).map((row: any) => row.date);
}

export function getUserProfileCreationDate(userId: number) {
  const stmt = db.prepare(`
    SELECT created_at
    FROM user_financial_profile
    WHERE user_id = ?
  `);
  const result: any = stmt.get(userId);
  return result?.created_at ? new Date(result.created_at).toISOString().split('T')[0] : null;
}

// Initialize database on import
initDatabase();

export default db;
