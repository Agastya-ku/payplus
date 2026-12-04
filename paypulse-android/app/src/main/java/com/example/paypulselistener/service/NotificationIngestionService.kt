package com.example.paypulselistener.service

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.content.Intent
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.util.Log
import androidx.core.app.NotificationCompat
import com.example.paypulselistener.MainActivity
import com.example.paypulselistener.data.local.AppDatabase
import com.example.paypulselistener.data.local.PreferencesManager
import com.example.paypulselistener.data.local.TransactionEntity
import com.example.paypulselistener.data.remote.NotificationParser
import com.example.paypulselistener.data.repository.IngestionRepository
import com.example.paypulselistener.worker.SyncWorker
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class NotificationIngestionService : NotificationListenerService() {
    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private lateinit var prefs: PreferencesManager
    private lateinit var repo: IngestionRepository

    override fun onCreate() {
        super.onCreate()
        Log.d("NotificationService", "NotificationIngestionService started")
        prefs = PreferencesManager(applicationContext)
        val db = AppDatabase.getDatabase(applicationContext)
        repo = IngestionRepository(db.transactionDao(), prefs)
        startForegroundService()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        super.onNotificationPosted(sbn)
        if (sbn == null || !prefs.isServiceEnabled()) return

        val packageName = sbn.packageName
        val notification = sbn.notification
        val extras = notification.extras

        val title = extras.getString(Notification.EXTRA_TITLE)
        val text = extras.getString(Notification.EXTRA_TEXT) ?: extras.getCharSequence(Notification.EXTRA_TEXT)?.toString()

        Log.d("NotificationService", "Notification posted from: $packageName, title: $title, text: $text")

        // Parse notification
        val parsed = NotificationParser.parse(packageName, title, text) ?: return

        Log.d("NotificationService", "Successfully parsed UPI payment: ₹${parsed.amount} via ${parsed.appName}")

        // Save transaction to local database and sync
        serviceScope.launch {
            val entity = TransactionEntity(
                upiRefId = parsed.upiRefId,
                amount = parsed.amount,
                senderName = parsed.senderName,
                senderUpiId = parsed.senderUpiId,
                senderPhone = null,
                receiverUpiId = null,
                bankName = parsed.bankName,
                appName = parsed.appName,
                packageName = packageName,
                rawText = text ?: "",
                timestamp = sbn.postTime,
                isSuspicious = parsed.isSuspicious
            )

            val isNew = repo.saveTransaction(entity)
            if (isNew) {
                // Instantly enqueue a sync worker
                SyncWorker.enqueue(applicationContext)
            }
        }
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification?) {
        super.onNotificationRemoved(sbn)
    }

    private fun startForegroundService() {
        val channelId = "payplus_listener_service"
        val channelName = "PayPlus Notification Service"
        
        val channel = NotificationChannel(
            channelId,
            channelName,
            NotificationManager.IMPORTANCE_LOW
        )
        val manager = getSystemService(NotificationManager::class.java)
        manager?.createNotificationChannel(channel)

        val intent = Intent(this, MainActivity::class.java)
        val pendingIntent = PendingIntent.getActivity(
            this,
            0,
            intent,
            PendingIntent.FLAG_IMMUTABLE
        )

        val foregroundNotification = NotificationCompat.Builder(this, channelId)
            .setContentTitle("PayPlus Active Listener")
            .setContentText("Monitoring UPI payment notifications...")
            .setSmallIcon(android.R.drawable.ic_lock_idle_lock) // Standard fallback icon
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .build()

        startForeground(1, foregroundNotification)
    }
}
