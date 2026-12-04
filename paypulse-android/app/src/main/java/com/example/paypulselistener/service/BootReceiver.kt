package com.example.paypulselistener.service

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import com.example.paypulselistener.data.local.PreferencesManager
import com.example.paypulselistener.worker.SyncWorker

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context?, intent: Intent?) {
        if (context == null || intent == null) return

        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            Log.d("BootReceiver", "Device boot completed. Restarting services...")
            
            val prefs = PreferencesManager(context)
            if (prefs.isServiceEnabled()) {
                val serviceIntent = Intent(context, NotificationIngestionService::class.java)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(serviceIntent)
                } else {
                    context.startService(serviceIntent)
                }
                
                // Trigger background sync task
                SyncWorker.enqueue(context)
            }
        }
    }
}
