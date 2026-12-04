package com.example.paypulselistener.ui.main

import android.os.Build
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation3.runtime.NavKey
import com.example.paypulselistener.data.local.TransactionEntity
import java.text.SimpleDateFormat
import java.util.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MainScreen(
    onItemClick: (NavKey) -> Unit,
    modifier: Modifier = Modifier,
    viewModel: MainScreenViewModel = viewModel()
) {
    val context = LocalContext.current
    val transactions by viewModel.transactions.collectAsState()

    var apiUrl by remember { mutableStateOf(viewModel.getApiUrl()) }
    var authToken by remember { mutableStateOf(viewModel.getAuthToken()) }
    var serviceEnabled by remember { mutableStateOf(viewModel.isServiceEnabled()) }

    var isListenerEnabled by remember { mutableStateOf(viewModel.isNotificationListenerEnabled(context)) }
    var isBatteryOptDisabled by remember { mutableStateOf(viewModel.isIgnoringBatteryOptimizations(context)) }

    // Periodically update permission statuses when UI is focused
    LaunchedEffect(Unit) {
        while (true) {
            isListenerEnabled = viewModel.isNotificationListenerEnabled(context)
            isBatteryOptDisabled = viewModel.isIgnoringBatteryOptimizations(context)
            kotlinx.coroutines.delay(2000)
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("PayPulse Listener", fontWeight = FontWeight.Bold) },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.secondaryContainer,
                    titleContentColor = MaterialTheme.colorScheme.onSecondaryContainer
                )
            )
        }
    ) { paddingValues ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Configuration Card
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Column(modifier = Modifier.padding(16.dp).fillMaxWidth()) {
                        Text("Server Configuration", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                        Spacer(modifier = Modifier.height(8.dp))

                        OutlinedTextField(
                            value = apiUrl,
                            onValueChange = {
                                apiUrl = it
                                viewModel.setApiUrl(it)
                            },
                            label = { Text("API Ingestion URL") },
                            modifier = Modifier.fillMaxWidth()
                        )

                        Spacer(modifier = Modifier.height(8.dp))

                        OutlinedTextField(
                            value = authToken,
                            onValueChange = {
                                authToken = it
                                viewModel.setAuthToken(it)
                            },
                            label = { Text("Supabase JWT Auth Token") },
                            modifier = Modifier.fillMaxWidth()
                        )

                        Spacer(modifier = Modifier.height(12.dp))

                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Active Listener Service", fontWeight = FontWeight.Medium)
                            Spacer(modifier = Modifier.weight(1f))
                            Switch(
                                checked = serviceEnabled,
                                onCheckedChange = {
                                    serviceEnabled = it
                                    viewModel.setServiceEnabled(it)
                                }
                            )
                        }
                    }
                }
            }

            // Permissions Card
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Column(modifier = Modifier.padding(16.dp).fillMaxWidth()) {
                        Text("Required Permissions", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                        Spacer(modifier = Modifier.height(8.dp))

                        // Notification Listener Permission
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Notification Access", fontWeight = FontWeight.Medium)
                                Text(
                                    if (isListenerEnabled) "Granted" else "Requires permission",
                                    fontSize = 12.sp,
                                    color = if (isListenerEnabled) Color(0xFF10B981) else Color.Red
                                )
                            }
                            if (!isListenerEnabled) {
                                Button(
                                    onClick = { viewModel.openNotificationListenerSettings(context) },
                                    colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
                                ) {
                                    Text("Grant")
                                }
                            }
                        }

                        Spacer(modifier = Modifier.height(8.dp))

                        // Battery optimization Permission
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Ignore Battery Optimization", fontWeight = FontWeight.Medium)
                                Text(
                                    if (isBatteryOptDisabled) "Active (No limits)" else "Highly recommended",
                                    fontSize = 12.sp,
                                    color = if (isBatteryOptDisabled) Color(0xFF10B981) else Color.Yellow
                                )
                            }
                            if (!isBatteryOptDisabled) {
                                Button(
                                    onClick = { viewModel.requestDisableBatteryOptimizations(context) },
                                    colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
                                ) {
                                    Text("Allow")
                                }
                            }
                        }
                    }
                }
            }

            // Quick Actions
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Button(
                        onClick = { viewModel.forceSync() },
                        modifier = Modifier.weight(1f),
                        colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
                    ) {
                        Text("Force Sync Queue")
                    }
                }
            }

            // Recent Transactions Title
            item {
                Text("Recent Intercepted Payments", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
            }

            // Transactions list
            if (transactions.isEmpty()) {
                item {
                    Box(
                        modifier = Modifier.fillMaxWidth().padding(32.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text("No notifications intercepted yet", color = Color.Gray, fontSize = 14.sp)
                    }
                }
            } else {
                items(transactions) { tx ->
                    val sdf = SimpleDateFormat("dd MMM, hh:mm a", Locale.getDefault())
                    val dateStr = sdf.format(Date(tx.timestamp))

                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(
                            containerColor = if (tx.isSuspicious) Color(0xFFFEE2E2) else MaterialTheme.colorScheme.surface
                        )
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp).fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(tx.senderName ?: "UPI Payer", fontWeight = FontWeight.Bold, color = if (tx.isSuspicious) Color.Red else Color.Unspecified)
                                Text(
                                    text = "Ref: ${tx.upiRefId} • $dateStr",
                                    fontSize = 12.sp,
                                    color = Color.Gray
                                )
                            }
                            Column(horizontalAlignment = Alignment.End) {
                                Text(
                                    text = "₹${tx.amount}",
                                    fontWeight = FontWeight.Bold,
                                    color = Color(0xFF10B981),
                                    fontSize = 16.sp
                                )
                                Text(
                                    text = if (tx.isSynced) "Synced" else "Pending",
                                    fontSize = 10.sp,
                                    color = if (tx.isSynced) Color(0xFF10B981) else Color.Red,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
