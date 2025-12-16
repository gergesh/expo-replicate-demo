/**
 * WebSQL-compatible wrapper around expo-sqlite
 * This provides the WebSQL API that IndexedDBShim expects
 */
import * as SQLite from "expo-sqlite";

// Cache of open databases
const databases = new Map<string, SQLite.SQLiteDatabase>();

interface SQLResultSetRowList {
  length: number;
  item(index: number): any;
  [index: number]: any;
}

interface SQLResultSet {
  insertId: number;
  rowsAffected: number;
  rows: SQLResultSetRowList;
}

type SQLStatementCallback = (
  transaction: SQLTransaction,
  resultSet: SQLResultSet
) => void;

type SQLStatementErrorCallback = (
  transaction: SQLTransaction,
  error: SQLError
) => boolean;

type SQLTransactionCallback = (transaction: SQLTransaction) => void;
type SQLTransactionErrorCallback = (error: SQLError) => void;
type SQLVoidCallback = () => void;

interface SQLError {
  code: number;
  message: string;
}

class SQLTransaction {
  private db: SQLite.SQLiteDatabase;
  private sqlQueue: Array<{
    sql: string;
    args: any[];
    successCallback?: SQLStatementCallback;
    errorCallback?: SQLStatementErrorCallback;
  }> = [];
  private isReadOnly: boolean;

  constructor(db: SQLite.SQLiteDatabase, isReadOnly: boolean = false) {
    this.db = db;
    this.isReadOnly = isReadOnly;
  }

  executeSql(
    sql: string,
    args?: any[],
    successCallback?: SQLStatementCallback,
    errorCallback?: SQLStatementErrorCallback
  ): void {
    console.log(`[WebSQL-Expo] executeSql queued: ${sql.substring(0, 60)}...`);
    this.sqlQueue.push({
      sql,
      args: args || [],
      successCallback,
      errorCallback,
    });
  }

  getQueueLength(): number {
    return this.sqlQueue.length;
  }

  async _execute(): Promise<void> {
    console.log(`[WebSQL-Expo] Executing ${this.sqlQueue.length} queued statements`);
    for (const item of this.sqlQueue) {
      try {
        const result = await this._executeSingle(
          item.sql,
          item.args
        );
        if (item.successCallback) {
          console.log(`[WebSQL-Expo] Calling statement success callback for: ${item.sql.substring(0, 40)}...`);
          item.successCallback(this, result);
        }
      } catch (error: any) {
        console.error(`[WebSQL-Expo] Statement error for: ${item.sql.substring(0, 40)}...`, error);
        const sqlError: SQLError = {
          code: 0,
          message: error?.message || String(error),
        };
        if (item.errorCallback) {
          const shouldContinue = item.errorCallback(this, sqlError);
          if (!shouldContinue) {
            throw error;
          }
        } else {
          throw error;
        }
      }
    }
    console.log("[WebSQL-Expo] All statements executed successfully");
  }

  private async _executeSingle(sql: string, args: any[]): Promise<SQLResultSet> {
    // Determine if this is a SELECT query
    const trimmedSql = sql.trim().toUpperCase();
    const isSelect = trimmedSql.startsWith("SELECT");

    try {
      if (isSelect) {
        // For SELECT queries, use getAllAsync to get results
        const rows = await this.db.getAllAsync(sql, args);
        console.log(`[WebSQL-Expo] SELECT executed: ${sql.substring(0, 50)}... returned ${rows.length} rows`);
        return this._createResultSet(rows, 0, 0);
      } else {
        // For INSERT/UPDATE/DELETE, use runAsync
        const result = await this.db.runAsync(sql, args);
        console.log(`[WebSQL-Expo] ${trimmedSql.split(' ')[0]} executed: ${sql.substring(0, 50)}... affected ${result.changes} rows`);
        return this._createResultSet(
          [],
          result.lastInsertRowId,
          result.changes
        );
      }
    } catch (e) {
      console.error(`[WebSQL-Expo] SQL error: ${sql.substring(0, 100)}...`, e);
      throw e;
    }
  }

  private _createResultSet(
    rows: any[],
    insertId: number,
    rowsAffected: number
  ): SQLResultSet {
    const rowList: SQLResultSetRowList = {
      length: rows.length,
      item(index: number) {
        return rows[index];
      },
    };

    // Also add numeric indexing
    rows.forEach((row, index) => {
      (rowList as any)[index] = row;
    });

    return {
      insertId,
      rowsAffected,
      rows: rowList,
    };
  }
}

class WebSQLDatabase {
  private db: SQLite.SQLiteDatabase;
  public version: string;

  constructor(db: SQLite.SQLiteDatabase, version: string) {
    this.db = db;
    this.version = version;
  }

  transaction(
    callback: SQLTransactionCallback,
    errorCallback?: SQLTransactionErrorCallback,
    successCallback?: SQLVoidCallback
  ): void {
    console.log("[WebSQL-Expo] transaction() called");
    this._runTransaction(callback, errorCallback, successCallback, false);
  }

  readTransaction(
    callback: SQLTransactionCallback,
    errorCallback?: SQLTransactionErrorCallback,
    successCallback?: SQLVoidCallback
  ): void {
    console.log("[WebSQL-Expo] readTransaction() called");
    this._runTransaction(callback, errorCallback, successCallback, true);
  }

  private _runTransaction(
    callback: SQLTransactionCallback,
    errorCallback: SQLTransactionErrorCallback | undefined,
    successCallback: SQLVoidCallback | undefined,
    isReadOnly: boolean
  ): void {
    const transaction = new SQLTransaction(this.db, isReadOnly);

    // Synchronously collect SQL statements
    console.log("[WebSQL-Expo] Collecting SQL statements from callback...");
    try {
      callback(transaction);
      console.log(`[WebSQL-Expo] Collected ${transaction.getQueueLength()} SQL statements`);
    } catch (e) {
      console.error("[WebSQL-Expo] Error in transaction callback:", e);
      if (errorCallback) {
        errorCallback({ code: 0, message: String(e) });
      }
      return;
    }

    // Execute all statements asynchronously
    // Note: We manually manage transactions instead of using withTransactionAsync
    // because IndexedDBShim expects WebSQL-style transaction semantics
    (async () => {
      try {
        // Begin transaction manually
        console.log("[WebSQL-Expo] BEGIN TRANSACTION");
        await this.db.execAsync("BEGIN TRANSACTION");

        try {
          await transaction._execute();
          // Commit on success
          console.log("[WebSQL-Expo] COMMIT");
          await this.db.execAsync("COMMIT");

          if (successCallback) {
            console.log("[WebSQL-Expo] Calling success callback");
            successCallback();
          }
        } catch (execError) {
          console.error("[WebSQL-Expo] Transaction execution error:", execError);
          // Rollback on error
          try {
            await this.db.execAsync("ROLLBACK");
          } catch (rollbackError) {
            // Ignore rollback errors - transaction may already be rolled back
            console.log("[WebSQL-Expo] Rollback after error (may be expected):", rollbackError);
          }
          throw execError;
        }
      } catch (error: any) {
        console.error("[WebSQL-Expo] Transaction failed:", error);
        if (errorCallback) {
          const sqlError: SQLError = {
            code: 0,
            message: error?.message || String(error),
          };
          errorCallback(sqlError);
        }
      }
    })();
  }
}

/**
 * Opens a WebSQL-compatible database backed by expo-sqlite
 */
export function openDatabase(
  name: string,
  version: string,
  displayName: string,
  estimatedSize: number,
  creationCallback?: (db: WebSQLDatabase) => void
): WebSQLDatabase {
  console.log(`[WebSQL-Expo] openDatabase called: name=${name}, version=${version}`);

  // expo-sqlite uses async API, but WebSQL expects sync return
  // We need to handle this carefully

  let db = databases.get(name);

  if (!db) {
    try {
      // Open synchronously using the sync API
      console.log(`[WebSQL-Expo] Opening new database: ${name}`);
      db = SQLite.openDatabaseSync(name);
      databases.set(name, db);
      console.log(`[WebSQL-Expo] Database opened successfully: ${name}`);
    } catch (e) {
      console.error(`[WebSQL-Expo] Failed to open database: ${name}`, e);
      throw e;
    }
  } else {
    console.log(`[WebSQL-Expo] Using cached database: ${name}`);
  }

  const webSQLDb = new WebSQLDatabase(db, version);

  if (creationCallback) {
    // Call creation callback asynchronously
    setTimeout(() => creationCallback(webSQLDb), 0);
  }

  return webSQLDb;
}

// Export for global installation
export const WebSQL = {
  openDatabase,
};
