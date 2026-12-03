package com.autovisionx.app.ui.screens

import android.view.ViewGroup
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Cable
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.DirectionsCar
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material.icons.rounded.LiveTv
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Navigation
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Radio
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.StarBorder
import androidx.compose.material3.Button
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import android.view.WindowManager
import androidx.compose.ui.window.DialogWindowProvider
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.ui.PlayerView
import com.autovisionx.app.core.model.MediaEngineType
import com.autovisionx.app.core.model.ObdReadOnlySnapshot
import com.autovisionx.app.core.model.PlaybackUiState
import com.autovisionx.app.core.model.RadioStation
import com.autovisionx.app.core.model.VehicleDriveState
import com.autovisionx.app.data.local.ChannelEntity
import com.autovisionx.app.data.preferences.UserPreferences
import com.autovisionx.app.media.PhoneMusicLibrary
import com.autovisionx.app.media.PlaybackEngine
import com.autovisionx.app.ui.theme.AutoVisionThemes
import androidx.lifecycle.compose.LifecycleResumeEffect
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.videolan.libvlc.util.VLCVideoLayout

enum class CockpitTab(val label: String, val icon: ImageVector) {
    HOME("Ana Sayfa", Icons.Rounded.Home),
    TV("Canlı TV", Icons.Rounded.LiveTv),
    RADIO("Radyo", Icons.Rounded.Radio),
    OBD("OBD-II", Icons.Rounded.DirectionsCar),
    CONNECTION("Bağlantı", Icons.Rounded.Cable)
}

@Composable
fun CockpitTopBar(
    driveState: VehicleDriveState,
    isDark: Boolean,
    onToggleThemeMode: () -> Unit,
    onToggleParkConfirm: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(MaterialTheme.colorScheme.surface)
            .padding(horizontal = 12.dp, vertical = 5.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column {
            Text(
                text = "AUTOVISION X",
                style = MaterialTheme.typography.titleSmall,
                color = MaterialTheme.colorScheme.primary,
                fontWeight = FontWeight.Bold
            )
        }

        Row(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            val parkColor = when (driveState) {
                VehicleDriveState.PARKED -> Color(0xFF10B981)
                VehicleDriveState.DRIVING -> Color(0xFFF43F5E)
                VehicleDriveState.UNKNOWN -> Color(0xFFF59E0B)
            }
            val parkLabel = when (driveState) {
                VehicleDriveState.PARKED -> "PARK"
                VehicleDriveState.DRIVING -> "SÜRÜŞ"
                VehicleDriveState.UNKNOWN -> "PARK?"
            }

            OutlinedButton(
                onClick = onToggleParkConfirm,
                border = BorderStroke(1.dp, parkColor.copy(alpha = 0.5f)),
                contentPadding = PaddingValues(horizontal = 9.dp, vertical = 2.dp)
            ) {
                Text(
                    text = parkLabel,
                    style = MaterialTheme.typography.labelSmall,
                    color = parkColor,
                    fontWeight = FontWeight.SemiBold
                )
            }

            IconButton(onClick = onToggleThemeMode) {
                Icon(
                    imageVector = if (isDark) Icons.Rounded.LightMode else Icons.Rounded.DarkMode,
                    contentDescription = "Tema Modu",
                    tint = MaterialTheme.colorScheme.onSurface
                )
            }
        }
    }
}

@Composable
fun HomeCockpitScreen(
    driveState: VehicleDriveState,
    playback: PlaybackUiState,
    prefs: UserPreferences,
    channelCount: Int,
    obd: ObdReadOnlySnapshot,
    onSelectTab: (CockpitTab) -> Unit,
    onTogglePlayPause: () -> Unit,
    onSelectTheme: (String) -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Card(
                    modifier = Modifier.weight(1.3f),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Rounded.Navigation,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "Navigasyon & Araç Durumu",
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                        Text(
                            text = when (driveState) {
                                VehicleDriveState.PARKED -> "Araç park konumunda doğrulandı. Tüm telefon multimedya özellikleri açık."
                                VehicleDriveState.DRIVING -> "Araç hareket halinde. Dikkat güvenliği için video akışları kilitli."
                                VehicleDriveState.UNKNOWN -> "Park sensörü doğrulanmadı; video modülleri güvenli kapalı."
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.75f)
                        )
                    }
                }

                Card(
                    modifier = Modifier.weight(1f),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text(
                            text = "ŞİMDİ ÇALIYOR",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Text(
                            text = playback.activeTitle ?: "Aktif yayın yok",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.SemiBold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = playback.activeSubtitle ?: playback.engine.displayName,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f),
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Button(
                            onClick = onTogglePlayPause,
                            enabled = playback.activeUrl != null,
                            colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
                        ) {
                            Icon(
                                imageVector = if (playback.isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                                contentDescription = null
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(if (playback.isPlaying) "Duraklat" else "Oynat")
                        }
                    }
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                DashboardTile(
                    title = "Canlı TV (IPTV)",
                    subtitle = "$channelCount kanal · Park kilidi",
                    icon = Icons.Rounded.LiveTv,
                    modifier = Modifier.weight(1f),
                    onClick = { onSelectTab(CockpitTab.TV) }
                )
                DashboardTile(
                    title = "İnternet Radyosu",
                    subtitle = "MediaLibraryService",
                    icon = Icons.Rounded.Radio,
                    modifier = Modifier.weight(1f),
                    onClick = { onSelectTab(CockpitTab.RADIO) }
                )
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                DashboardTile(
                    title = "Araç OBD-II",
                    subtitle = if (obd.connected) "ELM327 Bağlı" else "Bağlı değil (Salt-okunur)",
                    icon = Icons.Rounded.DirectionsCar,
                    modifier = Modifier.weight(1f),
                    onClick = { onSelectTab(CockpitTab.OBD) }
                )
                DashboardTile(
                    title = "Bağlantı Merkezi",
                    subtitle = "Android Auto & DHU",
                    icon = Icons.Rounded.Cable,
                    modifier = Modifier.weight(1f),
                    onClick = { onSelectTab(CockpitTab.CONNECTION) }
                )
            }
        }

        item {
            Text(
                text = "Tema Mağazası (9 Otomotiv Teması)",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.72f)
            )
            Spacer(modifier = Modifier.height(8.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(AutoVisionThemes.allThemes) { theme ->
                    val selected = theme.id == prefs.themeId
                    OutlinedButton(
                        onClick = { onSelectTheme(theme.id) },
                        border = BorderStroke(
                            1.dp,
                            if (selected) MaterialTheme.colorScheme.primary
                            else MaterialTheme.colorScheme.onBackground.copy(alpha = 0.2f)
                        )
                    ) {
                        Text(
                            text = theme.displayName,
                            color = if (selected) MaterialTheme.colorScheme.primary
                            else MaterialTheme.colorScheme.onBackground
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun DashboardTile(
    title: String,
    subtitle: String,
    icon: ImageVector,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Card(
        modifier = modifier.clickable(onClick = onClick),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(28.dp)
            )
            Text(text = title, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.titleSmall)
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
            )
        }
    }
}

@Composable
fun IptvScreen(
    driveState: VehicleDriveState,
    channels: List<ChannelEntity>,
    playback: PlaybackUiState,
    playbackEngine: PlaybackEngine,
    prefs: UserPreferences,
    importStatus: String?,
    onPlayChannel: (ChannelEntity) -> Unit,
    onToggleFavorite: (String, Boolean) -> Unit,
    onSelectEngine: (MediaEngineType) -> Unit,
    onImportM3u: (String) -> Unit,
    onConfirmPark: () -> Unit
) {
    var m3uUrl by remember { mutableStateOf("") }
    var isFullscreen by remember { mutableStateOf(false) }
    LaunchedEffect(driveState, playback.isVideo, playback.activeUrl) {
        if (driveState != VehicleDriveState.PARKED || !playback.isVideo || playback.activeUrl == null) isFullscreen = false
    }
    val selectedEngine = if (prefs.preferredEngine == "libvlc") MediaEngineType.LIBVLC else MediaEngineType.MEDIA3

    if (isFullscreen && driveState == VehicleDriveState.PARKED && playback.isVideo && playback.activeUrl != null) {
        Dialog(onDismissRequest = { isFullscreen = false }, properties = DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false)) {
            val dialogView = LocalView.current
            DisposableEffect(dialogView) {
                val window = (dialogView.parent as? DialogWindowProvider)?.window
                window?.setLayout(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT)
                window?.addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN)
                onDispose { window?.clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN) }
            }
            Box(modifier = Modifier.fillMaxSize().background(Color.Black)) {
                TvVideoSurface(playbackEngine = playbackEngine, selectedEngine = selectedEngine, activeUrl = playback.activeUrl!!)
                Button(
                    onClick = { isFullscreen = false },
                    modifier = Modifier.align(Alignment.TopEnd).padding(16.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xCC211B38))
                ) { Text("✕ Kapat") }
            }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        if (driveState != VehicleDriveState.PARKED) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color(0xFF2B1319)),
                    border = BorderStroke(1.dp, Color(0xFFF43F5E).copy(alpha = 0.5f))
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Rounded.Lock, contentDescription = null, tint = Color(0xFFF43F5E))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "Video Modülü Park Güvenliği Kilidi Altında",
                                color = Color.White,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                        Text(
                            text = "Araç hız sensörü veya park onayı doğrulanmadan Canlı TV ve video yüzeyi açılamaz.",
                            style = MaterialTheme.typography.bodySmall,
                            color = Color(0xFFE2E8F0)
                        )
                        if (driveState == VehicleDriveState.UNKNOWN) {
                            Button(onClick = onConfirmPark) {
                                Text("Aracın Park Halinde Olduğunu Onayla")
                            }
                        }
                    }
                }
            }
        } else {
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .aspectRatio(16f / 9f)
                        .clip(RoundedCornerShape(16.dp))
                        .background(Color.Black),
                    contentAlignment = Alignment.Center
                ) {
                    if (playback.isVideo && playback.activeUrl != null) {
                        if (!isFullscreen) {
                            TvVideoSurface(playbackEngine = playbackEngine, selectedEngine = selectedEngine, activeUrl = playback.activeUrl!!)
                        }
                    } else {
                        Text(
                            text = "Oynatmak için aşağıdan bir kanal seçin",
                            color = Color(0xFF94A3B8),
                            style = MaterialTheme.typography.bodyMedium
                        )
                    }
                }
            }
            item {
                Button(
                    onClick = { isFullscreen = true },
                    enabled = playback.isVideo && playback.activeUrl != null,
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF51417D))
                ) {
                    Text(if (playback.isVideo && playback.activeUrl != null) "⛶ TV'yi Tam Ekran Aç" else "⛶ Tam ekran için kanal seç")
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                MediaEngineType.entries.forEach { engine ->
                    val active = selectedEngine == engine
                    OutlinedButton(
                        onClick = { onSelectEngine(engine) },
                        modifier = Modifier.weight(1f),
                        border = BorderStroke(
                            1.dp,
                            if (active) MaterialTheme.colorScheme.primary
                            else MaterialTheme.colorScheme.onBackground.copy(alpha = 0.2f)
                        )
                    ) {
                        Text(
                            text = engine.displayName,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            color = if (active) MaterialTheme.colorScheme.primary
                            else MaterialTheme.colorScheme.onBackground
                        )
                    }
                }
            }
        }

        if (playback.errorMessage != null) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color(0xFF2B1319))
                ) {
                    Text(
                        text = playback.errorMessage,
                        modifier = Modifier.padding(12.dp),
                        color = Color(0xFFFDA4AF),
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = m3uUrl,
                    onValueChange = { m3uUrl = it },
                    modifier = Modifier.weight(1f),
                    singleLine = true,
                    placeholder = { Text("https://... M3U/M3U8 liste adresi") }
                )
                Button(onClick = { onImportM3u(m3uUrl) }) {
                    Text("Ekle")
                }
            }
            if (!importStatus.isNullOrBlank()) {
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = importStatus,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.primary
                )
            }
        }

        // Put familiar national broadcasters first, then news, sports and other channels.
        // Favorites are preserved and appear ahead of non-favorites.
        items(channels.sortedWith(compareBy<ChannelEntity> {
            if (it.isFavorite) 0 else 1
        }.thenBy { channel ->
            val name = channel.name.lowercase(java.util.Locale.forLanguageTag("tr-TR"))
                .replace(Regex("[^a-z0-9çğıöşü ]"), " ").trim()
            val familiar = listOf(
                "trt 1", "atv", "kanal d", "show tv", "star tv", "now tv",
                "tv8", "kanal 7", "trt haber", "a haber", "cnn türk",
                "ntv", "habertürk", "halk tv", "sözcü tv", "tv100",
                "trt spor", "aspor", "beyaz tv", "teve2", "360", "trt çocuk"
            )
            val index = familiar.indexOfFirst { known ->
                name == known || name.startsWith(known + " ")
            }
            if (index >= 0) index else 1000
        }.thenBy { it.name }), key = { it.id }) { channel ->
            val isCurrent = playback.activeUrl == channel.streamUrl
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable(enabled = driveState == VehicleDriveState.PARKED) {
                        onPlayChannel(channel)
                    },
                colors = CardDefaults.cardColors(
                    containerColor = if (isCurrent) MaterialTheme.colorScheme.primary.copy(alpha = 0.14f)
                    else MaterialTheme.colorScheme.surface
                )
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(text = channel.name, fontWeight = FontWeight.SemiBold)
                        Text(
                            text = "${channel.groupTitle} · ${channel.country}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
                        )
                    }
                    IconButton(onClick = { onToggleFavorite(channel.id, !channel.isFavorite) }) {
                        Icon(
                            imageVector = if (channel.isFavorite) Icons.Rounded.Star else Icons.Rounded.StarBorder,
                            contentDescription = "Favori",
                            tint = if (channel.isFavorite) Color(0xFFF59E0B) else MaterialTheme.colorScheme.onSurface
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun TvVideoSurface(
    playbackEngine: PlaybackEngine,
    selectedEngine: MediaEngineType,
    activeUrl: String
) {
    if (selectedEngine == MediaEngineType.MEDIA3) {
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { ctx ->
                PlayerView(ctx).apply {
                    layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
                    useController = true
                    playbackEngine.attachMedia3View(this)
                }
            },
            update = { view -> playbackEngine.attachMedia3View(view) }
        )
    } else {
        DisposableEffect(activeUrl, selectedEngine) {
            onDispose { playbackEngine.detachLibVlcView() }
        }
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { ctx ->
                VLCVideoLayout(ctx).apply {
                    layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
                    playbackEngine.attachLibVlcView(this)
                }
            },
            update = { view -> playbackEngine.attachLibVlcView(view) }
        )
    }
}

@Composable
fun RadioScreen(
    stations: List<RadioStation>,
    playback: PlaybackUiState,
    bufferSeconds: Int,
    onPlayStation: (RadioStation) -> Unit,
    onTogglePlayPause: () -> Unit,
    onChangeBufferSeconds: (Int) -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text(
                text = "İnternet Radyosu (Sürüşte Tam Uyumlu Ses)",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = "Önbellek Süresi: $bufferSeconds sn",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.7f)
            )
            Spacer(modifier = Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(10, 20, 30, 45).forEach { sec ->
                    OutlinedButton(onClick = { onChangeBufferSeconds(sec) }) {
                        Text(
                            text = "${sec}s",
                            color = if (bufferSeconds == sec) MaterialTheme.colorScheme.primary
                            else MaterialTheme.colorScheme.onBackground
                        )
                    }
                }
            }
        }

        items(stations, key = { it.id }) { station ->
            val isCurrent = playback.activeUrl == station.streamUrl
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onPlayStation(station) },
                colors = CardDefaults.cardColors(
                    containerColor = if (isCurrent) MaterialTheme.colorScheme.primary.copy(alpha = 0.14f)
                    else MaterialTheme.colorScheme.surface
                )
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(station.name, fontWeight = FontWeight.SemiBold)
                        Text(
                            text = "${station.genre} · ${station.country}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
                        )
                    }
                    IconButton(onClick = {
                        if (isCurrent) onTogglePlayPause() else onPlayStation(station)
                    }) {
                        Icon(
                            imageVector = if (isCurrent && playback.isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                            contentDescription = "Radyo Oynat",
                            tint = MaterialTheme.colorScheme.primary
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun ObdScreen(obd: ObdReadOnlySnapshot) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = if (obd.connected) "ELM327 Bağlı: ${obd.adapterName}" else "OBD-II Adaptörü Bağlı Değil",
                        fontWeight = FontWeight.SemiBold
                    )
                    Text(
                        text = "Salt-okunur mod aktiftir. ECU yazma, kodlama ve arıza silme (Mode 04) komutları engellenmiştir; adaptör bağlı değilken sahte veri üretilmez.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.72f)
                    )
                }
            }
        }

        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                ObdMetricCard("Motor Devri (010C)", obd.rpm?.let { "$it RPM" } ?: "--", Modifier.weight(1f))
                ObdMetricCard("Araç Hızı (010D)", obd.speedKmh?.let { "$it km/s" } ?: "--", Modifier.weight(1f))
            }
        }
        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                ObdMetricCard("Soğutma Suyu (0105)", obd.coolantTempC?.let { "$it °C" } ?: "--", Modifier.weight(1f))
                ObdMetricCard("Akü Voltajı (ATRV)", obd.batteryVoltage?.let { "$it V" } ?: "--", Modifier.weight(1f))
            }
        }
    }
}

@Composable
private fun ObdMetricCard(label: String, value: String, modifier: Modifier = Modifier) {
    Card(modifier = modifier, colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(label, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f))
            Text(value, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
fun ConnectionDiagnosticsScreen(driveState: VehicleDriveState) {
    val context = LocalContext.current
    var canReadMusic by remember { mutableStateOf(PhoneMusicLibrary.hasPermission(context)) }
    var musicCount by remember { mutableStateOf<Int?>(null) }
    var refreshCount by remember { mutableStateOf(0) }
    val requestMusicPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        canReadMusic = it
        refreshCount++
    }
    LifecycleResumeEffect(context) {
        canReadMusic = PhoneMusicLibrary.hasPermission(context)
        refreshCount++
        onPauseOrDispose {}
    }
    LaunchedEffect(canReadMusic, refreshCount) {
        musicCount = null
        if (canReadMusic) {
            musicCount = withContext(Dispatchers.IO) {
                try {
                    PhoneMusicLibrary.tracks(context).size
                } catch (_: SecurityException) {
                    null
                }
            }
        }
    }
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Android Auto · Telefon Müziği", fontWeight = FontWeight.SemiBold)
                    if (canReadMusic) {
                        val count = musicCount
                        if (count == 0) {
                            Text("Telefonda erişilebilir ses dosyası bulunamadı. AutoMusic Pro kayıtlarını uygulamadan dışa aktarıp telefonun Müzik (Music) klasörüne kaydedin.")
                        } else if (count != null) {
                            Text("Araç ekranında listelenebilecek $count ses dosyası var.")
                        } else {
                            Text("Telefonun ses dosyaları kontrol ediliyor…")
                        }
                    } else {
                        Text("Araç ekranında telefondaki müzikleri listelemek için ses dosyalarına erişim verin.")
                        OutlinedButton(onClick = { requestMusicPermission.launch(PhoneMusicLibrary.permission) }) {
                            Text("Müzik erişimi ver")
                        }
                    }
                }
            }
        }
        item {
            Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Hedef Donanım Profili", fontWeight = FontWeight.SemiBold)
                    Text(
                        text = "Araç: Opel Astra K 2016 Dynamic 1.6 CDTI AT (R 4.0 IntelliLink 7\")\nTelefon: Xiaomi Redmi Note 13 4G · Snapdragon 685 · Android 15 (HyperOS 2)\nBağlantı: USB-A — USB-C veri kablosu",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.75f)
                    )
                }
            }
        }
        item {
            Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Opel'e İlk USB Bağlantısı", fontWeight = FontWeight.SemiBold)
                    Text(
                        "1. Aracı güvenli şekilde park edin ve telefonu kilitten çıkarın.\\n" +
                        "2. Veri aktarabilen USB-A / USB-C kablosunu IntelliLink USB girişine takın.\\n" +
                        "3. Telefonda Android Auto ve USB izinlerini onaylayın.\\n" +
                        "4. IntelliLink ekranında Projection / Android Auto seçeneğini açın.\\n" +
                        "5. Android Auto uygulama menüsünde AutoVision X'in radyo/medya girişini kontrol edin.\\n" +
                        "6. Görünmüyorsa telefonun Android Auto ayarlarında uygulama başlatıcısını ve bağlantı geçmişini kontrol edin.",
                        style = MaterialTheme.typography.bodySmall
                    )
                    Text(
                        "Not: Android Auto, telefondaki özel gösterge panelini birebir yansıtmaz. " +
                        "Araç ekranında TV Sesi → Telefondaki TV Listeleri ile eklediğiniz HTTPS kanalları dinleyebilirsiniz. YouTube video telefonda açılır.",
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f),
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }
        }
        item {
            Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Gerçek Android Auto & Web Prototipi Ayrımı", fontWeight = FontWeight.SemiBold)
                    Text(
                        text = "• Ses & Radyo: AutoVisionMediaLibraryService üzerinden gerçek Android Auto uyumludur.\n" +
                            "• Araç Şablonları: AutoVisionCarAppService (Car App Library) yalnızca desteklenen listeleri sunar.\n" +
                            "• Video: Telefonda yalnızca park doğrulanmışsa (${driveState.name}) açılır.\n" +
                            "• Fermata Auto (GNU GPL v3.0): Yalnızca mimari referans olarak incelenmiştir; root/yama yoktur.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.75f)
                    )
                }
            }
        }
    }
}
