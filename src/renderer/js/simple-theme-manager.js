// Simple Theme Manager for UB-DB
// Created by Abhijith Krishna G

class SimpleThemeManager {
    constructor() {
        this.currentTheme = 'light'; // Default theme
        this.themeLink = null;
        this.init();
    }

    init() {
        // Load saved theme from localStorage
        const savedTheme = localStorage.getItem('ub-db-theme');
        if (savedTheme && (savedTheme === 'light' || savedTheme === 'dark')) {
            this.currentTheme = savedTheme;
        }
        
        // Apply the theme
        this.applyTheme(this.currentTheme);
        
        // Add theme toggle button to title bar
        this.addThemeToggleButton();
    }

    applyTheme(theme) {
        // Remove existing theme link if it exists
        if (this.themeLink) {
            this.themeLink.remove();
        }

        // Create new theme link
        this.themeLink = document.createElement('link');
        this.themeLink.rel = 'stylesheet';
        this.themeLink.id = 'theme-css';
        
        if (theme === 'dark') {
            this.themeLink.href = 'css/theme-dark.css';
        } else {
            this.themeLink.href = 'css/theme-light.css';
        }

        // Add to head
        document.head.appendChild(this.themeLink);
        
        // Update current theme
        this.currentTheme = theme;
        
        // Save to localStorage
        localStorage.setItem('ub-db-theme', theme);
        
        console.log(`Applied ${theme} theme`);
    }

    toggleTheme() {
        const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.applyTheme(newTheme);
        this.updateToggleButton();
    }

    addThemeToggleButton() {
        // Find the title bar center area
        const titleBarCenter = document.querySelector('.title-bar-center');
        if (titleBarCenter) {
            // Create theme toggle button
            const themeBtn = document.createElement('button');
            themeBtn.className = 'title-btn';
            themeBtn.id = 'theme-toggle-btn';
            themeBtn.title = 'Toggle Theme';
            themeBtn.innerHTML = '<span>🌙</span>';
            
            // Add click handler
            themeBtn.addEventListener('click', () => {
                this.toggleTheme();
            });
            
            // Insert before settings button
            const settingsBtn = document.getElementById('settings-btn');
            if (settingsBtn) {
                titleBarCenter.insertBefore(themeBtn, settingsBtn);
            } else {
                titleBarCenter.appendChild(themeBtn);
            }
            
            this.updateToggleButton();
        }
    }

    updateToggleButton() {
        const themeBtn = document.getElementById('theme-toggle-btn');
        if (themeBtn) {
            const span = themeBtn.querySelector('span');
            if (this.currentTheme === 'dark') {
                span.textContent = '☀️';
                themeBtn.title = 'Switch to Light Theme';
            } else {
                span.textContent = '🌙';
                themeBtn.title = 'Switch to Dark Theme';
            }
        }
    }

    getCurrentTheme() {
        return this.currentTheme;
    }

    isDarkTheme() {
        return this.currentTheme === 'dark';
    }

    isLightTheme() {
        return this.currentTheme === 'light';
    }
}

// Initialize theme manager when DOM is ready
let simpleThemeManager;
document.addEventListener('DOMContentLoaded', () => {
    simpleThemeManager = new SimpleThemeManager();
    
    // Make it globally available
    window.simpleThemeManager = simpleThemeManager;
    
    console.log('Simple Theme Manager initialized');
});
