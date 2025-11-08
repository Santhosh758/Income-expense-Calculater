// --- Global Variables and Constants ---

// Get DOM elements
const transactionForm = document.getElementById('transaction-form');
const descriptionInput = document.getElementById('description');
const amountInput = document.getElementById('amount');
const submitButton = document.getElementById('submit-button');
const transactionIdInput = document.getElementById('transaction-id');
const netBalanceDisplay = document.getElementById('net-balance');
const totalIncomeDisplay = document.getElementById('total-income');
const totalExpensesDisplay = document.getElementById('total-expenses');
const transactionList = document.getElementById('transaction-list');
const resetButton = document.getElementById('reset-button');
const filterRadios = document.querySelectorAll('input[name="filter"]');

// Key for Local Storage
const STORAGE_KEY = 'incomeExpenseTrackerData';

// Array to hold all transactions
let transactions = [];

// --- CRUD Operations and Initialization ---

/**
 * Loads transactions from Local Storage.
 * @returns {Array} The stored array of transactions, or an empty array.
 */
function loadTransactions() {
    const storedData = localStorage.getItem(STORAGE_KEY);
    return storedData ? JSON.parse(storedData) : [];
}

/**
 * Saves the current transactions array to Local Storage.
 */
function saveTransactions() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

/**
 * Initializes the application: loads data and renders the UI.
 */
function init() {
    // 1. Load data
    transactions = loadTransactions();
    
    // 2. Setup event listeners
    transactionForm.addEventListener('submit', handleFormSubmit);
    resetButton.addEventListener('click', resetForm);
    filterRadios.forEach(radio => radio.addEventListener('change', renderUI));

    // 3. Render initial UI
    renderUI();
}

// --- Data Management (CREATE / UPDATE / DELETE) ---

/**
 * Handles the form submission for adding or editing a transaction.
 * @param {Event} e The form submit event.
 */
function handleFormSubmit(e) {
    e.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = parseFloat(amountInput.value);
    const id = transactionIdInput.value;

    // Simple validation
    if (!description || isNaN(amount) || amount === 0) {
        alert('Please enter a valid description and a non-zero amount.');
        return;
    }

    if (id) {
        // UPDATE operation
        updateTransaction(id, description, amount);
    } else {
        // CREATE operation
        addTransaction(description, amount);
    }
    
    // Clear the form and reset UI
    resetForm();
    saveTransactions();
    renderUI();
}

/**
 * Creates and adds a new transaction.
 * @param {string} description The transaction description.
 * @param {number} amount The transaction amount.
 */
function addTransaction(description, amount) {
    const newTransaction = {
        id: Date.now().toString(), // Simple unique ID generation
        description: description,
        amount: amount,
        type: amount >= 0 ? 'income' : 'expense'
    };
    transactions.push(newTransaction);
}

/**
 * Prepares the form for editing an existing transaction.
 * @param {string} id The ID of the transaction to edit.
 */
function editTransaction(id) {
    const transactionToEdit = transactions.find(t => t.id === id);

    if (transactionToEdit) {
        // Populate the form fields
        descriptionInput.value = transactionToEdit.description;
        amountInput.value = transactionToEdit.amount;
        transactionIdInput.value = transactionToEdit.id;

        // Change button text for editing
        submitButton.textContent = 'Update Transaction';
        submitButton.classList.remove('btn-add');
        submitButton.classList.add('btn-update');
    }
}

/**
 * Updates an existing transaction in the array.
 * @param {string} id The ID of the transaction to update.
 * @param {string} description The new description.
 * @param {number} amount The new amount.
 */
function updateTransaction(id, description, amount) {
    const index = transactions.findIndex(t => t.id === id);
    if (index !== -1) {
        transactions[index] = {
            id: id,
            description: description,
            amount: amount,
            type: amount >= 0 ? 'income' : 'expense'
        };
    }
}

/**
 * Deletes a transaction from the array.
 * @param {string} id The ID of the transaction to delete.
 */
function deleteTransaction(id) {
    // Confirmation prompt before deletion
    if (confirm('Are you sure you want to delete this transaction?')) {
        transactions = transactions.filter(t => t.id !== id);
        saveTransactions();
        renderUI();
    }
}

// --- UI Rendering and Calculations (READ) ---

/**
 * Clears the input fields and resets the form to 'add' mode.
 */
function resetForm() {
    transactionForm.reset();
    transactionIdInput.value = ''; // Clear the hidden ID
    submitButton.textContent = 'Add Transaction';
    submitButton.classList.remove('btn-update');
    submitButton.classList.add('btn-add');
}

/**
 * Calculates and updates the financial summary (Income, Expense, Balance).
 */
function updateSummary() {
    // Extract all amounts
    const amounts = transactions.map(t => t.amount);

    // Calculate total income (positive amounts)
    const totalIncome = amounts
        .filter(item => item > 0)
        .reduce((acc, item) => (acc += item), 0);

    // Calculate total expenses (absolute value of negative amounts)
    const totalExpenses = amounts
        .filter(item => item < 0)
        .reduce((acc, item) => (acc += Math.abs(item)), 0);

    // Calculate net balance
    const netBalance = totalIncome - totalExpenses;

    // Format currency
    const formatter = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
    });

    // Update DOM
    totalIncomeDisplay.textContent = formatter.format(totalIncome);
    totalExpensesDisplay.textContent = formatter.format(totalExpenses);
    netBalanceDisplay.textContent = formatter.format(netBalance);

    // Change balance color for visual feedback
    if (netBalance < 0) {
        netBalanceDisplay.style.color = '#dc3545'; // Red
    } else {
        netBalanceDisplay.style.color = '#28a745'; // Green
    }
}

/**
 * Renders the full UI: updates summary and the transaction list based on filters.
 */
function renderUI() {
    updateSummary();
    renderTransactionList();
}

/**
 * Renders the transaction list based on the selected filter.
 */
function renderTransactionList() {
    // Get selected filter value
    const selectedFilter = document.querySelector('input[name="filter"]:checked').value;
    
    // Filter the transactions array
    const filteredTransactions = transactions.filter(t => {
        if (selectedFilter === 'all') return true;
        return t.type === selectedFilter;
    });

    // Clear the existing list
    transactionList.innerHTML = '';

    // Check for no transactions
    if (filteredTransactions.length === 0) {
        const message = document.createElement('li');
        message.textContent = 'No transactions found.';
        message.style.textAlign = 'center';
        message.style.fontStyle = 'italic';
        transactionList.appendChild(message);
        return;
    }

    // Sort by most recent first
    filteredTransactions.sort((a, b) => b.id - a.id); 

    // Build the list items
    filteredTransactions.forEach(t => {
        const listItem = document.createElement('li');
        const sign = t.amount < 0 ? '-' : '+';
        const absAmount = Math.abs(t.amount).toFixed(2);
        const amountClass = t.type === 'income' ? 'income-text' : 'expense-text';
        
        // Add CSS classes for styling
        listItem.classList.add('transaction-item', `${t.type}-item`);
        
        listItem.innerHTML = `
            <div class="item-details">
                <strong>${t.description}</strong>
            </div>
            <div class="item-amount ${amountClass}">
                ${sign}$${absAmount}
            </div>
            <div class="action-buttons">
                <button class="edit-btn" onclick="editTransaction('${t.id}')" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="delete-btn" onclick="deleteTransaction('${t.id}')" title="Delete">
                    <i class="fas fa-trash-alt"></i>
                </button>
            </div>
        `;

        transactionList.appendChild(listItem);
    });
}

// Start the application
init();