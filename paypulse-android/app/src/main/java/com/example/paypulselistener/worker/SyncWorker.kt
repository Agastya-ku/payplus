package com.example.paypulselistener.worker

import android.content.Context
import android.util.Log
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import androidx.work.Constraints
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import com.example.paypulselistener.data.local.AppDatabase
import com.example.paypulselistener.data.local.PreferencesManager
import com.example.paypulselistener.data.repository.IngestionRepository

class SyncWorker(
    context: Context,
    params: WorkerParameters
) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        Log.d("SyncWorker", "Executing transaction sync task...")
        val db = AppDatabase.getDatabase(applicationContext)
        val prefs = PreferencesManager(applicationContext)
        val repo = IngestionRepository(db.transactionDao(), prefs)

        return try {
            val res = repo.syncPendingTransactions()
            if (res.isSuccess) {
                Result.success()
            } else {
                Result.retry()
            }
        } catch (e: Exception) {
            Log.e("SyncWorker", "Error executing sync worker", e)
            Result.retry()
        }
    }

    companion object {
        fun enqueue(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()

            val request = OneTimeWorkRequestBuilder<SyncWorker>()
                .setConstraints(constraints)
                .build()

            WorkManager.getInstance(context).enqueue(request)
        }
    }
}
