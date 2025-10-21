// Main Application Controller

class FamilyFinanceApp {
    constructor() {
        this.modules = {};
        this.init();
    }

    init() {
        // Wait for DOM to be fully loaded
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setupApp());
        } else {
            this.setupApp();
        }
    }

    setupApp() {
        this.initializePWA();
        this.setupGlobalEventListeners();
        this.setupDataExport();
        this.checkFirstTimeUser();
        
        console.log('Family Finance App initialized successfully!');
    }

    initializePWA() {
        // Register service worker
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(registration => {
                    console.log('SW registered: ', registration);
                })
                .catch(registrationError => {
                    console.log('SW registration failed: ', registrationError);
                });
        }

        // Request notification permission
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }

    setupGlobalEventListeners() {
        // Global keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl+S or Cmd+S to save/export
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                this.exportData();
            }
            
            // Escape to close modals/notifications
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
        });

        // Beforeunload - warn about unsaved changes
        window.addEventListener('beforeunload', (e) => {
            // Add any unsaved changes check here
        });
    }

    setupDataExport() {
        // Add export button to the page
        const exportButton = document.createElement('button');
        exportButton.className = 'btn';
        exportButton.innerHTML = '<i class="fas fa-download"></i> Export Data';
        exportButton.style.marginLeft = '10px';
        exportButton.onclick = () => this.exportData();

        // Add import button
        const importButton = document.createElement('button');
        importButton.className = 'btn btn-success';
        importButton.innerHTML = '<i class="fas fa-upload"></i> Import Data';
        importButton.style.marginLeft = '10px';
        importButton.onclick = () => this.importData();

        // Add to budget card
        const budgetCard = document.querySelector('.card:last-child');
        const budgetButton = document.getElementById('set-budget-btn');
        budgetButton.parentNode.insertBefore(exportButton, budgetButton.nextSibling);
        budgetButton.parentNode.insertBefore(importButton, exportButton.nextSibling);
    }

    exportData() {
        const data = storageManager.exportData();
        const dataStr = JSON.stringify(data, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `family-finance-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        expenseTracker.showNotification('Data exported successfully!', 'success');
    }

    importData() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    
                    if (confirm('This will replace all your current data. Continue?')) {
                        storageManager.importData(data);
                        
                        // Reload all modules
                        expenseTracker.loadData();
                        expenseTracker.updateExpenseList();
                        expenseTracker.updateStats();
                        
                        billManager.loadData();
                        billManager.updateBillsList();
                        billManager.updateStats();
                        
                        goalsTracker.loadData();
                        goalsTracker.updateGoalsList();
                        
                        expenseTracker.showNotification('Data imported successfully!', 'success');
                    }
                } catch (error) {
                    expenseTracker.showNotification('Error importing data. Invalid file format.', 'danger');
                    console.error('Import error:', error);
                }
            };
            reader.readAsText(file);
        };
        
        input.click();
    }

    closeAllModals() {
        // Close any open modals or notifications
        const notifications = document.querySelectorAll('.notification');
        notifications.forEach(notification => notification.remove());
    }

    checkFirstTimeUser() {
        const isFirstTime = !localStorage.getItem('appInitialized');
        if (isFirstTime) {
            localStorage.setItem('appInitialized', 'true');
            this.showWelcomeMessage();
        }
    }

    showWelcomeMessage() {
        setTimeout(() => {
            expenseTracker.showNotification(
                'Welcome to Family Finance Tracker! Start by adding your monthly budget and first expense.',
                'success'
            );
        }, 1000);
    }

    // Utility method to get app version
    getAppVersion() {
        return '1.0.0';
    }

    // Method to reset all data (for testing)
    resetAllData() {
        if (confirm('Are you sure you want to reset ALL data? This cannot be undone.')) {
            storageManager.clearAllData();
            location.reload();
        }
    }
}

// Initialize the main application
window.familyFinanceApp = new FamilyFinanceApp();

// Add reset functionality for development (remove in production)
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    console.log('Development mode: Reset functionality enabled');
    window.resetAppData = () => window.familyFinanceApp.resetAllData();
}