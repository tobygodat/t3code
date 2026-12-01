package com.margelo.nitro.app.database

import android.database.Cursor
import android.database.sqlite.SQLiteCursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteProgram
import android.util.Base64
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.AndroidHost
import java.io.File
import java.util.concurrent.Executors
import org.json.JSONArray
import org.json.JSONObject

class HybridDatabase(name: String) : HybridDatabaseSpec() {
  // SQLiteDatabase transactions belong to the calling thread, so every call runs on this one.
  private val executor = Executors.newSingleThreadExecutor()
  private var database: SQLiteDatabase?

  init {
    // Same location as expo-sqlite, so the React Native app's cache survives the switch.
    val directory = File(AndroidHost.context.filesDir, "SQLite").apply { mkdirs() }
    database = SQLiteDatabase.openOrCreateDatabase(File(directory, name), null)
  }

  override fun execute(sql: String): Promise<Unit> = Promise.parallel(executor) {
    val db = open()
    // rawQuery accepts statements that return rows, such as PRAGMA journal_mode, unlike execSQL.
    for (statement in splitStatements(sql)) {
      db.rawQuery(statement, null).use { cursor -> while (cursor.moveToNext()) Unit }
    }
  }

  override fun query(sql: String, paramsJson: String): Promise<String> = Promise.parallel(executor) {
    val params = params(paramsJson)
    val factory = SQLiteDatabase.CursorFactory { _, driver, table, query ->
      bind(query, params)
      SQLiteCursor(driver, table, query)
    }
    val rows = JSONArray()
    open().rawQueryWithFactory(factory, sql, null, null).use { cursor ->
      while (cursor.moveToNext()) {
        val row = JSONObject()
        for (column in 0 until cursor.columnCount) row.put(cursor.getColumnName(column), value(cursor, column))
        rows.put(row)
      }
    }
    rows.toString()
  }

  override fun run(sql: String, paramsJson: String): Promise<Double> = Promise.parallel(executor) {
    open().compileStatement(sql).use { statement ->
      bind(statement, params(paramsJson))
      statement.executeUpdateDelete().toDouble()
    }
  }

  override fun beginTransaction(): Promise<Unit> = Promise.parallel(executor) { open().beginTransaction() }

  override fun commit(): Promise<Unit> = Promise.parallel(executor) {
    val db = open()
    db.setTransactionSuccessful()
    db.endTransaction()
  }

  override fun rollback(): Promise<Unit> = Promise.parallel(executor) { open().endTransaction() }

  override fun close(): Promise<Unit> = Promise.parallel(executor) {
    database?.close()
    database = null
  }

  private fun open(): SQLiteDatabase = database ?: throw IllegalStateException("The database is closed.")

  companion object : HybridDatabaseSpec.Companion {
    override fun constructor(name: String) = HybridDatabase(name)

    private fun params(paramsJson: String): List<Any?> {
      val array = JSONArray(paramsJson)
      return List(array.length()) { index -> if (array.isNull(index)) null else array.get(index) }
    }

    private fun bind(program: SQLiteProgram, params: List<Any?>) {
      params.forEachIndexed { offset, param ->
        val index = offset + 1
        when (param) {
          null -> program.bindNull(index)
          is Boolean -> program.bindLong(index, if (param) 1 else 0)
          is Int -> program.bindLong(index, param.toLong())
          is Long -> program.bindLong(index, param)
          is Number -> program.bindDouble(index, param.toDouble())
          is String -> program.bindString(index, param)
          else -> throw IllegalArgumentException("Unsupported SQLite parameter at position $index.")
        }
      }
    }

    private fun value(cursor: Cursor, column: Int): Any = when (cursor.getType(column)) {
      Cursor.FIELD_TYPE_INTEGER -> cursor.getLong(column)
      Cursor.FIELD_TYPE_FLOAT -> cursor.getDouble(column)
      Cursor.FIELD_TYPE_STRING -> cursor.getString(column)
      Cursor.FIELD_TYPE_BLOB -> Base64.encodeToString(cursor.getBlob(column), Base64.NO_WRAP)
      else -> JSONObject.NULL
    }

    private fun splitStatements(sql: String): List<String> {
      val statements = mutableListOf<String>()
      var start = 0
      var quote: Char? = null
      for ((index, char) in sql.withIndex()) {
        if (quote != null) {
          if (char == quote) quote = null
        } else if (char == '\'' || char == '"') {
          quote = char
        } else if (char == ';') {
          sql.substring(start, index).trim().takeIf { it.isNotEmpty() }?.let(statements::add)
          start = index + 1
        }
      }
      sql.substring(start).trim().takeIf { it.isNotEmpty() }?.let(statements::add)
      return statements
    }
  }
}
