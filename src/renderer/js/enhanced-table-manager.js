// Enhanced Table Manager with Advanced Features
class EnhancedTableManager {
    constructor(app) {
        this.app = app;
        this.currentColumns = [];
        this.init();
    }

    init() {
        this.setupCreateTableModal();
        this.setupTableValidation();
    }

    setupCreateTableModal() {
        // Enhanced create table button
        const createTableBtn = document.getElementById('create-table-btn');
        createTableBtn?.addEventListener('click', () => {
            this.showEnhancedCreateTableModal();
        });

        // Add column button
        document.getElementById('add-column-btn')?.addEventListener('click', () => {
            this.addColumnRow();
        });

        // Form submission
        const form = document.getElementById('create-table-form');
        form?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleCreateTable();
        });

        // Cancel button
        document.getElementById('cancel-create-table')?.addEventListener('click', () => {
            this.hideCreateTableModal();
        });

        // Close modal button
        document.querySelector('#create-table-modal .modal-close')?.addEventListener('click', () => {
            this.hideCreateTableModal();
        });
    }

    setupTableValidation() {
        // Real-time validation for table name
        const tableNameInput = document.getElementById('table-name');
        tableNameInput?.addEventListener('input', (e) => {
            this.validateTableNameInput(e.target);
            this.updateSQLPreview();
        });

        // Listen for column changes
        document.addEventListener('input', (e) => {
            if (e.target.matches('.column-name, .column-type')) {
                this.updateSQLPreview();
            }
        });

        document.addEventListener('change', (e) => {
            if (e.target.matches('.column-pk, .column-nn')) {
                this.updateSQLPreview();
            }
        });
    }

    showEnhancedCreateTableModal() {
        const modal = document.getElementById('create-table-modal');
        if (modal) {
            // Reset form
            this.resetCreateTableForm();
            
            // Add initial column
            this.addColumnRow();
            
            // Show modal
            modal.style.display = 'flex';
            modal.classList.add('show');
            
            // Focus on table name
            const tableNameInput = document.getElementById('table-name');
            setTimeout(() => tableNameInput?.focus(), 100);
        }
    }

    hideCreateTableModal() {
        const modal = document.getElementById('create-table-modal');
        if (modal) {
            modal.classList.remove('show');
            setTimeout(() => {
                modal.style.display = 'none';
            }, 300);
        }
    }

    resetCreateTableForm() {
        const form = document.getElementById('create-table-form');
        if (form) {
            form.reset();
        }
        
        // Clear columns
        const container = document.getElementById('columns-container');
        if (container) {
            container.innerHTML = '';
        }
        
        this.currentColumns = [];
        this.updateSQLPreview();
        
        // Clear validation messages
        document.querySelectorAll('.validation-message').forEach(msg => msg.remove());
        document.querySelectorAll('.valid, .invalid').forEach(input => {
            input.classList.remove('valid', 'invalid');
        });
    }

    addColumnRow(columnData = null) {
        const container = document.getElementById('columns-container');
        if (!container) return;

        const columnIndex = this.currentColumns.length;
        const columnRow = document.createElement('div');
        columnRow.className = 'column-row';
        columnRow.setAttribute('data-column-index', columnIndex);

        columnRow.innerHTML = `
            <input type="text" class="column-input column-name" 
                   placeholder="Column name" required
                   value="${columnData?.name || ''}"
                   data-column-index="${columnIndex}">
            <select class="column-select column-type" data-column-index="${columnIndex}">
                <option value="TEXT" ${columnData?.type === 'TEXT' ? 'selected' : ''}>TEXT</option>
                <option value="INTEGER" ${columnData?.type === 'INTEGER' ? 'selected' : ''}>INTEGER</option>
                <option value="REAL" ${columnData?.type === 'REAL' ? 'selected' : ''}>REAL</option>
                <option value="BLOB" ${columnData?.type === 'BLOB' ? 'selected' : ''}>BLOB</option>
                <option value="NUMERIC" ${columnData?.type === 'NUMERIC' ? 'selected' : ''}>NUMERIC</option>
            </select>
            <label class="column-checkbox">
                <input type="checkbox" class="column-pk" data-column-index="${columnIndex}"
                       ${columnData?.primaryKey ? 'checked' : ''}>
                Primary Key
            </label>
            <label class="column-checkbox">
                <input type="checkbox" class="column-nn" data-column-index="${columnIndex}"
                       ${columnData?.notNull ? 'checked' : ''}>
                Not Null
            </label>
            <label class="column-checkbox">
                <input type="checkbox" class="column-unique" data-column-index="${columnIndex}"
                       ${columnData?.unique ? 'checked' : ''}>
                Unique
            </label>
            <button type="button" class="remove-column-btn" onclick="enhancedTableManager.removeColumnRow(${columnIndex})">
                Remove
            </button>
        `;

        container.appendChild(columnRow);

        // Add column data
        this.currentColumns.push({
            name: columnData?.name || '',
            type: columnData?.type || 'TEXT',
            primaryKey: columnData?.primaryKey || false,
            notNull: columnData?.notNull || false,
            unique: columnData?.unique || false
        });

        // Add event listeners for validation
        const nameInput = columnRow.querySelector('.column-name');
        nameInput.addEventListener('input', (e) => {
            this.validateColumnNameInput(e.target, columnIndex);
        });

        this.updateSQLPreview();
    }

    removeColumnRow(columnIndex) {
        const columnRow = document.querySelector(`[data-column-index="${columnIndex}"]`);
        if (columnRow) {
            columnRow.remove();
            this.currentColumns.splice(columnIndex, 1);
            
            // Update indices
            this.reindexColumns();
            this.updateSQLPreview();
            
            if (this.currentColumns.length === 0) {
                enhancedUI.showToast('Warning', 'Table must have at least one column', 'warning');
            }
        }
    }

    reindexColumns() {
        const columnRows = document.querySelectorAll('.column-row');
        columnRows.forEach((row, index) => {
            row.setAttribute('data-column-index', index);
            
            const inputs = row.querySelectorAll('[data-column-index]');
            inputs.forEach(input => {
                input.setAttribute('data-column-index', index);
            });
            
            const removeBtn = row.querySelector('.remove-column-btn');
            if (removeBtn) {
                removeBtn.setAttribute('onclick', `enhancedTableManager.removeColumnRow(${index})`);
            }
        });
    }

    validateTableNameInput(input) {
        const validation = enhancedUI.validateTableName(input.value);
        enhancedUI.showValidationMessage(input, validation);
        return validation.valid;
    }

    validateColumnNameInput(input, columnIndex) {
        const validation = enhancedUI.validateColumnName(input.value);
        enhancedUI.showValidationMessage(input, validation);
        
        // Update column data
        if (this.currentColumns[columnIndex]) {
            this.currentColumns[columnIndex].name = input.value;
        }
        
        return validation.valid;
    }

    updateSQLPreview() {
        const preview = document.getElementById('sql-preview-content');
        if (!preview) return;

        const tableName = document.getElementById('table-name')?.value || 'table_name';
        
        if (this.currentColumns.length === 0) {
            preview.textContent = '-- Add columns to see SQL preview';
            return;
        }

        let sql = `CREATE TABLE "${tableName}" (\n`;
        
        const columnDefinitions = this.currentColumns.map((col, index) => {
            const nameInput = document.querySelector(`[data-column-index="${index}"].column-name`);
            const typeSelect = document.querySelector(`[data-column-index="${index}"].column-type`);
            const pkCheckbox = document.querySelector(`[data-column-index="${index}"].column-pk`);
            const nnCheckbox = document.querySelector(`[data-column-index="${index}"].column-nn`);
            const uniqueCheckbox = document.querySelector(`[data-column-index="${index}"].column-unique`);
            
            if (!nameInput || !typeSelect) return null;
            
            const name = nameInput.value || `column_${index + 1}`;
            const type = typeSelect.value;
            const isPK = pkCheckbox?.checked || false;
            const isNN = nnCheckbox?.checked || false;
            const isUnique = uniqueCheckbox?.checked || false;
            
            let definition = `    "${name}" ${type}`;
            
            if (isPK) definition += ' PRIMARY KEY';
            if (isNN && !isPK) definition += ' NOT NULL';
            if (isUnique && !isPK) definition += ' UNIQUE';
            
            return definition;
        }).filter(def => def !== null);
        
        sql += columnDefinitions.join(',\n');
        sql += '\n);';
        
        preview.textContent = sql;
    }

    async handleCreateTable() {
        try {
            // Validate form
            if (!this.validateCreateTableForm()) {
                return;
            }

            const tableName = document.getElementById('table-name').value;
            const sql = document.getElementById('sql-preview-content').textContent;
            
            if (sql.includes('-- Add columns')) {
                enhancedUI.showToast('Error', 'Please add at least one column', 'error');
                return;
            }

            // Show loading state
            const createBtn = document.getElementById('confirm-create-table');
            const originalText = createBtn.textContent;
            createBtn.textContent = 'Creating...';
            createBtn.disabled = true;

            // Create table
            const result = await window.electronAPI.createTable(sql);
            
            if (result) {
                enhancedUI.showToast('Success', `Table "${tableName}" created successfully`, 'success');
                this.hideCreateTableModal();
                
                // Refresh the app
                if (this.app && this.app.refreshDatabase) {
                    await this.app.refreshDatabase();
                }
            } else {
                enhancedUI.showToast('Error', 'Failed to create table', 'error');
            }
        } catch (error) {
            console.error('Error creating table:', error);
            enhancedUI.showToast('Error', `Failed to create table: ${error.message}`, 'error');
        } finally {
            // Reset button state
            const createBtn = document.getElementById('confirm-create-table');
            createBtn.textContent = 'Create Table';
            createBtn.disabled = false;
        }
    }

    validateCreateTableForm() {
        let isValid = true;
        
        // Validate table name
        const tableNameInput = document.getElementById('table-name');
        if (!this.validateTableNameInput(tableNameInput)) {
            isValid = false;
        }
        
        // Validate columns
        if (this.currentColumns.length === 0) {
            enhancedUI.showToast('Error', 'Table must have at least one column', 'error');
            isValid = false;
        }
        
        // Validate each column
        const columnNames = new Set();
        let hasPrimaryKey = false;
        
        for (let i = 0; i < this.currentColumns.length; i++) {
            const nameInput = document.querySelector(`[data-column-index="${i}"].column-name`);
            const pkCheckbox = document.querySelector(`[data-column-index="${i}"].column-pk`);
            
            if (!nameInput || !nameInput.value.trim()) {
                enhancedUI.showToast('Error', `Column ${i + 1} name is required`, 'error');
                isValid = false;
                continue;
            }
            
            if (!this.validateColumnNameInput(nameInput, i)) {
                isValid = false;
            }
            
            // Check for duplicate column names
            if (columnNames.has(nameInput.value.toLowerCase())) {
                enhancedUI.showToast('Error', `Duplicate column name: ${nameInput.value}`, 'error');
                isValid = false;
            }
            columnNames.add(nameInput.value.toLowerCase());
            
            // Check for primary key
            if (pkCheckbox?.checked) {
                if (hasPrimaryKey) {
                    enhancedUI.showToast('Error', 'Table can only have one primary key', 'error');
                    isValid = false;
                } else {
                    hasPrimaryKey = true;
                }
            }
        }
        
        return isValid;
    }

    // Method to show relationship diagram
    async showTableRelationships() {
        if (enhancedUI) {
            await enhancedUI.showRelationshipDiagram();
        }
    }
}

// Initialize Enhanced Table Manager
let enhancedTableManager;
document.addEventListener('DOMContentLoaded', () => {
    // Wait for app to be initialized
    setTimeout(() => {
        if (window.app) {
            enhancedTableManager = new EnhancedTableManager(window.app);
        }
    }, 100);
});
