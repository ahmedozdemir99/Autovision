package com.autovisionx.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import dagger.hilt.android.AndroidEntryPoint

private val AutoVisionDarkColors = darkColorScheme(
    primary = Color(0xFF22D3EE),
    background = Color(0xFF080C12),
    surface = Color(0xFF111824),
    onBackground = Color(0xFFF1F5F9),
    onSurface = Color(0xFFF1F5F9)
)

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(colorScheme = AutoVisionDarkColors) {
                Surface(modifier = Modifier.fillMaxSize()) {
                    AutoVisionPhoneDashboard()
                }
            }
        }
    }
}

@Composable
fun AutoVisionPhoneDashboard() {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF080C12))
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(
            text = "AUTOVISION X",
            style = MaterialTheme.typography.headlineSmall,
            color = Color(0xFF22D3EE),
            fontWeight = FontWeight.Bold
        )
        Text(
            text = "Opel Astra K (R 4.0 IntelliLink) • Android 15 HyperOS İstemcisi",
            style = MaterialTheme.typography.bodyMedium,
            color = Color(0xFF94A3B8)
        )
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            ModuleSummaryCard(
                title = "Medya & Radyo",
                subtitle = "Media3 ExoPlayer + Android Auto",
                modifier = Modifier.weight(1f)
            )
            ModuleSummaryCard(
                title = "Canlı TV (IPTV)",
                subtitle = "Yalnızca park modunda",
                modifier = Modifier.weight(1f)
            )
        }
        Spacer(modifier = Modifier.height(4.dp))
        ModuleSummaryCard(
            title = "OBD-II Salt Okunur",
            subtitle = "ELM327 Bluetooth bağlantısı bekleniyor",
            modifier = Modifier.fillMaxWidth()
        )
    }
}

@Composable
private fun ModuleSummaryCard(
    title: String,
    subtitle: String,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier,
        colors = CardDefaults.cardColors(containerColor = Color(0xFF111824))
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(text = title, color = Color(0xFFF1F5F9), fontWeight = FontWeight.SemiBold)
            Spacer(modifier = Modifier.height(6.dp))
            Text(text = subtitle, color = Color(0xFF94A3B8), style = MaterialTheme.typography.bodySmall)
        }
    }
}
