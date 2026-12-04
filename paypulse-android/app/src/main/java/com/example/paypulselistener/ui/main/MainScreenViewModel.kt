package com.example.paypulselistener.ui.main

import android.app.Application
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.PowerManager
import android.provider.Settings
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.paypulselistener.data.local.AppDatabase
import com.example.paypulselistener.data.local.PreferencesManager
import com.example.paypulselistener.data.local.TransactionEntity
import com.example.paypulselistener.data.repository.IngestionRepository
import com.example.paypulselistener.worker.SyncWorker
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class MainScreenViewModel(application: Application) : AndroidViewModel(application) {
    private val db = AppDatabase.getDatabase(application)
    private val prefs = PreferencesManager(application)
    private val repository = IngestionRepository(db.transactionDao(), prefs)

    val transactions: StateFlow<List<TransactionEntity>> = repository.allTransactions
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    fun getApiUrl() = prefs.getApiUrl()
    fun setApiUrl(url: String) = prefs.setApiUrl(url)

    fun getAuthToken() = prefs.getAuthToken() ?: ""
    fun setAuthToken(token: String) = prefs.setAuthToken(token.ifBlank { null })

    fun isServiceEnabled() = prefs.isServiceEnabled()
    fun setServiceEnabled(enabled: Boolean) = prefs.setServiceEnabled(enabled)

    fun forceSync() {
        viewModelScope.launch {
            SyncWorker.enqueue(getApplication())
        }
    }

    fun isNotificationListenerEnabled(context: Context): Boolean {
        val cn = ComponentName(context, "com.example.paypulselistener.service.NotificationIngestionService")
        val flat = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners")
        return flat != null && flat.contains(cn.flattenToString())
    }

    fun openNotificationListenerSettings(context: Context) {
        val intent = Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS")
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
    }

    fun isIgnoringBatteryOptimizations(context: Context): Boolean {
        val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        return pm.isIgnoringBatteryOptimizations(context.packageName)
    }

    fun requestDisableBatteryOptimizations(context: Context) {
        val intent = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
    }
}
