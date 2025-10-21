// UPI Payment Integration Module
class UPIIntegration {
    constructor() {
        this.upiApps = {
            'phonepe': {
                name: 'PhonePe',
                scheme: 'phonepe://',
                icon: '📱',
                template: 'phonepe://pay?pa={upiId}&pn={name}&am={amount}&cu=INR'
            },
            'gpay': {
                name: 'Google Pay',
                scheme: 'gpay://',
                icon: '₿',
                template: 'gpay://pay?pa={upiId}&pn={name}&am={amount}&cu=INR'
            },
            'paytm': {
                name: 'Paytm',
                scheme: 'paytmmp://',
                icon: '💸',
                template: 'paytmmp://pay?pa={upiId}&pn={name}&am={amount}&cu=INR'
            },
            'bhim': {
                name: 'BHIM UPI',
                scheme: 'bhim://',
                icon: '🏦',
                template: 'bhim://pay?pa={upiId}&pn={name}&am={amount}&cu=INR'
            },
            'whatsapp': {
                name: 'WhatsApp Pay',
                scheme: 'whatsapp://',
                icon: '💚',
                template: 'whatsapp://send?phone=91{upiId}&text=Please pay ₹{amount} for {name}'
            }
        };
        this.init();
    }

    init() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Listen for bill updates to add UPI buttons
        document.addEventListener('billUpdated', () => {
            this.addUPIButtonsToBills();
        });

        // Initialize UPI buttons
        setTimeout(() => this.addUPIButtonsToBills(), 1000);
    }

    addUPIButtonsToBills() {
        const billItems = document.querySelectorAll('.bill-item');
        
        billItems.forEach(billElement => {
            // Check if UPI button already exists
            if (!billElement.querySelector('.btn-upi-pay')) {
                const billId = this.getBillIdFromElement(billElement);
                const bill = storageManager.getBills().find(b => b.id === billId);
                
                if (bill && !bill.paid) {
                    const upiButton = document.createElement('button');
                    upiButton.className = 'btn-upi-pay';
                    upiButton.innerHTML = '<i class="fas fa-mobile-alt"></i> Pay via UPI';
                    upiButton.onclick = () => this.openUPIModal(bill);
                    
                    const actionsContainer = billElement.querySelector('.bill-actions');
                    if (actionsContainer) {
                        // Insert UPI button before Mark Paid button
                        const markPaidButton = actionsContainer.querySelector('.btn-mark-paid');
                        if (markPaidButton) {
                            actionsContainer.insertBefore(upiButton, markPaidButton);
                        } else {
                            actionsContainer.appendChild(upiButton);
                        }
                    }
                }
            }
        });
    }

    getBillIdFromElement(billElement) {
        // Extract bill ID from the data attribute or mark paid button
        const billId = billElement.dataset.billId;
        if (billId) return parseInt(billId);
        
        const markPaidButton = billElement.querySelector('.btn-mark-paid');
        if (markPaidButton) {
            const onclickAttr = markPaidButton.getAttribute('onclick');
            const match = onclickAttr.match(/markBillPaid\((\d+)\)/);
            return match ? parseInt(match[1]) : null;
        }
        return null;
    }

    openUPIModal(bill) {
        this.currentBill = bill;
        const modal = document.getElementById('upi-modal');
        const billNameElement = document.getElementById('upi-bill-name');
        const amountElement = document.getElementById('upi-amount');
        const appsContainer = document.getElementById('upi-apps-container');

        // Update modal content
        billNameElement.textContent = bill.name;
        amountElement.textContent = `₹${bill.amount}`;

        // Create UPI app buttons
        appsContainer.innerHTML = Object.entries(this.upiApps).map(([key, app]) => `
            <div class="upi-app" onclick="upiIntegration.payWithApp('${key}')">
                <div class="upi-app-icon">${app.icon}</div>
                <div class="upi-app-name">${app.name}</div>
            </div>
        `).join('');

        // Show modal
        modal.style.display = 'flex';
    }

    closeModal() {
        document.getElementById('upi-modal').style.display = 'none';
        this.currentBill = null;
    }

    payWithApp(appKey) {
        const app = this.upiApps[appKey];
        const upiId = document.getElementById('upi-id').value.trim() || 'merchant@upi';
        
        if (!this.currentBill) return;

        let paymentUrl = app.template
            .replace('{upiId}', encodeURIComponent(upiId))
            .replace('{name}', encodeURIComponent(this.currentBill.name))
            .replace('{amount}', this.currentBill.amount);

        // Special handling for WhatsApp
        if (appKey === 'whatsapp') {
            paymentUrl = paymentUrl.replace('{upiId}', upiId.replace('@', ''));
        }

        // Try to open the app
        this.openAppOrStore(app.scheme, paymentUrl, app.name);
        
        // Mark as paid after a delay (assuming payment was successful)
        setTimeout(() => {
            if (confirm(`Did you complete the payment via ${app.name}?`)) {
                billManager.markBillPaid(this.currentBill.id);
                this.closeModal();
                expenseTracker.showNotification(`Payment via ${app.name} completed!`, 'success');
            }
        }, 3000);
    }

    openAppOrStore(scheme, paymentUrl, appName) {
        const openTime = Date.now();
        
        // Try to open the app
        window.location.href = paymentUrl;
        
        // Fallback to app store if app not installed
        setTimeout(() => {
            if (Date.now() - openTime < 2000) {
                // App likely not installed, redirect to store
                const storeUrls = {
                    'phonepe': 'https://play.google.com/store/apps/details?id=com.phonepe.app',
                    'gpay': 'https://play.google.com/store/apps/details?id=com.google.android.apps.nbu.paisa.user',
                    'paytm': 'https://play.google.com/store/apps/details?id=net.one97.paytm',
                    'bhim': 'https://play.google.com/store/apps/details?id=in.org.npci.upiapp',
                    'whatsapp': 'https://play.google.com/store/apps/details?id=com.whatsapp'
                };
                
                if (confirm(`${appName} not found. Would you like to install it?`)) {
                    window.open(storeUrls[Object.keys(this.upiApps).find(key => this.upiApps[key].name === appName)], '_blank');
                }
            }
        }, 500);
    }

    copyUPILink() {
        const upiId = document.getElementById('upi-id').value.trim() || 'merchant@upi';
        const amount = this.currentBill.amount;
        const name = this.currentBill.name;
        
        const upiLink = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(name)}&am=${amount}&cu=INR`;
        
        navigator.clipboard.writeText(upiLink).then(() => {
            expenseTracker.showNotification('UPI payment link copied to clipboard!', 'success');
        }).catch(() => {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = upiLink;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            expenseTracker.showNotification('UPI payment link copied to clipboard!', 'success');
        });
    }

    // Generate UPI QR Code (future enhancement)
    generateQRCode(amount, description, upiId = 'merchant@upi') {
        const qrData = `upi://pay?pa=${upiId}&pn=FamilyFinance&am=${amount}&tn=${encodeURIComponent(description)}&cu=INR`;
        // This would integrate with a QR code library
        console.log('QR Code Data:', qrData);
        return qrData;
    }
}

// Initialize UPI integration
window.upiIntegration = new UPIIntegration();