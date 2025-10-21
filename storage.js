// Storage Utilities for Family Finance Tracker

class StorageManager {
    constructor() {
        this.storageKey = {
            EXPENSES: 'familyExpenses',
            BILLS: 'familyBills',
            GOALS: 'savingGoals',
            BUDGET: 'monthlyBudget',
            SETTINGS: 'appSettings'
        };
    }

    // Expense Management
    getExpenses() {
        return JSON.parse(localStorage.getItem(this.storageKey.EXPENSES)) || [];
    }

    saveExpenses(expenses) {
        localStorage.setItem(this.storageKey.EXPENSES, JSON.stringify(expenses));
    }

    addExpense(expense) {
        const expenses = this.getExpenses();
        expenses.push(expense);
        this.saveExpenses(expenses);
        return expenses;
    }

    deleteExpense(expenseId) {
        let expenses = this.getExpenses();
        expenses = expenses.filter(expense => expense.id !== expenseId);
        this.saveExpenses(expenses);
        return expenses;
    }

    // Bill Management
    getBills() {
        return JSON.parse(localStorage.getItem(this.storageKey.BILLS)) || [];
    }

    saveBills(bills) {
        localStorage.setItem(this.storageKey.BILLS, JSON.stringify(bills));
    }

    addBill(bill) {
        const bills = this.getBills();
        bills.push(bill);
        this.saveBills(bills);
        return bills;
    }

    updateBill(billId, updates) {
        let bills = this.getBills();
        bills = bills.map(bill => 
            bill.id === billId ? { ...bill, ...updates } : bill
        );
        this.saveBills(bills);
        return bills;
    }

    deleteBill(billId) {
        let bills = this.getBills();
        bills = bills.filter(bill => bill.id !== billId);
        this.saveBills(bills);
        return bills;
    }

    // Goals Management
    getGoals() {
        return JSON.parse(localStorage.getItem(this.storageKey.GOALS)) || [];
    }

    saveGoals(goals) {
        localStorage.setItem(this.storageKey.GOALS, JSON.stringify(goals));
    }

    addGoal(goal) {
        const goals = this.getGoals();
        goals.push(goal);
        this.saveGoals(goals);
        return goals;
    }

    updateGoal(goalId, updates) {
        let goals = this.getGoals();
        goals = goals.map(goal => 
            goal.id === goalId ? { ...goal, ...updates } : goal
        );
        this.saveGoals(goals);
        return goals;
    }

    deleteGoal(goalId) {
        let goals = this.getGoals();
        goals = goals.filter(goal => goal.id !== goalId);
        this.saveGoals(goals);
        return goals;
    }

    // Budget Management
    getBudget() {
        return parseInt(localStorage.getItem(this.storageKey.BUDGET)) || 0;
    }

    saveBudget(budget) {
        localStorage.setItem(this.storageKey.BUDGET, budget.toString());
        return budget;
    }

    // Export Data
    exportData() {
        return {
            expenses: this.getExpenses(),
            bills: this.getBills(),
            goals: this.getGoals(),
            budget: this.getBudget(),
            exportDate: new Date().toISOString()
        };
    }

    // Import Data
    importData(data) {
        if (data.expenses) this.saveExpenses(data.expenses);
        if (data.bills) this.saveBills(data.bills);
        if (data.goals) this.saveGoals(data.goals);
        if (data.budget) this.saveBudget(data.budget);
        return true;
    }

    // Clear All Data
    clearAllData() {
        localStorage.removeItem(this.storageKey.EXPENSES);
        localStorage.removeItem(this.storageKey.BILLS);
        localStorage.removeItem(this.storageKey.GOALS);
        localStorage.removeItem(this.storageKey.BUDGET);
        return true;
    }

    // Get Storage Usage
    getStorageUsage() {
        let totalSize = 0;
        Object.values(this.storageKey).forEach(key => {
            const item = localStorage.getItem(key);
            if (item) {
                totalSize += new Blob([item]).size;
            }
        });
        return totalSize;
    }
}

// Create global storage instance
window.storageManager = new StorageManager();