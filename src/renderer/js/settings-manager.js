// UB-DB Settings Manager
// Created by Abhijith Krishna G

class SettingsManager {
    constructor() {
        this.settingsFile = 'ub-db-settings.json';
        this.defaultSettings = {
            app: {
                name: 'UB-DB',
                version: '1.0.0',
                creator: 'Abhijith Krishna G',
                description: 'Comprehensive SQLite Database Visualizer',
                lastOpened: null
            },
            theme: {
                current: 'light',
                fontSize: '14px',
                fontFamily: 'Inter, system-ui, sans-serif',
                animations: true,
                compactMode: false
            },
            database: {
                autoSave: true,
                backupOnClose: true,
                maxRecentFiles: 10,
                defaultPath: '',
                showSystemTables: false,
                queryTimeout: 30000
            },
            ui: {
                showWelcomeScreen: true,
                confirmDeletions: true,
                showTooltips: true,
                sidebarWidth: 250,
                showLineNumbers: true,
                wrapLongText: false
            },
            advanced: {
                debugMode: false,
                logLevel: 'info',
                autoUpdate: true,
                telemetry: false,
                experimentalFeatures: false
            }
        };
        this.currentSettings = { ...this.defaultSettings };
        this.loadSettings();
    }

    async loadSettings() {
        try {
            const settings = await window.electronAPI.loadSettings(this.settingsFile);
            if (settings) {
                this.currentSettings = this.mergeSettings(this.defaultSettings, settings);
                // Only apply settings if DOM is ready
                if (document.readyState === 'loading') {
                    document.addEventListener('DOMContentLoaded', () => this.applySettings());
                } else {
                    this.applySettings();
                }
            }
        } catch (error) {
            console.warn('Failed to load settings, using defaults:', error);
            this.saveSettings();
        }
    }

    async saveSettings() {
        try {
            await window.electronAPI.saveSettings(this.settingsFile, this.currentSettings);
        } catch (error) {
            console.error('Failed to save settings:', error);
        }
    }

    mergeSettings(defaults, loaded) {
        const merged = JSON.parse(JSON.stringify(defaults));
        
        for (const category in loaded) {
            if (merged[category]) {
                Object.assign(merged[category], loaded[category]);
            }
        }
        
        return merged;
    }

    getSetting(category, key) {
        return this.currentSettings[category]?.[key];
    }

    setSetting(category, key, value) {
        if (!this.currentSettings[category]) {
            this.currentSettings[category] = {};
        }
        this.currentSettings[category][key] = value;
        this.saveSettings();
        this.applySettings();
    }

    getSettings() {
        return this.currentSettings;
    }

    updateSettings(newSettings) {
        this.currentSettings = this.mergeSettings(this.currentSettings, newSettings);
        this.saveSettings();
        this.applySettings();
    }

    resetSettings() {
        this.currentSettings = { ...this.defaultSettings };
        this.saveSettings();
        this.applySettings();
    }

    applySettings() {
        try {
            // Apply theme with safety check
            const theme = this.getSetting('theme', 'current') || 'light';
            const validThemes = ['light', 'dark', 'blue', 'green', 'purple', 'high-contrast'];
            const safeTheme = validThemes.includes(theme) ? theme : 'light';
            document.documentElement.setAttribute('data-theme', safeTheme);
            
            // Apply font settings with defaults
            const fontSize = this.getSetting('theme', 'fontSize') || '14px';
            const fontFamily = this.getSetting('theme', 'fontFamily') || 'Inter, system-ui, sans-serif';
            document.documentElement.style.setProperty('--app-font-size', fontSize);
            document.documentElement.style.setProperty('--app-font-family', fontFamily);
            
            // Apply animations
            const animations = this.getSetting('theme', 'animations');
            if (animations === false) {
                document.documentElement.style.setProperty('--transition-fast', '0s');
                document.documentElement.style.setProperty('--transition-medium', '0s');
            } else {
                document.documentElement.style.setProperty('--transition-fast', '0.15s ease');
                document.documentElement.style.setProperty('--transition-medium', '0.3s ease');
            }
            
            // Apply compact mode
            const compactMode = this.getSetting('theme', 'compactMode');
            if (compactMode) {
                document.body.classList.add('compact-mode');
            } else {
                document.body.classList.remove('compact-mode');
            }
        } catch (error) {
            console.error('Error applying settings, using defaults:', error);
            // Fallback to safe defaults
            document.documentElement.setAttribute('data-theme', 'light');
            document.documentElement.style.setProperty('--app-font-size', '14px');
            document.documentElement.style.setProperty('--app-font-family', 'Inter, system-ui, sans-serif');
        }

        // Apply sidebar width
        const sidebar = document.querySelector('.sidebar');
        if (sidebar) {
            sidebar.style.width = this.getSetting('ui', 'sidebarWidth') + 'px';
        }

        // Update last opened time
        this.setSetting('app', 'lastOpened', new Date().toISOString());
    }

    exportSettings() {
        const blob = new Blob([JSON.stringify(this.currentSettings, null, 2)], {
            type: 'application/json'
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ub-db-settings.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    async importSettings(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const importedSettings = JSON.parse(e.target.result);
                    this.updateSettings(importedSettings);
                    resolve(true);
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = () => reject(reader.error);
            reader.readAsText(file);
        });
    }

    createSettingsModal() {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.id = 'settingsModal';
        modal.innerHTML = `
            <div class="modal-content large-modal">
                <div class="modal-header">
                    <h2>
                        ⚙️ UB-DB Settings
                    </h2>
                    <button type="button" class="btn-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="settings-container">
                        <div class="settings-sidebar">
                                <div class="settings-nav">
                                    <button class="settings-nav-item active" data-section="appearance">
                                        <i class="fas fa-palette me-2"></i>Appearance
                                    </button>
                                    <button class="settings-nav-item" data-section="database">
                                        <i class="fas fa-database me-2"></i>Database
                                    </button>
                                    <button class="settings-nav-item" data-section="interface">
                                        <i class="fas fa-desktop me-2"></i>Interface
                                    </button>
                                    <button class="settings-nav-item" data-section="advanced">
                                        <i class="fas fa-code me-2"></i>Advanced
                                    </button>
                                    <button class="settings-nav-item" data-section="about">
                                        <i class="fas fa-info-circle me-2"></i>About
                                    </button>
                                </div>
                            </div>
                            <div class="settings-content">
                                ${this.createSettingsSections()}
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn" onclick="settingsManager.exportSettings()">
                            📤 Export
                        </button>
                        <label class="btn">
                            📥 Import
                            <input type="file" accept=".json" style="display: none;" onchange="settingsManager.handleImport(event)">
                        </label>
                        <button type="button" class="btn" onclick="settingsManager.resetSettings()">
                            🔄 Reset
                        </button>
                        <button type="button" class="btn btn-primary" onclick="this.closest('.modal').style.display='none'; this.closest('.modal').remove();">
                            💾 Save & Close
                        </button>
                    </div>
                </div>
        `;
        
        document.body.appendChild(modal);
        this.initializeSettingsModal();
        return modal;
    }

    createSettingsSections() {
        return `
            <div class="settings-section active" id="appearance-section">
                <h6>Theme</h6>
                <div class="mb-3">
                    <label class="form-label">Color Theme</label>
                    <div class="theme-selector">
                        <div class="theme-option theme-light" data-theme="light" title="Light"></div>
                        <div class="theme-option theme-dark" data-theme="dark" title="Dark"></div>
                        <div class="theme-option theme-blue" data-theme="blue" title="Blue"></div>
                        <div class="theme-option theme-green" data-theme="green" title="Green"></div>
                        <div class="theme-option theme-purple" data-theme="purple" title="Purple"></div>
                        <div class="theme-option theme-high-contrast" data-theme="high-contrast" title="High Contrast"></div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-md-6">
                        <label class="form-label">Font Size</label>
                        <select class="form-select" data-setting="theme.fontSize">
                            <option value="12px">Small (12px)</option>
                            <option value="14px">Medium (14px)</option>
                            <option value="16px">Large (16px)</option>
                            <option value="18px">Extra Large (18px)</option>
                        </select>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label">Font Family</label>
                        <select class="form-select" data-setting="theme.fontFamily">
                            <option value="Inter, system-ui, sans-serif">Inter</option>
                            <option value="'Segoe UI', Tahoma, Geneva, Verdana, sans-serif">Segoe UI</option>
                            <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
                            <option value="'Consolas', monospace">Consolas</option>
                        </select>
                    </div>
                </div>
                <div class="form-check mt-3">
                    <input class="form-check-input" type="checkbox" data-setting="theme.animations">
                    <label class="form-check-label">Enable Animations</label>
                </div>
                <div class="form-check">
                    <input class="form-check-input" type="checkbox" data-setting="theme.compactMode">
                    <label class="form-check-label">Compact Mode</label>
                </div>
            </div>

            <div class="settings-section" id="database-section">
                <h6>Database Settings</h6>
                <div class="form-check mb-3">
                    <input class="form-check-input" type="checkbox" data-setting="database.autoSave">
                    <label class="form-check-label">Auto-save changes</label>
                </div>
                <div class="form-check mb-3">
                    <input class="form-check-input" type="checkbox" data-setting="database.backupOnClose">
                    <label class="form-check-label">Create backup on close</label>
                </div>
                <div class="form-check mb-3">
                    <input class="form-check-input" type="checkbox" data-setting="database.showSystemTables">
                    <label class="form-check-label">Show system tables</label>
                </div>
                <div class="mb-3">
                    <label class="form-label">Max Recent Files</label>
                    <input type="number" class="form-control" min="1" max="20" data-setting="database.maxRecentFiles">
                </div>
                <div class="mb-3">
                    <label class="form-label">Query Timeout (ms)</label>
                    <input type="number" class="form-control" min="1000" max="120000" step="1000" data-setting="database.queryTimeout">
                </div>
            </div>

            <div class="settings-section" id="interface-section">
                <h6>User Interface</h6>
                <div class="form-check mb-3">
                    <input class="form-check-input" type="checkbox" data-setting="ui.showWelcomeScreen">
                    <label class="form-check-label">Show welcome screen on startup</label>
                </div>
                <div class="form-check mb-3">
                    <input class="form-check-input" type="checkbox" data-setting="ui.confirmDeletions">
                    <label class="form-check-label">Confirm before deleting</label>
                </div>
                <div class="form-check mb-3">
                    <input class="form-check-input" type="checkbox" data-setting="ui.showTooltips">
                    <label class="form-check-label">Show tooltips</label>
                </div>
                <div class="form-check mb-3">
                    <input class="form-check-input" type="checkbox" data-setting="ui.showLineNumbers">
                    <label class="form-check-label">Show line numbers in SQL editor</label>
                </div>
                <div class="form-check mb-3">
                    <input class="form-check-input" type="checkbox" data-setting="ui.wrapLongText">
                    <label class="form-check-label">Wrap long text in tables</label>
                </div>
                <div class="mb-3">
                    <label class="form-label">Sidebar Width (px)</label>
                    <input type="range" class="form-range" min="200" max="400" data-setting="ui.sidebarWidth">
                </div>
            </div>

            <div class="settings-section" id="advanced-section">
                <h6>Advanced Settings</h6>
                <div class="form-check mb-3">
                    <input class="form-check-input" type="checkbox" data-setting="advanced.debugMode">
                    <label class="form-check-label">Debug Mode</label>
                </div>
                <div class="form-check mb-3">
                    <input class="form-check-input" type="checkbox" data-setting="advanced.autoUpdate">
                    <label class="form-check-label">Auto-update application</label>
                </div>
                <div class="form-check mb-3">
                    <input class="form-check-input" type="checkbox" data-setting="advanced.telemetry">
                    <label class="form-check-label">Send usage analytics</label>
                </div>
                <div class="form-check mb-3">
                    <input class="form-check-input" type="checkbox" data-setting="advanced.experimentalFeatures">
                    <label class="form-check-label">Enable experimental features</label>
                </div>
                <div class="mb-3">
                    <label class="form-label">Log Level</label>
                    <select class="form-select" data-setting="advanced.logLevel">
                        <option value="error">Error</option>
                        <option value="warn">Warning</option>
                        <option value="info">Info</option>
                        <option value="debug">Debug</option>
                    </select>
                </div>
            </div>

            <div class="settings-section" id="about-section">
                <div class="about-content text-center">
                    <div class="app-icon mb-3">
                        <i class="fas fa-database fa-4x text-primary"></i>
                    </div>
                    <h4>UB-DB</h4>
                    <p class="text-muted">Comprehensive SQLite Database Visualizer</p>
                    <div class="app-info">
                        <p><strong>Version:</strong> 1.0.0</p>
                        <p><strong>Creator:</strong> Abhijith Krishna G</p>
                        <p><strong>Built with:</strong> Electron, Node.js, SQLite</p>
                        <p><strong>Last Updated:</strong> ${new Date().toLocaleDateString()}</p>
                    </div>
                    <div class="mt-4">
                        <button class="btn btn-outline-primary me-2" onclick="window.electronAPI.openExternal('https://github.com')">
                            <i class="fab fa-github me-1"></i>GitHub
                        </button>
                        <button class="btn btn-outline-info" onclick="enhancedUI.showToast('Check for updates feature coming soon!', 'info')">
                            <i class="fas fa-download me-1"></i>Check for Updates
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    initializeSettingsModal() {
        // Navigation
        document.querySelectorAll('.settings-nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                document.querySelectorAll('.settings-nav-item').forEach(nav => nav.classList.remove('active'));
                document.querySelectorAll('.settings-section').forEach(section => section.classList.remove('active'));
                
                e.target.classList.add('active');
                document.getElementById(e.target.dataset.section + '-section').classList.add('active');
            });
        });

        // Theme selector
        document.querySelectorAll('.theme-option').forEach(option => {
            option.addEventListener('click', (e) => {
                document.querySelectorAll('.theme-option').forEach(opt => opt.classList.remove('active'));
                e.target.classList.add('active');
                this.setSetting('theme', 'current', e.target.dataset.theme);
            });
        });

        // Load current values
        this.loadSettingsValues();

        // Add change listeners
        document.querySelectorAll('[data-setting]').forEach(input => {
            input.addEventListener('change', (e) => {
                const settingPath = e.target.dataset.setting.split('.');
                const category = settingPath[0];
                const key = settingPath[1];
                
                let value = e.target.value;
                if (e.target.type === 'checkbox') {
                    value = e.target.checked;
                } else if (e.target.type === 'number' || e.target.type === 'range') {
                    value = parseInt(value);
                }
                
                this.setSetting(category, key, value);
            });
        });
    }

    loadSettingsValues() {
        // Set theme selection
        const currentTheme = this.getSetting('theme', 'current');
        document.querySelectorAll('.theme-option').forEach(opt => {
            opt.classList.toggle('active', opt.dataset.theme === currentTheme);
        });

        // Set form values
        document.querySelectorAll('[data-setting]').forEach(input => {
            const settingPath = input.dataset.setting.split('.');
            const value = this.getSetting(settingPath[0], settingPath[1]);
            
            if (input.type === 'checkbox') {
                input.checked = value;
            } else {
                input.value = value;
            }
        });
    }

    handleImport(event) {
        const file = event.target.files[0];
        if (file) {
            this.importSettings(file)
                .then(() => {
                    enhancedUI.showToast('Settings imported successfully!', 'success');
                    this.loadSettingsValues();
                })
                .catch((error) => {
                    enhancedUI.showToast('Failed to import settings: ' + error.message, 'error');
                });
        }
    }
}

// Initialize settings manager
const settingsManager = new SettingsManager();
