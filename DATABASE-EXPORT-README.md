# A3cend LMS Database Export/Import Guide

This guide explains how to export the entire A3cend LMS database with all data and import it into a remix version of the application.

## Available Scripts

This package includes several scripts to handle different export/import scenarios:

1. **PostgreSQL Export/Import (Recommended)**
   - `export-database.js` - Exports using pg_dump (SQL format)
   - `import-database.js` - Imports using psql

2. **Drizzle ORM Export/Import (Alternative)**
   - `export-database-drizzle.js` - Exports using Drizzle ORM (JSON format)
   - `import-database-drizzle.js` - Imports using Drizzle ORM

## Prerequisites

- Node.js installed
- PostgreSQL client tools (for method 1)
- Database connection details (automatically loaded from environment)

## Method 1: Using PostgreSQL Tools (pg_dump/psql)

This is the recommended method as it preserves all database constraints, indexes, and relationships.

### Exporting the Database

1. Ensure PostgreSQL client tools are installed (pg_dump)
2. Make sure your environment variables are set correctly:
   - `PGHOST` - Database host
   - `PGPORT` - Database port
   - `PGDATABASE` - Database name
   - `PGUSER` - Database user
   - `PGPASSWORD` - Database password

3. Run the export script:
   ```
   node export-database.js
   ```

4. The script will create a file called `a3cend-database-export.sql`

### Importing the Database

1. In your remix environment, create a new PostgreSQL database
2. Set the environment variables for the new database
3. Run the import script:
   ```
   node import-database.js
   ```

## Method 2: Using Drizzle ORM

This method is useful when PostgreSQL client tools are not available or when you need more control over the import process.

### Exporting the Database

1. Run the Drizzle export script:
   ```
   node export-database-drizzle.js
   ```

2. The script will create a file called `a3cend-database-export.json`

### Importing the Database

1. In your remix environment, ensure you have the same Drizzle schema structure
2. Copy the `a3cend-database-export.json` file to your remix environment
3. Run the Drizzle import script:
   ```
   node import-database-drizzle.js
   ```

## Troubleshooting

### Export Issues

- **Error: pg_dump command not found** - Install PostgreSQL client tools or use the Drizzle method
- **Error: Connection refused** - Check your database connection details
- **Empty export file** - Ensure you have permissions to access all tables

### Import Issues

- **Error: Syntax error in SQL** - Ensure your PostgreSQL versions are compatible
- **Error: Table already exists** - The script includes DROP statements, but you might need to clean the database first
- **Error: Foreign key constraint violation** - The import order might need adjustment

## Creating a Clean Database

If you're setting up a completely new environment:

1. Create a new PostgreSQL database:
   ```
   createdb a3cend
   ```

2. Set up the schema using Drizzle migrations:
   ```
   npm run db:push
   ```

3. Import the data:
   ```
   node import-database.js
   ```

## Notes

- The export includes all database objects including tables, indexes, constraints, and data
- In the remix environment, ensure you have the same database schema structure
- For large databases, the export/import process might take some time
- Consider scheduling regular database backups using these scripts