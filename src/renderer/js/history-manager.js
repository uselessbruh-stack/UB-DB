// UB-DB History Manager
// Created by Abhijith Krishna G

class HistoryManager {
    constructor() {
        this.historyFile = 'ub-db-history.json';
        this.maxHistoryItems = 1000;
        this.history = [];
        this.loadHistory();
    }

    async loadHistory() {
        try {
            const history = await window.electronAPI.loadSettings(this.historyFile);
            if (history && Array.isArray(history)) {
                this.history = history;
            }
        } catch (error) {
            console.warn('Failed to load history, starting fresh:', error);
            this.history = [];
        }
    }

    async saveHistory() {
        try {
            await window.electronAPI.saveSettings(this.historyFile, this.history);
        } catch (error) {
            console.error('Failed to save history:', error);
        }
    }

    addHistoryItem(type, action, details = {}) {
        const historyItem = {
            id: this.generateId(),
            timestamp: new Date().toISOString(),
            type: type, // 'database', 'table', 'query', 'settings', 'app'
            action: action, // 'open', 'create', 'edit', 'delete', 'execute', etc.
            details: {
                ...details,
                sessionId: this.getSessionId()
            }
        };

        this.history.unshift(historyItem);

        // Keep only the most recent items
        if (this.history.length > this.maxHistoryItems) {
            this.history = this.history.slice(0, this.maxHistoryItems);
        }

        this.saveHistory();
        this.notifyHistoryChange();
    }

    getHistory(filter = {}) {
        let filteredHistory = [...this.history];

        if (filter.type) {
            filteredHistory = filteredHistory.filter(item => item.type === filter.type);
        }

        if (filter.action) {
            filteredHistory = filteredHistory.filter(item => item.action === filter.action);
        }

        if (filter.dateFrom) {
            const fromDate = new Date(filter.dateFrom);
            filteredHistory = filteredHistory.filter(item => new Date(item.timestamp) >= fromDate);
        }

        if (filter.dateTo) {
            const toDate = new Date(filter.dateTo);
            filteredHistory = filteredHistory.filter(item => new Date(item.timestamp) <= toDate);
        }

        if (filter.limit) {
            filteredHistory = filteredHistory.slice(0, filter.limit);
        }

        return filteredHistory;
    }

    getRecentDatabases(limit = 10) {
        return this.getHistory({ type: 'database', action: 'open', limit })
            .map(item => item.details.path)
            .filter((path, index, arr) => arr.indexOf(path) === index); // Remove duplicates
    }

    getRecentQueries(limit = 20) {
        return this.getHistory({ type: 'query', action: 'execute', limit })
            .map(item => ({
                query: item.details.query,
                timestamp: item.timestamp,
                database: item.details.database,
                success: item.details.success
            }));
    }

    getSessionHistory() {
        const sessionId = this.getSessionId();
        return this.history.filter(item => item.details.sessionId === sessionId);
    }

    clearHistory(filter = {}) {
        if (Object.keys(filter).length === 0) {
            this.history = [];
        } else {
            const itemsToKeep = this.history.filter(item => {
                if (filter.type && item.type === filter.type) return false;
                if (filter.olderThan) {
                    const cutoffDate = new Date(filter.olderThan);
                    if (new Date(item.timestamp) < cutoffDate) return false;
                }
                return true;
            });
            this.history = itemsToKeep;
        }
        
        this.saveHistory();
        this.notifyHistoryChange();
    }

    exportHistory() {
        const exportData = {
            exportDate: new Date().toISOString(),
            appName: 'UB-DB',
            creator: 'Abhijith Krishna G',
            version: '1.0.0',
            totalItems: this.history.length,
            history: this.history
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], {
            type: 'application/json'
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ub-db-history-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    async importHistory(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const importData = JSON.parse(e.target.result);
                    if (importData.history && Array.isArray(importData.history)) {
                        // Merge with existing history, avoiding duplicates
                        const existingIds = new Set(this.history.map(item => item.id));
                        const newItems = importData.history.filter(item => !existingIds.has(item.id));
                        
                        this.history = [...this.history, ...newItems]
                            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                            .slice(0, this.maxHistoryItems);
                        
                        this.saveHistory();
                        this.notifyHistoryChange();
                        resolve(newItems.length);
                    } else {
                        reject(new Error('Invalid history file format'));
                    }
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = () => reject(reader.error);
            reader.readAsText(file);
        });
    }

    getStatistics() {
        const stats = {
            totalItems: this.history.length,
            byType: {},
            byAction: {},
            byDate: {},
            recentActivity: this.getHistory({ limit: 10 })
        };

        this.history.forEach(item => {
            // Count by type
            stats.byType[item.type] = (stats.byType[item.type] || 0) + 1;
            
            // Count by action
            stats.byAction[item.action] = (stats.byAction[item.action] || 0) + 1;
            
            // Count by date (last 30 days)
            const date = new Date(item.timestamp).toISOString().split('T')[0];
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - 30);
            
            if (new Date(item.timestamp) >= cutoffDate) {
                stats.byDate[date] = (stats.byDate[date] || 0) + 1;
            }
        });

        return stats;
    }

    createHistoryModal() {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.id = 'historyModal';
        modal.innerHTML = `
            <div class="modal-content large-modal">
                <div class="modal-header">
                    <h2>
                        📝 Activity History
                    </h2>
                    <button type="button" class="btn-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="history-container">
                        <div class="history-filters mb-3">
                            <div class="row">
                                <div class="col-md-3">
                                    <select class="form-select" id="historyTypeFilter">
                                        <option value="">All Types</option>
                                        <option value="database">Database</option>
                                        <option value="table">Table</option>
                                        <option value="query">Query</option>
                                        <option value="settings">Settings</option>
                                        <option value="app">Application</option>
                                        </select>
                                    </div>
                                    <div class="col-md-3">
                                        <select class="form-select" id="historyActionFilter">
                                            <option value="">All Actions</option>
                                            <option value="open">Open</option>
                                            <option value="create">Create</option>
                                            <option value="edit">Edit</option>
                                            <option value="delete">Delete</option>
                                            <option value="execute">Execute</option>
                                        </select>
                                    </div>
                                    <div class="col-md-3">
                                        <input type="date" class="form-control" id="historyDateFilter" placeholder="Filter by date">
                                    </div>
                                    <div class="col-md-3">
                                        <div class="btn-group w-100">
                                            <button class="btn btn-outline-secondary" onclick="historyManager.refreshHistoryView()">
                                                <i class="fas fa-refresh"></i>
                                            </button>
                                            <button class="btn btn-outline-primary" onclick="historyManager.showStatistics()">
                                                <i class="fas fa-chart-bar"></i>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div class="history-content">
                                <div class="history-list" id="historyList">
                                    ${this.renderHistoryList()}
                                </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn" onclick="historyManager.exportHistory()">
                            📤 Export
                        </button>
                        <label class="btn">
                            📥 Import
                            <input type="file" accept=".json" style="display: none;" onchange="historyManager.handleImport(event)">
                        </label>
                        <button type="button" class="btn" onclick="historyManager.confirmClearHistory()">
                            🗑️ Clear History
                        </button>
                        <button type="button" class="btn btn-primary" onclick="this.closest('.modal').style.display='none'; this.closest('.modal').remove();">
                            Close
                        </button>
                    </div>
                </div>
        `;
        
        document.body.appendChild(modal);
        this.initializeHistoryModal();
        return modal;
    }

    renderHistoryList() {
        const filters = this.getActiveFilters();
        const history = this.getHistory(filters);
        
        if (history.length === 0) {
            return '<div class="text-center text-muted py-4">No history items found</div>';
        }

        return history.map(item => `
            <div class="history-item" data-id="${item.id}">
                <div class="history-icon">
                    <i class="fas fa-${this.getActionIcon(item.type, item.action)}"></i>
                </div>
                <div class="history-content">
                    <div class="history-title">
                        ${this.formatHistoryTitle(item)}
                    </div>
                    <div class="history-details text-muted">
                        ${this.formatHistoryDetails(item)}
                    </div>
                    <div class="history-timestamp text-muted small">
                        ${this.formatTimestamp(item.timestamp)}
                    </div>
                </div>
                <div class="history-actions">
                    <button class="btn btn-sm btn-outline-primary" onclick="historyManager.viewHistoryItem('${item.id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    ${this.canRepeatAction(item) ? `
                        <button class="btn btn-sm btn-outline-success" onclick="historyManager.repeatAction('${item.id}')">
                            <i class="fas fa-redo"></i>
                        </button>
                    ` : ''}
                </div>
            </div>
        `).join('');
    }

    getActiveFilters() {
        const filters = {};
        
        const typeFilter = document.getElementById('historyTypeFilter');
        if (typeFilter && typeFilter.value) filters.type = typeFilter.value;
        
        const actionFilter = document.getElementById('historyActionFilter');
        if (actionFilter && actionFilter.value) filters.action = actionFilter.value;
        
        const dateFilter = document.getElementById('historyDateFilter');
        if (dateFilter && dateFilter.value) filters.dateFrom = dateFilter.value;
        
        return filters;
    }

    initializeHistoryModal() {
        // Add filter event listeners
        ['historyTypeFilter', 'historyActionFilter', 'historyDateFilter'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('change', () => this.refreshHistoryView());
            }
        });
    }

    refreshHistoryView() {
        const listElement = document.getElementById('historyList');
        if (listElement) {
            listElement.innerHTML = this.renderHistoryList();
        }
    }

    // Helper methods
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    getSessionId() {
        if (!this.sessionId) {
            this.sessionId = this.generateId();
        }
        return this.sessionId;
    }

    getActionIcon(type, action) {
        const icons = {
            database: { open: 'folder-open', create: 'plus', edit: 'edit', delete: 'trash' },
            table: { create: 'table', edit: 'edit', delete: 'trash', view: 'eye' },
            query: { execute: 'play', save: 'save', load: 'folder-open' },
            settings: { change: 'cog', export: 'download', import: 'upload' },
            app: { start: 'power-off', close: 'times' }
        };
        
        return icons[type]?.[action] || 'circle';
    }

    formatHistoryTitle(item) {
        const titles = {
            database: {
                open: `Opened database: ${item.details.name || 'Unknown'}`,
                create: `Created database: ${item.details.name || 'Unknown'}`,
                close: `Closed database: ${item.details.name || 'Unknown'}`
            },
            table: {
                create: `Created table: ${item.details.tableName || 'Unknown'}`,
                edit: `Modified table: ${item.details.tableName || 'Unknown'}`,
                delete: `Deleted table: ${item.details.tableName || 'Unknown'}`
            },
            query: {
                execute: `Executed SQL query`,
                save: `Saved query: ${item.details.name || 'Untitled'}`
            },
            settings: {
                change: `Changed settings: ${item.details.setting || 'Multiple'}`
            }
        };
        
        return titles[item.type]?.[item.action] || `${item.type} ${item.action}`;
    }

    formatHistoryDetails(item) {
        if (item.details.error) {
            return `<span class="text-danger">Error: ${item.details.error}</span>`;
        }
        
        const details = [];
        if (item.details.query) details.push(`Query: ${item.details.query.substring(0, 50)}...`);
        if (item.details.rowsAffected) details.push(`${item.details.rowsAffected} rows affected`);
        if (item.details.path) details.push(`Path: ${item.details.path}`);
        
        return details.join(' • ') || 'No additional details';
    }

    formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        
        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins} minutes ago`;
        if (diffHours < 24) return `${diffHours} hours ago`;
        if (diffDays < 7) return `${diffDays} days ago`;
        
        return date.toLocaleDateString();
    }

    canRepeatAction(item) {
        return ['query'].includes(item.type) && ['execute'].includes(item.action);
    }

    viewHistoryItem(id) {
        const item = this.history.find(h => h.id === id);
        if (item) {
            enhancedUI.showToast(`Viewing details for: ${this.formatHistoryTitle(item)}`, 'info');
            // Could open a detailed view modal here
        }
    }

    repeatAction(id) {
        const item = this.history.find(h => h.id === id);
        if (item && item.type === 'query' && item.details.query) {
            // Execute the query again
            enhancedUI.showToast('Repeating query execution...', 'info');
            // Could trigger query execution here
        }
    }

    confirmClearHistory() {
        if (confirm('Are you sure you want to clear all history? This action cannot be undone.')) {
            this.clearHistory();
            this.refreshHistoryView();
            enhancedUI.showToast('History cleared successfully', 'success');
        }
    }

    showStatistics() {
        const stats = this.getStatistics();
        enhancedUI.showToast(`Total history items: ${stats.totalItems}`, 'info');
        // Could show a detailed statistics modal here
    }

    handleImport(event) {
        const file = event.target.files[0];
        if (file) {
            this.importHistory(file)
                .then((newItemsCount) => {
                    enhancedUI.showToast(`Imported ${newItemsCount} new history items`, 'success');
                    this.refreshHistoryView();
                })
                .catch((error) => {
                    enhancedUI.showToast('Failed to import history: ' + error.message, 'error');
                });
        }
    }

    notifyHistoryChange() {
        // Could emit events for other components to listen to
        document.dispatchEvent(new CustomEvent('historyChanged', { detail: this.history }));
    }
}

// Initialize history manager
const historyManager = new HistoryManager();
