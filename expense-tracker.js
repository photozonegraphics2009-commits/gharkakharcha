// Expense Tracker Module

class ExpenseTracker {
    constructor() {
        this.expenses = [];
        this.monthlyBudget = 0;
        this.init();
    }

    init() {
        this.loadData();
        this.setupEventListeners();
        this.updateExpenseList();
        this.updateStats();
    }

    loadData() {
        this.expenses = storageManager.getExpenses();
        this.monthlyBudget = storageManager.getBudget();
        document.getElementById('monthly-budget').value = this.monthlyBudget;
        document.getElementById('expense-date').valueAsDate = new Date();
    }

    setupEventListeners() {
        // Expense form submission
        document.getElementById('expense-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addExpense();
        });

        // Budget setting
        document.getElementById('set-budget-btn').addEventListener('click', () => {
            this.setBudget();
        });
    }

    addExpense() {
        const title = document.getElementById('expense-title').value.trim();
        const amount = parseInt(document.getElementById('expense-amount').value);
        const category = document.getElementById('expense-category').value;
        const date = document.getElementById('expense-date').value;

        if (!title || !amount || !category || !date) {
            this.showNotification('Please fill all fields', 'danger');
            return;
        }

        const expense = {
            id: Date.now(),
            title,
            amount,
            category,
            date,
            createdAt: new Date().toISOString()
        };

        this.expenses = storageManager.addExpense(expense);
        this.updateExpenseList();
        this.updateStats();
        
        // Dispatch event for charts update
        document.dispatchEvent(new CustomEvent('expenseUpdated'));
        
        // Reset form
        document.getElementById('expense-form').reset();
        document.getElementById('expense-date').valueAsDate = new Date();
        
        this.showNotification('Expense added successfully!', 'success');
    }

    deleteExpense(expenseId) {
        if (confirm('Are you sure you want to delete this expense?')) {
            this.expenses = storageManager.deleteExpense(expenseId);
            this.updateExpenseList();
            this.updateStats();
            
            // Dispatch event for charts update
            document.dispatchEvent(new CustomEvent('expenseUpdated'));
            
            this.showNotification('Expense deleted successfully!', 'success');
        }
    }

    updateExpenseList() {
        const expenseList = document.getElementById('expense-list');
        const emptyState = document.getElementById('expense-empty-state');

        if (this.expenses.length === 0) {
            expenseList.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';

        // Sort expenses by date (newest first)
        const sortedExpenses = [...this.expenses].sort((a, b) => 
            new Date(b.date) - new Date(a.date)
        );

        expenseList.innerHTML = sortedExpenses.map(expense => `
            <li class="expense-item">
                <div class="expense-details">
                    <div class="expense-title">${this.escapeHtml(expense.title)}</div>
                    <div class="expense-meta">
                        <span class="category-badge category-${expense.category}">
                            ${this.getCategoryName(expense.category)}
                        </span>
                        <span>${this.formatDate(expense.date)}</span>
                    </div>
                </div>
                <div class="expense-amount">₹${expense.amount}</div>
                <button class="delete-btn" onclick="expenseTracker.deleteExpense(${expense.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </li>
        `).join('');
    }

    updateStats() {
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        
        // Filter expenses for current month
        const monthlyExpenses = this.expenses.filter(expense => {
            const expenseDate = new Date(expense.date);
            return expenseDate.getMonth() === currentMonth && 
                   expenseDate.getFullYear() === currentYear;
        });

        const totalSpent = monthlyExpenses.reduce((sum, expense) => sum + expense.amount, 0);
        const remaining = this.monthlyBudget - totalSpent;

        document.getElementById('total-spent').textContent = `₹${totalSpent}`;
        document.getElementById('remaining-budget').textContent = `₹${remaining > 0 ? remaining : 0}`;
        document.getElementById('expense-count').textContent = monthlyExpenses.length;

        // Update color based on budget status
        const remainingElement = document.getElementById('remaining-budget');
        if (remaining < 0) {
            remainingElement.style.color = 'var(--danger)';
        } else if (remaining < (this.monthlyBudget * 0.2)) {
            remainingElement.style.color = 'var(--warning)';
        } else {
            remainingElement.style.color = 'var(--success)';
        }
    }

    setBudget() {
        const budgetInput = document.getElementById('monthly-budget');
        const budget = parseInt(budgetInput.value) || 0;
        
        this.monthlyBudget = storageManager.saveBudget(budget);
        this.updateStats();
        
        // Dispatch event for charts update
        document.dispatchEvent(new CustomEvent('expenseUpdated'));
        
        this.showNotification('Budget set successfully!', 'success');
    }

    // Helper Methods
    getCategoryName(category) {
        const categories = {
            'food': 'Food',
            'transport': 'Transport',
            'shopping': 'Shopping',
            'bills': 'Bills',
            'health': 'Health',
            'education': 'Education',
            'savings': 'Savings',
            'other': 'Other'
        };
        return categories[category] || 'Other';
    }

    formatDate(dateString) {
        const options = { day: 'numeric', month: 'short', year: 'numeric' };
        return new Date(dateString).toLocaleDateString('en-IN', options);
    }

    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notification => notification.remove());

        // Create new notification
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px;">
                <i class="fas fa-${type === 'success' ? 'check' : type === 'danger' ? 'exclamation-triangle' : 'info'}-circle"></i>
                <span>${message}</span>
            </div>
        `;

        document.body.appendChild(notification);

        // Auto remove after 3 seconds
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    // Get expenses by category for charts
    getExpensesByCategory() {
        const categories = {};
        this.expenses.forEach(expense => {
            categories[expense.category] = (categories[expense.category] || 0) + expense.amount;
        });
        return categories;
    }

    // Get monthly spending trend
    getMonthlyTrend() {
        const monthlyData = {};
        this.expenses.forEach(expense => {
            const date = new Date(expense.date);
            const monthYear = `${date.getFullYear()}-${date.getMonth() + 1}`;
            monthlyData[monthYear] = (monthlyData[monthYear] || 0) + expense.amount;
        });
        return monthlyData;
    }
}

// Initialize expense tracker
window.expenseTracker = new ExpenseTracker();