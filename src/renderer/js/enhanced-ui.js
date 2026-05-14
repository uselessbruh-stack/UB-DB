// Enhanced UI Manager - Toast Notifications, Window Controls, and Advanced Features
class EnhancedUI {
    constructor() {
        this.toastContainer = null;
        this.toastCount = 0;
        this.init();
    }

    init() {
        this.setupWindowControls();
        this.setupToastContainer();
        this.setupModals();
        this.setupRelationshipDiagram();
    }

    setupWindowControls() {
        // Window control buttons
        document.getElementById('minimize-btn')?.addEventListener('click', () => {
            window.electronAPI.minimizeWindow();
        });

        document.getElementById('maximize-btn')?.addEventListener('click', async () => {
            await window.electronAPI.maximizeWindow();
            this.updateMaximizeButton();
        });

        document.getElementById('close-btn')?.addEventListener('click', () => {
            window.electronAPI.closeWindow();
        });

        // Help and About buttons
        document.getElementById('help-btn')?.addEventListener('click', () => {
            this.showHelpModal();
        });

        document.getElementById('about-btn')?.addEventListener('click', () => {
            this.showAboutModal();
        });

        document.getElementById('settings-btn')?.addEventListener('click', () => {
            this.showSettings();
        });

        document.getElementById('history-btn')?.addEventListener('click', () => {
            this.showHistory();
        });

        // Theme toggle button
        document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
            this.toggleTheme();
        });

        // Listen for window state changes
        window.electronAPI.onWindowMaximized(() => {
            this.updateMaximizeButton(true);
        });

        window.electronAPI.onWindowUnmaximized(() => {
            this.updateMaximizeButton(false);
        });
    }

    updateMaximizeButton(isMaximized) {
        const maximizeIcon = document.getElementById('maximize-icon');
        const maximizeBtn = document.getElementById('maximize-btn');
        
        if (isMaximized) {
            maximizeIcon.textContent = '🗗';
            maximizeBtn.title = 'Restore';
            maximizeBtn.classList.add('maximized');
        } else {
            maximizeIcon.textContent = '🔳';
            maximizeBtn.title = 'Maximize';
            maximizeBtn.classList.remove('maximized');
        }
    }

    setupToastContainer() {
        this.toastContainer = document.getElementById('toast-container');
        if (!this.toastContainer) {
            this.toastContainer = document.createElement('div');
            this.toastContainer.id = 'toast-container';
            this.toastContainer.className = 'toast-container';
            document.body.appendChild(this.toastContainer);
        }
    }

    showToast(title, message, type = 'info', duration = 5000) {
        const toast = document.createElement('div');
        const toastId = ++this.toastCount;
        
        toast.className = `toast ${type}`;
        toast.setAttribute('data-toast-id', toastId);
        
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };

        toast.innerHTML = `
            <div class="toast-header">
                <div class="toast-title">
                    <span>${icons[type] || icons.info}</span>
                    ${title}
                </div>
                <button class="toast-close" onclick="enhancedUI.closeToast(${toastId})">&times;</button>
            </div>
            <div class="toast-body">${message}</div>
            <div class="toast-progress" style="width: 100%"></div>
        `;

        this.toastContainer.appendChild(toast);

        // Animate in
        setTimeout(() => {
            toast.classList.add('show');
        }, 100);

        // Auto-hide with progress bar
        if (duration > 0) {
            const progressBar = toast.querySelector('.toast-progress');
            progressBar.style.transition = `width ${duration}ms linear`;
            
            setTimeout(() => {
                progressBar.style.width = '0%';
            }, 100);

            setTimeout(() => {
                this.closeToast(toastId);
            }, duration);
        }

        return toastId;
    }

    closeToast(toastId) {
        const toast = this.toastContainer.querySelector(`[data-toast-id="${toastId}"]`);
        if (toast) {
            toast.classList.remove('show');
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }
    }

    setupModals() {
        // Help modal
        document.getElementById('close-help-modal')?.addEventListener('click', () => {
            this.hideModal('help-modal');
        });

        // About modal
        document.getElementById('close-about-modal')?.addEventListener('click', () => {
            this.hideModal('about-modal');
        });

        // Relationship modal
        document.getElementById('close-relationship-modal')?.addEventListener('click', () => {
            this.hideModal('relationship-modal');
        });

        document.getElementById('refresh-relationships')?.addEventListener('click', () => {
            this.refreshRelationshipDiagram();
        });

        document.getElementById('export-diagram')?.addEventListener('click', () => {
            this.exportRelationshipDiagram();
        });

        // Close modals on backdrop click
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.hideModal(e.target.id);
            }
        });
    }

    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'flex';
            modal.classList.add('show');
            document.body.classList.add('modal-open');
        }
    }

    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('show');
            setTimeout(() => {
                modal.style.display = 'none';
                document.body.classList.remove('modal-open');
            }, 300);
        }
    }

    showHelpModal() {
        this.showModal('help-modal');
    }

    showAboutModal() {
        this.showModal('about-modal');
    }

    setupRelationshipDiagram() {
        this.relationshipData = null;
    }

    async showRelationshipDiagram() {
        try {
            this.showModal('relationship-modal');
            await this.refreshRelationshipDiagram();
        } catch (error) {
            this.showToast('Error', 'Failed to load relationship diagram: ' + error.message, 'error');
        }
    }

    async refreshRelationshipDiagram() {
        try {
            const relationships = await window.electronAPI.getTableRelationships();
            const tables = await window.electronAPI.getTables();
            
            this.relationshipData = { relationships, tables };
            this.renderRelationshipDiagram();
            
            this.showToast('Success', 'Relationship diagram refreshed', 'success', 3000);
        } catch (error) {
            this.showToast('Error', 'Failed to refresh relationships: ' + error.message, 'error');
        }
    }

    renderRelationshipDiagram() {
        const container = document.getElementById('relationship-diagram');
        if (!container || !this.relationshipData) return;

        container.innerHTML = '';
        
        const { tables, relationships } = this.relationshipData;
        
        if (tables.length === 0) {
            container.innerHTML = '<div class="no-content"><p>No tables found in the database</p></div>';
            return;
        }

        // Create table nodes
        const tableNodes = {};
        const nodeSize = { width: 180, height: 120 };
        const padding = 50;
        
        tables.forEach((table, index) => {
            const x = (index % 3) * (nodeSize.width + padding) + padding;
            const y = Math.floor(index / 3) * (nodeSize.height + padding) + padding;
            
            const tableNode = document.createElement('div');
            tableNode.className = 'table-node';
            tableNode.style.left = x + 'px';
            tableNode.style.top = y + 'px';
            
            // Check if table has relationships
            const hasRelationships = relationships.some(rel => 
                rel.fromTable === table.name || rel.toTable === table.name
            );
            
            if (hasRelationships) {
                tableNode.classList.add('has-relationships');
            }
            
            tableNode.innerHTML = `
                <div class="table-node-header">${table.name}</div>
                <div class="table-columns" id="columns-${table.name}">Loading...</div>
            `;
            
            container.appendChild(tableNode);
            tableNodes[table.name] = { element: tableNode, x, y };
            
            // Load table columns
            this.loadTableColumns(table.name);
        });

        // Draw relationship lines
        relationships.forEach(rel => {
            this.drawRelationshipLine(container, tableNodes, rel);
        });

        // Update container size
        const maxX = Math.max(...Object.values(tableNodes).map(node => node.x)) + nodeSize.width + padding;
        const maxY = Math.max(...Object.values(tableNodes).map(node => node.y)) + nodeSize.height + padding;
        container.style.minHeight = maxY + 'px';
        container.style.minWidth = maxX + 'px';
    }

    async loadTableColumns(tableName) {
        try {
            const columns = await window.electronAPI.getTableInfo(tableName);
            const container = document.getElementById(`columns-${tableName}`);
            
            if (container && columns) {
                container.innerHTML = columns.map(col => {
                    let className = 'table-column';
                    if (col.pk) className += ' primary-key';
                    
                    return `<div class="${className}">${col.name} (${col.type})</div>`;
                }).join('');
            }
        } catch (error) {
            console.error('Failed to load columns for', tableName, error);
        }
    }

    drawRelationshipLine(container, tableNodes, relationship) {
        const fromNode = tableNodes[relationship.fromTable];
        const toNode = tableNodes[relationship.toTable];
        
        if (!fromNode || !toNode) return;

        const line = document.createElement('div');
        line.className = 'relationship-line';
        
        const fromX = fromNode.x + 90; // Center of from node
        const fromY = fromNode.y + 60;
        const toX = toNode.x + 90; // Center of to node
        const toY = toNode.y + 60;
        
        const length = Math.sqrt(Math.pow(toX - fromX, 2) + Math.pow(toY - fromY, 2));
        const angle = Math.atan2(toY - fromY, toX - fromX) * 180 / Math.PI;
        
        line.style.left = fromX + 'px';
        line.style.top = fromY + 'px';
        line.style.width = length + 'px';
        line.style.transform = `rotate(${angle}deg)`;
        line.title = `${relationship.fromTable}.${relationship.fromColumn} → ${relationship.toTable}.${relationship.toColumn}`;
        
        container.appendChild(line);
    }

    exportRelationshipDiagram() {
        const container = document.getElementById('relationship-diagram');
        if (!container) return;

        // Simple text export for now
        let export_text = 'Database Relationship Diagram\n';
        export_text += '================================\n\n';
        
        if (this.relationshipData) {
            export_text += 'Tables:\n';
            this.relationshipData.tables.forEach(table => {
                export_text += `- ${table.name}\n`;
            });
            
            export_text += '\nRelationships:\n';
            this.relationshipData.relationships.forEach(rel => {
                export_text += `- ${rel.fromTable}.${rel.fromColumn} → ${rel.toTable}.${rel.toColumn}\n`;
            });
        }
        
        // Create downloadable file
        const blob = new Blob([export_text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'database_relationships.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('Success', 'Relationship diagram exported', 'success', 3000);
    }

    // Validation helpers
    validateTableName(name) {
        if (!name || name.trim() === '') {
            return { valid: false, message: 'Table name is required' };
        }
        
        if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
            return { valid: false, message: 'Table name must start with letter/underscore and contain only letters, numbers, and underscores' };
        }
        
        return { valid: true, message: 'Valid table name' };
    }

    validateColumnName(name) {
        if (!name || name.trim() === '') {
            return { valid: false, message: 'Column name is required' };
        }
        
        if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
            return { valid: false, message: 'Column name must start with letter/underscore' };
        }
        
        return { valid: true, message: 'Valid column name' };
    }

    showValidationMessage(element, validation) {
        // Remove existing validation message
        const existingMessage = element.parentNode.querySelector('.validation-message');
        if (existingMessage) {
            existingMessage.remove();
        }
        
        // Update input styling
        element.classList.remove('valid', 'invalid');
        element.classList.add(validation.valid ? 'valid' : 'invalid');
        
        // Add validation message
        const message = document.createElement('div');
        message.className = `validation-message ${validation.valid ? 'success' : 'error'}`;
        message.textContent = validation.message;
        element.parentNode.appendChild(message);
    }

    showSettings() {
        this.showToast('Theme toggle is available in the title bar (🌙/☀️ button)', 'info');
    }

    showHistory() {
        this.showToast('History feature has been simplified. Coming soon!', 'info');
    }

    toggleTheme() {
        // Get current theme from localStorage
        const currentTheme = localStorage.getItem('ub-db-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        
        // Apply new theme
        this.applyTheme(newTheme);
        
        // Update button icon
        this.updateThemeButton(newTheme);
        
        // Save to localStorage
        localStorage.setItem('ub-db-theme', newTheme);
        
        this.showToast(`Switched to ${newTheme} theme`, 'success');
    }

    applyTheme(theme) {
        // Remove existing theme link
        const existingTheme = document.getElementById('theme-css');
        if (existingTheme) {
            existingTheme.remove();
        }

        // Create new theme link
        const themeLink = document.createElement('link');
        themeLink.rel = 'stylesheet';
        themeLink.id = 'theme-css';
        
        if (theme === 'dark') {
            themeLink.href = 'css/theme-dark.css';
        } else {
            themeLink.href = 'css/theme-light.css';
        }

        // Add to head
        document.head.appendChild(themeLink);
    }

    updateThemeButton(theme) {
        const themeBtn = document.getElementById('theme-toggle-btn');
        if (themeBtn) {
            const span = themeBtn.querySelector('span');
            if (theme === 'dark') {
                span.textContent = '☀️';
                themeBtn.title = 'Switch to Light Theme';
            } else {
                span.textContent = '🌙';
                themeBtn.title = 'Switch to Dark Theme';
            }
        }
    }
}

// Initialize Enhanced UI
let enhancedUI;
document.addEventListener('DOMContentLoaded', () => {
    enhancedUI = new EnhancedUI();
    
    // Initialize theme on startup
    const savedTheme = localStorage.getItem('ub-db-theme') || 'light';
    enhancedUI.applyTheme(savedTheme);
    enhancedUI.updateThemeButton(savedTheme);
    
    console.log('Enhanced UI initialized with theme:', savedTheme);
});
