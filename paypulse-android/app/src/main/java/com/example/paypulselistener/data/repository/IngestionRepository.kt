package com.example.paypulselistener.data.repository

import android.util.Log
import com.example.paypulselistener.data.local.TransactionDao
import com.example.paypulselistener.data.local.TransactionEntity
import com.example.paypulselistener.data.local.PreferencesManager
import com.example.paypulselistener.data.remote.IngestionApi
import com.example.paypulselistener.data.remote.SyncRequest
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.withContext

class IngestionRepository(
    private val dao: TransactionDao,
    private val prefs: PreferencesManager
) {
    val allTransactions: Flow<List<TransactionEntity>> = dao.getAllTransactionsFlow()

    suspend fun saveTransaction(tx: TransactionEntity): Boolean = withContext(Dispatchers.IO) {
        if (dao.isTransactionDuplicate(tx.upiRefId)) {
            Log.d("IngestionRepository", "Skipping duplicate transaction: ${tx.upiRefId}")
            return@withContext false
        }
        val id = dao.insertTransaction(tx)
        Log.d("IngestionRepository", "Saved offline transaction ID: $id")
        return@withContext true
    }

    suspend fun syncPendingTransactions(): Result<Unit> = withContext(Dispatchers.IO) {
        val token = prefs.getAuthToken() ?: return@withContext Result.failure(Exception("No authorization token"))
        val pending = dao.getPendingTransactions()
        
        if (pending.isEmpty()) return@withContext Result.success(Unit)

        val api = IngestionApi.create(prefs.getApiUrl())
        var successCount = 0

        for (tx in pending) {
            try {
                val req = SyncRequest(
                    amount = tx.amount,
                    senderName = tx.senderName,
                    senderUpiId = tx.senderUpiId,
                    senderPhone = tx.senderPhone,
                    upiRefId = tx.upiRefId,
                    receiverUpiId = tx.receiverUpiId,
                    bankName = tx.bankName,
                    app = tx.appName,
                    description = null,
                    rawNotification = tx.rawText,
                    paidAt = tx.timestamp,
                    deviceId = prefs.getDeviceId(),
                    deviceModel = prefs.getDeviceName(),
                    packageName = tx.packageName,
                    isSuspicious = tx.isSuspicious
                )

                val res = api.syncPayment("Bearer $token", req)
                if (res.isSuccessful && res.body()?.success == true) {
                    dao.updateTransaction(tx.copy(isSynced = true, syncAttempts = tx.syncAttempts + 1))
                    successCount++
                } else {
                    dao.updateTransaction(tx.copy(syncAttempts = tx.syncAttempts + 1))
                    Log.e("IngestionRepository", "Sync failed for ref ${tx.upiRefId}: ${res.errorBody()?.string()}")
                }
            } catch (e: Exception) {
                dao.updateTransaction(tx.copy(syncAttempts = tx.syncAttempts + 1))
                Log.e("IngestionRepository", "Network exception syncing ref ${tx.upiRefId}", e)
            }
        }

        // Clean older synced records
        dao.pruneSyncedTransactions(System.currentTimeMillis() - 7 * 24 * 60 * 60 * 1000)

        if (successCount == pending.size) {
            Result.success(Unit)
        } else {
            Result.failure(Exception("Failed to sync some transactions (${pending.size - successCount} remaining)"))
        }
    }
}
