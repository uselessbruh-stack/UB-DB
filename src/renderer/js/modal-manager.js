// Modal Management System
class ModalManager {
    constructor() {
        this.currentModal = null;
        this.initializeModals();
    }

    initializeModals() {
        // Create Table Modal
        this.createTableModal = document.getElementById('create-table-modal');
        this.setupCreateTableModal();

        // Edit Row Modal
        this.editRowModal = document.getElementById('edit-row-modal');
        this.setupEditRowModal();

        // Table Info Modal
        this.tableInfoModal = document.getElementById('table-info-modal');
        this.setupTableInfoModal();

        // Global modal event listeners
        this.setupGlobalModalEvents();
    }

    setupGlobalModalEvents() {
        // Close modal when clicking outside
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal(e.target);
            }
        });

        // Close modal with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.currentModal) {
                this.closeModal(this.currentModal);
            }
        });
    }

    setupCreateTableModal() {
        const modal = this.createTableModal;
        const form = document.getElementById('create-table-form');
        const tableNameInput = document.getElementById('table-name');
        const columnsContainer = document.getElementById('columns-container');
        const addColumnBtn = document.getElementById('add-column-btn');
        const cancelBtn = document.getElementById('cancel-create-table');

        // Close button
        modal.querySelector('.modal-close').addEventListener('click', () => {
            this.closeModal(modal);
        });

        // Cancel button
        cancelBtn.addEventListener('click', () => {
            this.closeModal(modal);
        });

        // Add column button
        addColumnBtn.addEventListener('click', () => {
            this.addColumnRow(columnsContainer);
        });

        // Form submission
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleCreateTable();
        });

        // Setup remove column functionality
        this.setupColumnRemoval(columnsContainer);
    }

    setupEditRowModal() {
        const modal = this.editRowModal;
        const form = document.getElementById('edit-row-form');
        const cancelBtn = document.getElementById('cancel-edit-row');

        // Close button
        modal.querySelector('.modal-close').addEventListener('click', () => {
            this.closeModal(modal);
        });

        // Cancel button
        cancelBtn.addEventListener('click', () => {
            this.closeModal(modal);
        });

        // Form submission
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleEditRow();
        });
    }

    setupTableInfoModal() {
        const modal = this.tableInfoModal;
        const closeBtn = document.getElementById('close-table-info');

        // Close button
        modal.querySelector('.modal-close').addEventListener('click', () => {
            this.closeModal(modal);
        });

        // Close button in footer
        closeBtn.addEventListener('click', () => {
            this.closeModal(modal);
        });
    }

    showModal(modal) {
        this.currentModal = modal;
        modal.classList.add('show');
        modal.style.display = 'flex';
        
        // Focus first input if available
        const firstInput = modal.querySelector('input, textarea, select');
        if (firstInput) {
            setTimeout(() => firstInput.focus(), 100);
        }
    }

    closeModal(modal) {
        modal.classList.remove('show');
        modal.style.display = 'none';
        this.currentModal = null;

        // Clear form data
        const form = modal.querySelector('form');
        if (form) {
            form.reset();
        }
    }

    showCreateTableModal() {
        // Reset form
        document.getElementById('table-name').value = '';
        
        // Reset columns to single default column
        const columnsContainer = document.getElementById('columns-container');
        columnsContainer.innerHTML = '';
        this.addColumnRow(columnsContainer);
        
        this.showModal(this.createTableModal);
    }

    addColumnRow(container) {
        const row = document.createElement('div');
        row.className = 'column-row';
        
        row.innerHTML = `
            <input type="text" class="column-name" placeholder="Column name" required>
            <select class="column-type">
                <option value="TEXT">TEXT</option>
                <option value="INTEGER">INTEGER</option>
                <option value="REAL">REAL</option>
                <option value="BLOB">BLOB</option>
                <option value="NUMERIC">NUMERIC</option>
            </select>
            <label><input type="checkbox" class="column-pk"> Primary Key</label>
            <label><input type="checkbox" class="column-nn"> Not Null</label>
            <button type="button" class="btn btn-danger btn-sm remove-column">Remove</button>
        `;
        
        container.appendChild(row);
        
        // Setup remove functionality for this row
        const removeBtn = row.querySelector('.remove-column');
        removeBtn.addEventListener('click', () => {
            if (container.children.length > 1) {
                row.remove();
            } else {
                alert('At least one column is required');
            }
        });

        // Setup primary key exclusive selection
        const pkCheckbox = row.querySelector('.column-pk');
        pkCheckbox.addEventListener('change', () => {
            if (pkCheckbox.checked) {
                // Uncheck other primary key checkboxes
                container.querySelectorAll('.column-pk').forEach(cb => {
                    if (cb !== pkCheckbox) {
                        cb.checked = false;
                    }
                });
            }
        });
    }

    setupColumnRemoval(container) {
        container.addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-column')) {
                const row = e.target.closest('.column-row');
                if (container.children.length > 1) {
                    row.remove();
                } else {
                    alert('At least one column is required');
                }
            }
        });
    }

    async handleCreateTable() {
        try {
            const tableName = document.getElementById('table-name').value.trim();
            const columnRows = document.querySelectorAll('.column-row');
            
            if (!tableName) {
                throw new Error('Table name is required');
            }

            const columns = [];
            for (const row of columnRows) {
                const name = row.querySelector('.column-name').value.trim();
                const type = row.querySelector('.column-type').value;
                const primaryKey = row.querySelector('.column-pk').checked;
                const notNull = row.querySelector('.column-nn').checked;

                if (!name) {
                    throw new Error('All column names are required');
                }

                columns.push({
                    name,
                    type,
                    primaryKey,
                    notNull
                });
            }

            // Build CREATE TABLE SQL
            const sql = window.databaseManager.buildCreateTableSQL(tableName, columns);
            
            // Create the table
            await window.tableManager.createTable(sql);
            
            // Close modal and show success
            this.closeModal(this.createTableModal);
            window.app.showSuccess(`Table "${tableName}" created successfully`);
            
        } catch (error) {
            console.error('Failed to create table:', error);
            alert('Error creating table: ' + error.message);
        }
    }

    async showEditRowModal(rowData, tableName) {
        if (!tableName) {
            alert('No table selected');
            return;
        }

        try {
            // Get table schema
            const schema = await window.databaseManager.getTableSchema(tableName);
            
            // Set modal title
            const modalTitle = document.getElementById('edit-modal-title');
            modalTitle.textContent = rowData ? 'Edit Row' : 'Add New Row';
            
            // Set save button text
            const saveBtn = document.getElementById('save-row-btn');
            saveBtn.textContent = rowData ? 'Update' : 'Insert';
            
            // Build form fields
            const fieldsContainer = document.getElementById('edit-fields-container');
            fieldsContainer.innerHTML = '';
            
            schema.forEach(column => {
                const fieldDiv = document.createElement('div');
                fieldDiv.className = 'edit-field';
                
                const label = document.createElement('label');
                label.textContent = column.name;
                
                let input;
                if (column.type === 'TEXT' && column.name.toLowerCase().includes('description')) {
                    input = document.createElement('textarea');
                } else {
                    input = document.createElement('input');
                    input.type = this.getInputType(column.type);
                }
                
                input.name = column.name;
                input.dataset.columnType = column.type;
                
                if (rowData && rowData[column.name] !== undefined) {
                    input.value = rowData[column.name] === null ? '' : rowData[column.name];
                }
                
                if (column.notNull && !column.primaryKey) {
                    input.required = true;
                }
                
                if (column.primaryKey && rowData) {
                    input.readOnly = true;
                    input.style.backgroundColor = 'var(--bg-tertiary)';
                }
                
                const fieldInfo = document.createElement('div');
                fieldInfo.className = 'field-info';
                
                const typeInfo = document.createElement('span');
                typeInfo.textContent = column.type;
                typeInfo.className = `data-type ${column.type.toLowerCase()}`;
                
                const constraintInfo = document.createElement('span');
                const constraints = [];
                if (column.primaryKey) constraints.push('PK');
                if (column.notNull) constraints.push('NOT NULL');
                constraintInfo.textContent = constraints.join(', ');
                
                fieldInfo.appendChild(typeInfo);
                fieldInfo.appendChild(constraintInfo);
                
                fieldDiv.appendChild(label);
                fieldDiv.appendChild(input);
                fieldDiv.appendChild(fieldInfo);
                
                fieldsContainer.appendChild(fieldDiv);
            });
            
            // Store current edit context
            this.editContext = {
                tableName,
                originalData: rowData,
                isUpdate: !!rowData
            };
            
            this.showModal(this.editRowModal);
            
        } catch (error) {
            console.error('Failed to prepare edit form:', error);
            alert('Error preparing edit form: ' + error.message);
        }
    }

    getInputType(columnType) {
        switch (columnType.toUpperCase()) {
            case 'INTEGER':
                return 'number';
            case 'REAL':
            case 'NUMERIC':
                return 'number';
            case 'TEXT':
                return 'text';
            case 'BLOB':
                return 'text';
            default:
                return 'text';
        }
    }

    async handleEditRow() {
        try {
            if (!this.editContext) {
                throw new Error('No edit context available');
            }

            const form = document.getElementById('edit-row-form');
            const formData = new FormData(form);
            const data = {};
            
            // Convert form data to object with proper types
            for (const [name, value] of formData.entries()) {
                const input = form.querySelector(`[name="${name}"]`);
                const columnType = input.dataset.columnType;
                
                if (value === '') {
                    data[name] = null;
                } else {
                    switch (columnType.toUpperCase()) {
                        case 'INTEGER':
                            data[name] = parseInt(value, 10);
                            break;
                        case 'REAL':
                        case 'NUMERIC':
                            data[name] = parseFloat(value);
                            break;
                        default:
                            data[name] = value;
                    }
                }
            }

            if (this.editContext.isUpdate) {
                // Update existing row
                await window.tableManager.updateRow(
                    this.editContext.tableName, 
                    data, 
                    this.editContext.originalData
                );
                window.app.showSuccess('Row updated successfully');
            } else {
                // Insert new row
                await window.tableManager.insertRow(this.editContext.tableName, data);
                window.app.showSuccess('Row added successfully');
            }

            this.closeModal(this.editRowModal);
            this.editContext = null;

        } catch (error) {
            console.error('Failed to save row:', error);
            alert('Error saving row: ' + error.message);
        }
    }

    async showTableInfoModal(tableName, tableInfo) {
        try {
            // Set modal title
            this.tableInfoModal.querySelector('h3').textContent = `Table Information: ${tableName}`;
            
            // Get table statistics
            const stats = await window.tableManager.getTableStatistics(tableName);
            
            // Build content
            const content = document.getElementById('table-info-content');
            content.innerHTML = `
                <div class="info-section">
                    <div class="info-section-header">General Information</div>
                    <div class="info-section-content">
                        <p><strong>Table Name:</strong> ${tableName}</p>
                        <p><strong>Total Rows:</strong> ${stats.rowCount.toLocaleString()}</p>
                        <p><strong>Total Columns:</strong> ${stats.columnCount}</p>
                    </div>
                </div>
                
                <div class="info-section">
                    <div class="info-section-header">Column Details</div>
                    <div class="info-section-content">
                        <table class="info-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Type</th>
                                    <th>Constraints</th>
                                    <th>Default</th>
                                    <th>Null Count</th>
                                    <th>Unique Values</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${stats.columns.map(col => `
                                    <tr>
                                        <td>${col.name}</td>
                                        <td><span class="data-type ${col.type.toLowerCase()}">${col.type}</span></td>
                                        <td>
                                            ${col.primaryKey ? '<span class="constraint primary-key">PK</span> ' : ''}
                                            ${col.notNull ? '<span class="constraint not-null">NOT NULL</span>' : ''}
                                        </td>
                                        <td>${col.defaultValue || '-'}</td>
                                        <td>${col.nullCount.toLocaleString()}</td>
                                        <td>${col.uniqueCount !== null ? col.uniqueCount.toLocaleString() : '-'}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
            
            this.showModal(this.tableInfoModal);
            
        } catch (error) {
            console.error('Failed to show table info:', error);
            alert('Error loading table information: ' + error.message);
        }
    }

    showConfirmationModal(title, message, onConfirm, type = 'warning') {
        // Create dynamic confirmation modal
        const modal = document.createElement('div');
        modal.className = 'modal confirmation-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>${title}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="confirmation-icon ${type}">
                        ${type === 'warning' ? '⚠️' : type === 'danger' ? '🗑️' : 'ℹ️'}
                    </div>
                    <div class="confirmation-message">${message}</div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary cancel-btn">Cancel</button>
                    <button type="button" class="btn btn-${type === 'danger' ? 'danger' : 'warning'} confirm-btn">
                        Confirm
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Event handlers
        const closeHandler = () => {
            document.body.removeChild(modal);
        };
        
        modal.querySelector('.modal-close').addEventListener('click', closeHandler);
        modal.querySelector('.cancel-btn').addEventListener('click', closeHandler);
        
        modal.querySelector('.confirm-btn').addEventListener('click', () => {
            onConfirm();
            closeHandler();
        });
        
        // Show modal
        this.showModal(modal);
    }

    showErrorModal(title, message) {
        const modal = document.createElement('div');
        modal.className = 'modal error-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>${title}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="error-message">${message}</div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary close-btn">Close</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        const closeHandler = () => {
            document.body.removeChild(modal);
        };
        
        modal.querySelector('.modal-close').addEventListener('click', closeHandler);
        modal.querySelector('.close-btn').addEventListener('click', closeHandler);
        
        this.showModal(modal);
    }
}

// Initialize modal manager
document.addEventListener('DOMContentLoaded', () => {
    window.modalManager = new ModalManager();
});
