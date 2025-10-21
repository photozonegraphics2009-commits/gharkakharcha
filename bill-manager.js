// Bill Manager Module

class BillManager {
    constructor() {
        this.bills = [];
        this.init();
    }

    init() {
        this.loadData();
        this.setupEventListeners();
        this.updateBillsList();
        this.checkBillReminders();
        
        // Check reminders every hour
        setInterval(() => this.checkBillReminders(), 60 * 60 * 1000);
    }

    loadData() {
        this.bills = storageManager.getBills();
        document.getElementById('bill-due-date').valueAsDate = new Date();
    }

    setupEventListeners() {
        document.getElementById('bill-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addBill();
        });
    }

    addBill() {
        const name = document.getElementById('bill-name').value.trim();
        const amount = parseInt(document.getElementById('bill-amount').value);
        const dueDate = document.getElementById('bill-due-date').value;
        const category = document.getElementById('bill-category').value;
        const notes = document.getElementById('bill-notes').value.trim();

        if (!name || !amount || !dueDate || !category) {
            expenseTracker.showNotification('Please fill all required fields', 'danger');
            return;
        }

        const bill = {
            id: Date.now(),
            name,
            amount,
            dueDate,
            category,
            notes,
            paid: false,
            paidDate: null,
            createdAt: new Date().toISOString()
        };

        this.bills = storageManager.addBill(bill);
        this.updateBillsList();
        this.updateStats();
        
        // Dispatch event for charts update
        document.dispatchEvent(new CustomEvent('billUpdated'));
        
        document.getElementById('bill-form').reset();
        document.getElementById('bill-due-date').valueAsDate = new Date();
        
        expenseTracker.showNotification('Bill added successfully!', 'success');
    }

    markBillPaid(billId) {
        const bill = this.bills.find(b => b.id === billId);
        if (bill) {
            const updates = {
                paid: true,
                paidDate: new Date().toISOString().split('T')[0]
            };
            
            this.bills = storageManager.updateBill(billId, updates);
            this.updateBillsList();
            this.updateStats();

            // Dispatch event for charts update
            document.dispatchEvent(new CustomEvent('billUpdated'));

            // Add to expenses automatically
            const expense = {
                id: Date.now(),
                title: `${bill.name} Bill`,
                amount: bill.amount,
                category: 'bills',
                date: updates.paidDate
            };
            
            storageManager.addExpense(expense);
            expenseTracker.loadData();
            expenseTracker.updateExpenseList();
            expenseTracker.updateStats();
            
            expenseTracker.showNotification('Bill marked as paid and added to expenses!', 'success');
        }
    }

    deleteBill(billId) {
        if (confirm('Are you sure you want to delete this bill?')) {
            this.bills = storageManager.deleteBill(billId);
            this.updateBillsList();
            this.updateStats();
            
            // Dispatch event for charts update
            document.dispatchEvent(new CustomEvent('billUpdated'));
            
            expenseTracker.showNotification('Bill deleted successfully!', 'success');
        }
    }

    updateBillsList() {
        const billsList = document.getElementById('bills-list');
        const upcomingBills = this.bills.filter(bill => !bill.paid);

        if (upcomingBills.length === 0) {
            billsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-check-circle"></i>
                    <h3>No upcoming bills</h3>
                    <p>All bills are paid! 🎉</p>
                </div>
            `;
            return;
        }

        // Sort by due date (closest first)
        const sortedBills = [...upcomingBills].sort((a, b) => 
            new Date(a.dueDate) - new Date(b.dueDate)
        );

        billsList.innerHTML = sortedBills.map(bill => {
            const dueInDays = this.getDaysUntilDue(bill.dueDate);
            let urgencyClass = '';
            
            if (dueInDays <= 0) urgencyClass = 'bill-urgent';
            else if (dueInDays <= 2) urgencyClass = 'bill-urgent';
            else if (dueInDays <= 5) urgencyClass = 'bill-warning';

            return `
                <div class="bill-item ${urgencyClass}" data-bill-id="${bill.id}">
                    <div class="bill-info">
                        <div class="bill-header">
                            <span class="bill-name">${expenseTracker.escapeHtml(bill.name)}</span>
                            <span class="bill-amount">₹${bill.amount}</span>
                        </div>
                        <div class="bill-meta">
                            <span class="due-date">Due: ${expenseTracker.formatDate(bill.dueDate)}</span>
                            <span class="days-left">(${this.getDueText(dueInDays)})</span>
                            ${bill.notes ? `<span class="bill-notes">• ${expenseTracker.escapeHtml(bill.notes)}</span>` : ''}
                        </div>
                    </div>
                    <div class="bill-actions">
                        <button class="btn-upi-pay" onclick="upiIntegration.openUPIModal(${bill.id})">
                            <i class="fas fa-mobile-alt"></i> Pay via UPI
                        </button>
                        <button class="btn-mark-paid" onclick="billManager.markBillPaid(${bill.id})">
                            <i class="fas fa-check"></i> Mark Paid
                        </button>
                        <button class="delete-btn" onclick="billManager.deleteBill(${bill.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    checkBillReminders() {
        const today = new Date();
        const reminders = [];

        this.bills.filter(bill => !bill.paid).forEach(bill => {
            const dueDate = new Date(bill.dueDate);
            const daysUntilDue = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
            
            if (daysUntilDue === 3) {
                reminders.push(`Reminder: ${bill.name} bill of ₹${bill.amount} is due in 3 days!`);
            } else if (daysUntilDue === 1) {
                reminders.push(`URGENT: ${bill.name} bill of ₹${bill.amount} is due tomorrow!`);
            } else if (daysUntilDue === 0) {
                reminders.push(`TODAY: ${bill.name} bill of ₹${bill.amount} is due today!`);
            } else if (daysUntilDue < 0) {
                reminders.push(`OVERDUE: ${bill.name} bill of ₹${bill.amount} was due ${Math.abs(daysUntilDue)} days ago!`);
            }
        });

        // Show reminders
        if (reminders.length > 0) {
            this.showReminderNotification(reminders);
        }
    }

    showReminderNotification(reminders) {
        if (reminders.length === 0) return;

        const notification = document.createElement('div');
        notification.className = 'notification danger';
        notification.innerHTML = `
            <div style="max-height: 200px; overflow-y: auto;">
                <h4 style="margin-bottom: 10px;"><i class="fas fa-bell"></i> Bill Reminders</h4>
                ${reminders.map(reminder => `<p style="margin: 5px 0; font-size: 0.9rem;">• ${reminder}</p>`).join('')}
            </div>
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 10000); // Show for 10 seconds
    }

    updateStats() {
        const dueBillsCount = this.bills.filter(bill => {
            if (bill.paid) return false;
            const dueInDays = this.getDaysUntilDue(bill.dueDate);
            return dueInDays <= 7; // Bills due within 7 days
        }).length;

        document.getElementById('due-bills-count').textContent = dueBillsCount;
    }

    // Helper Methods
    getDaysUntilDue(dueDate) {
        const today = new Date();
        const due = new Date(dueDate);
        today.setHours(0, 0, 0, 0);
        due.setHours(0, 0, 0, 0);
        return Math.ceil((due - today) / (1000 * 60 * 60 * 24));
    }

    getDueText(days) {
        if (days < 0) return `${Math.abs(days)} days overdue`;
        if (days === 0) return 'Due today';
        if (days === 1) return '1 day left';
        return `${days} days left`;
    }

    // Get bills summary for dashboard
    getBillsSummary() {
        const totalBills = this.bills.length;
        const paidBills = this.bills.filter(bill => bill.paid).length;
        const upcomingBills = this.bills.filter(bill => !bill.paid).length;
        const totalAmountDue = this.bills
            .filter(bill => !bill.paid)
            .reduce((sum, bill) => sum + bill.amount, 0);

        return {
            totalBills,
            paidBills,
            upcomingBills,
            totalAmountDue
        };
    }
}

// Initialize bill manager
window.billManager = new BillManager();