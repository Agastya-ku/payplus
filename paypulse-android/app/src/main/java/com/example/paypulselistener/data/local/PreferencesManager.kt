package com.example.paypulselistener.data.local

import android.content.Context
import android.content.SharedPreferences
import java.util.UUID

class PreferencesManager(context: Context) {
    private val prefs: SharedPreferences = context.getSharedPreferences("paypulse_prefs", Context.MODE_PRIVATE)

    fun getApiUrl(): String {
        return prefs.getString("api_url", "http://10.0.2.2:3002") ?: "http://10.0.2.2:3002"
    }

    fun setApiUrl(url: String) {
        prefs.edit().putString("api_url", url).apply()
    }

    fun getAuthToken(): String? {
        return prefs.getString("auth_token", null)
    }

    fun setAuthToken(token: String?) {
        prefs.edit().putString("auth_token", token).apply()
    }

    fun getDeviceId(): String {
        var id = prefs.getString("device_id", null)
        if (id == null) {
            id = UUID.randomUUID().toString()
            prefs.edit().putString("device_id", id).apply()
        }
        return id
    }

    fun getDeviceName(): String {
        return prefs.getString("device_name", android.os.Build.MODEL) ?: android.os.Build.MODEL
    }

    fun setDeviceName(name: String) {
        prefs.edit().putString("device_name", name).apply()
    }

    fun isServiceEnabled(): Boolean {
        return prefs.getBoolean("service_enabled", true)
    }

    fun setServiceEnabled(enabled: Boolean) {
        prefs.edit().putBoolean("service_enabled", enabled).apply()
    }
}
