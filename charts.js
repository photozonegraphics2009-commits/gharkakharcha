// Charts Module for Data Visualization
class FinanceCharts {
    constructor() {
        this.charts = {};
        this.colors = {
            food: '#FF6384',
            transport: '#36A2EB',
            shopping: '#FFCE56',
            bills: '#4BC0C0',
            health: '#9966FF',
            education: '#FF9F40',
            savings: '#32CD32',
            other: '#C9CBCF'
        };
        this.init();
    }

    init() {
        this.setupEventListeners();
        // Load Chart.js dynamically
        this.loadChartJS();
    }

    loadChartJS() {
        // Load Chart.js from CDN
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/chart.js';
        script.onload = () => {
            console.log('Chart.js loaded successfully');
            this.renderAllCharts();
        };
        document.head.appendChild(script);
    }

    setupEventListeners() {
        // Chart tab switching
        document.querySelectorAll('.chart-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchChart(e.target.dataset.chart);
            });
        });

        // Update charts when data changes
        document.addEventListener('expenseUpdated', () => {
            this.updateAllCharts();
        });

        document.addEventListener('billUpdated', () => {
            this.updateAllCharts();
        });
    }

    switchChart(chartType) {
        // Update active tab
        document.querySelectorAll('.chart-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-chart="${chartType}"]`).classList.add('active');

        // Show selected chart
        document.querySelectorAll('.chart-wrapper').forEach(wrapper => {
            wrapper.classList.remove('active');
        });
        document.getElementById(`${chartType}-chart`).classList.add('active');
    }

    renderAllCharts() {
        this.createCategoryPieChart();
        this.createMonthlyTrendChart();
        this.createBudgetChart();
        this.updateChartSummary();
    }

    updateAllCharts() {
        if (this.charts.categoryPie) {
            this.charts.categoryPie.destroy();
        }
        if (this.charts.monthlyTrend) {
            this.charts.monthlyTrend.destroy();
        }
        if (this.charts.budget) {
            this.charts.budget.destroy();
        }
        
        this.renderAllCharts();
    }

    createCategoryPieChart() {
        const ctx = document.getElementById('categoryPieChart').getContext('2d');
        const expensesByCategory = this.getExpensesByCategory();
        
        const labels = Object.keys(expensesByCategory);
        const data = Object.values(expensesByCategory);
        const backgroundColors = labels.map(category => this.colors[category] || this.colors.other);

        this.charts.categoryPie = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: backgroundColors,
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.raw || 0;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = Math.round((value / total) * 100);
                                return `${label}: ₹${value} (${percentage}%)`;
                            }
                        }
                    }
                },
                cutout: '60%'
            }
        });
    }

    createMonthlyTrendChart() {
        const ctx = document.getElementById('monthlyTrendChart').getContext('2d');
        const monthlyData = this.getMonthlyTrendData();
        
        this.charts.monthlyTrend = new Chart(ctx, {
            type: 'line',
            data: {
                labels: monthlyData.labels,
                datasets: [{
                    label: 'Monthly Spending',
                    data: monthlyData.data,
                    borderColor: '#36A2EB',
                    backgroundColor: 'rgba(54, 162, 235, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '₹' + value;
                            }
                        }
                    }
                }
            }
        });
    }

    createBudgetChart() {
        const ctx = document.getElementById('budgetChart').getContext('2d');
        const budgetData = this.getBudgetData();
        
        this.charts.budget = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Budget vs Actual'],
                datasets: [
                    {
                        label: 'Monthly Budget',
                        data: [budgetData.budget],
                        backgroundColor: 'rgba(54, 162, 235, 0.6)',
                        borderColor: 'rgba(54, 162, 235, 1)',
                        borderWidth: 1
                    },
                    {
                        label: 'Actual Spending',
                        data: [budgetData.actual],
                        backgroundColor: 'rgba(255, 99, 132, 0.6)',
                        borderColor: 'rgba(255, 99, 132, 1)',
                        borderWidth: 1
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '₹' + value;
                            }
                        }
                    }
                }
            }
        });
    }

    getExpensesByCategory() {
        const expenses = storageManager.getExpenses();
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        
        const categoryTotals = {};
        
        expenses.forEach(expense => {
            const expenseDate = new Date(expense.date);
            if (expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear) {
                categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
            }
        });
        
        // Sort by amount descending
        return Object.fromEntries(
            Object.entries(categoryTotals).sort(([,a], [,b]) => b - a)
        );
    }

    getMonthlyTrendData() {
        const expenses = storageManager.getExpenses();
        const monthlyData = {};
        
        expenses.forEach(expense => {
            const date = new Date(expense.date);
            const monthYear = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
            monthlyData[monthYear] = (monthlyData[monthYear] || 0) + expense.amount;
        });
        
        // Get last 6 months
        const months = [];
        const data = [];
        const today = new Date();
        
        for (let i = 5; i >= 0; i--) {
            const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
            const monthYear = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
            const monthName = date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
            
            months.push(monthName);
            data.push(monthlyData[monthYear] || 0);
        }
        
        return {
            labels: months,
            data: data
        };
    }

    getBudgetData() {
        const budget = storageManager.getBudget();
        const expenses = storageManager.getExpenses();
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        
        const monthlySpending = expenses
            .filter(expense => {
                const expenseDate = new Date(expense.date);
                return expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
            })
            .reduce((sum, expense) => sum + expense.amount, 0);
        
        return {
            budget: budget,
            actual: monthlySpending
        };
    }

    updateChartSummary() {
        const expensesByCategory = this.getExpensesByCategory();
        const monthlyData = this.getMonthlyTrendData();
        const budgetData = this.getBudgetData();
        
        // Top category
        const topCategory = Object.keys(expensesByCategory)[0] || '-';
        document.getElementById('top-category').textContent = this.formatCategoryName(topCategory);
        
        // Monthly average
        const monthlyAvg = monthlyData.data.reduce((a, b) => a + b, 0) / monthlyData.data.length;
        document.getElementById('monthly-avg').textContent = `₹${Math.round(monthlyAvg)}`;
        
        // Budget used
        const budgetUsed = budgetData.budget > 0 ? (budgetData.actual / budgetData.budget) * 100 : 0;
        document.getElementById('budget-used').textContent = `${Math.round(budgetUsed)}%`;
        
        // Color code budget used
        const budgetElement = document.getElementById('budget-used');
        if (budgetUsed > 90) {
            budgetElement.style.color = 'var(--danger)';
        } else if (budgetUsed > 75) {
            budgetElement.style.color = 'var(--warning)';
        } else {
            budgetElement.style.color = 'var(--success)';
        }
    }

    formatCategoryName(category) {
        const names = {
            'food': 'Food',
            'transport': 'Transport',
            'shopping': 'Shopping',
            'bills': 'Bills',
            'health': 'Health',
            'education': 'Education',
            'savings': 'Savings',
            'other': 'Other'
        };
        return names[category] || 'Other';
    }

    // Export chart as image
    exportChart(chartType) {
        const chart = this.charts[chartType];
        if (chart) {
            const link = document.createElement('a');
            link.download = `${chartType}-chart.png`;
            link.href = chart.toBase64Image();
            link.click();
        }
    }
}

// Initialize charts
window.financeCharts = new FinanceCharts();