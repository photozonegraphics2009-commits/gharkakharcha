// Goals Tracker Module

class GoalsTracker {
    constructor() {
        this.goals = [];
        this.init();
    }

    init() {
        this.loadData();
        this.setupEventListeners();
        this.updateGoalsList();
    }

    loadData() {
        this.goals = storageManager.getGoals();
        document.getElementById('goal-deadline').valueAsDate = new Date();
    }

    setupEventListeners() {
        document.getElementById('goal-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addGoal();
        });
    }

    addGoal() {
        const name = document.getElementById('goal-name').value.trim();
        const targetAmount = parseInt(document.getElementById('goal-target').value);
        const deadline = document.getElementById('goal-deadline').value;

        if (!name || !targetAmount || !deadline) {
            expenseTracker.showNotification('Please fill all fields', 'danger');
            return;
        }

        const goal = {
            id: Date.now(),
            name,
            targetAmount,
            currentAmount: 0,
            deadline,
            createdAt: new Date().toISOString()
        };

        this.goals = storageManager.addGoal(goal);
        this.updateGoalsList();
        
        document.getElementById('goal-form').reset();
        document.getElementById('goal-deadline').valueAsDate = new Date();
        
        expenseTracker.showNotification('Goal created successfully!', 'success');
    }

    addToGoal(goalId) {
        const amount = prompt('How much would you like to add to this goal?');
        if (amount && !isNaN(amount) && parseInt(amount) > 0) {
            const addAmount = parseInt(amount);
            const goal = this.goals.find(g => g.id === goalId);
            
            if (goal) {
                const updates = {
                    currentAmount: goal.currentAmount + addAmount
                };
                
                this.goals = storageManager.updateGoal(goalId, updates);
                this.updateGoalsList();

                // Add as expense in savings category
                const expense = {
                    id: Date.now(),
                    title: `Savings: ${goal.name}`,
                    amount: addAmount,
                    category: 'savings',
                    date: new Date().toISOString().split('T')[0]
                };
                
                storageManager.addExpense(expense);
                expenseTracker.loadData();
                expenseTracker.updateExpenseList();
                expenseTracker.updateStats();
                
                expenseTracker.showNotification(`₹${addAmount} added to ${goal.name} goal!`, 'success');
            }
        }
    }

    deleteGoal(goalId) {
        if (confirm('Are you sure you want to delete this goal?')) {
            this.goals = storageManager.deleteGoal(goalId);
            this.updateGoalsList();
            expenseTracker.showNotification('Goal deleted successfully!', 'success');
        }
    }

    updateGoalsList() {
        const goalsList = document.getElementById('goals-list');
        
        if (this.goals.length === 0) {
            goalsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-bullseye"></i>
                    <h3>No saving goals yet</h3>
                    <p>Create your first financial goal!</p>
                </div>
            `;
            return;
        }

        goalsList.innerHTML = this.goals.map(goal => {
            const progress = (goal.currentAmount / goal.targetAmount) * 100;
            const daysLeft = this.getDaysUntilDue(goal.deadline);
            const isCompleted = progress >= 100;
            const isOverdue = daysLeft < 0 && !isCompleted;

            return `
                <div class="goal-item ${isCompleted ? 'goal-completed' : ''}">
                    <div class="goal-header">
                        <span class="goal-name">${expenseTracker.escapeHtml(goal.name)}</span>
                        <span class="goal-amount">₹${goal.currentAmount} / ₹${goal.targetAmount}</span>
                    </div>
                    
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${Math.min(progress, 100)}%"></div>
                    </div>
                    
                    <div class="goal-meta">
                        <span>${progress.toFixed(1)}% completed</span>
                        <span class="${isOverdue ? 'text-danger' : ''}">
                            ${isCompleted ? 'Completed! 🎉' : 
                              isOverdue ? `${Math.abs(daysLeft)} days overdue` : 
                              `${daysLeft} days left`}
                        </span>
                    </div>
                    
                    ${!isCompleted ? `
                        <div class="goal-actions">
                            <button class="btn-add-money" onclick="goalsTracker.addToGoal(${goal.id})">
                                <i class="fas fa-plus"></i> Add Money
                            </button>
                            <button class="delete-btn" onclick="goalsTracker.deleteGoal(${goal.id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    ` : `
                        <div class="goal-actions">
                            <span style="color: var(--success); font-weight: 600;">
                                <i class="fas fa-trophy"></i> Goal Achieved!
                            </span>
                            <button class="delete-btn" onclick="goalsTracker.deleteGoal(${goal.id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    `}
                </div>
            `;
        }).join('');
    }

    // Helper Methods
    getDaysUntilDue(deadline) {
        const today = new Date();
        const due = new Date(deadline);
        today.setHours(0, 0, 0, 0);
        due.setHours(0, 0, 0, 0);
        return Math.ceil((due - today) / (1000 * 60 * 60 * 24));
    }

    // Get goals summary for dashboard
    getGoalsSummary() {
        const totalGoals = this.goals.length;
        const completedGoals = this.goals.filter(goal => 
            (goal.currentAmount / goal.targetAmount) >= 1
        ).length;
        const totalTarget = this.goals.reduce((sum, goal) => sum + goal.targetAmount, 0);
        const totalSaved = this.goals.reduce((sum, goal) => sum + goal.currentAmount, 0);
        const completionRate = totalGoals > 0 ? (completedGoals / totalGoals) * 100 : 0;

        return {
            totalGoals,
            completedGoals,
            totalTarget,
            totalSaved,
            completionRate
        };
    }

    // Calculate suggested monthly savings for a goal
    calculateMonthlySavings(goalId) {
        const goal = this.goals.find(g => g.id === goalId);
        if (!goal) return 0;

        const today = new Date();
        const deadline = new Date(goal.deadline);
        const monthsLeft = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24 * 30));
        
        if (monthsLeft <= 0) return goal.targetAmount - goal.currentAmount;
        
        return Math.ceil((goal.targetAmount - goal.currentAmount) / monthsLeft);
    }
}

// Initialize goals tracker
window.goalsTracker = new GoalsTracker();