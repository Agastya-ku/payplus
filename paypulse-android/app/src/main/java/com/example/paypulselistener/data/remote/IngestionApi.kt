package com.example.paypulselistener.data.remote

import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Body
import retrofit2.http.Header
import retrofit2.http.POST
import java.util.concurrent.TimeUnit

data class SyncRequest(
    val amount: Double,
    val senderName: String?,
    val senderUpiId: String?,
    val senderPhone: String?,
    val upiRefId: String,
    val receiverUpiId: String?,
    val bankName: String?,
    val app: String,
    val description: String?,
    val rawNotification: String,
    val paidAt: Long,
    val deviceId: String,
    val deviceModel: String,
    val packageName: String,
    val isSuspicious: Boolean
)

data class SyncResponse(
    val success: Boolean,
    val transactionId: String?,
    val error: String?
)

interface IngestionApi {
    @POST("api/ingest")
    suspend fun syncPayment(
        @Header("Authorization") authHeader: String,
        @Body request: SyncRequest
    ): Response<SyncResponse>

    companion object {
        fun create(baseUrl: String): IngestionApi {
            val logger = HttpLoggingInterceptor().apply {
                level = HttpLoggingInterceptor.Level.BODY
            }

            val client = OkHttpClient.Builder()
                .addInterceptor(logger)
                .connectTimeout(15, TimeUnit.SECONDS)
                .readTimeout(15, TimeUnit.SECONDS)
                .build()

            return Retrofit.Builder()
                .baseUrl(baseUrl.trimEnd('/') + "/")
                .client(client)
                .addConverterFactory(GsonConverterFactory.create())
                .build()
                .create(IngestionApi::class.java)
        }
    }
}
