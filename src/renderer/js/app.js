// Main Application Controller
class App {
    constructor() {
        // Prevent multiple instances
        if (App.instance) {
            console.log('App instance already exists, returning existing instance');
            return App.instance;
        }
        
        this.currentTable = null;
        this.currentPage = 1;
        this.rowsPerPage = 100;
        this.totalRows = 0;
        this.isConnected = false;
        
        this.initializeElements();
        this.bindEvents();
        this.initializeEventListeners();
        
        console.log('DB Visualizer initialized');
        console.log('DOM state:', document.readyState);
        console.log('Welcome screen element:', this.welcomeScreen);
        console.log('App element:', document.getElementById('app'));
        App.instance = this;
    }

    initializeElements() {
        // Status elements
        this.dbStatus = document.getElementById('db-status');
        
        // Screen elements
        this.welcomeScreen = document.getElementById('welcome-screen');
        this.tableView = document.getElementById('table-view');
        this.queryView = document.getElementById('query-view');
        
        // Sidebar elements
        this.noDatabase = document.getElementById('no-database');
        this.tablesList = document.getElementById('tables-list');
        this.createTableBtn = document.getElementById('create-table-btn');
        this.refreshBtn = document.getElementById('refresh-btn');
        
        // Table elements
        this.tableTitle = document.getElementById('table-title');
        this.rowCount = document.getElementById('row-count');
        this.columnCount = document.getElementById('column-count');
        this.dataTable = document.getElementById('data-table');
        this.tableHead = document.getElementById('table-head');
        this.tableBody = document.getElementById('table-body');
        
        // Pagination elements
        this.prevPageBtn = document.getElementById('prev-page');
        this.nextPageBtn = document.getElementById('next-page');
        this.pageInfo = document.getElementById('page-info');
        this.rowsPerPageSelect = document.getElementById('rows-per-page');
        
        // Search elements
        this.searchInput = document.getElementById('search-input');
        this.searchBtn = document.getElementById('search-btn');
        
        // Toolbar elements
        this.sqlQueryBtn = document.getElementById('sql-query-btn');
    }

    bindEvents() {
        // Open database buttons
        document.getElementById('open-db-btn')?.addEventListener('click', () => this.requestOpenDatabase());
        document.getElementById('welcome-open-btn')?.addEventListener('click', () => this.requestOpenDatabase());
        
        // Refresh button
        this.refreshBtn?.addEventListener('click', () => this.refreshDatabase());
        
        // Create table button
        this.createTableBtn?.addEventListener('click', () => {
            if (enhancedTableManager) {
                enhancedTableManager.showEnhancedCreateTableModal();
            } else {
                window.modalManager.showCreateTableModal();
            }
        });

        // Show relationships button
        document.getElementById('show-relationships-btn')?.addEventListener('click', () => {
            if (enhancedUI) {
                enhancedUI.showRelationshipDiagram();
            }
        });
        
        // Pagination
        this.prevPageBtn?.addEventListener('click', () => this.previousPage());
        this.nextPageBtn?.addEventListener('click', () => this.nextPage());
        this.rowsPerPageSelect?.addEventListener('change', (e) => {
            this.rowsPerPage = parseInt(e.target.value);
            this.currentPage = 1;
            this.loadTableData();
        });
        
        // Search
        this.searchBtn?.addEventListener('click', () => this.performSearch());
        this.searchInput?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.performSearch();
            }
        });
        
        // Table actions
        document.getElementById('add-row-btn')?.addEventListener('click', () => {
            window.modalManager.showEditRowModal(null, this.currentTable);
        });
        
        document.getElementById('table-info-btn')?.addEventListener('click', () => {
            this.showTableInfo();
        });
        
        document.getElementById('drop-table-btn')?.addEventListener('click', () => {
            this.confirmDropTable();
        });
        
        // SQL Query button
        this.sqlQueryBtn?.addEventListener('click', () => {
            this.showQueryEditor();
        });
    }

    initializeEventListeners() {
        // Database events
        window.electronAPI.onDatabaseOpened((event, data) => {
            this.onDatabaseOpened(data);
        });
        
        window.electronAPI.onDatabaseClosed(() => {
            this.onDatabaseClosed();
        });
        
        window.electronAPI.onShowCreateTableDialog(() => {
            window.modalManager.showCreateTableModal();
        });
        
        window.electronAPI.onRefreshDatabase(() => {
            this.refreshDatabase();
        });
    }

    async requestOpenDatabase() {
        // Prevent rapid successive calls
        if (this.openingDatabase) {
            console.log('Database opening already in progress, ignoring request');
            return;
        }
        
        this.openingDatabase = true;
        console.log('Requesting to open database...');
        
        try {
            await window.electronAPI.openDatabase();
        } catch (error) {
            console.error('Error requesting database open:', error);
        } finally {
            // Reset flag after a short delay
            setTimeout(() => {
                this.openingDatabase = false;
            }, 1000);
        }
    }

    async onDatabaseOpened(data) {
        console.log('Database opened:', data);
        this.isConnected = true;
        
        // Update status
        this.dbStatus.textContent = `Connected: ${data.name}`;
        this.dbStatus.classList.add('connected');
        
        // Show/hide appropriate elements
        this.welcomeScreen.style.display = 'none';
        this.noDatabase.style.display = 'none';
        this.tablesList.style.display = 'block';
        this.createTableBtn.style.display = 'block';
        this.sqlQueryBtn.style.display = 'inline-flex';
        
        // Show relationships button
        const relationshipsBtn = document.getElementById('show-relationships-btn');
        if (relationshipsBtn) {
            relationshipsBtn.style.display = 'block';
        }
        
        // Load tables
        await this.loadTables();
        
        // Show success toast
        if (window.enhancedUI) {
            window.enhancedUI.showToast('Success', `Database "${data.name}" opened successfully`, 'success', 3000);
        }
    }

    onDatabaseClosed() {
        console.log('Database closed');
        this.isConnected = false;
        this.currentTable = null;
        
        // Update status
        this.dbStatus.textContent = 'No database loaded';
        this.dbStatus.classList.remove('connected');
        
        // Show/hide appropriate elements
        this.welcomeScreen.style.display = 'flex';
        this.tableView.style.display = 'none';
        this.queryView.style.display = 'none';
        this.noDatabase.style.display = 'block';
        this.tablesList.style.display = 'none';
        this.createTableBtn.style.display = 'none';
        this.sqlQueryBtn.style.display = 'none';
        
        // Hide relationships button
        const relationshipsBtn = document.getElementById('show-relationships-btn');
        if (relationshipsBtn) {
            relationshipsBtn.style.display = 'none';
        }
        
        // Clear tables list
        this.tablesList.innerHTML = '';
    }

    async loadTables() {
        try {
            const tables = await window.electronAPI.getTables();
            this.renderTablesList(tables);
        } catch (error) {
            console.error('Failed to load tables:', error);
            this.showError('Failed to load tables: ' + error.message);
        }
    }

    renderTablesList(tables) {
        this.tablesList.innerHTML = '';
        
        if (tables.length === 0) {
            const emptyItem = document.createElement('li');
            emptyItem.className = 'empty-state';
            emptyItem.innerHTML = '<p>No tables found</p>';
            this.tablesList.appendChild(emptyItem);
            return;
        }
        
        tables.forEach(table => {
            const listItem = document.createElement('li');
            listItem.className = 'table-item';
            
            const link = document.createElement('a');
            link.href = '#';
            link.className = 'table-link';
            link.textContent = table.name;
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.selectTable(table.name);
            });
            
            listItem.appendChild(link);
            this.tablesList.appendChild(listItem);
        });
    }

    async selectTable(tableName) {
        try {
            // Update UI
            this.currentTable = tableName;
            this.currentPage = 1;
            
            // Update active table in sidebar
            document.querySelectorAll('.table-link').forEach(link => {
                link.classList.remove('active');
            });
            event.target.classList.add('active');
            
            // Show table view
            this.welcomeScreen.style.display = 'none';
            this.queryView.style.display = 'none';
            this.tableView.style.display = 'flex';
            
            // Update table title
            this.tableTitle.textContent = tableName;
            
            // Load table data
            await this.loadTableData();
        } catch (error) {
            console.error('Failed to select table:', error);
            this.showError('Failed to load table: ' + error.message);
        }
    }

    async loadTableData() {
        if (!this.currentTable) return;
        
        try {
            const offset = (this.currentPage - 1) * this.rowsPerPage;
            const result = await window.electronAPI.getTableData(
                this.currentTable, 
                this.rowsPerPage, 
                offset
            );
            
            this.totalRows = result.totalCount;
            this.renderTable(result.data);
            this.updatePagination();
            this.updateStats(result.data);
        } catch (error) {
            console.error('Failed to load table data:', error);
            this.showError('Failed to load table data: ' + error.message);
        }
    }

    renderTable(data) {
        // Clear existing content
        this.tableHead.innerHTML = '';
        this.tableBody.innerHTML = '';
        
        if (data.length === 0) {
            const row = document.createElement('tr');
            const cell = document.createElement('td');
            cell.textContent = 'No data available';
            cell.style.textAlign = 'center';
            cell.style.padding = '2rem';
            cell.style.color = 'var(--text-secondary)';
            row.appendChild(cell);
            this.tableBody.appendChild(row);
            return;
        }
        
        // Create header
        const headerRow = document.createElement('tr');
        const columns = Object.keys(data[0]);
        
        columns.forEach(column => {
            const th = document.createElement('th');
            th.textContent = column;
            headerRow.appendChild(th);
        });
        
        // Add actions column
        const actionsHeader = document.createElement('th');
        actionsHeader.textContent = 'Actions';
        actionsHeader.style.width = '120px';
        headerRow.appendChild(actionsHeader);
        
        this.tableHead.appendChild(headerRow);
        
        // Create data rows
        data.forEach((row, index) => {
            const tr = document.createElement('tr');
            
            columns.forEach(column => {
                const td = document.createElement('td');
                const value = row[column];
                
                if (value === null) {
                    td.textContent = 'NULL';
                    td.style.fontStyle = 'italic';
                    td.style.color = 'var(--text-muted)';
                } else if (typeof value === 'string' && value.length > 50) {
                    td.textContent = value.substring(0, 50) + '...';
                    td.title = value;
                } else {
                    td.textContent = value;
                }
                
                tr.appendChild(td);
            });
            
            // Add actions
            const actionsCell = document.createElement('td');
            actionsCell.className = 'actions-cell';
            
            const actionsContainer = document.createElement('div');
            actionsContainer.className = 'row-actions';
            
            const editBtn = document.createElement('button');
            editBtn.className = 'btn btn-info btn-sm';
            editBtn.textContent = 'Edit';
            editBtn.addEventListener('click', () => {
                window.modalManager.showEditRowModal(row, this.currentTable);
            });
            
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn btn-danger btn-sm';
            deleteBtn.textContent = 'Delete';
            deleteBtn.addEventListener('click', () => {
                this.confirmDeleteRow(row);
            });
            
            actionsContainer.appendChild(editBtn);
            actionsContainer.appendChild(deleteBtn);
            actionsCell.appendChild(actionsContainer);
            tr.appendChild(actionsCell);
            
            this.tableBody.appendChild(tr);
        });
    }

    updatePagination() {
        const totalPages = Math.ceil(this.totalRows / this.rowsPerPage);
        
        this.pageInfo.textContent = `Page ${this.currentPage} of ${totalPages}`;
        
        this.prevPageBtn.disabled = this.currentPage <= 1;
        this.nextPageBtn.disabled = this.currentPage >= totalPages;
    }

    updateStats(data) {
        this.rowCount.textContent = `${this.totalRows} rows`;
        
        if (data.length > 0) {
            const columnCount = Object.keys(data[0]).length;
            this.columnCount.textContent = `${columnCount} columns`;
        } else {
            this.columnCount.textContent = '0 columns';
        }
    }

    previousPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.loadTableData();
        }
    }

    nextPage() {
        const totalPages = Math.ceil(this.totalRows / this.rowsPerPage);
        if (this.currentPage < totalPages) {
            this.currentPage++;
            this.loadTableData();
        }
    }

    async refreshDatabase() {
        if (!this.isConnected) return;
        
        try {
            await this.loadTables();
            if (this.currentTable) {
                await this.loadTableData();
            }
            this.showSuccess('Database refreshed successfully');
        } catch (error) {
            console.error('Failed to refresh database:', error);
            this.showError('Failed to refresh database: ' + error.message);
        }
    }

    performSearch() {
        const searchTerm = this.searchInput.value.trim();
        // TODO: Implement search functionality
        console.log('Searching for:', searchTerm);
    }

    async showTableInfo() {
        if (!this.currentTable) return;
        
        try {
            const info = await window.electronAPI.getTableInfo(this.currentTable);
            window.modalManager.showTableInfoModal(this.currentTable, info);
        } catch (error) {
            console.error('Failed to get table info:', error);
            this.showError('Failed to get table info: ' + error.message);
        }
    }

    confirmDropTable() {
        if (!this.currentTable) return;
        
        const confirmed = confirm(`Are you sure you want to drop the table "${this.currentTable}"? This action cannot be undone.`);
        if (confirmed) {
            this.dropTable();
        }
    }

    async dropTable() {
        if (!this.currentTable) return;
        
        try {
            await window.electronAPI.dropTable(this.currentTable);
            this.showSuccess(`Table "${this.currentTable}" dropped successfully`);
            
            // Refresh tables list and show welcome screen
            await this.loadTables();
            this.currentTable = null;
            this.tableView.style.display = 'none';
            this.welcomeScreen.style.display = 'flex';
        } catch (error) {
            console.error('Failed to drop table:', error);
            this.showError('Failed to drop table: ' + error.message);
        }
    }

    confirmDeleteRow(row) {
        const confirmed = confirm('Are you sure you want to delete this row? This action cannot be undone.');
        if (confirmed) {
            this.deleteRow(row);
        }
    }

    async deleteRow(row) {
        if (!this.currentTable) return;
        
        try {
            await window.electronAPI.deleteRow(this.currentTable, row);
            this.showSuccess('Row deleted successfully');
            await this.loadTableData();
        } catch (error) {
            console.error('Failed to delete row:', error);
            this.showError('Failed to delete row: ' + error.message);
        }
    }

    showQueryEditor() {
        this.welcomeScreen.style.display = 'none';
        this.tableView.style.display = 'none';
        this.queryView.style.display = 'flex';
    }

    showError(message) {
        console.error('Error:', message);
        if (window.enhancedUI) {
            window.enhancedUI.showToast('Error', message, 'error');
        } else {
            alert('Error: ' + message);
        }
    }

    showSuccess(message) {
        console.log('Success:', message);
        if (window.enhancedUI) {
            window.enhancedUI.showToast('Success', message, 'success', 3000);
        }
    }

    showWarning(message) {
        console.warn('Warning:', message);
        if (window.enhancedUI) {
            window.enhancedUI.showToast('Warning', message, 'warning', 4000);
        }
    }

    showInfo(message) {
        console.info('Info:', message);
        if (window.enhancedUI) {
            window.enhancedUI.showToast('Info', message, 'info', 3000);
        }
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
