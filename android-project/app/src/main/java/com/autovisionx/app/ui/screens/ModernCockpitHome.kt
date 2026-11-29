package com.autovisionx.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

private val cockpitBg = Color(0xFF0B111C)
private val cockpitCard = Color(0xFF1A2638)
private val cockpitCyan = Color(0xFF42CFFF)

@Composable
private fun CockpitAction(title: String, subtitle: String, symbol: String, color: Color,
                          modifier: Modifier = Modifier, onClick: () -> Unit) {
    Card(modifier = modifier.clickable(onClick = onClick),
        colors = CardDefaults.cardColors(containerColor = cockpitCard),
        shape = RoundedCornerShape(18.dp)) {
        Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(Modifier.size(44.dp).background(color, RoundedCornerShape(12.dp)), contentAlignment = Alignment.Center) {
                Text(symbol, color = Color.White, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            }
            Text(title, color = Color.White, style = MaterialTheme.typography.titleMedium)
            Text(subtitle, color = Color(0xFFAFBFD0), style = MaterialTheme.typography.bodySmall)
        }
    }
}

@Composable
fun ModernCockpitHome(
    parked: Boolean,
    playing: String?,
    onNavigation: () -> Unit,
    onPlayPause: () -> Unit,
    onYouTube: () -> Unit,
    onTv: () -> Unit,
    onRadio: () -> Unit,
    onObd: () -> Unit,
    onWhatsApp: () -> Unit,
    onCall: () -> Unit,
    onAutoMusic: () -> Unit,
    onSpeak: () -> Unit,
    onCommands: () -> Unit
) {
    BoxWithConstraints(Modifier.fillMaxSize().background(cockpitBg)) {
        val wide = maxWidth >= 650.dp
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("AUTOVISION X", color = cockpitCyan, style = MaterialTheme.typography.titleLarge)
                    Text(if (parked) "● PARK MODU" else "● PARK ONAYI BEKLENİYOR",
                        color = if (parked) cockpitCyan else Color(0xFFF0B34F))
                }
            }
            item {
                if (wide) {
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        CockpitHeaderPanel("NAVİGASYON", "Haritayı aç", "⌖", Modifier.weight(1.6f), onNavigation)
                        CockpitHeaderPanel("ŞİMDİ ÇALIYOR", playing ?: "Müzik merkezi", "♫", Modifier.weight(1f), onPlayPause)
                    }
                } else {
                    CockpitHeaderPanel("NAVİGASYON", "Haritayı aç", "⌖", Modifier.fillMaxWidth(), onNavigation)
                }
            }
            if (!wide) item {
                CockpitHeaderPanel("ŞİMDİ ÇALIYOR", playing ?: "Müzik merkezi", "♫", Modifier.fillMaxWidth(), onPlayPause)
            }
            item {
                if (wide) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        CockpitAction("YouTube", "Video merkezi", "▶", Color(0xFFF04455), Modifier.weight(1f), onYouTube)
                        CockpitAction("Canlı TV", "IPTV · M3U", "▣", Color(0xFF8761E8), Modifier.weight(1f), onTv)
                        CockpitAction("Radyo", "İnternet radyosu", "◉", Color(0xFF20B79B), Modifier.weight(1f), onRadio)
                        CockpitAction("Araç", "OBD-II", "◷", Color(0xFFF3AD46), Modifier.weight(1f), onObd)
                    }
                } else {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        CockpitAction("YouTube", "Video", "▶", Color(0xFFF04455), Modifier.weight(1f), onYouTube)
                        CockpitAction("Canlı TV", "IPTV", "▣", Color(0xFF8761E8), Modifier.weight(1f), onTv)
                    }
                }
            }
            if (!wide) item {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CockpitAction("Radyo", "İnternet", "◉", Color(0xFF20B79B), Modifier.weight(1f), onRadio)
                    CockpitAction("Araç", "OBD-II", "◷", Color(0xFFF3AD46), Modifier.weight(1f), onObd)
                }
            }
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CockpitAction("WhatsApp", "Mesajlar", "✉", Color(0xFF22B96C), Modifier.weight(1f), onWhatsApp)
                    CockpitAction("Arama", "Telefon rehberi", "☎", Color(0xFF388FE8), Modifier.weight(1f), onCall)
                    if (wide) CockpitAction("AutoMusic", "Müzik uygulaması", "♫", Color(0xFF7358D9), Modifier.weight(1f), onAutoMusic)
                }
            }
            if (!wide) item {
                CockpitAction("AutoMusic", "Müzik uygulaması", "♫", Color(0xFF7358D9), Modifier.fillMaxWidth(), onAutoMusic)
            }
            item {
                Card(colors = CardDefaults.cardColors(containerColor = cockpitCard)) {
                    Column(Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("OTO • SESLİ YARDIMCI", color = cockpitCyan, fontWeight = FontWeight.Bold)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(onClick = onSpeak, modifier = Modifier.weight(1f)) { Text("🎙 Oto ile Konuş") }
                            OutlinedButton(onClick = onCommands, modifier = Modifier.weight(1f)) { Text("Komutlar") }
                        }
                    }
                }
            }
            item {
                Text("Opel Astra K   •   " + if (parked) "PARK MODU" else "Video için park onayı gerekli",
                    color = Color(0xFFAFBFD0), modifier = Modifier.padding(8.dp))
            }
        }
    }
}

@Composable
private fun CockpitHeaderPanel(title: String, subtitle: String, symbol: String, modifier: Modifier, onClick: () -> Unit) {
    Card(modifier = modifier.height(140.dp).clickable(onClick = onClick),
        colors = CardDefaults.cardColors(containerColor = cockpitCard), shape = RoundedCornerShape(18.dp)) {
        Column(Modifier.fillMaxSize().padding(18.dp), verticalArrangement = Arrangement.SpaceBetween) {
            Text(title, color = cockpitCyan, fontWeight = FontWeight.Bold)
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                Text(symbol, color = cockpitCyan, style = MaterialTheme.typography.headlineLarge)
                Text(subtitle, color = Color.White, style = MaterialTheme.typography.titleMedium)
            }
        }
    }
}
