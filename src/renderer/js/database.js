// Database Operations Handler
class DatabaseManager {
    constructor() {
        this.isConnected = false;
        this.currentDatabase = null;
    }

    async getTables() {
        if (!this.isConnected) {
            throw new Error('No database connected');
        }
        
        try {
            return await window.electronAPI.getTables();
        } catch (error) {
            throw new Error(`Failed to get tables: ${error.message}`);
        }
    }

    async getTableInfo(tableName) {
        if (!this.isConnected) {
            throw new Error('No database connected');
        }
        
        try {
            return await window.electronAPI.getTableInfo(tableName);
        } catch (error) {
            throw new Error(`Failed to get table info: ${error.message}`);
        }
    }

    async getTableData(tableName, limit = 100, offset = 0) {
        if (!this.isConnected) {
            throw new Error('No database connected');
        }
        
        try {
            return await window.electronAPI.getTableData(tableName, limit, offset);
        } catch (error) {
            throw new Error(`Failed to get table data: ${error.message}`);
        }
    }

    async executeQuery(query) {
        if (!this.isConnected) {
            throw new Error('No database connected');
        }
        
        try {
            return await window.electronAPI.executeQuery(query);
        } catch (error) {
            throw new Error(`Query execution failed: ${error.message}`);
        }
    }

    async createTable(tableDefinition) {
        if (!this.isConnected) {
            throw new Error('No database connected');
        }
        
        try {
            return await window.electronAPI.createTable(tableDefinition);
        } catch (error) {
            throw new Error(`Failed to create table: ${error.message}`);
        }
    }

    async dropTable(tableName) {
        if (!this.isConnected) {
            throw new Error('No database connected');
        }
        
        try {
            return await window.electronAPI.dropTable(tableName);
        } catch (error) {
            throw new Error(`Failed to drop table: ${error.message}`);
        }
    }

    async insertRow(tableName, data) {
        if (!this.isConnected) {
            throw new Error('No database connected');
        }
        
        try {
            return await window.electronAPI.insertRow(tableName, data);
        } catch (error) {
            throw new Error(`Failed to insert row: ${error.message}`);
        }
    }

    async updateRow(tableName, data, where) {
        if (!this.isConnected) {
            throw new Error('No database connected');
        }
        
        try {
            return await window.electronAPI.updateRow(tableName, data, where);
        } catch (error) {
            throw new Error(`Failed to update row: ${error.message}`);
        }
    }

    async deleteRow(tableName, where) {
        if (!this.isConnected) {
            throw new Error('No database connected');
        }
        
        try {
            return await window.electronAPI.deleteRow(tableName, where);
        } catch (error) {
            throw new Error(`Failed to delete row: ${error.message}`);
        }
    }

    setConnectionStatus(status, databaseInfo = null) {
        this.isConnected = status;
        this.currentDatabase = databaseInfo;
    }

    isTableEmpty(tableName) {
        // TODO: Implement check for empty table
        return false;
    }

    validateTableName(tableName) {
        if (!tableName || tableName.trim().length === 0) {
            throw new Error('Table name cannot be empty');
        }
        
        if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tableName)) {
            throw new Error('Table name must start with a letter or underscore and contain only letters, numbers, and underscores');
        }
        
        // SQLite reserved words
        const reservedWords = [
            'ABORT', 'ACTION', 'ADD', 'AFTER', 'ALL', 'ALTER', 'ANALYZE', 'AND', 'AS', 'ASC',
            'ATTACH', 'AUTOINCREMENT', 'BEFORE', 'BEGIN', 'BETWEEN', 'BY', 'CASCADE', 'CASE',
            'CAST', 'CHECK', 'COLLATE', 'COLUMN', 'COMMIT', 'CONFLICT', 'CONSTRAINT', 'CREATE',
            'CROSS', 'CURRENT_DATE', 'CURRENT_TIME', 'CURRENT_TIMESTAMP', 'DATABASE', 'DEFAULT',
            'DEFERRABLE', 'DEFERRED', 'DELETE', 'DESC', 'DETACH', 'DISTINCT', 'DROP', 'EACH',
            'ELSE', 'END', 'ESCAPE', 'EXCEPT', 'EXCLUSIVE', 'EXISTS', 'EXPLAIN', 'FAIL', 'FOR',
            'FOREIGN', 'FROM', 'FULL', 'GLOB', 'GROUP', 'HAVING', 'IF', 'IGNORE', 'IMMEDIATE',
            'IN', 'INDEX', 'INDEXED', 'INITIALLY', 'INNER', 'INSERT', 'INSTEAD', 'INTERSECT',
            'INTO', 'IS', 'ISNULL', 'JOIN', 'KEY', 'LEFT', 'LIKE', 'LIMIT', 'MATCH', 'NATURAL',
            'NO', 'NOT', 'NOTNULL', 'NULL', 'OF', 'OFFSET', 'ON', 'OR', 'ORDER', 'OUTER', 'PLAN',
            'PRAGMA', 'PRIMARY', 'QUERY', 'RAISE', 'RECURSIVE', 'REFERENCES', 'REGEXP', 'REINDEX',
            'RELEASE', 'RENAME', 'REPLACE', 'RESTRICT', 'RIGHT', 'ROLLBACK', 'ROW', 'SAVEPOINT',
            'SELECT', 'SET', 'TABLE', 'TEMP', 'TEMPORARY', 'THEN', 'TO', 'TRANSACTION', 'TRIGGER',
            'UNION', 'UNIQUE', 'UPDATE', 'USING', 'VACUUM', 'VALUES', 'VIEW', 'VIRTUAL', 'WHEN',
            'WHERE', 'WITH', 'WITHOUT'
        ];
        
        if (reservedWords.includes(tableName.toUpperCase())) {
            throw new Error(`"${tableName}" is a reserved SQL keyword and cannot be used as a table name`);
        }
        
        return true;
    }

    validateColumnDefinition(column) {
        if (!column.name || column.name.trim().length === 0) {
            throw new Error('Column name cannot be empty');
        }
        
        if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(column.name)) {
            throw new Error('Column name must start with a letter or underscore and contain only letters, numbers, and underscores');
        }
        
        const validTypes = ['TEXT', 'INTEGER', 'REAL', 'BLOB', 'NUMERIC'];
        if (!validTypes.includes(column.type)) {
            throw new Error(`Invalid column type: ${column.type}`);
        }
        
        return true;
    }

    buildCreateTableSQL(tableName, columns) {
        this.validateTableName(tableName);
        
        if (!columns || columns.length === 0) {
            throw new Error('At least one column is required');
        }
        
        let hasPrimaryKey = false;
        const columnDefinitions = columns.map(column => {
            this.validateColumnDefinition(column);
            
            let def = `"${column.name}" ${column.type}`;
            
            if (column.primaryKey) {
                if (hasPrimaryKey) {
                    throw new Error('Only one primary key column is allowed');
                }
                def += ' PRIMARY KEY';
                hasPrimaryKey = true;
            }
            
            if (column.notNull && !column.primaryKey) {
                def += ' NOT NULL';
            }
            
            return def;
        });
        
        return `CREATE TABLE "${tableName}" (\n  ${columnDefinitions.join(',\n  ')}\n)`;
    }

    formatQuery(query) {
        // Basic SQL formatting
        return query
            .replace(/\s+/g, ' ')
            .replace(/\s*;\s*$/, ';')
            .trim();
    }

    async exportTableData(tableName, format = 'csv') {
        if (!this.isConnected) {
            throw new Error('No database connected');
        }
        
        try {
            const result = await this.getTableData(tableName, -1, 0); // Get all data
            const data = result.data;
            
            if (format === 'csv') {
                return this.exportToCSV(data);
            } else if (format === 'json') {
                return this.exportToJSON(data);
            } else {
                throw new Error(`Unsupported export format: ${format}`);
            }
        } catch (error) {
            throw new Error(`Failed to export table data: ${error.message}`);
        }
    }

    exportToCSV(data) {
        if (data.length === 0) return '';
        
        const headers = Object.keys(data[0]);
        const csvHeaders = headers.map(header => `"${header}"`).join(',');
        
        const csvRows = data.map(row => {
            return headers.map(header => {
                const value = row[header];
                if (value === null) return '';
                if (typeof value === 'string') {
                    return `"${value.replace(/"/g, '""')}"`;
                }
                return value;
            }).join(',');
        });
        
        return [csvHeaders, ...csvRows].join('\n');
    }

    exportToJSON(data) {
        return JSON.stringify(data, null, 2);
    }

    async getTableSchema(tableName) {
        try {
            const info = await this.getTableInfo(tableName);
            return info.map(column => ({
                name: column.name,
                type: column.type,
                notNull: column.notnull === 1,
                defaultValue: column.dflt_value,
                primaryKey: column.pk === 1
            }));
        } catch (error) {
            throw new Error(`Failed to get table schema: ${error.message}`);
        }
    }

    async duplicateTable(originalTableName, newTableName) {
        if (!this.isConnected) {
            throw new Error('No database connected');
        }
        
        try {
            // Get original table schema
            const schema = await this.getTableSchema(originalTableName);
            
            // Create new table with same schema
            const createSQL = this.buildCreateTableSQL(newTableName, schema);
            await this.createTable(createSQL);
            
            // Copy data
            const copySQL = `INSERT INTO "${newTableName}" SELECT * FROM "${originalTableName}"`;
            await this.executeQuery(copySQL);
            
            return true;
        } catch (error) {
            throw new Error(`Failed to duplicate table: ${error.message}`);
        }
    }
}

// Initialize database manager
window.databaseManager = new DatabaseManager();
