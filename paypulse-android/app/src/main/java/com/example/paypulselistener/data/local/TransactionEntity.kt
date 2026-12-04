package com.example.paypulselistener.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "pending_transactions")
data class TransactionEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0,
    val upiRefId: String,
    val amount: Double,
    val senderName: String?,
    val senderUpiId: String?,
    val senderPhone: String?,
    val receiverUpiId: String?,
    val bankName: String?,
    val appName: String,
    val packageName: String,
    val rawText: String,
    val timestamp: Long,
    val isSuspicious: Boolean,
    val syncAttempts: Int = 0,
    val isSynced: Boolean = false
)
