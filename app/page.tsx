'use client';

import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { Progress } from '@/components/ui/progress';
import TransactionHistory from './components/TransactionHistory';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function Home() {
    const [activeTab, setActiveTab] = useState('add-expense');
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [isRegistering, setIsRegistering] = useState(false);
    const [isForgotPin, setIsForgotPin] = useState(false);
    const [username, setUsername] = useState('');
    const [pin, setPin] = useState('');
    const [securityAnswer, setSecurityAnswer] = useState('');
    const [newPin, setNewPin] = useState('');
    const [user, setUser] = useState<any>(null);

    // Expense data
    const [expenses, setExpenses] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [amount, setAmount] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [description, setDescription] = useState('');
    const [budgetInfo, setBudgetInfo] = useState<any>(null);

    // Edit expense state
    const [editingExpenseId, setEditingExpenseId] = useState<number | null>(null);
    const [editAmount, setEditAmount] = useState('');
    const [editCategory, setEditCategory] = useState('');
    const [editDescription, setEditDescription] = useState('');
    const [stats, setStats] = useState<any[]>([]);
    const [viewPeriod, setViewPeriod] = useState<'week' | 'month' | 'year'>('week');
    const [pieChartPeriod, setPieChartPeriod] = useState<'today' | 'week' | 'month'>('month');
    const [pieChartExpenses, setPieChartExpenses] = useState<any[]>([]);
    const [spendingTrendPeriod, setSpendingTrendPeriod] = useState<'week' | 'month'>('week');
    const [spendingTrendData, setSpendingTrendData] = useState<any[]>([]);
    const [message, setMessage] = useState('');
    const [transactionHistoryKey, setTransactionHistoryKey] = useState(0);
    const [profileUpdateCounter, setProfileUpdateCounter] = useState(0);

    // Financial Profile data
    const [financialProfile, setFinancialProfile] = useState({
        monthlySalary: '',
        monthlyBills: '',
        monthlyInvestments: '',
        monthlyLoans: '',
        monthlySavings: '',
        investmentReturns: ''
    });

    // Goal Fund data
    const [goalFundData, setGoalFundData] = useState<any>(null);

    // AI Insights data
    const [insights, setInsights] = useState<any>(null);
    const [insightsLoading, setInsightsLoading] = useState(false);
    const [insightsPeriod, setInsightsPeriod] = useState<'week' | 'month'>('week');
    const [showInsights, setShowInsights] = useState(false);

    useEffect(() => {
        checkAuth();
    }, []);

    useEffect(() => {
        if (isLoggedIn) {
            fetchCategories();
            fetchExpenses(viewPeriod); // Fetch expenses for the Transaction History based on selected period
            fetchExpenses(); // Fetch today's expenses for the "Today's Expenses" section
            fetchBudget();
            fetchStats(); // This will use the current viewPeriod for charts
            fetchPieChartExpenses(); // Fetch expenses for pie chart
            fetchFinancialProfile(); // Fetch financial profile for investment data
            fetchGoalFundData(); // Fetch goal fund data
        }
    }, [isLoggedIn, viewPeriod]);

    useEffect(() => {
        if (isLoggedIn) {
            fetchPieChartExpenses();
        }
    }, [isLoggedIn, pieChartPeriod]);

    useEffect(() => {
        if (isLoggedIn) {
            fetchSpendingTrendData();
        }
    }, [isLoggedIn, spendingTrendPeriod]);

    useEffect(() => {
        if (isLoggedIn && activeTab === 'account-settings') {
            fetchFinancialProfile();
        }
    }, [isLoggedIn, activeTab]);

    useEffect(() => {
        if (isLoggedIn && activeTab === 'dashboard') {
            fetchFinancialProfile();
            fetchGoalFundData();
        }
    }, [isLoggedIn, activeTab]);

    useEffect(() => {
        if (isLoggedIn && activeTab === 'add-expense') {
            fetchBudget();
        }
    }, [isLoggedIn, activeTab, profileUpdateCounter]);

    const checkAuth = async () => {
        try {
            const res = await fetch('/api/expenses', {
                credentials: 'include'
            });
            if (res.ok) {
                setIsLoggedIn(true);
            }
        } catch (error) {
            console.log('Not authenticated');
        }
    };

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        const endpoint = isRegistering ? '/api/auth/register' : '/api/auth/login';

        try {
            const body = isRegistering
                ? { username, pin, securityAnswer }
                : { username, pin };

            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
                credentials: 'include'
            });

            const data = await res.json();

            if (res.ok) {
                if (isRegistering) {
                    setMessage('Registration successful! Please login.');
                    setIsRegistering(false);
                    setSecurityAnswer('');
                } else {
                    setUser(data.user);
                    setMessage('');
                    // Reload page to ensure cookie is properly recognized
                    window.location.href = '/';
                }
                setPin('');
            } else {
                setMessage(data.error || 'Authentication failed');
            }
        } catch (error) {
            setMessage('An error occurred');
        }
    };

    const handleResetPin = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            const res = await fetch('/api/auth/reset-pin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, securityAnswer, newPin }),
                credentials: 'include'
            });

            const data = await res.json();

            if (res.ok) {
                setMessage('PIN reset successful! Please login with your new PIN.');
                setIsForgotPin(false);
                setUsername('');
                setSecurityAnswer('');
                setNewPin('');
            } else {
                setMessage(data.error || 'PIN reset failed');
            }
        } catch (error) {
            setMessage('An error occurred');
        }
    };

    const handleLogout = async () => {
        await fetch('/api/auth/logout', {
            method: 'POST',
            credentials: 'include'
        });
        setIsLoggedIn(false);
        setUser(null);
        setUsername('');
    };

    const fetchCategories = async () => {
        const res = await fetch('/api/categories', {
            credentials: 'include'
        });
        const data = await res.json();
        setCategories(data.categories || []);
    };

    const fetchExpenses = async (period?: 'week' | 'month' | 'year' | 'all') => {
        let url = '/api/expenses';
        if (period && period !== 'all') {
            url += `?period=${period}`;
        } else if (period === 'all') {
            // For 'all', no period or date params are needed, API handles it
        } else {
            // Default to today's expenses if no period is specified
            const today = new Date();
            today.setHours(0, 0, 0, 0); // Normalize to start of day
            const todayString = today.toISOString().split('T')[0];
            url += `?startDate=${todayString}&endDate=${todayString}`;
        }

        const res = await fetch(url, {
            credentials: 'include'
        });
        const data = await res.json();
        setExpenses(data.expenses || []);
    };

    // fetchTodaysExpenses is no longer needed as fetchExpenses handles the default case

    const fetchBudget = async () => {
        const res = await fetch('/api/budget', {
            credentials: 'include'
        });
        const data = await res.json();
        setBudgetInfo(data);
    };

    const fetchStats = async () => {
        const endDate = new Date().toISOString().split('T')[0];
        let startDate = new Date();

        if (viewPeriod === 'week') {
            startDate.setDate(startDate.getDate() - 7);
        } else if (viewPeriod === 'month') {
            startDate.setMonth(startDate.getMonth() - 1);
        } else {
            startDate.setFullYear(startDate.getFullYear() - 1);
        }

        const groupBy = viewPeriod === 'week' ? 'day' : viewPeriod === 'month' ? 'week' : 'month';

        const res = await fetch(
            `/api/expenses/stats?startDate=${startDate.toISOString().split('T')[0]}&endDate=${endDate}&groupBy=${groupBy}`,
            { credentials: 'include' }
        );
        const data = await res.json();
        setStats(data.stats || []);
    };

    const fetchPieChartExpenses = async () => {
        let url = '/api/expenses';
        const endDate = new Date().toISOString().split('T')[0];
        let startDate = new Date();

        if (pieChartPeriod === 'today') {
            startDate = new Date();
            startDate.setHours(0, 0, 0, 0);
            url += `?startDate=${startDate.toISOString().split('T')[0]}&endDate=${endDate}`;
        } else if (pieChartPeriod === 'week') {
            startDate.setDate(startDate.getDate() - 7);
            url += `?startDate=${startDate.toISOString().split('T')[0]}&endDate=${endDate}`;
        } else if (pieChartPeriod === 'month') {
            startDate.setDate(startDate.getDate() - 30);
            url += `?startDate=${startDate.toISOString().split('T')[0]}&endDate=${endDate}`;
        }

        const res = await fetch(url, {
            credentials: 'include'
        });
        const data = await res.json();
        setPieChartExpenses(data.expenses || []);
    };

    const fetchSpendingTrendData = async () => {
        let url = '/api/expenses';
        const endDate = new Date().toISOString().split('T')[0];
        let startDate = new Date();

        if (spendingTrendPeriod === 'week') {
            startDate.setDate(startDate.getDate() - 7);
            url += `?startDate=${startDate.toISOString().split('T')[0]}&endDate=${endDate}`;
        } else if (spendingTrendPeriod === 'month') {
            startDate.setDate(startDate.getDate() - 30);
            url += `?startDate=${startDate.toISOString().split('T')[0]}&endDate=${endDate}`;
        }

        const res = await fetch(url, {
            credentials: 'include'
        });
        const data = await res.json();
        const expenses = data.expenses || [];

        // Group expenses by day for week view, by week for month view
        const groupedData: { [key: string]: number } = {};

        expenses.forEach((expense: any) => {
            const date = new Date(expense.timestamp);
            let key: string;

            if (spendingTrendPeriod === 'week') {
                // For week view, group by date (YYYY-MM-DD)
                key = date.toISOString().split('T')[0];
            } else {
                // For month view, group by week number
                const weekStart = new Date(date);
                weekStart.setDate(date.getDate() - date.getDay()); // Start of week (Sunday)
                key = `Week ${Math.ceil((date.getDate() - weekStart.getDate() + 1) / 7)}`;
            }

            groupedData[key] = (groupedData[key] || 0) + expense.amount;
        });

        // Convert to array format for the chart
        const chartData = Object.entries(groupedData).map(([period, amount]) => ({
            period,
            amount
        })).sort((a, b) => a.period.localeCompare(b.period));

        setSpendingTrendData(chartData);
    };

    const handleAddExpense = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            const res = await fetch('/api/expenses', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: parseFloat(amount),
                    categoryId: parseInt(selectedCategory),
                    description,
                }),
                credentials: 'include'
            });

            if (res.ok) {
                setAmount('');
                setDescription('');
                setMessage('Expense added successfully!');
                fetchExpenses(); // Refresh "Today's Expenses" with default (today's)
                fetchExpenses(viewPeriod); // Refresh Transaction History with current period
                fetchBudget();
                fetchStats(); // This will use the current viewPeriod for charts
                fetchPieChartExpenses(); // Refresh pie chart data
                fetchSpendingTrendData(); // Refresh spending trend data
                setTransactionHistoryKey(prevKey => prevKey + 1); // Refresh Transaction History
                setTimeout(() => setMessage(''), 3000);
            }
        } catch (error) {
            setMessage('Failed to add expense');
        }
    };



    const handleAddCategory = async () => {
        const name = prompt('Enter category name:');

        if (name) {
            try {
                const res = await fetch('/api/categories', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name }),
                    credentials: 'include'
                });

                if (res.ok) {
                    fetchCategories();
                    setMessage('Category added successfully!');
                    setTimeout(() => setMessage(''), 3000);
                }
            } catch (error) {
                setMessage('Failed to add category');
            }
        }
    };

    const handleEditExpense = (expense: any) => {
        setEditingExpenseId(expense.id);
        setEditAmount(expense.amount.toString());
        setEditCategory(expense.category_id.toString());
        setEditDescription(expense.description || '');
    };

    const handleSaveEdit = async () => {
        if (!editingExpenseId) return;

        try {
            const res = await fetch(`/api/expenses/${editingExpenseId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: parseFloat(editAmount),
                    categoryId: parseInt(editCategory),
                    description: editDescription,
                }),
                credentials: 'include'
            });

            if (res.ok) {
                setEditingExpenseId(null);
                setEditAmount('');
                setEditCategory('');
                setEditDescription('');
                setMessage('Expense updated successfully!');
                fetchExpenses(); // Refresh today's expenses
                fetchExpenses(viewPeriod); // Refresh transaction history
                fetchBudget();
                fetchStats();
                fetchPieChartExpenses(); // Refresh pie chart data
                fetchSpendingTrendData(); // Refresh spending trend data
                setTransactionHistoryKey(prevKey => prevKey + 1);
                setTimeout(() => setMessage(''), 3000);
            } else {
                const data = await res.json();
                setMessage(data.error || 'Failed to update expense');
            }
        } catch (error) {
            setMessage('Failed to update expense');
        }
    };

    const handleCancelEdit = () => {
        setEditingExpenseId(null);
        setEditAmount('');
        setEditCategory('');
        setEditDescription('');
    };

    const handleDeleteExpense = async (expenseId: number) => {
        if (!confirm('Are you sure you want to delete this expense?')) {
            return;
        }

        try {
            const res = await fetch(`/api/expenses/${expenseId}`, {
                method: 'DELETE',
                credentials: 'include'
            });

            if (res.ok) {
                setMessage('Expense deleted successfully!');
                fetchExpenses(); // Refresh today's expenses
                fetchExpenses(viewPeriod); // Refresh transaction history
                fetchBudget();
                fetchStats();
                fetchPieChartExpenses(); // Refresh pie chart data
                fetchSpendingTrendData(); // Refresh spending trend data
                setTransactionHistoryKey(prevKey => prevKey + 1);
                setTimeout(() => setMessage(''), 3000);
            } else {
                const data = await res.json();
                setMessage(data.error || 'Failed to delete expense');
            }
        } catch (error) {
            setMessage('Failed to delete expense');
        }
    };

    const fetchFinancialProfile = async () => {
        try {
            const res = await fetch('/api/account/settings', {
                credentials: 'include'
            });
            const data = await res.json();
            console.log('API Response:', data); // Debug log
            console.log('Financial Profile from API:', data.financialProfile); // Debug log
            if (res.ok && data.financialProfile) {
                const profile = {
                    monthlySalary: data.financialProfile.monthlySalary?.toString() || '',
                    monthlyBills: data.financialProfile.monthlyBills?.toString() || '',
                    monthlyInvestments: data.financialProfile.monthlyInvestments?.toString() || '',
                    monthlyLoans: data.financialProfile.monthlyLoans?.toString() || '',
                    monthlySavings: data.financialProfile.monthlySavings?.toString() || '',
                    investmentReturns: data.financialProfile.investmentReturns?.toString() || ''
                };
                console.log('Setting financial profile state:', profile); // Debug log
                setFinancialProfile(profile);
            } else {
                console.log('No financial profile data in response'); // Debug log
            }
        } catch (error) {
            console.log('Failed to fetch financial profile:', error);
        }
    };

    const fetchGoalFundData = async () => {
        try {
            const res = await fetch('/api/goal-fund', {
                credentials: 'include'
            });
            const data = await res.json();
            if (res.ok) {
                setGoalFundData(data);
            }
        } catch (error) {
            console.log('Failed to fetch goal fund data:', error);
        }
    };

    const calculateSavings = async () => {
        try {
            const res = await fetch('/api/goal-fund/calculate', {
                method: 'POST',
                credentials: 'include'
            });
            const data = await res.json();
            if (res.ok) {
                setMessage(`Calculated savings for ${data.transactions_created?.length || 0} days!`);
                fetchGoalFundData(); // Refresh the goal fund data
                setTimeout(() => setMessage(''), 3000);
            } else {
                setMessage(data.error || 'Failed to calculate savings');
            }
        } catch (error) {
            console.log('Failed to calculate savings:', error);
            setMessage('Failed to calculate savings');
        }
    };

    const fetchInsights = async () => {
        setInsightsLoading(true);
        try {
            const res = await fetch('/api/insights', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ period: insightsPeriod }),
                credentials: 'include'
            });
            const data = await res.json();
            if (res.ok) {
                setInsights(data);
                setShowInsights(true);
            } else {
                setMessage(data.message || 'Failed to generate insights');
            }
        } catch (error) {
            setMessage('Failed to generate insights');
        }
        setInsightsLoading(false);
    };

    const handleFinancialProfileSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const salary = parseFloat(financialProfile.monthlySalary);
        if (!salary || salary <= 0) {
            setMessage('Monthly salary must be a positive number');
            return;
        }

        try {
            const res = await fetch('/api/account/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    monthlySalary: salary,
                    monthlyBills: parseFloat(financialProfile.monthlyBills) || 0,
                    monthlyInvestments: parseFloat(financialProfile.monthlyInvestments) || 0,
                    monthlyLoans: parseFloat(financialProfile.monthlyLoans) || 0,
                    monthlySavings: parseFloat(financialProfile.monthlySavings) || 0,
                    investmentReturns: parseFloat(financialProfile.investmentReturns) || 0
                }),
                credentials: 'include'
            });

            const data = await res.json();

            if (res.ok) {
                setMessage('Financial profile saved successfully!');
                fetchBudget(); // Recalculate budget display
                fetchFinancialProfile(); // Refresh financial profile state
                fetchGoalFundData(); // Refresh goal fund data with new budget calculations
                setProfileUpdateCounter(prev => prev + 1); // Trigger budget refresh in other tabs
                setTimeout(() => setMessage(''), 3000);
            } else {
                setMessage(data.error || 'Failed to save financial profile');
            }
        } catch (error) {
            setMessage('Failed to save financial profile');
        }
    };

    const calculateDailyBudget = () => {
        const salary = parseFloat(financialProfile.monthlySalary) || 0;
        const bills = parseFloat(financialProfile.monthlyBills) || 0;
        const investments = parseFloat(financialProfile.monthlyInvestments) || 0;
        const loans = parseFloat(financialProfile.monthlyLoans) || 0;
        const savings = parseFloat(financialProfile.monthlySavings) || 0;
        const returns = parseFloat(financialProfile.investmentReturns) || 0;

        const monthlyDisposable = salary - bills - investments - loans - savings + returns;
        return monthlyDisposable > 0 ? (monthlyDisposable / 30).toFixed(2) : '0.00';
    };

    // Process stats for charts
    const chartData = stats.reduce((acc: any[], curr: any) => {
        const existing = acc.find(item => item.period === curr.period);
        if (existing) {
            existing[curr.category_type] = (existing[curr.category_type] || 0) + curr.total_amount;
        } else {
            acc.push({
                period: curr.period,
                [curr.category_type]: curr.total_amount,
            });
        }
        return acc;
    }, []);

    const categoryTotals = stats.reduce((acc: any[], curr: any) => {
        const existing = acc.find(item => item.name === curr.category_name);
        if (existing) {
            existing.value += curr.total_amount;
        } else {
            acc.push({
                name: curr.category_name,
                value: curr.total_amount,
            });
        }
        return acc;
    }, []);

    const pieChartData = pieChartExpenses.reduce((acc: any[], curr: any) => {
        const existing = acc.find(item => item.name === curr.category_name);
        if (existing) {
            existing.value += curr.amount;
        } else {
            acc.push({
                name: curr.category_name,
                value: curr.amount,
            });
        }
        return acc;
    }, []);

    if (!isLoggedIn) {
        if (isForgotPin) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
                    <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
                        <h1 className="text-3xl font-bold text-center mb-6 text-indigo-600">
                            Reset PIN
                        </h1>

                        <form onSubmit={handleResetPin} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Username
                                </label>
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Security Question: What is the name of your first pet?
                                </label>
                                <input
                                    type="text"
                                    value={securityAnswer}
                                    onChange={(e) => setSecurityAnswer(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                    placeholder="Enter your answer"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    New 6-Digit PIN
                                </label>
                                <input
                                    type="password"
                                    value={newPin}
                                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                    placeholder="Enter new 6-digit PIN"
                                    maxLength={6}
                                    required
                                />
                            </div>

                            {message && (
                                <div className={`p-3 rounded ${message.includes('success') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                    {message}
                                </div>
                            )}

                            <button
                                type="submit"
                                className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition"
                            >
                                Reset PIN
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setIsForgotPin(false);
                                    setMessage('');
                                    setUsername('');
                                    setSecurityAnswer('');
                                    setNewPin('');
                                }}
                                className="w-full text-indigo-600 hover:text-indigo-700 text-sm"
                            >
                                Back to Login
                            </button>
                        </form>
                    </div>
                </div>
            );
        }

        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
                <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
                    <h1 className="text-3xl font-bold text-center mb-6 text-indigo-600">
                        Expense Tracker
                    </h1>

                    <form onSubmit={handleAuth} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Username
                            </label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                6-Digit PIN
                            </label>
                            <input
                                type="password"
                                value={pin}
                                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                placeholder="Enter 6-digit PIN"
                                maxLength={6}
                                required
                            />
                        </div>

                        {isRegistering && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Security Question: What is the name of your first pet?
                                </label>
                                <input
                                    type="text"
                                    value={securityAnswer}
                                    onChange={(e) => setSecurityAnswer(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                    placeholder="Enter your answer"
                                    required={isRegistering}
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    This will be used to reset your PIN if you forget it
                                </p>
                            </div>
                        )}

                        {message && (
                            <div className={`p-3 rounded ${message.includes('success') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                {message}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition"
                        >
                            {isRegistering ? 'Register' : 'Login'}
                        </button>

                        {!isRegistering && (
                            <button
                                type="button"
                                onClick={() => {
                                    setIsForgotPin(true);
                                    setMessage('');
                                }}
                                className="w-full text-indigo-600 hover:text-indigo-700 text-sm"
                            >
                                Forgot PIN?
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => {
                                setIsRegistering(!isRegistering);
                                setMessage('');
                                setSecurityAnswer('');
                            }}
                            className="w-full text-indigo-600 hover:text-indigo-700 text-sm"
                        >
                            {isRegistering ? 'Already have an account? Login' : 'New user? Register'}
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    const tabs = [
        { id: 'add-expense', label: 'Add Expense' },
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'account-settings', label: 'Account Settings' },
        { id: 'history', label: 'History' }
    ];

    return (
        <div className="min-h-screen bg-gray-50 p-4">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="bg-white rounded-lg shadow p-4 mb-4 flex justify-between items-center">
                    <h1 className="text-2xl font-bold text-indigo-600">Expense Tracker</h1>
                    <button
                        onClick={handleLogout}
                        className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
                    >
                        Logout
                    </button>
                </div>

                {/* Tab Navigation */}
                <div className="bg-white rounded-lg shadow mb-4">
                    <div className="border-b border-gray-200">
                        <nav className="flex space-x-8 px-6">
                            {tabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`py-4 px-1 border-b-2 font-medium text-sm ${
                                        activeTab === tab.id
                                            ? 'border-indigo-500 text-indigo-600'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </nav>
                    </div>
                </div>

                {/* Tab Content */}
                {activeTab === 'add-expense' && (
                    <>
                        {message && (
                            <div className={`p-3 rounded mb-4 ${message.includes('success') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                {message}
                            </div>
                        )}

                        {/* Budget Alert */}
                        {budgetInfo && budgetInfo.dailyBudget !== undefined && (
                            <div className={`rounded-lg shadow p-6 mb-4 ${budgetInfo.exceeded ? 'bg-red-50 border-2 border-red-300' :
                                budgetInfo.alert80Percent ? 'bg-yellow-50 border-2 border-yellow-300' :
                                    'bg-green-50 border-2 border-green-300'
                                }`}>
                                <h2 className="text-xl font-bold mb-2">Daily Budget Status</h2>
                                <div className="grid grid-cols-3 gap-4 text-center">
                                    <div>
                                        <p className="text-sm text-gray-600">Daily Budget</p>
                                        <p className="text-2xl font-bold">₹{(budgetInfo.dailyBudget || 0).toFixed(2)}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">Spent Today</p>
                                        <p className="text-2xl font-bold">₹{(budgetInfo.spent || 0).toFixed(2)}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">Remaining</p>
                                        <p className={`text-2xl font-bold ${budgetInfo.remaining < 0 ? 'text-red-600' : 'text-green-600'}`}>
                                            ₹{(budgetInfo.remaining || 0).toFixed(2)}
                                        </p>
                                    </div>
                                </div>
                                <div className="mt-4">
                                    {(() => {
                                        const percentageSpent = budgetInfo.dailyBudget > 0 ? (budgetInfo.spent / budgetInfo.dailyBudget) * 100 : 0;
                                        return (
                                            <>
                                                <Progress
                                                    value={percentageSpent}
                                                    className={`h-3 ${percentageSpent >= 100 ? '[&>div]:bg-red-500' :
                                                        percentageSpent >= 80 ? '[&>div]:bg-yellow-500' :
                                                            ''
                                                        }`}
                                                />
                                                <p className="text-sm text-muted-foreground mt-1">
                                                    {percentageSpent.toFixed(1)}% of daily budget used
                                                </p>
                                            </>
                                        );
                                    })()}
                                </div>
                                {budgetInfo.alert80Percent && !budgetInfo.exceeded && (
                                    <p className="text-yellow-600 font-bold mt-2 text-center">⚠️ You've used 80% of your daily budget!</p>
                                )}
                                {budgetInfo.exceeded && (
                                    <p className="text-red-600 font-bold mt-2 text-center">⚠️ You've exceeded your daily budget!</p>
                                )}
                            </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {/* Add Expense Form */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <h2 className="text-xl font-bold mb-4">Add Expense</h2>
                                <form onSubmit={handleAddExpense} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Amount (₹)</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            className="w-full px-3 py-2 border rounded"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium mb-1">Category</label>
                                        <select
                                            value={selectedCategory}
                                            onChange={(e) => setSelectedCategory(e.target.value)}
                                            className="w-full px-3 py-2 border rounded"
                                            required
                                        >
                                            <option value="">Select category</option>
                                            {categories.map((cat) => (
                                                <option key={cat.id} value={cat.id}>
                                                    {cat.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium mb-1">Description</label>
                                        <input
                                            type="text"
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            className="w-full px-3 py-2 border rounded"
                                        />
                                    </div>

                                    <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700">
                                        Add Expense
                                    </button>
                                </form>

                                <button
                                    type="button"
                                    onClick={handleAddCategory}
                                    className="w-full mt-2 bg-green-600 text-white py-2 rounded hover:bg-green-700"
                                >
                                    Add New Category
                                </button>
                            </div>

                            {/* Today's Expenses */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <h2 className="text-xl font-bold mb-4">Today's Expenses</h2>
                                <div className="space-y-2 max-h-96 overflow-y-auto">
                                    {expenses.length === 0 ? (
                                        <p className="text-gray-500">No expenses recorded today</p>
                                    ) : (
                                        expenses.map((exp) => (
                                            <div key={exp.id} className="border-l-4 border-blue-500 pl-3 py-2 bg-gray-50">
                                                {editingExpenseId === exp.id ? (
                                                    // Edit form
                                                    <div className="space-y-2">
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <input
                                                                type="number"
                                                                step="0.01"
                                                                value={editAmount}
                                                                onChange={(e) => setEditAmount(e.target.value)}
                                                                className="px-2 py-1 text-sm border rounded"
                                                                placeholder="Amount"
                                                            />
                                                            <select
                                                                value={editCategory}
                                                                onChange={(e) => setEditCategory(e.target.value)}
                                                                className="px-2 py-1 text-sm border rounded"
                                                            >
                                                                <option value="">Category</option>
                                                                {categories.map((cat) => (
                                                                    <option key={cat.id} value={cat.id}>
                                                                        {cat.name}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                        <input
                                                            type="text"
                                                            value={editDescription}
                                                            onChange={(e) => setEditDescription(e.target.value)}
                                                            className="w-full px-2 py-1 text-sm border rounded"
                                                            placeholder="Description"
                                                        />
                                                        <div className="flex gap-2">
                                                            <button
                                                                onClick={handleSaveEdit}
                                                                className="px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                                                            >
                                                                Save
                                                            </button>
                                                            <button
                                                                onClick={handleCancelEdit}
                                                                className="px-3 py-1 text-xs bg-gray-600 text-white rounded hover:bg-gray-700"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    // Display mode
                                                    <div className="flex justify-between items-start">
                                                        <div className="flex-1">
                                                            <p className="font-semibold">₹{exp.amount.toFixed(2)}</p>
                                                            <p className="text-sm text-gray-600">{exp.category_name}</p>
                                                            {exp.description && <p className="text-xs text-gray-500">{exp.description}</p>}
                                                        </div>
                                                        <div className="flex items-center gap-2 ml-2">
                                                            <span className="text-xs text-gray-400">
                                                                {new Date(exp.timestamp).toLocaleTimeString('en-IN', {
                                                                    hour: '2-digit',
                                                                    minute: '2-digit',
                                                                    hour12: true,
                                                                    timeZone: 'Asia/Kolkata'
                                                                })}
                                                            </span>
                                                            <div className="flex gap-1">
                                                                <button
                                                                    onClick={() => handleEditExpense(exp)}
                                                                    className="text-blue-600 hover:text-blue-800 text-sm px-2 py-1 rounded"
                                                                    title="Edit expense"
                                                                >
                                                                    ✏️
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDeleteExpense(exp.id)}
                                                                    className="text-red-600 hover:text-red-800 text-sm px-2 py-1 rounded"
                                                                    title="Delete expense"
                                                                >
                                                                    🗑️
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {activeTab === 'dashboard' && (
                    <>
                        {/* AI Insights Section */}
                        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg shadow p-6 mb-4">
                            <div className="flex justify-between items-center">
                                <div>
                                    <h2 className="text-xl font-bold text-indigo-900">💡 AI Financial Insights</h2>
                                    <p className="text-sm text-gray-600 mt-1">Get personalized spending analysis powered by AI</p>
                                </div>
                                <div className="flex gap-2 items-center">
                                    <select
                                        value={insightsPeriod}
                                        onChange={(e) => setInsightsPeriod(e.target.value as 'week' | 'month')}
                                        className="px-3 py-2 border rounded text-sm"
                                        disabled={insightsLoading}
                                    >
                                        <option value="week">Last 7 Days</option>
                                        <option value="month">Last 30 Days</option>
                                    </select>
                                    <button
                                        onClick={fetchInsights}
                                        disabled={insightsLoading}
                                        className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 flex items-center gap-2"
                                    >
                                        {insightsLoading ? (
                                            <>
                                                <span className="animate-spin">⏳</span>
                                                Analyzing...
                                            </>
                                        ) : (
                                            'Get Insights'
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* Insights Display */}
                            {showInsights && insights && !insightsLoading && (
                                <div className="mt-6 space-y-4">
                                    {/* Stats Summary */}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <div className="bg-white rounded-lg p-4 shadow-sm">
                                            <p className="text-sm text-gray-600">Total Spent</p>
                                            <p className="text-2xl font-bold text-indigo-600">₹{insights.stats.total_spent.toFixed(2)}</p>
                                        </div>
                                        <div className="bg-white rounded-lg p-4 shadow-sm">
                                            <p className="text-sm text-gray-600">Daily Average</p>
                                            <p className="text-2xl font-bold text-purple-600">₹{insights.stats.daily_average.toFixed(2)}</p>
                                        </div>
                                        <div className="bg-white rounded-lg p-4 shadow-sm">
                                            <p className="text-sm text-gray-600">Daily Budget</p>
                                            <p className="text-2xl font-bold text-blue-600">₹{insights.stats.daily_budget.toFixed(2)}</p>
                                        </div>
                                        <div className="bg-white rounded-lg p-4 shadow-sm">
                                            <p className="text-sm text-gray-600">Difference</p>
                                            <p className={`text-2xl font-bold ${insights.stats.budget_difference < 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                {insights.stats.budget_difference < 0 ? '-' : '+'}₹{Math.abs(insights.stats.budget_difference).toFixed(2)}
                                            </p>
                                        </div>
                                    </div>

                                    {/* AI Summary */}
                                    <div className="bg-white rounded-lg p-6 shadow-sm">
                                        <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                                            <span>🤖</span> AI Analysis
                                        </h3>
                                        <p className="text-gray-700">{insights.ai_insights.summary}</p>
                                    </div>

                                    {/* Recommendations */}
                                    <div className="bg-white rounded-lg p-6 shadow-sm">
                                        <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                                            <span>💡</span> Recommendations
                                        </h3>
                                        <ul className="space-y-2">
                                            {insights.ai_insights.recommendations.map((rec: string, idx: number) => (
                                                <li key={idx} className="flex items-start gap-2">
                                                    <span className="text-blue-500 font-bold">{idx + 1}.</span>
                                                    <span className="text-gray-700">{rec}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    {/* Positive Notes */}
                                    {insights.ai_insights.positive_notes && insights.ai_insights.positive_notes.length > 0 && (
                                        <div className="bg-green-50 border-2 border-green-200 rounded-lg p-6">
                                            <h3 className="text-lg font-semibold mb-3 text-green-800 flex items-center gap-2">
                                                <span>✨</span> What You're Doing Well
                                            </h3>
                                            <ul className="space-y-2">
                                                {insights.ai_insights.positive_notes.map((note: string, idx: number) => (
                                                    <li key={idx} className="flex items-start gap-2">
                                                        <span className="text-green-600">✓</span>
                                                        <span className="text-green-800">{note}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    {/* Close Button */}
                                    <button
                                        onClick={() => setShowInsights(false)}
                                        className="w-full text-gray-500 hover:text-gray-700 text-sm py-2"
                                    >
                                        Hide Insights
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {/* Expense Trend Chart */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-xl font-bold">Expense Trend</h2>
                                    <select
                                        value={spendingTrendPeriod}
                                        onChange={(e) => setSpendingTrendPeriod(e.target.value as any)}
                                        className="px-3 py-1 border rounded"
                                    >
                                        <option value="week">This Week</option>
                                        <option value="month">This Month</option>
                                    </select>
                                </div>

                                <ResponsiveContainer width="100%" height={300}>
                                    <LineChart data={spendingTrendData}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="period" />
                                        <YAxis />
                                        <Tooltip formatter={(value) => [`₹${Number(value).toFixed(2)}`, 'Amount']} />
                                        <Line
                                            type="monotone"
                                            dataKey="amount"
                                            stroke="#3b82f6"
                                            strokeWidth={3}
                                            dot={{ fill: '#3b82f6', strokeWidth: 2, r: 6 }}
                                            activeDot={{ r: 8, stroke: '#3b82f6', strokeWidth: 2, fill: '#ffffff' }}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Category Distribution */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-xl font-bold">Category Distribution</h2>
                                    <select
                                        value={pieChartPeriod}
                                        onChange={(e) => setPieChartPeriod(e.target.value as any)}
                                        className="px-3 py-1 border rounded"
                                    >
                                        <option value="today">Today</option>
                                        <option value="week">This Week</option>
                                        <option value="month">This Month</option>
                                    </select>
                                </div>
                                {pieChartData.length === 0 ? (
                                    <div className="flex items-center justify-center h-64">
                                        <p className="text-gray-500">No data for this period</p>
                                    </div>
                                ) : (
                                    <ResponsiveContainer width="100%" height={300}>
                                        <PieChart>
                                            <Pie
                                                data={pieChartData}
                                                cx="50%"
                                                cy="50%"
                                                labelLine={false}
                                                label={({ name, percent }) => `${name}: ${((percent || 0) * 100).toFixed(0)}%`}
                                                outerRadius={80}
                                                fill="#8884d8"
                                                dataKey="value"
                                            >
                                                {pieChartData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip />
                                        </PieChart>
                                    </ResponsiveContainer>
                                )}
                            </div>
                        </div>

                        {/* Calculate Savings Button - Only show if no goal fund data exists */}
                        {!goalFundData && (
                            <div className="bg-white rounded-lg shadow p-6 mt-4">
                                <div className="text-center">
                                    <h2 className="text-xl font-bold mb-4">💰 Start Your Goal Fund</h2>
                                    <p className="text-gray-600 mb-4">
                                        Calculate your historical savings based on your daily budget and expenses.
                                        This will show you how much you've saved over time!
                                    </p>
                                    <button
                                        onClick={calculateSavings}
                                        className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 font-semibold"
                                    >
                                        Calculate Savings
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* No Savings Message - Show when calculated but total_saved === 0 */}
                        {goalFundData && goalFundData.total_saved === 0 && (
                            <div className="bg-orange-50 border-2 border-orange-200 rounded-lg shadow p-6 mt-4">
                                <div className="text-center">
                                    <h2 className="text-xl font-bold mb-4 text-orange-800">💰 No Savings Yet!</h2>
                                    <p className="text-gray-700 mb-4">
                                        You've been using your full daily budget. Try spending less than your budget to start building your Goal Fund!
                                    </p>
                                    <div className="bg-white rounded-lg p-4 mb-4 inline-block">
                                        <p className="text-sm text-gray-600">Your Current Daily Budget</p>
                                        <p className="text-2xl font-bold text-orange-600">₹{goalFundData.current_daily_budget?.toFixed(2) || '0.00'}</p>
                                    </div>
                                    <div className="text-left max-w-md mx-auto">
                                        <h3 className="font-semibold text-gray-800 mb-2">💡 Tips to Start Saving:</h3>
                                        <ul className="text-sm text-gray-600 space-y-1">
                                            <li>• Track your daily expenses regularly</li>
                                            <li>• Set aside a small amount each day</li>
                                            <li>• Look for ways to reduce unnecessary spending</li>
                                            <li>• Your goal fund grows automatically when you spend less than your budget!</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Goal Fund Overview */}
                        {goalFundData && goalFundData.total_saved > 0 && (
                            <div className="bg-white rounded-lg shadow p-6 mt-4">
                                <h2 className="text-xl font-bold mb-4">💰 Goal Fund</h2>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                    <div className="text-center p-4 bg-green-50 rounded-lg">
                                        <p className="text-sm text-gray-600">Total Saved</p>
                                        <p className="text-2xl font-bold text-green-600">₹{goalFundData.total_saved?.toFixed(2) || '0.00'}</p>
                                    </div>
                                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                                        <p className="text-sm text-gray-600">Today's Potential</p>
                                        <p className="text-2xl font-bold text-blue-600">₹{goalFundData.today_potential_saving?.toFixed(2) || '0.00'}</p>
                                    </div>
                                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                                        <p className="text-sm text-gray-600">Current Daily Budget</p>
                                        <p className="text-2xl font-bold text-purple-600">₹{goalFundData.current_daily_budget?.toFixed(2) || '0.00'}</p>
                                    </div>
                                </div>

                                {/* Recent Savings */}
                                {goalFundData.transaction_history && goalFundData.transaction_history.length > 0 && (
                                    <div>
                                        <h3 className="text-lg font-semibold mb-3">Recent Savings</h3>
                                        <div className="space-y-2 max-h-48 overflow-y-auto">
                                            {goalFundData.transaction_history.slice(0, 5).map((transaction: any, index: number) => (
                                                <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                                                    <div>
                                                        <p className="font-medium">{transaction.date}</p>
                                                        <p className="text-sm text-gray-600">
                                                            Saved ₹{transaction.saved?.toFixed(2)} (Budget: ₹{transaction.daily_budget?.toFixed(2)}, Spent: ₹{transaction.spent?.toFixed(2)})
                                                        </p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="font-bold text-green-600">+₹{transaction.saved?.toFixed(2)}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Investment Overview Chart - Only show if user has investment data */}
                        {(() => {
                            const monthlyInvestments = parseFloat(financialProfile.monthlyInvestments) || 0;
                            const investmentReturns = parseFloat(financialProfile.investmentReturns) || 0;
                            const hasInvestmentData = monthlyInvestments > 0 || investmentReturns > 0;

                            if (!hasInvestmentData) return null;

                            const investmentData = [
                                {
                                    name: 'Monthly Contributions',
                                    amount: monthlyInvestments,
                                    color: '#10b981'
                                },
                                {
                                    name: 'Monthly Returns',
                                    amount: investmentReturns,
                                    color: '#3b82f6'
                                }
                            ];

                            return (
                                <div className="bg-white rounded-lg shadow p-6 mt-4">
                                    <h2 className="text-xl font-bold mb-4">Investment Overview</h2>
                                    <ResponsiveContainer width="100%" height={300}>
                                        <BarChart data={investmentData}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="name" />
                                            <YAxis />
                                            <Tooltip formatter={(value) => [`₹${Number(value).toFixed(2)}`, 'Amount']} />
                                            <Bar dataKey="amount" fill="#8884d8">
                                                {investmentData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            );
                        })()}
                    </>
                )}

                {activeTab === 'account-settings' && (
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-xl font-bold mb-4">Financial Profile</h2>
                        <p className="text-gray-600 mb-6">Set up your monthly financial information to get personalized budget recommendations.</p>

                        {message && (
                            <div className={`p-3 rounded mb-4 ${message.includes('success') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                {message}
                            </div>
                        )}

                        <form onSubmit={handleFinancialProfileSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Monthly Salary (₹) *</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={financialProfile.monthlySalary}
                                        onChange={(e) => setFinancialProfile(prev => ({ ...prev, monthlySalary: e.target.value }))}
                                        className="w-full px-3 py-2 border rounded"
                                        placeholder="e.g., 45000"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-1">Monthly Bills (₹)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={financialProfile.monthlyBills}
                                        onChange={(e) => setFinancialProfile(prev => ({ ...prev, monthlyBills: e.target.value }))}
                                        className="w-full px-3 py-2 border rounded"
                                        placeholder="e.g., 5000"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-1">Monthly Investments (₹)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={financialProfile.monthlyInvestments}
                                        onChange={(e) => setFinancialProfile(prev => ({ ...prev, monthlyInvestments: e.target.value }))}
                                        className="w-full px-3 py-2 border rounded"
                                        placeholder="e.g., 10000"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-1">Monthly Loans/EMIs (₹)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={financialProfile.monthlyLoans}
                                        onChange={(e) => setFinancialProfile(prev => ({ ...prev, monthlyLoans: e.target.value }))}
                                        className="w-full px-3 py-2 border rounded"
                                        placeholder="e.g., 8000"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-1">Monthly Savings (₹)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={financialProfile.monthlySavings}
                                        onChange={(e) => setFinancialProfile(prev => ({ ...prev, monthlySavings: e.target.value }))}
                                        className="w-full px-3 py-2 border rounded"
                                        placeholder="e.g., 5000"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-1">Investment Returns (₹)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={financialProfile.investmentReturns}
                                        onChange={(e) => setFinancialProfile(prev => ({ ...prev, investmentReturns: e.target.value }))}
                                        className="w-full px-3 py-2 border rounded"
                                        placeholder="e.g., 2000"
                                    />
                                </div>
                            </div>

                            <button type="submit" className="w-full bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700">
                                Save Financial Profile
                            </button>
                        </form>

                        {/* Calculated Daily Budget Display */}
                        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                            <h3 className="text-lg font-semibold mb-2">Calculated Daily Budget</h3>
                            <div className="text-center">
                                <p className="text-3xl font-bold text-indigo-600">₹{calculateDailyBudget()}</p>
                                <p className="text-sm text-gray-600 mt-1">
                                    Formula: (Salary - Bills - Investments - Loans - Savings + Returns) ÷ 30
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 text-sm text-gray-500">
                            <p>* Required field. All amounts are in Indian Rupees (₹).</p>
                            <p>Investment Returns include interest, dividends, or other passive income.</p>
                        </div>
                    </div>
                )}

                {activeTab === 'history' && (
                    <div>
                        <TransactionHistory updateTrigger={transactionHistoryKey} />
                    </div>
                )}
            </div>
        </div>
    );
}
