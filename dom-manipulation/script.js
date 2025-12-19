// ============================================
// DYNAMIC QUOTE GENERATOR - MAIN APPLICATION
// ============================================

// Application State
const APP_STATE = {
    quotes: [],
    categories: new Set(),
    lastSelectedCategory: 'all',
    syncInProgress: false,
    conflictDetected: false,
    autoSyncInterval: null,
    syncCount: 0,
    serverSimulation: {
        quotes: [],
        lastUpdated: null,
        isOnline: true
    }
};

// DOM Elements
const elements = {
    // Quote Display
    quoteText: document.getElementById('quoteText'),
    quoteCategory: document.getElementById('quoteCategory'),
    newQuoteBtn: document.getElementById('newQuote'),
    
    // Filtering
    categoryFilter: document.getElementById('categoryFilter'),
    filteredQuotes: document.getElementById('filteredQuotes'),
    clearFilterBtn: document.getElementById('clearFilter'),
    refreshFilterBtn: document.getElementById('refreshFilter'),
    filterProgress: document.getElementById('filterProgress'),
    
    // Add Quote
    newQuoteText: document.getElementById('newQuoteText'),
    newQuoteCategory: document.getElementById('newQuoteCategory'),
    newQuoteAuthor: document.getElementById('newQuoteAuthor'),
    addQuoteBtn: document.getElementById('addQuoteBtn'),
    
    // Import/Export
    importFile: document.getElementById('importFile'),
    importJsonBtn: document.getElementById('importJson'),
    exportJsonBtn: document.getElementById('exportJson'),
    exportSelectedBtn: document.getElementById('exportSelected'),
    exportAllJsonBtn: document.getElementById('exportAllJson'),
    loadSampleBtn: document.getElementById('loadSample'),
    clearAllBtn: document.getElementById('clearAll'),
    
    // Server Sync
    syncNowBtn: document.getElementById('syncNow'),
    simulateConflictBtn: document.getElementById('simulateConflict'),
    forceServerUpdateBtn: document.getElementById('forceServerUpdate'),
    syncStatusIcon: document.getElementById('syncStatusIcon'),
    syncStatusText: document.getElementById('syncStatusText'),
    syncProgress: document.getElementById('syncProgress'),
    lastSyncTime: document.getElementById('lastSyncTime'),
    
    // Conflict Resolution
    conflictResolution: document.getElementById('conflictResolution'),
    conflictMessage: document.getElementById('conflictMessage'),
    resolveServerBtn: document.getElementById('resolveServer'),
    resolveLocalBtn: document.getElementById('resolveLocal'),
    resolveMergeBtn: document.getElementById('resolveMerge'),
    dismissConflictBtn: document.getElementById('dismissConflict'),
    
    // Notification Area
    notificationArea: document.getElementById('notificationArea'),
    
    // Statistics
    totalQuotes: document.getElementById('totalQuotes'),
    totalCategories: document.getElementById('totalCategories'),
    localStorageSize: document.getElementById('localStorageSize'),
    syncCount: document.getElementById('syncCount')
};

// ============================================
// TASK 0: DYNAMIC CONTENT GENERATOR
// ============================================

// Sample quotes for initialization
const SAMPLE_QUOTES = [
    { id: 1, text: "The only way to do great work is to love what you do.", category: "Motivation", author: "Steve Jobs", timestamp: Date.now() },
    { id: 2, text: "Innovation distinguishes between a leader and a follower.", category: "Leadership", author: "Steve Jobs", timestamp: Date.now() },
    { id: 3, text: "The future belongs to those who believe in the beauty of their dreams.", category: "Inspiration", author: "Eleanor Roosevelt", timestamp: Date.now() },
    { id: 4, text: "Life is what happens to you while you're busy making other plans.", category: "Life", author: "John Lennon", timestamp: Date.now() },
    { id: 5, text: "The purpose of our lives is to be happy.", category: "Happiness", author: "Dalai Lama", timestamp: Date.now() },
    { id: 6, text: "Get busy living or get busy dying.", category: "Motivation", author: "Stephen King", timestamp: Date.now() },
    { id: 7, text: "You have within you right now, everything you need to deal with whatever the world can throw at you.", category: "Empowerment", author: "Brian Tracy", timestamp: Date.now() },
    { id: 8, text: "The greatest glory in living lies not in never falling, but in rising every time we fall.", category: "Perseverance", author: "Nelson Mandela", timestamp: Date.now() },
    { id: 9, text: "Your time is limited, so don't waste it living someone else's life.", category: "Wisdom", author: "Steve Jobs", timestamp: Date.now() },
    { id: 10, text: "If you look at what you have in life, you'll always have more.", category: "Gratitude", author: "Oprah Winfrey", timestamp: Date.now() }
];

// Function to display a random quote
function showRandomQuote() {
    if (APP_STATE.quotes.length === 0) {
        elements.quoteText.textContent = "No quotes available. Add some quotes or load sample data!";
        elements.quoteCategory.textContent = "Empty";
        return;
    }
    
    const randomIndex = Math.floor(Math.random() * APP_STATE.quotes.length);
    const quote = APP_STATE.quotes[randomIndex];
    
    elements.quoteText.textContent = `"${quote.text}"`;
    elements.quoteCategory.textContent = quote.category;
    
    // Save last viewed quote to session storage
    saveToSessionStorage('lastViewedQuote', quote.id);
    
    // Save last category to session storage
    saveToSessionStorage('lastCategory', quote.category);
    
    showNotification('New quote displayed!', 'success');
}

// Function to add a new quote
function addQuote() {
    const text = elements.newQuoteText.value.trim();
    const category = elements.newQuoteCategory.value.trim();
    const author = elements.newQuoteAuthor.value.trim() || 'Anonymous';
    
    if (!text || !category) {
        showNotification('Please enter both quote text and category!', 'error');
        return;
    }
    
    const newQuote = {
        id: generateId(),
        text: text,
        category: category,
        author: author,
        timestamp: Date.now(),
        version: 1,
        source: 'local'
    };
    
    APP_STATE.quotes.push(newQuote);
    APP_STATE.categories.add(category);
    
    // Save to local storage
    saveToLocalStorage();
    
    // Update UI
    updateCategoriesDropdown();
    updateStatistics();
    
    // Clear form
    elements.newQuoteText.value = '';
    elements.newQuoteCategory.value = '';
    elements.newQuoteAuthor.value = '';
    
    // Show success message
    showNotification('Quote added successfully!', 'success');
    
    // If current filter matches new category or is "all", update filtered view
    if (elements.categoryFilter.value === 'all' || elements.categoryFilter.value === category) {
        filterQuotes();
    }
}

// Generate unique ID
function generateId() {
    return APP_STATE.quotes.length > 0 
        ? Math.max(...APP_STATE.quotes.map(q => q.id)) + 1 
        : 1;
}

// ============================================
// TASK 1: WEB STORAGE AND JSON HANDLING
// ============================================

// Local Storage Functions
function saveToLocalStorage() {
    try {
        const data = {
            quotes: APP_STATE.quotes,
            lastUpdated: new Date().toISOString(),
            syncCount: APP_STATE.syncCount
        };
        
        localStorage.setItem('quoteGeneratorData', JSON.stringify(data));
        
        // Also save categories separately for easy access
        localStorage.setItem('categories', JSON.stringify([...APP_STATE.categories]));
        
        updateStatistics();
        return true;
    } catch (error) {
        console.error('Error saving to localStorage:', error);
        showNotification('Error saving data to local storage!', 'error');
        return false;
    }
}

function loadFromLocalStorage() {
    try {
        const savedData = localStorage.getItem('quoteGeneratorData');
        
        if (savedData) {
            const data = JSON.parse(savedData);
            APP_STATE.quotes = data.quotes || [];
            APP_STATE.syncCount = data.syncCount || 0;
            
            // Extract categories
            APP_STATE.categories = new Set();
            APP_STATE.quotes.forEach(quote => {
                APP_STATE.categories.add(quote.category);
            });
            
            // Load last selected category from session storage
            APP_STATE.lastSelectedCategory = loadFromSessionStorage('lastCategory') || 'all';
            
            showNotification('Data loaded from local storage!', 'success');
        } else {
            // Load sample data if no saved data
            loadSampleData();
        }
        
        updateStatistics();
        updateCategoriesDropdown();
        filterQuotes();
        
        // Update last sync time
        const lastUpdate = localStorage.getItem('lastSyncTime');
        if (lastUpdate) {
            elements.lastSyncTime.textContent = new Date(lastUpdate).toLocaleString();
        }
        
        return true;
    } catch (error) {
        console.error('Error loading from localStorage:', error);
        showNotification('Error loading data from local storage!', 'error');
        return false;
    }
}

// Session Storage Functions
function saveToSessionStorage(key, value) {
    try {
        sessionStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error('Error saving to sessionStorage:', error);
        return false;
    }
}

function loadFromSessionStorage(key) {
    try {
        const value = sessionStorage.getItem(key);
        return value ? JSON.parse(value) : null;
    } catch (error) {
        console.error('Error loading from sessionStorage:', error);
        return null;
    }
}

// JSON Export Functions
function exportToJson(quotesToExport = APP_STATE.quotes, filename = 'quotes') {
    if (quotesToExport.length === 0) {
        showNotification('No quotes to export!', 'error');
        return;
    }
    
    try {
        const dataStr = JSON.stringify(quotesToExport, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const downloadUrl = URL.createObjectURL(dataBlob);
        const downloadLink = document.createElement('a');
        downloadLink.href = downloadUrl;
        downloadLink.download = `${filename}_${new Date().toISOString().split('T')[0]}.json`;
        
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        
        URL.revokeObjectURL(downloadUrl);
        
        showNotification(`${quotesToExport.length} quotes exported successfully!`, 'success');
    } catch (error) {
        console.error('Error exporting JSON:', error);
        showNotification('Error exporting quotes!', 'error');
    }
}

function exportSelectedCategory() {
    const selectedCategory = elements.categoryFilter.value;
    
    if (selectedCategory === 'all') {
        exportToJson(APP_STATE.quotes, 'all_quotes');
        return;
    }
    
    const filteredQuotes = APP_STATE.quotes.filter(quote => quote.category === selectedCategory);
    exportToJson(filteredQuotes, `quotes_${selectedCategory}`);
}

// JSON Import Function
function importFromJson(event) {
    const file = elements.importFile.files[0];
    
    if (!file) {
        showNotification('Please select a JSON file first!', 'error');
        return;
    }
    
    const fileReader = new FileReader();
    
    fileReader.onload = function(e) {
        try {
            const importedQuotes = JSON.parse(e.target.result);
            
            // Validate imported data
            if (!Array.isArray(importedQuotes)) {
                throw new Error('Invalid JSON format: Expected an array of quotes');
            }
            
            // Validate each quote has required fields
            const validQuotes = importedQuotes.filter(quote => 
                quote.text && quote.category
            );
            
            if (validQuotes.length === 0) {
                throw new Error('No valid quotes found in the file');
            }
            
            // Assign new IDs to avoid conflicts
            validQuotes.forEach((quote, index) => {
                quote.id = generateId() + index;
                quote.timestamp = quote.timestamp || Date.now();
                quote.version = quote.version || 1;
                quote.source = 'import';
            });
            
            // Add imported quotes
            APP_STATE.quotes.push(...validQuotes);
            
            // Update categories
            validQuotes.forEach(quote => {
                APP_STATE.categories.add(quote.category);
            });
            
            // Save to local storage
            saveToLocalStorage();
            
            // Update UI
            updateCategoriesDropdown();
            filterQuotes();
            updateStatistics();
            
            // Clear file input
            elements.importFile.value = '';
            
            showNotification(`${validQuotes.length} quotes imported successfully!`, 'success');
            
        } catch (error) {
            console.error('Error importing JSON:', error);
            showNotification(`Error importing quotes: ${error.message}`, 'error');
        }
    };
    
    fileReader.onerror = function() {
        showNotification('Error reading file!', 'error');
    };
    
    fileReader.readAsText(file);
}

// Load sample data
function loadSampleData() {
    APP_STATE.quotes = [...SAMPLE_QUOTES];
    APP_STATE.categories = new Set(SAMPLE_QUOTES.map(q => q.category));
    
    saveToLocalStorage();
    updateCategoriesDropdown();
    filterQuotes();
    updateStatistics();
    
    showNotification('Sample data loaded successfully!', 'success');
}

// Clear all data
function clearAllData() {
    if (confirm('Are you sure you want to clear ALL data? This action cannot be undone.')) {
        APP_STATE.quotes = [];
        APP_STATE.categories.clear();
        APP_STATE.syncCount = 0;
        
        localStorage.clear();
        sessionStorage.clear();
        
        // Reset UI
        elements.quoteText.textContent = 'Click "Show New Quote" to get started!';
        elements.quoteCategory.textContent = 'Welcome';
        updateCategoriesDropdown();
        filterQuotes();
        updateStatistics();
        
        showNotification('All data cleared successfully!', 'success');
    }
}

// ============================================
// TASK 2: DYNAMIC CONTENT FILTERING SYSTEM
// ============================================

// Update categories dropdown
function updateCategoriesDropdown() {
    const currentSelection = elements.categoryFilter.value;
    
    // Clear existing options except "All Categories"
    elements.categoryFilter.innerHTML = '<option value="all">All Categories</option>';
    
    // Add categories sorted alphabetically
    const sortedCategories = [...APP_STATE.categories].sort();
    
    sortedCategories.forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category;
        elements.categoryFilter.appendChild(option);
    });
    
    // Restore previous selection if it exists
    if (APP_STATE.categories.has(currentSelection)) {
        elements.categoryFilter.value = currentSelection;
    } else if (APP_STATE.lastSelectedCategory && APP_STATE.categories.has(APP_STATE.lastSelectedCategory)) {
        elements.categoryFilter.value = APP_STATE.lastSelectedCategory;
    }
}

// Filter quotes based on selected category
function filterQuotes() {
    const selectedCategory = elements.categoryFilter.value;
    
    // Save to session storage
    APP_STATE.lastSelectedCategory = selectedCategory;
    saveToSessionStorage('lastCategory', selectedCategory);
    
    // Show loading animation
    elements.filterProgress.style.width = '0%';
    setTimeout(() => {
        elements.filterProgress.style.width = '100%';
        
        setTimeout(() => {
            let filteredQuotes = APP_STATE.quotes;
            
            if (selectedCategory !== 'all') {
                filteredQuotes = APP_STATE.quotes.filter(quote => quote.category === selectedCategory);
            }
            
            // Display filtered quotes
            displayFilteredQuotes(filteredQuotes);
            elements.filterProgress.style.width = '0%';
        }, 300);
    }, 100);
}

// Display filtered quotes in the UI
function displayFilteredQuotes(quotes) {
    elements.filteredQuotes.innerHTML = '';
    
    if (quotes.length === 0) {
        elements.filteredQuotes.innerHTML = `
            <div class="quote-item">
                <p class="text">No quotes found for this category.</p>
            </div>
        `;
        return;
    }
    
    // Sort by timestamp (newest first)
    quotes.sort((a, b) => b.timestamp - a.timestamp);
    
    quotes.forEach(quote => {
        const quoteElement = document.createElement('div');
        quoteElement.className = 'quote-item';
        quoteElement.innerHTML = `
            <p class="text">"${quote.text}"</p>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px;">
                <span class="category">${quote.category}</span>
                <span style="font-size: 0.8em; color: #95a5a6;">
                    ${quote.author} • ${new Date(quote.timestamp).toLocaleDateString()}
                </span>
            </div>
            <div class="quote-actions">
                <button onclick="deleteQuote(${quote.id})" class="btn btn-danger btn-small">
                    <i class="fas fa-trash"></i> Delete
                </button>
                <button onclick="editQuote(${quote.id})" class="btn btn-secondary btn-small">
                    <i class="fas fa-edit"></i> Edit
                </button>
            </div>
        `;
        elements.filteredQuotes.appendChild(quoteElement);
    });
}

// Delete a quote
function deleteQuote(id) {
    if (confirm('Are you sure you want to delete this quote?')) {
        const index = APP_STATE.quotes.findIndex(q => q.id === id);
        if (index !== -1) {
            APP_STATE.quotes.splice(index, 1);
            saveToLocalStorage();
            filterQuotes();
            updateStatistics();
            showNotification('Quote deleted successfully!', 'success');
        }
    }
}

// Edit a quote (simplified version)
function editQuote(id) {
    const quote = APP_STATE.quotes.find(q => q.id === id);
    if (quote) {
        elements.newQuoteText.value = quote.text;
        elements.newQuoteCategory.value = quote.category;
        elements.newQuoteAuthor.value = quote.author || '';
        
        // Scroll to add quote section
        document.getElementById('newQuoteText').focus();
        showNotification('Quote loaded for editing. Update and click "Add Quote" to save changes.', 'info');
    }
}

// ============================================
// TASK 3: SERVER SYNC AND CONFLICT RESOLUTION
// ============================================

// Server simulation data
function initializeServerSimulation() {
    APP_STATE.serverSimulation.quotes = [
        { id: 101, text: "The server says: Change is the only constant in life.", category: "Philosophy", author: "Server", timestamp: Date.now() - 86400000, version: 2, source: 'server' },
        { id: 102, text: "Server wisdom: Knowledge is power.", category: "Knowledge", author: "Server", timestamp: Date.now() - 172800000, version: 1, source: 'server' },
        { id: 2, text: "Innovation distinguishes between a true leader and a follower.", category: "Leadership", author: "Steve Jobs", timestamp: Date.now() - 43200000, version: 2, source: 'server' }
    ];
    APP_STATE.serverSimulation.lastUpdated = new Date().toISOString();
}

// Simulate server sync
async function syncWithServer() {
    if (APP_STATE.syncInProgress) {
        showNotification('Sync already in progress!', 'warning');
        return;
    }
    
    APP_STATE.syncInProgress = true;
    updateSyncStatus('syncing', 'Syncing with server...');
    
    try {
        // Simulate network delay
        await simulateDelay(1500);
        
        // Check if server is online
        if (!APP_STATE.serverSimulation.isOnline) {
            throw new Error('Server is offline');
        }
        
        // Fetch server data (simulated)
        const serverData = APP_STATE.serverSimulation.quotes;
        
        // Check for conflicts
        const conflicts = findConflicts(APP_STATE.quotes, serverData);
        
        if (conflicts.length > 0) {
            // Show conflict resolution UI
            showConflictResolution(conflicts);
            updateSyncStatus('error', 'Conflicts detected');
            APP_STATE.conflictDetected = true;
        } else {
            // Merge data (server wins for new entries)
            const mergedQuotes = mergeQuotes(APP_STATE.quotes, serverData);
            
            // Check if there were changes
            if (JSON.stringify(APP_STATE.quotes) !== JSON.stringify(mergedQuotes)) {
                APP_STATE.quotes = mergedQuotes;
                saveToLocalStorage();
                updateCategoriesDropdown();
                filterQuotes();
                updateStatistics();
                
                APP_STATE.syncCount++;
                updateSyncStatus('synced', 'Sync completed successfully');
                showNotification(`Synced with server! Added ${serverData.length} server quotes.`, 'success');
            } else {
                updateSyncStatus('synced', 'Already up to date');
                showNotification('Already synchronized with server!', 'info');
            }
            
            // Update last sync time
            const now = new Date();
            elements.lastSyncTime.textContent = now.toLocaleString();
            localStorage.setItem('lastSyncTime', now.toISOString());
        }
        
    } catch (error) {
        console.error('Sync error:', error);
        updateSyncStatus('error', 'Sync failed');
        showNotification(`Sync failed: ${error.message}`, 'error');
    } finally {
        APP_STATE.syncInProgress = false;
        
        // Reset sync status after 3 seconds
        setTimeout(() => {
            if (!APP_STATE.conflictDetected) {
                updateSyncStatus('idle', 'Idle');
            }
        }, 3000);
    }
}

// Find conflicts between local and server data
function findConflicts(localQuotes, serverQuotes) {
    const conflicts = [];
    const localMap = new Map(localQuotes.map(q => [q.id, q]));
    
    serverQuotes.forEach(serverQuote => {
        if (localMap.has(serverQuote.id)) {
            const localQuote = localMap.get(serverQuote.id);
            
            // Check if content differs (excluding timestamp and version)
            const serverClone = { ...serverQuote };
            const localClone = { ...localQuote };
            
            delete serverClone.timestamp;
            delete serverClone.version;
            delete localClone.timestamp;
            delete localClone.version;
            
            if (JSON.stringify(serverClone) !== JSON.stringify(localClone)) {
                conflicts.push({
                    id: serverQuote.id,
                    local: localQuote,
                    server: serverQuote
                });
            }
        }
    });
    
    return conflicts;
}

// Merge quotes with conflict resolution
function mergeQuotes(localQuotes, serverQuotes) {
    const mergedMap = new Map();
    
    // Add all local quotes
    localQuotes.forEach(quote => {
        mergedMap.set(quote.id, { ...quote });
    });
    
    // Add or update with server quotes (server wins for conflicts)
    serverQuotes.forEach(serverQuote => {
        if (mergedMap.has(serverQuote.id)) {
            // Keep the one with higher version or newer timestamp
            const existing = mergedMap.get(serverQuote.id);
            if (serverQuote.version > existing.version || 
                (serverQuote.version === existing.version && serverQuote.timestamp > existing.timestamp)) {
                mergedMap.set(serverQuote.id, { ...serverQuote });
            }
        } else {
            mergedMap.set(serverQuote.id, { ...serverQuote });
        }
    });
    
    return Array.from(mergedMap.values());
}

// Show conflict resolution UI
function showConflictResolution(conflicts) {
    elements.conflictMessage.textContent = 
        `Found ${conflicts.length} conflict(s) between local and server data. Please choose how to resolve:`;
    
    // Store conflicts for resolution
    elements.conflictResolution.dataset.conflicts = JSON.stringify(conflicts);
    elements.conflictResolution.classList.remove('hidden');
    
    // Scroll to conflict resolution
    elements.conflictResolution.scrollIntoView({ behavior: 'smooth' });
}

// Conflict resolution handlers
function resolveConflict(choice) {
    const conflicts = JSON.parse(elements.conflictResolution.dataset.conflicts);
    
    conflicts.forEach(conflict => {
        const index = APP_STATE.quotes.findIndex(q => q.id === conflict.id);
        
        if (index !== -1) {
            switch (choice) {
                case 'server':
                    // Use server version
                    APP_STATE.quotes[index] = { ...conflict.server, source: 'server-resolved' };
                    break;
                case 'local':
                    // Keep local version
                    APP_STATE.quotes[index].version++;
                    break;
                case 'merge':
                    // Create merged version (simplified - takes text from server, category from local)
                    APP_STATE.quotes[index] = {
                        ...conflict.server,
                        category: conflict.local.category,
                        version: Math.max(conflict.server.version, conflict.local.version) + 1,
                        source: 'merged'
                    };
                    break;
            }
        }
    });
    
    // Hide conflict resolution
    elements.conflictResolution.classList.add('hidden');
    APP_STATE.conflictDetected = false;
    
    // Save changes
    saveToLocalStorage();
    filterQuotes();
    updateStatistics();
    updateSyncStatus('synced', 'Conflicts resolved');
    
    showNotification(`${conflicts.length} conflict(s) resolved successfully!`, 'success');
}

// Simulate a conflict scenario
function simulateConflict() {
    if (APP_STATE.quotes.length === 0) {
        showNotification('No quotes available to create conflict!', 'error');
        return;
    }
    
    // Create a modified version of the first quote
    const modifiedQuote = { ...APP_STATE.quotes[0] };
    modifiedQuote.text = modifiedQuote.text + " [LOCALLY MODIFIED - SIMULATED CONFLICT]";
    modifiedQuote.version++;
    
    // Add to server simulation with different content
    const serverConflict = {
        ...modifiedQuote,
        text: modifiedQuote.text.replace("LOCALLY MODIFIED", "SERVER MODIFIED"),
        timestamp: Date.now() + 1000, // Make it newer
        source: 'server-conflict'
    };
    
    // Update server simulation
    const serverIndex = APP_STATE.serverSimulation.quotes.findIndex(q => q.id === modifiedQuote.id);
    if (serverIndex !== -1) {
        APP_STATE.serverSimulation.quotes[serverIndex] = serverConflict;
    } else {
        APP_STATE.serverSimulation.quotes.push(serverConflict);
    }
    
    showNotification('Conflict scenario created! Try syncing with server.', 'warning');
}

// Force server update (overwrites local with server)
function forceServerUpdate() {
    if (confirm('This will overwrite all local data with server data. Continue?')) {
        APP_STATE.quotes = [...APP_STATE.serverSimulation.quotes];
        saveToLocalStorage();
        updateCategoriesDropdown();
        filterQuotes();
        updateStatistics();
        
        showNotification('Forced server update completed!', 'success');
    }
}

// Update sync status display
function updateSyncStatus(status, text) {
    elements.syncStatusIcon.className = `sync-status ${status}`;
    elements.syncStatusText.textContent = text;
    
    // Update progress bar
    if (status === 'syncing') {
        elements.syncProgress.style.width = '50%';
    } else if (status === 'synced') {
        elements.syncProgress.style.width = '100%';
        setTimeout(() => {
            elements.syncProgress.style.width = '0%';
        }, 1000);
    } else {
        elements.syncProgress.style.width = '0%';
    }
}

// Simulate delay for async operations
function simulateDelay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Setup auto-sync interval
function setupAutoSync() {
    // Clear existing interval
    if (APP_STATE.autoSyncInterval) {
        clearInterval(APP_STATE.autoSyncInterval);
    }
    
    // Set up new interval (every 60 seconds)
    APP_STATE.autoSyncInterval = setInterval(() => {
        if (!APP_STATE.syncInProgress && !APP_STATE.conflictDetected) {
            syncWithServer();
        }
    }, 60000);
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 
                        type === 'error' ? 'exclamation-circle' : 
                        type === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
        ${message}
    `;
    
    elements.notificationArea.appendChild(notification);
    
    // Remove notification after 5 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transition = 'opacity 0.5s';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 500);
    }, 5000);
}

// Update statistics display
function updateStatistics() {
    elements.totalQuotes.textContent = APP_STATE.quotes.length;
    elements.totalCategories.textContent = APP_STATE.categories.size;
    elements.syncCount.textContent = APP_STATE.syncCount;
    
    // Calculate localStorage size
    try {
        let totalSize = 0;
        for (let key in localStorage) {
            if (localStorage.hasOwnProperty(key)) {
                totalSize += localStorage[key].length * 2; // UTF-16
            }
        }
        elements.localStorageSize.textContent = `${(totalSize / 1024).toFixed(2)} KB`;
    } catch (error) {
        elements.localStorageSize.textContent = 'N/A';
    }
}

// ============================================
// EVENT LISTENERS SETUP
// ============================================

function setupEventListeners() {
    // Quote display
    elements.newQuoteBtn.addEventListener('click', showRandomQuote);
    
    // Add quote
    elements.addQuoteBtn.addEventListener('click', addQuote);
    
    // Allow Enter key to add quote
    elements.newQuoteText.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            addQuote();
        }
    });
    
    // Filtering
    elements.categoryFilter.addEventListener('change', filterQuotes);
    elements.clearFilterBtn.addEventListener('click', () => {
        elements.categoryFilter.value = 'all';
        filterQuotes();
    });
    elements.refreshFilterBtn.addEventListener('click', filterQuotes);
    
    // Import/Export
    elements.exportJsonBtn.addEventListener('click', () => exportToJson());
    elements.exportSelectedBtn.addEventListener('click', exportSelectedCategory);
    elements.exportAllJsonBtn.addEventListener('click', () => exportToJson(APP_STATE.quotes, 'all_quotes'));
    elements.importJsonBtn.addEventListener('click', () => importFromJson());
    elements.loadSampleBtn.addEventListener('click', loadSampleData);
    elements.clearAllBtn.addEventListener('click', clearAllData);
    
    // File import
    elements.importFile.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            elements.importFile.previousElementSibling.innerHTML = 
                `<i class="fas fa-file"></i> ${e.target.files[0].name} selected`;
        }
    });
    
    // Server sync
    elements.syncNowBtn.addEventListener('click', syncWithServer);
    elements.simulateConflictBtn.addEventListener('click', simulateConflict);
    elements.forceServerUpdateBtn.addEventListener('click', forceServerUpdate);
    
    // Conflict resolution
    elements.resolveServerBtn.addEventListener('click', () => resolveConflict('server'));
    elements.resolveLocalBtn.addEventListener('click', () => resolveConflict('local'));
    elements.resolveMergeBtn.addEventListener('click', () => resolveConflict('merge'));
    elements.dismissConflictBtn.addEventListener('click', () => {
        elements.conflictResolution.classList.add('hidden');
        APP_STATE.conflictDetected = false;
        updateSyncStatus('idle', 'Idle');
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + N for new quote
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            showRandomQuote();
        }
        
        // Ctrl/Cmd + S for sync
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            syncWithServer();
        }
        
        // Escape to clear filter
        if (e.key === 'Escape' && elements.categoryFilter.value !== 'all') {
            elements.categoryFilter.value = 'all';
            filterQuotes();
        }
    });
}

// ============================================
// INITIALIZATION
// ============================================

function initializeApp() {
    console.log('Initializing Dynamic Quote Generator...');
    
    // Initialize server simulation
    initializeServerSimulation();
    
    // Load data from local storage
    loadFromLocalStorage();
    
    // Setup event listeners
    setupEventListeners();
    
    // Setup auto-sync
    setupAutoSync();
    
    // Show initial random quote
    setTimeout(() => {
        showRandomQuote();
        showNotification('Welcome to Dynamic Quote Generator! All features are ready.', 'success');
    }, 500);
    
    // Update statistics
    updateStatistics();
}

// Start the application when DOM is loaded
document.addEventListener('DOMContentLoaded', initializeApp);

// Export functions for global access (for inline event handlers)
window.deleteQuote = deleteQuote;
window.editQuote = editQuote;