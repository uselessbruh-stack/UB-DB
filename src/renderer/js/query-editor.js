// SQL Query Editor
class QueryEditor {
    constructor() {
        this.queryHistory = [];
        this.currentHistoryIndex = -1;
        this.initializeElements();
        this.bindEvents();
        this.loadQueryHistory();
    }

    initializeElements() {
        this.queryView = document.getElementById('query-view');
        this.queryInput = document.getElementById('query-input');
        this.executeBtn = document.getElementById('execute-query-btn');
        this.clearBtn = document.getElementById('clear-query-btn');
        this.closeBtn = document.getElementById('close-query-btn');
        this.resultsContainer = document.getElementById('query-results');
        this.queryTable = document.getElementById('query-table');
        this.queryHead = document.getElementById('query-head');
        this.queryBody = document.getElementById('query-body');
    }

    bindEvents() {
        // Execute query
        this.executeBtn.addEventListener('click', () => this.executeQuery());
        
        // Clear query
        this.clearBtn.addEventListener('click', () => this.clearQuery());
        
        // Close query editor
        this.closeBtn.addEventListener('click', () => this.closeQueryEditor());
        
        // Keyboard shortcuts
        this.queryInput.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key) {
                    case 'Enter':
                        e.preventDefault();
                        this.executeQuery();
                        break;
                    case 'k':
                        e.preventDefault();
                        this.clearQuery();
                        break;
                    case 'ArrowUp':
                        e.preventDefault();
                        this.showPreviousQuery();
                        break;
                    case 'ArrowDown':
                        e.preventDefault();
                        this.showNextQuery();
                        break;
                }
            }
        });

        // Tab support for textarea
        this.queryInput.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                e.preventDefault();
                const start = this.queryInput.selectionStart;
                const end = this.queryInput.selectionEnd;
                
                this.queryInput.value = this.queryInput.value.substring(0, start) + 
                                       '\t' + 
                                       this.queryInput.value.substring(end);
                this.queryInput.selectionStart = this.queryInput.selectionEnd = start + 1;
            }
        });

        // Auto-resize textarea
        this.queryInput.addEventListener('input', () => {
            this.autoResizeTextarea();
        });
    }

    autoResizeTextarea() {
        this.queryInput.style.height = 'auto';
        this.queryInput.style.height = Math.min(this.queryInput.scrollHeight, 400) + 'px';
    }

    async executeQuery() {
        const query = this.queryInput.value.trim();
        
        if (!query) {
            alert('Please enter a SQL query');
            return;
        }

        if (!window.app.isConnected) {
            alert('No database connected');
            return;
        }

        try {
            // Show loading state
            this.executeBtn.disabled = true;
            this.executeBtn.innerHTML = '<span class="spinner"></span> Executing...';
            
            // Execute query
            const results = await window.electronAPI.executeQuery(query);
            
            // Add to history
            this.addToHistory(query);
            
            // Display results
            this.displayResults(results);
            
            // Show success message
            this.showQueryMessage(`Query executed successfully. ${results.length} rows returned.`, 'success');
            
        } catch (error) {
            console.error('Query execution failed:', error);
            this.showQueryMessage(`Query failed: ${error.message}`, 'error');
            this.resultsContainer.style.display = 'none';
        } finally {
            // Reset button state
            this.executeBtn.disabled = false;
            this.executeBtn.textContent = 'Execute Query';
        }
    }

    displayResults(results) {
        // Clear previous results
        this.queryHead.innerHTML = '';
        this.queryBody.innerHTML = '';
        
        if (!results || results.length === 0) {
            this.showEmptyResults();
            this.resultsContainer.style.display = 'block';
            return;
        }

        // Create header
        const headerRow = document.createElement('tr');
        const columns = Object.keys(results[0]);
        
        columns.forEach(column => {
            const th = document.createElement('th');
            th.textContent = column;
            headerRow.appendChild(th);
        });
        
        this.queryHead.appendChild(headerRow);

        // Create data rows
        results.forEach((row, index) => {
            const tr = document.createElement('tr');
            
            columns.forEach(column => {
                const td = document.createElement('td');
                const value = row[column];
                
                if (value === null) {
                    td.textContent = 'NULL';
                    td.style.fontStyle = 'italic';
                    td.style.color = 'var(--text-muted)';
                } else if (typeof value === 'string' && value.length > 100) {
                    td.textContent = value.substring(0, 100) + '...';
                    td.title = value;
                } else {
                    td.textContent = value;
                }
                
                tr.appendChild(td);
            });
            
            this.queryBody.appendChild(tr);
        });

        this.resultsContainer.style.display = 'block';
    }

    showEmptyResults() {
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.textContent = 'Query executed successfully, but no results were returned.';
        cell.style.textAlign = 'center';
        cell.style.padding = '2rem';
        cell.style.color = 'var(--text-secondary)';
        cell.style.fontStyle = 'italic';
        row.appendChild(cell);
        this.queryBody.appendChild(row);
    }

    showQueryMessage(message, type = 'info') {
        // Remove existing message
        const existingMessage = this.queryView.querySelector('.query-message');
        if (existingMessage) {
            existingMessage.remove();
        }

        // Create message element
        const messageDiv = document.createElement('div');
        messageDiv.className = `query-message alert alert-${type}`;
        messageDiv.textContent = message;
        
        // Insert after query editor
        const queryEditor = this.queryView.querySelector('.query-editor');
        queryEditor.insertAdjacentElement('afterend', messageDiv);
        
        // Auto-remove after 5 seconds for success messages
        if (type === 'success') {
            setTimeout(() => {
                if (messageDiv.parentNode) {
                    messageDiv.remove();
                }
            }, 5000);
        }
    }

    clearQuery() {
        this.queryInput.value = '';
        this.resultsContainer.style.display = 'none';
        
        // Remove any existing messages
        const existingMessage = this.queryView.querySelector('.query-message');
        if (existingMessage) {
            existingMessage.remove();
        }
        
        this.queryInput.focus();
    }

    closeQueryEditor() {
        this.queryView.style.display = 'none';
        
        // Show appropriate view
        if (window.app.currentTable) {
            window.app.tableView.style.display = 'flex';
        } else {
            window.app.welcomeScreen.style.display = 'flex';
        }
    }

    addToHistory(query) {
        // Remove if already exists
        const existingIndex = this.queryHistory.indexOf(query);
        if (existingIndex !== -1) {
            this.queryHistory.splice(existingIndex, 1);
        }
        
        // Add to beginning
        this.queryHistory.unshift(query);
        
        // Limit history size
        if (this.queryHistory.length > 50) {
            this.queryHistory = this.queryHistory.slice(0, 50);
        }
        
        // Reset history index
        this.currentHistoryIndex = -1;
        
        // Save to localStorage
        this.saveQueryHistory();
    }

    showPreviousQuery() {
        if (this.queryHistory.length === 0) return;
        
        this.currentHistoryIndex = Math.min(
            this.currentHistoryIndex + 1,
            this.queryHistory.length - 1
        );
        
        this.queryInput.value = this.queryHistory[this.currentHistoryIndex];
        this.autoResizeTextarea();
    }

    showNextQuery() {
        if (this.currentHistoryIndex <= 0) {
            this.currentHistoryIndex = -1;
            this.queryInput.value = '';
        } else {
            this.currentHistoryIndex--;
            this.queryInput.value = this.queryHistory[this.currentHistoryIndex];
        }
        this.autoResizeTextarea();
    }

    loadQueryHistory() {
        try {
            const saved = localStorage.getItem('db-visualizer-query-history');
            if (saved) {
                this.queryHistory = JSON.parse(saved);
            }
        } catch (error) {
            console.error('Failed to load query history:', error);
            this.queryHistory = [];
        }
    }

    saveQueryHistory() {
        try {
            localStorage.setItem('db-visualizer-query-history', JSON.stringify(this.queryHistory));
        } catch (error) {
            console.error('Failed to save query history:', error);
        }
    }

    getCommonQueries(tableName) {
        if (!tableName) return [];
        
        return [
            {
                name: 'Select All',
                query: `SELECT * FROM "${tableName}";`
            },
            {
                name: 'Count Rows',
                query: `SELECT COUNT(*) as total_rows FROM "${tableName}";`
            },
            {
                name: 'Table Schema',
                query: `PRAGMA table_info("${tableName}");`
            },
            {
                name: 'First 10 Rows',
                query: `SELECT * FROM "${tableName}" LIMIT 10;`
            },
            {
                name: 'Distinct Values',
                query: `SELECT DISTINCT column_name FROM "${tableName}";`
            }
        ];
    }

    insertQueryTemplate(template) {
        const cursorPos = this.queryInput.selectionStart;
        const textBefore = this.queryInput.value.substring(0, cursorPos);
        const textAfter = this.queryInput.value.substring(this.queryInput.selectionEnd);
        
        this.queryInput.value = textBefore + template + textAfter;
        this.queryInput.selectionStart = this.queryInput.selectionEnd = cursorPos + template.length;
        this.queryInput.focus();
        this.autoResizeTextarea();
    }

    formatQuery(query) {
        // Basic SQL formatting
        return query
            .replace(/\s+/g, ' ')
            .replace(/\s*,\s*/g, ',\n    ')
            .replace(/\s+FROM\s+/gi, '\nFROM ')
            .replace(/\s+WHERE\s+/gi, '\nWHERE ')
            .replace(/\s+ORDER\s+BY\s+/gi, '\nORDER BY ')
            .replace(/\s+GROUP\s+BY\s+/gi, '\nGROUP BY ')
            .replace(/\s+HAVING\s+/gi, '\nHAVING ')
            .replace(/\s+LIMIT\s+/gi, '\nLIMIT ')
            .replace(/\s+OFFSET\s+/gi, '\nOFFSET ')
            .trim();
    }

    showQueryBuilder() {
        // TODO: Implement visual query builder
        console.log('Query builder not yet implemented');
    }

    exportResults(format = 'csv') {
        const results = this.getCurrentResults();
        if (!results || results.length === 0) {
            alert('No results to export');
            return;
        }

        try {
            let data;
            let filename;
            let mimeType;

            if (format === 'csv') {
                data = window.databaseManager.exportToCSV(results);
                filename = 'query_results.csv';
                mimeType = 'text/csv';
            } else if (format === 'json') {
                data = window.databaseManager.exportToJSON(results);
                filename = 'query_results.json';
                mimeType = 'application/json';
            } else {
                throw new Error('Unsupported format');
            }

            // Create download
            const blob = new Blob([data], { type: mimeType });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

        } catch (error) {
            console.error('Export failed:', error);
            alert('Export failed: ' + error.message);
        }
    }

    getCurrentResults() {
        const rows = this.queryBody.querySelectorAll('tr');
        if (rows.length === 0) return [];

        const headers = Array.from(this.queryHead.querySelectorAll('th')).map(th => th.textContent);
        const results = [];

        rows.forEach(row => {
            const cells = row.querySelectorAll('td');
            const rowData = {};
            
            cells.forEach((cell, index) => {
                const value = cell.textContent;
                rowData[headers[index]] = value === 'NULL' ? null : value;
            });
            
            results.push(rowData);
        });

        return results;
    }
}

// Initialize query editor when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.queryEditor = new QueryEditor();
});
