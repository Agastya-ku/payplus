package com.example.paypulselistener.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface TransactionDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTransaction(transaction: TransactionEntity): Long

    @Query("SELECT * FROM pending_transactions WHERE isSynced = 0 ORDER BY timestamp ASC")
    suspend fun getPendingTransactions(): List<TransactionEntity>

    @Query("SELECT * FROM pending_transactions ORDER BY timestamp DESC LIMIT 50")
    fun getAllTransactionsFlow(): Flow<List<TransactionEntity>>

    @Update
    suspend fun updateTransaction(transaction: TransactionEntity)

    @Query("DELETE FROM pending_transactions WHERE isSynced = 1 AND timestamp < :olderThan")
    suspend fun pruneSyncedTransactions(olderThan: Long)

    @Query("SELECT EXISTS(SELECT 1 FROM pending_transactions WHERE upiRefId = :upiRefId LIMIT 1)")
    suspend fun isTransactionDuplicate(upiRefId: String): Boolean
}
