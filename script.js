// ========= GLOBAL VARIABLES =========
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let budgetData = JSON.parse(localStorage.getItem('budgetData')) || {
  totalBudget: 0,
  income: 0,
  categories: []
};

// ========= LOGIN PROTECTION =========
// This needs to be at the very top and execute immediately
if (!localStorage.getItem('loggedIn') &&
  window.location.pathname.includes('.html') &&
  !window.location.pathname.includes('index.html')) {
  window.location.href = 'index.html';
}

// ========= LOGOUT FUNCTION =========
function logout() {
  localStorage.removeItem('loggedIn');
  window.location.href = 'index.html';
}

// Helper function to calculate total spent
function calculateTotalSpent() {
  return transactions.reduce((sum, t) => sum + t.amount, 0);
}

// Helper function to calculate spent by category
function calculateSpentByCategory() {
  const spentByCategory = {};
  transactions.forEach(t => {
    spentByCategory[t.category] = (spentByCategory[t.category] || 0) + t.amount;
  });
  return spentByCategory;
}

// ========= SET BUDGET PAGE FUNCTIONS =========
const mainBudgetForm = document.getElementById('main-budget-form');
const categoryForm = document.getElementById('category-form');
const categoryListUI = document.getElementById('category-list');
const miscInfoEl = document.getElementById('miscInfo');
const totalBudgetInput = document.getElementById('totalBudget');
const incomeInput = document.getElementById('income');


if (mainBudgetForm && categoryForm && categoryListUI && miscInfoEl) {
  // Load initial budget values into forms
  totalBudgetInput.value = budgetData.totalBudget || '';
  incomeInput.value = budgetData.income || '';


  mainBudgetForm.addEventListener('submit', (e) => {
    e.preventDefault();
    budgetData.totalBudget = parseFloat(totalBudgetInput.value);
    budgetData.income = parseFloat(incomeInput.value);
    localStorage.setItem('budgetData', JSON.stringify(budgetData));
    alert('Overall Budget and Income updated!');
    updateMiscellaneousBudget(); // Update misc budget on overall budget save
  });

  categoryForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('category').value.trim();
    const amount = parseFloat(document.getElementById('categoryBudget').value);

    if (!name || isNaN(amount) || amount < 0) {
      alert("Please enter a valid category name and a non-negative amount.");
      return;
    }

    const index = budgetData.categories.findIndex(cat => cat.name.toLowerCase() === name.toLowerCase());
    if (index >= 0) {
      budgetData.categories[index].amount = amount;
      alert(`Category "${name}" updated!`);
    } else {
      budgetData.categories.push({ name, amount });
      alert(`Category "${name}" added!`);
    }

    localStorage.setItem('budgetData', JSON.stringify(budgetData));
    categoryForm.reset();
    renderCategoryList();
    updateMiscellaneousBudget(); // Update misc budget on category save/update
  });

  function renderCategoryList() {
    categoryListUI.innerHTML = '';
    const spentByCategory = calculateSpentByCategory();

    if (budgetData.categories.length === 0) {
      categoryListUI.innerHTML = '<li>No categories set yet. Add some above!</li>';
      return;
    }

    budgetData.categories.forEach((cat, i) => {
      const spent = spentByCategory[cat.name] || 0;
      let displayBudget = cat.amount; // Default to the assigned budget

      // If it's the "Miscellaneous" category and it has covered other expenses,
      // adjust its displayed budget.
      if (cat.name.toLowerCase() === "miscellaneous" && cat.coveredAmount) {
        displayBudget = Math.max(0, cat.amount - cat.coveredAmount); // Ensure it doesn't go below 0
      }

      const li = document.createElement('li');
      li.classList.add('category-item');

      li.innerHTML = `
        <div class="category-info">
          <strong>${cat.name}</strong>
          <span>Spent: ₹${spent.toFixed(2)} / Budget: ₹${displayBudget.toFixed(2)}</span>
        </div>
        <div class="action-buttons">
          <button class="edit-btn" onclick="editCategory(${i})">Edit</button>
          <button class="delete-btn" onclick="deleteCategory(${i})">Delete</button>
        </div>
      `;

      // Category turns red if spent exceeds its assigned or adjusted budget
      if (spent > displayBudget) {
        li.classList.add('overspent-category');
      }

      categoryListUI.appendChild(li);
    });
  }

  function editCategory(index) {
    const cat = budgetData.categories[index];
    document.getElementById('category').value = cat.name;
    document.getElementById('categoryBudget').value = cat.amount;
  }

  function deleteCategory(index) {
    if (confirm('Are you sure you want to delete this category? All transactions in this category will remain, but the category budget will be removed.')) {
      budgetData.categories.splice(index, 1);
      localStorage.setItem('budgetData', JSON.stringify(budgetData));
      renderCategoryList();
      updateMiscellaneousBudget(); // Update misc budget on category delete
    }
  }

  function updateMiscellaneousBudget() {
    const totalAssignedBudget = budgetData.categories.reduce((sum, cat) => sum + cat.amount, 0);
    let miscellaneousBudget = budgetData.totalBudget - totalAssignedBudget;

    // Ensure miscellaneous budget doesn't go below zero if categories exceed total budget
    if (miscellaneousBudget < 0) {
        miscellaneousBudget = 0; // Or you could show a warning that assigned categories exceed total budget
    }

    miscInfoEl.textContent = `₹${miscellaneousBudget.toFixed(2)}`;
  }

  // Initial render and update on page load for set-budget.html
  renderCategoryList();
  updateMiscellaneousBudget();

  // Populate budget fields on load
  if (budgetData.totalBudget > 0) {
    totalBudgetInput.value = budgetData.totalBudget;
  }
  if (budgetData.income > 0) {
    incomeInput.value = budgetData.income;
  }
}


// ========= DASHBOARD PAGE FUNCTIONS =========
const spentEl = document.getElementById('spent');
const leftEl = document.getElementById('left');
const dashboardMessage = document.getElementById('dashboard-message'); // Corrected ID

if (spentEl && leftEl && dashboardMessage) {
  const totalSpent = calculateTotalSpent();
  const amountLeft = budgetData.totalBudget - totalSpent;

  spentEl.textContent = `₹${totalSpent.toFixed(2)}`;
  leftEl.textContent = `₹${amountLeft.toFixed(2)}`;

  const cardSpent = document.getElementById('cardSpent');
  const cardLeft = document.getElementById('cardLeft');

  if (totalSpent > budgetData.totalBudget && budgetData.totalBudget > 0) { // Only show warning if a budget is set
    cardSpent.classList.add('danger');
    cardLeft.classList.add('danger');
    dashboardMessage.style.display = 'block';
  } else {
    cardSpent.classList.remove('danger');
    cardLeft.classList.remove('danger');
    dashboardMessage.style.display = 'none';
  }
}

// ========= TRANSACTIONS PAGE FUNCTIONS =========
const transactionTableBody = document.getElementById('transactionTableBody');

if (transactionTableBody) {
  renderTransactionTable();
}

function renderTransactionTable() {
  transactionTableBody.innerHTML = '';
  if (transactions.length === 0) {
    transactionTableBody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 20px;">No transactions yet. Add some!</td></tr>';
    return;
  }
  transactions.sort((a, b) => new Date(b.date) - new Date(a.date)); // Sort by date descending
  transactions.forEach((item, index) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${item.category}</td>
      <td>₹${item.amount.toFixed(2)}</td>
      <td>${item.description || '-'}</td>
      <td>${item.date}</td>
      <td>
        <button class="edit-btn" onclick="editTransaction(${index})">Edit</button>
        <button class="delete-btn" onclick="deleteTransaction(${index})">Delete</button>
      </td>
    `;
    transactionTableBody.appendChild(row);
  });
}

function deleteTransaction(index) {
  if (confirm('Are you sure you want to delete this transaction?')) {
    transactions.splice(index, 1);
    localStorage.setItem('transactions', JSON.stringify(transactions));
    renderTransactionTable(); // Re-render the table after deletion
    // Re-call other page update functions if needed, for example:
    // if (document.getElementById('spent')) updateDashboard();
    // if (document.getElementById('totalIncome')) updateStatement();
  }
}

function editTransaction(index) {
  const item = transactions[index];
  const newAmount = prompt("Enter new amount:", item.amount);
  const newDescription = prompt("Enter new description:", item.description || "");
  const newDate = prompt("Enter new date (YYYY-MM-DD):", item.date); // Allow date editing

  if (newAmount !== null && !isNaN(parseFloat(newAmount)) && parseFloat(newAmount) >= 0) {
    item.amount = parseFloat(newAmount);
    item.description = newDescription;
    if (newDate) {
        item.date = newDate;
    }
    localStorage.setItem('transactions', JSON.stringify(transactions));
    renderTransactionTable(); // Re-render the table after edit
  } else if (newAmount !== null) {
    alert("Invalid amount entered. Please enter a non-negative number.");
  }
}


// ========= ADD TRANSACTION PAGE FUNCTIONS =========
const txnForm = document.getElementById('transaction-form');
const txnCategorySelect = document.getElementById('txn-category');

if (txnForm && txnCategorySelect) {
  // Populate category dropdown
  function populateCategories() {
    txnCategorySelect.innerHTML = ''; // Clear previous options
    if (budgetData.categories.length === 0) {
        const option = document.createElement('option');
        option.value = "";
        option.textContent = "No categories set. Please set budget categories first.";
        option.disabled = true;
        option.selected = true;
        txnCategorySelect.appendChild(option);
        txnForm.querySelector('button[type="submit"]').disabled = true; // Disable submit if no categories
        return;
    }
    txnForm.querySelector('button[type="submit"]').disabled = false; // Enable submit

    budgetData.categories.forEach(cat => {
      const option = document.createElement('option');
      option.value = cat.name;
      option.textContent = cat.name;
      txnCategorySelect.appendChild(option);
    });
  }
  populateCategories();

  txnForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const category = txnCategorySelect.value;
    const amount = parseFloat(document.getElementById('txn-amount').value);
    const description = document.getElementById('txn-description').value.trim();
    const date = document.getElementById('txn-date').value;

    if (!category || isNaN(amount) || amount <= 0 || !date) {
      alert("Please fill in all required transaction fields with valid amounts.");
      return;
    }

    // Add the transaction first
    transactions.push({ category, amount, description, date });
    localStorage.setItem('transactions', JSON.stringify(transactions));

    // --- Logic for Category Overage and Miscellaneous Adjustment ---
    const catBudgetObj = budgetData.categories.find(c => c.name === category);
    if (catBudgetObj) {
      const spentInCurrentCategory = transactions.filter(t => t.category === category).reduce((sum, t) => sum + t.amount, 0);

      if (spentInCurrentCategory > catBudgetObj.amount) {
        const overage = spentInCurrentCategory - catBudgetObj.amount;
        const miscCategory = budgetData.categories.find(c => c.name.toLowerCase() === "miscellaneous");

        if (miscCategory) {
          // Calculate miscellaneous spent from recorded transactions to the 'miscellaneous' category
          const miscSpent = transactions.filter(t => t.category.toLowerCase() === "miscellaneous").reduce((sum, t) => sum + t.amount, 0);

          // Get the original budget of the miscellaneous category
          const originalMiscBudget = miscCategory.amount;

          // Sum up how much of miscellaneous budget has *already* been "used" to cover other overages
          // This is important so previous overages are cumulatively tracked.
          let previouslyCovered = miscCategory.coveredAmount || 0;

          // Calculate available miscellaneous budget considering both direct spending and previous overage coverage
          const miscAvailable = originalMiscBudget - miscSpent - previouslyCovered;

          if (miscAvailable >= overage) {
            // If miscellaneous can cover the current overage, add it to the coveredAmount
            miscCategory.coveredAmount = previouslyCovered + overage;
            localStorage.setItem('budgetData', JSON.stringify(budgetData)); // Save the updated budgetData
            alert(`You exceeded "${category}" budget by ₹${overage.toFixed(2)}. This amount has been cut from your Miscellaneous budget.`);
          } else {
            // If miscellaneous cannot cover, then it means the miscellaneous budget is fully depleted for covering.
            alert(`⚠️ Category "${category}" budget exceeded by ₹${overage.toFixed(2)}. Miscellaneous budget (₹${Math.max(0, miscAvailable).toFixed(2)} available) is not enough to cover it. You are running over budget!`);
          }
        } else {
          alert(`⚠️ You exceeded the "${category}" budget by ₹${overage.toFixed(2)}. No "Miscellaneous" category budget is set to cover overages.`);
        }
      }
    } else {
        // This case should ideally not happen if categories are populated
        console.warn(`Category "${category}" not found in budget data.`);
    }

    // --- Check Overall Budget After Adding Transaction ---
    const totalSpentOverall = calculateTotalSpent();
    if (totalSpentOverall > budgetData.totalBudget && budgetData.totalBudget > 0) {
      alert("⚠️ Overall budget exceeded! Please review your spending.");
    }

    txnForm.reset();
    alert('Transaction added successfully!');
    // Consider adding a redirect to dashboard or transactions page here:
    // window.location.href = 'transactions.html';
  });
}


// ========= MINI STATEMENT PAGE FUNCTIONS =========
const incomeEl = document.getElementById('totalIncome');
const spentEl2 = document.getElementById('totalSpent');
const remainEl = document.getElementById('remainingBudget');
const categoryList = document.getElementById('categoryList');
const chartCanvas = document.getElementById('categoryChart');

if (incomeEl && spentEl2 && remainEl && categoryList && chartCanvas) {
  const totalSpent = calculateTotalSpent();
  incomeEl.textContent = `₹${budgetData.income.toFixed(2)}`;
  spentEl2.textContent = `₹${totalSpent.toFixed(2)}`;
  remainEl.textContent = `₹${(budgetData.totalBudget - totalSpent).toFixed(2)}`;

  categoryList.innerHTML = '';
  const spentByCategory = calculateSpentByCategory();

  if (budgetData.categories.length === 0) {
      categoryList.innerHTML = '<li>No categories set.</li>';
  } else {
      budgetData.categories.forEach(cat => {
        const spent = spentByCategory[cat.name] || 0;
        let displayBudget = cat.amount; // Default to assigned budget

        // Adjust budget for "Miscellaneous" if it has covered other categories
        if (cat.name.toLowerCase() === "miscellaneous" && cat.coveredAmount) {
          displayBudget = Math.max(0, cat.amount - cat.coveredAmount); // Ensure it doesn't go below 0
        }

        const li = document.createElement('li');
        li.textContent = `${cat.name}: Spent ₹${spent.toFixed(2)} / Budget ₹${displayBudget.toFixed(2)}`;
        if (spent > displayBudget) { // Check against the adjusted budget
          li.classList.add('overspent-category');
        }
        categoryList.appendChild(li);
      });
  }


  // Chart Logic
  const today = new Date();
  const pastWeekDates = [...Array(7)].map((_, i) => {
    const d = new Date();
    d.setDate(today.getDate() - (6 - i)); // Get the last 7 days, including today
    return d.toISOString().split('T')[0];
  });

  const weeklySums = pastWeekDates.map(day => {
    return transactions.filter(t => t.date === day).reduce((sum, t) => sum + t.amount, 0);
  });

  // Determine if overall budget was exceeded on any day in the past week (running total)
  let runningWeeklyTotal = 0;
  let exceedDayIndex = -1;
  // If overall budget is 0, no point in showing exceedance
  const hasOverallBudget = budgetData.totalBudget > 0;

  for (let i = 0; i < weeklySums.length; i++) {
    runningWeeklyTotal += weeklySums[i];
    if (hasOverallBudget && runningWeeklyTotal > budgetData.totalBudget && exceedDayIndex === -1) {
      exceedDayIndex = i; // Mark the first day the running total exceeds the budget
    }
  }

  // Destroy previous chart instance if exists to prevent conflicts
  if (window.myChartInstance) {
    window.myChartInstance.destroy();
  }

  window.myChartInstance = new Chart(chartCanvas, {
    type: 'bar',
    data: {
      labels: pastWeekDates.map(d => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })), // Added day number for clarity
      datasets: [{
        label: 'Daily Expenses (₹)',
        data: weeklySums,
        // Color bars red from the day the budget was exceeded onwards
        backgroundColor: weeklySums.map((_, i) => (hasOverallBudget && exceedDayIndex !== -1 && i >= exceedDayIndex) ? '#B22222' : '#748CAB'),
        borderColor: '#E0E1DD',
        borderWidth: 1,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: { color: '#E0E1DD' },
          grid: { color: 'rgba(224, 225, 221, 0.1)' }
        },
        x: {
          ticks: { color: '#E0E1DD' },
          grid: { color: 'rgba(224, 225, 221, 0.1)' }
        }
      },
      plugins: {
        legend: {
          labels: { color: '#E0E1DD' }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
                let label = context.dataset.label || '';
                if (label) {
                    label += ': ';
                }
                if (context.parsed.y !== null) {
                    label += `₹${context.parsed.y.toFixed(2)}`;
                }
                return label;
            }
          }
        }
      }
    }
  });
}