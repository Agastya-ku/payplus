package com.example.paypulselistener.data.remote

import java.util.regex.Pattern

data class ParsedNotification(
    val amount: Double,
    val senderName: String?,
    val senderUpiId: String?,
    val upiRefId: String,
    val bankName: String?,
    val appName: String,
    val isSuspicious: Boolean
)

object NotificationParser {
    // Packages
    const val PKG_GPAY = "com.google.android.apps.nbu.paisa.user"
    const val PKG_PHONEPE = "com.phonepe.app"
    const val PKG_PAYTM = "net.one97.paytm"
    const val PKG_BHIM = "in.org.npci.upiapp"
    val OFFICIAL_PACKAGES = setOf(PKG_GPAY, PKG_PHONEPE, PKG_PAYTM, PKG_BHIM)

    // Regex compilation
    private val amountPattern = Pattern.compile("(?:Rs\\.?|INR|₹)\\s*([\\d,]+(?:\\.\\d{1,2})?)", Pattern.CASE_INSENSITIVE)
    private val upiRefPattern = Pattern.compile("(?:Ref|Txn|Reference|ID|UPI Ref|No)\\.?\\s*([A-Za-z0-9]{12,18})", Pattern.CASE_INSENSITIVE)

    fun parse(packageName: String, title: String?, text: String?): ParsedNotification? {
        val rawText = "${title ?: ""} ${text ?: ""}".trim()
        if (rawText.isEmpty()) return null

        val isSuspicious = !OFFICIAL_PACKAGES.contains(packageName) && !isSmsPackage(packageName)
        val appName = getAppName(packageName, isSuspicious)

        val amount = extractAmount(rawText) ?: return null
        val ref = extractUpiRef(rawText) ?: generateFallbackRef(rawText, amount)

        val senderName = extractSenderName(rawText, appName)
        val bankName = extractBankName(rawText)

        return ParsedNotification(
            amount = amount,
            senderName = senderName,
            senderUpiId = null, // Can't reliably parse UPI ID from normal system notifications
            upiRefId = ref,
            bankName = bankName,
            appName = appName,
            isSuspicious = isSuspicious
        )
    }

    private fun isSmsPackage(pkg: String): Boolean {
        return pkg.contains("messaging") || pkg.contains("mms") || pkg.contains("sms") || pkg.contains("telephony")
    }

    private fun getAppName(pkg: String, isSuspicious: Boolean): String {
        return when (pkg) {
            PKG_GPAY -> "GPay"
            PKG_PHONEPE -> "PhonePe"
            PKG_PAYTM -> "Paytm"
            PKG_BHIM -> "BHIM"
            else -> if (isSmsPackage(pkg)) "SMS" else "Unknown ($pkg)"
        }
    }

    private fun extractAmount(text: String): Double? {
        val matcher = amountPattern.matcher(text)
        if (matcher.find()) {
            return try {
                matcher.group(1)?.replace(",", "")?.toDouble()
            } catch (e: Exception) {
                null
            }
        }
        return null
    }

    private fun extractUpiRef(text: String): String? {
        val matcher = upiRefPattern.matcher(text)
        if (matcher.find()) {
            val ref = matcher.group(1)
            if (ref != null && ref.length >= 12) return ref
        }
        
        // Secondary numeric search for 12-digit UPI ref numbers (usually starts with 3, 4, 5, 6)
        val numPattern = Pattern.compile("\\b\\d{12}\\b")
        val numMatcher = numPattern.matcher(text)
        if (numMatcher.find()) {
            return numMatcher.group()
        }
        return null
    }

    private fun extractSenderName(text: String, app: String): String? {
        // Simple name extractor based on typical UPI notification structures
        val lowerText = text.toLowerCase()
        if (lowerText.contains("received from")) {
            val idx = lowerText.indexOf("received from") + 13
            val endIdx = text.indexOf("(", idx).let { if (it != -1) it else text.length }
            return text.substring(idx, endIdx).trim()
        }
        if (lowerText.contains("credited by")) {
            val idx = lowerText.indexOf("credited by") + 11
            val endIdx = text.indexOf("(", idx).let { if (it != -1) it else text.length }
            return text.substring(idx, endIdx).trim()
        }
        return "Unknown Payer"
    }

    private fun extractBankName(text: String): String? {
        val banks = listOf("HDFC", "SBI", "ICICI", "AXIS", "KOTAK", "PNB", "BOB", "CANARA")
        for (bank in banks) {
            if (text.contains(bank, ignoreCase = true)) return bank
        }
        return null
    }

    private fun generateFallbackRef(text: String, amount: Double): String {
        // If ref is missing, generate unique hash from notification details
        val hash = (text.hashCode() + amount.hashCode()).toString()
        return "GEN-" + hash.replace("-", "").padStart(12, '0').take(12)
    }
}
