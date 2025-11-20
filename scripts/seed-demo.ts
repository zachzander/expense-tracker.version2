import {
  getUserByUsername,
  createUser,
  createCategory,
  createUserFinancialProfile,
  getUserFinancialProfile,
  getCategories
} from '../lib/db';
import Database from 'better-sqlite3';
import path from 'path';

// Demo data constants
const DEMO_USERNAME = 'demo';
const DEMO_PIN = '000000';
const DEMO_SECURITY_ANSWER = 'demo';

const FINANCIAL_PROFILE = {
  monthlySalary: 30000,
  monthlyBills: 5000,
  monthlyInvestments: 3000,
  monthlyLoans: 2000,
  monthlySavings: 2000,
  investmentReturns: 500
};

const CATEGORIES = ['Food', 'Entertainment', 'Grocery', 'Health', 'Other'];

const CATEGORY_RANGES = {
  Food: { min: 50, max: 300 },
  Entertainment: { min: 100, max: 500 },
  Grocery: { min: 200, max: 800 },
  Health: { min: 100, max: 600 },
  Other: { min: 50, max: 400 }
};

const FOOD_DESCRIPTIONS = [
  'Lunch at restaurant', 'Coffee and pastry', 'Street food', 'Dinner delivery',
  'Breakfast at cafe', 'Snacks from store', 'Fast food meal', 'Home delivery',
  'Tea and biscuits', 'Ice cream', 'Pizza delivery', 'Burger and fries'
];

const ENTERTAINMENT_DESCRIPTIONS = [
  'Movie tickets', 'Concert tickets', 'Streaming subscription', 'Game purchase',
  'Bowling night', 'Arcade games', 'Book purchase', 'Magazine subscription',
  'Online gaming', 'Sports event', 'Theater show', 'Music streaming'
];

const GROCERY_DESCRIPTIONS = [
  'Weekly groceries', 'Vegetables and fruits', 'Meat and poultry', 'Dairy products',
  'Bread and bakery', 'Cleaning supplies', 'Personal care', 'Household items',
  'Beverages', 'Snacks and chips', 'Frozen foods', 'Canned goods'
];

const HEALTH_DESCRIPTIONS = [
  'Doctor consultation', 'Medicine purchase', 'Dental checkup', 'Pharmacy items',
  'Health insurance', 'Gym membership', 'Fitness equipment', 'Vitamins and supplements',
  'Medical tests', 'Therapy session', 'Eye checkup', 'First aid supplies'
];

const OTHER_DESCRIPTIONS = [
  'Transportation fare', 'Mobile recharge', 'Internet bill', 'Electricity bill',
  'Gas cylinder', 'Petrol refill', 'Parking fee', 'ATM withdrawal fee',
  'Bank charges', 'Postage stamps', 'Courier service', 'Laundry service'
];

const CATEGORY_DESCRIPTIONS = {
  Food: FOOD_DESCRIPTIONS,
  Entertainment: ENTERTAINMENT_DESCRIPTIONS,
  Grocery: GROCERY_DESCRIPTIONS,
  Health: HEALTH_DESCRIPTIONS,
  Other: OTHER_DESCRIPTIONS
};

// Utility functions
function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getRandomAmount(category: string): number {
  const range = CATEGORY_RANGES[category as keyof typeof CATEGORY_RANGES];
  return getRandomInt(range.min, range.max);
}

function getRandomDescription(category: string): string {
  const descriptions = CATEGORY_DESCRIPTIONS[category as keyof typeof CATEGORY_DESCRIPTIONS];
  return descriptions[getRandomInt(0, descriptions.length - 1)];
}

function getRandomDateInPast(days: number): Date {
  const now = new Date();
  const pastDate = new Date(now.getTime() - (days * 24 * 60 * 60 * 1000));
  // Randomize time within the day
  pastDate.setHours(getRandomInt(8, 22), getRandomInt(0, 59), getRandomInt(0, 59), 0);
  return pastDate;
}

async function seedDemoData() {
  console.log('Starting demo data seeding...');

  // Initialize database connection for custom timestamp inserts
  const db = new Database(path.join(process.cwd(), 'expense-tracker.db'));
  const insertExpenseStmt = db.prepare(
    'INSERT INTO expenses (user_id, amount, category_id, description, timestamp) VALUES (?, ?, ?, ?, ?)'
  );

  // Check if demo user already exists
  const existingUser = getUserByUsername(DEMO_USERNAME);
  let userId: number;
  if (!existingUser) {
    console.log('Creating demo user...');
    userId = Number(createUser(DEMO_USERNAME, DEMO_PIN, DEMO_SECURITY_ANSWER));
    console.log(`Demo user created with ID: ${userId}`);
  } else {
    console.log('Demo user already exists.');
    userId = (existingUser as any).id;
  }

  // Check if financial profile exists
  const existingProfile = getUserFinancialProfile(userId);
  if (!existingProfile) {
    console.log('Creating financial profile...');
    createUserFinancialProfile(userId, FINANCIAL_PROFILE);
    console.log('Financial profile created');
  } else {
    console.log('Financial profile already exists.');
  }

  // Check if categories exist
  const existingCategories = getCategories(userId);
  const categoryIds: { [key: string]: number } = {};
  if (existingCategories.length === 0) {
    console.log('Creating default categories...');
    for (const category of CATEGORIES) {
      const categoryId = createCategory(userId, category);
      categoryIds[category] = Number(categoryId);
      console.log(`Created category: ${category} (ID: ${categoryId})`);
    }
  } else {
    console.log('Categories already exist.');
    // Populate categoryIds from existing categories
    existingCategories.forEach((cat: any) => {
      categoryIds[cat.name] = cat.id;
    });
  }

  console.log('Generating expense data for the past 60 days...');
  let expenseCount = 0;

  for (let day = 0; day < 60; day++) {
    const date = getRandomDateInPast(day);
    const numExpenses = getRandomInt(3, 8);

    for (let i = 0; i < numExpenses; i++) {
      const category = CATEGORIES[getRandomInt(0, CATEGORIES.length - 1)];
      const amount = getRandomAmount(category);
      const description = getRandomDescription(category);

      // Create timestamp for this expense (space throughout the day)
      const expenseDate = new Date(date.getTime() + (i * getRandomInt(1, 4) * 60 * 60 * 1000));
      const timestamp = expenseDate.toISOString().slice(0, 19).replace('T', ' '); // SQLite datetime format

      insertExpenseStmt.run(Number(userId), amount, categoryIds[category], description, timestamp);
      expenseCount++;

      if (expenseCount % 100 === 0) {
        console.log(`Created ${expenseCount} expenses...`);
      }
    }
  }

  console.log(`Demo data seeding completed! Created ${expenseCount} expenses.`);
  db.close();
}

// Run the seeding script
seedDemoData().catch(console.error);
