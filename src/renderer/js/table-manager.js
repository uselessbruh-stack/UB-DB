// Table Management Operations
class TableManager {
    constructor() {
        this.currentTable = null;
        this.tableSchema = null;
        this.sortColumn = null;
        this.sortDirection = 'ASC';
        this.filters = new Map();
    }

    async loadTable(tableName) {
        try {
            this.currentTable = tableName;
            this.tableSchema = await window.databaseManager.getTableSchema(tableName);
            
            // Reset pagination and filters
            if (window.app) {
                window.app.currentPage = 1;
                window.app.searchInput.value = '';
            }
            
            this.clearFilters();
            return true;
        } catch (error) {
            console.error('Failed to load table:', error);
            throw error;
        }
    }

    async createTable(tableDefinition) {
        try {
            const result = await window.databaseManager.createTable(tableDefinition);
            
            // Refresh tables list
            if (window.app) {
                await window.app.loadTables();
            }
            
            return result;
        } catch (error) {
            console.error('Failed to create table:', error);
            throw error;
        }
    }

    async dropTable(tableName) {
        try {
            const result = await window.databaseManager.dropTable(tableName);
            
            // Refresh tables list and reset current table if it was dropped
            if (window.app) {
                if (window.app.currentTable === tableName) {
                    window.app.currentTable = null;
                    window.app.tableView.style.display = 'none';
                    window.app.welcomeScreen.style.display = 'flex';
                }
                await window.app.loadTables();
            }
            
            return result;
        } catch (error) {
            console.error('Failed to drop table:', error);
            throw error;
        }
    }

    async insertRow(tableName, data) {
        try {
            // Validate data against schema
            this.validateRowData(data, 'insert');
            
            const result = await window.databaseManager.insertRow(tableName, data);
            
            // Refresh table data
            if (window.app && window.app.currentTable === tableName) {
                await window.app.loadTableData();
            }
            
            return result;
        } catch (error) {
            console.error('Failed to insert row:', error);
            throw error;
        }
    }

    async updateRow(tableName, data, where) {
        try {
            // Validate data against schema
            this.validateRowData(data, 'update');
            
            const result = await window.databaseManager.updateRow(tableName, data, where);
            
            // Refresh table data
            if (window.app && window.app.currentTable === tableName) {
                await window.app.loadTableData();
            }
            
            return result;
        } catch (error) {
            console.error('Failed to update row:', error);
            throw error;
        }
    }

    async deleteRow(tableName, where) {
        try {
            const result = await window.databaseManager.deleteRow(tableName, where);
            
            // Refresh table data
            if (window.app && window.app.currentTable === tableName) {
                await window.app.loadTableData();
            }
            
            return result;
        } catch (error) {
            console.error('Failed to delete row:', error);
            throw error;
        }
    }

    validateRowData(data, operation = 'insert') {
        if (!this.tableSchema) {
            throw new Error('Table schema not loaded');
        }

        // Check required fields for insert
        if (operation === 'insert') {
            const requiredFields = this.tableSchema.filter(col => 
                col.notNull && !col.primaryKey && col.defaultValue === null
            );
            
            for (const field of requiredFields) {
                if (!(field.name in data) || data[field.name] === null || data[field.name] === '') {
                    throw new Error(`Field "${field.name}" is required`);
                }
            }
        }

        // Validate data types
        for (const [fieldName, value] of Object.entries(data)) {
            const column = this.tableSchema.find(col => col.name === fieldName);
            if (!column) {
                continue; // Skip unknown columns
            }

            if (value !== null && value !== '') {
                this.validateFieldValue(fieldName, value, column.type);
            }
        }

        return true;
    }

    validateFieldValue(fieldName, value, dataType) {
        switch (dataType.toUpperCase()) {
            case 'INTEGER':
                if (!Number.isInteger(Number(value))) {
                    throw new Error(`Field "${fieldName}" must be an integer`);
                }
                break;
                
            case 'REAL':
            case 'NUMERIC':
                if (isNaN(Number(value))) {
                    throw new Error(`Field "${fieldName}" must be a number`);
                }
                break;
                
            case 'TEXT':
                if (typeof value !== 'string') {
                    throw new Error(`Field "${fieldName}" must be text`);
                }
                break;
                
            case 'BLOB':
                // BLOB validation can be complex, skip for now
                break;
                
            default:
                // Unknown type, allow anything
                break;
        }
    }

    async searchTable(tableName, searchTerm, columns = null) {
        try {
            if (!searchTerm || searchTerm.trim() === '') {
                return await window.databaseManager.getTableData(tableName);
            }

            // Get columns to search if not specified
            if (!columns) {
                const schema = await window.databaseManager.getTableSchema(tableName);
                columns = schema.filter(col => col.type === 'TEXT').map(col => col.name);
            }

            if (columns.length === 0) {
                throw new Error('No searchable columns found');
            }

            // Build search query
            const searchConditions = columns.map(col => 
                `"${col}" LIKE '%${searchTerm.replace(/'/g, "''")}%'`
            ).join(' OR ');

            const query = `SELECT * FROM "${tableName}" WHERE ${searchConditions}`;
            
            const results = await window.databaseManager.executeQuery(query);
            return {
                data: results,
                totalCount: results.length
            };
        } catch (error) {
            console.error('Failed to search table:', error);
            throw error;
        }
    }

    async sortTable(tableName, column, direction = 'ASC') {
        try {
            this.sortColumn = column;
            this.sortDirection = direction;

            const query = `SELECT * FROM "${tableName}" ORDER BY "${column}" ${direction}`;
            const results = await window.databaseManager.executeQuery(query);
            
            return {
                data: results,
                totalCount: results.length
            };
        } catch (error) {
            console.error('Failed to sort table:', error);
            throw error;
        }
    }

    addFilter(column, operator, value) {
        this.filters.set(column, { operator, value });
    }

    removeFilter(column) {
        this.filters.delete(column);
    }

    clearFilters() {
        this.filters.clear();
    }

    async applyFilters(tableName) {
        try {
            if (this.filters.size === 0) {
                return await window.databaseManager.getTableData(tableName);
            }

            const conditions = [];
            for (const [column, filter] of this.filters) {
                let condition;
                switch (filter.operator) {
                    case 'equals':
                        condition = `"${column}" = '${filter.value.replace(/'/g, "''")}'`;
                        break;
                    case 'not_equals':
                        condition = `"${column}" != '${filter.value.replace(/'/g, "''")}'`;
                        break;
                    case 'contains':
                        condition = `"${column}" LIKE '%${filter.value.replace(/'/g, "''")}%'`;
                        break;
                    case 'starts_with':
                        condition = `"${column}" LIKE '${filter.value.replace(/'/g, "''")}%'`;
                        break;
                    case 'ends_with':
                        condition = `"${column}" LIKE '%${filter.value.replace(/'/g, "''")}'`;
                        break;
                    case 'greater_than':
                        condition = `"${column}" > '${filter.value.replace(/'/g, "''")}'`;
                        break;
                    case 'less_than':
                        condition = `"${column}" < '${filter.value.replace(/'/g, "''")}'`;
                        break;
                    case 'is_null':
                        condition = `"${column}" IS NULL`;
                        break;
                    case 'is_not_null':
                        condition = `"${column}" IS NOT NULL`;
                        break;
                    default:
                        continue;
                }
                conditions.push(condition);
            }

            const whereClause = conditions.join(' AND ');
            const query = `SELECT * FROM "${tableName}" WHERE ${whereClause}`;
            
            const results = await window.databaseManager.executeQuery(query);
            return {
                data: results,
                totalCount: results.length
            };
        } catch (error) {
            console.error('Failed to apply filters:', error);
            throw error;
        }
    }

    async getTableStatistics(tableName) {
        try {
            const schema = await window.databaseManager.getTableSchema(tableName);
            const stats = {
                tableName,
                columnCount: schema.length,
                columns: []
            };

            // Get row count
            const countResult = await window.databaseManager.executeQuery(
                `SELECT COUNT(*) as count FROM "${tableName}"`
            );
            stats.rowCount = countResult[0].count;

            // Get column statistics
            for (const column of schema) {
                const columnStats = {
                    name: column.name,
                    type: column.type,
                    notNull: column.notNull,
                    primaryKey: column.primaryKey,
                    defaultValue: column.defaultValue
                };

                // Get null count
                const nullCountResult = await window.databaseManager.executeQuery(
                    `SELECT COUNT(*) as count FROM "${tableName}" WHERE "${column.name}" IS NULL`
                );
                columnStats.nullCount = nullCountResult[0].count;
                columnStats.notNullCount = stats.rowCount - columnStats.nullCount;

                // Get unique count for non-BLOB columns
                if (column.type !== 'BLOB') {
                    try {
                        const uniqueCountResult = await window.databaseManager.executeQuery(
                            `SELECT COUNT(DISTINCT "${column.name}") as count FROM "${tableName}"`
                        );
                        columnStats.uniqueCount = uniqueCountResult[0].count;
                    } catch (error) {
                        columnStats.uniqueCount = null;
                    }
                }

                stats.columns.push(columnStats);
            }

            return stats;
        } catch (error) {
            console.error('Failed to get table statistics:', error);
            throw error;
        }
    }

    async duplicateTable(originalTableName, newTableName) {
        try {
            const result = await window.databaseManager.duplicateTable(originalTableName, newTableName);
            
            // Refresh tables list
            if (window.app) {
                await window.app.loadTables();
            }
            
            return result;
        } catch (error) {
            console.error('Failed to duplicate table:', error);
            throw error;
        }
    }

    async exportTable(tableName, format = 'csv') {
        try {
            return await window.databaseManager.exportTableData(tableName, format);
        } catch (error) {
            console.error('Failed to export table:', error);
            throw error;
        }
    }

    generateInsertSQL(tableName, data) {
        const columns = Object.keys(data).map(col => `"${col}"`).join(', ');
        const values = Object.values(data).map(val => {
            if (val === null) return 'NULL';
            if (typeof val === 'string') return `'${val.replace(/'/g, "''")}'`;
            return val;
        }).join(', ');
        
        return `INSERT INTO "${tableName}" (${columns}) VALUES (${values});`;
    }

    generateUpdateSQL(tableName, data, where) {
        const setClause = Object.entries(data).map(([col, val]) => {
            const value = val === null ? 'NULL' : 
                         typeof val === 'string' ? `'${val.replace(/'/g, "''")}'` : val;
            return `"${col}" = ${value}`;
        }).join(', ');
        
        const whereClause = Object.entries(where).map(([col, val]) => {
            const value = val === null ? 'NULL' : 
                         typeof val === 'string' ? `'${val.replace(/'/g, "''")}'` : val;
            return `"${col}" = ${value}`;
        }).join(' AND ');
        
        return `UPDATE "${tableName}" SET ${setClause} WHERE ${whereClause};`;
    }

    generateDeleteSQL(tableName, where) {
        const whereClause = Object.entries(where).map(([col, val]) => {
            const value = val === null ? 'NULL' : 
                         typeof val === 'string' ? `'${val.replace(/'/g, "''")}'` : val;
            return `"${col}" = ${value}`;
        }).join(' AND ');
        
        return `DELETE FROM "${tableName}" WHERE ${whereClause};`;
    }
}

// Initialize table manager
window.tableManager = new TableManager();
