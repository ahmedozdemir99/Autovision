package com.autovisionx.app

import android.content.Intent
import android.content.Context
import android.provider.ContactsContract
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.TextButton
import android.speech.RecognizerIntent
import android.speech.tts.TextToSpeech
import java.util.Locale
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import android.content.res.Configuration
import android.net.Uri
import android.os.Bundle
import android.webkit.WebView
import android.webkit.WebChromeClient
import android.webkit.PermissionRequest
import android.Manifest
import android.content.pm.PackageManager
import androidx.core.content.ContextCompat
import android.webkit.WebResourceRequest
import android.webkit.WebViewClient
import androidx.activity.compose.BackHandler
import androidx.compose.ui.viewinterop.AndroidView
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.ui.unit.dp
import androidx.compose.ui.graphics.Color
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.autovisionx.app.core.model.VehicleDriveState
import com.autovisionx.app.ui.screens.CockpitTab
import com.autovisionx.app.ui.screens.CockpitTopBar
import com.autovisionx.app.ui.screens.ConnectionDiagnosticsScreen
import com.autovisionx.app.ui.screens.HomeCockpitScreen
import com.autovisionx.app.ui.screens.ModernCockpitHome
import com.autovisionx.app.ui.screens.OtoRobot
import com.autovisionx.app.ui.screens.OtoCommandEditor
import com.autovisionx.app.ui.screens.OtoCommands
import com.autovisionx.app.ui.screens.IptvScreen
import com.autovisionx.app.ui.screens.ObdScreen
import com.autovisionx.app.ui.screens.RadioScreen
import com.autovisionx.app.ui.theme.AutoVisionThemes
import com.autovisionx.app.ui.viewmodel.MainViewModel
import dagger.hilt.android.AndroidEntryPoint

private fun openInstalledApp(context: Context, packages: List<String>): Boolean {
    for (packageName in packages) {
        try {
            val intent = context.packageManager.getLaunchIntentForPackage(packageName)
            if (intent != null) { context.startActivity(intent); return true }
        } catch (_: Exception) { }
    }
    // AutoMusic package IDs differ between vendors: also look up the installed launcher label.
    val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
    val manager = context.packageManager
    val candidates = manager.queryIntentActivities(launcher, 0)
    for (info in candidates) {
        val label = info.loadLabel(manager).toString().lowercase(java.util.Locale.ROOT)
        if ("automusic" in label.replace(" ", "") || "oto müzik" in label) {
            try {
                val launch = manager.getLaunchIntentForPackage(info.activityInfo.packageName)
                if (launch != null) { context.startActivity(launch); return true }
            } catch (_: Exception) { }
        }
    }
    return false
}

private fun findContactNumbers(context: Context, name: String): List<Pair<String, String>> {
    if (ContextCompat.checkSelfPermission(context, Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) return emptyList()
    val results = mutableListOf<Pair<String, String>>()
    val projection = arrayOf(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
        ContactsContract.CommonDataKinds.Phone.NUMBER)
    context.contentResolver.query(
        ContactsContract.CommonDataKinds.Phone.CONTENT_URI, projection,
        "${ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME} LIKE ?",
        arrayOf("%" + name.replace("%", "").replace("_", "") + "%"), null
    )?.use { cursor ->
        val nameCol = cursor.getColumnIndexOrThrow(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME)
        val phoneCol = cursor.getColumnIndexOrThrow(ContactsContract.CommonDataKinds.Phone.NUMBER)
        while (cursor.moveToNext() && results.size < 15) {
            results.add(cursor.getString(nameCol) to cursor.getString(phoneCol))
        }
    }
    return results.distinct()
}

private fun launchYouTube(context: Context): Boolean {
    return try {
        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/"))
            .addCategory(Intent.CATEGORY_BROWSABLE))
        true
    } catch (_: Exception) { false }
}

private fun launchNavigation(context: Context, destination: String? = null, waze: Boolean = false): Boolean {
    val target = destination?.trim()?.takeIf { it.isNotEmpty() }
    val mapsUrl = if (target == null) "https://www.google.com/maps"
        else "https://www.google.com/maps/dir/?api=1&destination=" +
            Uri.encode(target) + "&travelmode=driving"
    val wazeUrl = if (target == null) "https://waze.com/ul"
        else "https://waze.com/ul?q=" + Uri.encode(target) + "&navigate=yes"
    val urls = if (waze) listOf(wazeUrl, mapsUrl) else listOf(mapsUrl)
    for (url in urls) {
        try {
            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))
                .addCategory(Intent.CATEGORY_BROWSABLE))
            return true
        } catch (_: android.content.ActivityNotFoundException) {
            // Try a browser-compatible fallback.
        } catch (_: SecurityException) {
            // Try a browser-compatible fallback.
        }
    }
    return false
}

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            val viewModel: MainViewModel = hiltViewModel()
            val prefs by viewModel.preferences.collectAsStateWithLifecycle()
            val driveState by viewModel.driveState.collectAsStateWithLifecycle()
            val obd by viewModel.obdSnapshot.collectAsStateWithLifecycle()
            val channels by viewModel.channels.collectAsStateWithLifecycle()
            val playback by viewModel.playbackState.collectAsStateWithLifecycle()
            val radioStations by viewModel.radioStations.collectAsStateWithLifecycle()
            val importStatus by viewModel.importStatus.collectAsStateWithLifecycle()

            MaterialTheme(colorScheme = AutoVisionThemes.colorSchemeFor(prefs.themeId, prefs.isDarkTheme)) {
                AutoVisionPhoneShell(
                    viewModel = viewModel,
                    driveState = driveState,
                    channelCount = channels.size,
                    isDark = prefs.isDarkTheme,
                    themeId = prefs.themeId,
                    obdConnected = obd.connected,
                    onTogglePark = {
                        viewModel.setManualParkConfirmed(driveState != VehicleDriveState.PARKED)
                    },
                    onToggleTheme = {
                        viewModel.selectTheme(prefs.themeId, !prefs.isDarkTheme)
                    },
                    content = { tab, onSelectTab ->
                        when (tab) {
                            CockpitTab.HOME -> HomeCockpitScreen(
                                driveState = driveState,
                                playback = playback,
                                prefs = prefs,
                                channelCount = channels.size,
                                obd = obd,
                                onSelectTab = onSelectTab,
                                onTogglePlayPause = viewModel::togglePlayPause,
                                onSelectTheme = { id -> viewModel.selectTheme(id, prefs.isDarkTheme) }
                            )
                            CockpitTab.TV -> IptvScreen(
                                driveState = driveState,
                                channels = channels,
                                playback = playback,
                                playbackEngine = viewModel.playbackEngine,
                                prefs = prefs,
                                importStatus = importStatus,
                                onPlayChannel = viewModel::playIptvChannel,
                                onToggleFavorite = viewModel::toggleChannelFavorite,
                                onSelectEngine = viewModel::selectEngine,
                                onImportM3u = viewModel::importM3uPlaylist,
                                onConfirmPark = { viewModel.setManualParkConfirmed(true) }
                            )
                            CockpitTab.RADIO -> RadioScreen(
                                stations = radioStations,
                                playback = playback,
                                bufferSeconds = prefs.bufferSeconds,
                                onPlayStation = viewModel::playRadioStation,
                                onTogglePlayPause = viewModel::togglePlayPause,
                                onChangeBufferSeconds = viewModel::setBufferSeconds
                            )
                            CockpitTab.OBD -> ObdScreen(obd = obd)
                            CockpitTab.CONNECTION -> ConnectionDiagnosticsScreen(driveState = driveState)
                        }
                    }
                )
            }
        }
    }
}

@Composable
private fun AutoVisionPhoneShell(
    viewModel: MainViewModel,
    driveState: VehicleDriveState,
    channelCount: Int,
    isDark: Boolean,
    themeId: String,
    obdConnected: Boolean,
    onTogglePark: () -> Unit,
    onToggleTheme: () -> Unit,
    content: @Composable (CockpitTab, (CockpitTab) -> Unit) -> Unit
) {
    var selectedTab by rememberSaveable { mutableStateOf(CockpitTab.HOME) }
    var showWebFeatures by rememberSaveable { mutableStateOf(false) }
    var showQuickActions by rememberSaveable { mutableStateOf(false) }
    var showOtoCommands by rememberSaveable { mutableStateOf(false) }
    var pendingContact by remember { mutableStateOf("") }
    var contactCandidates by remember { mutableStateOf<List<Pair<String, String>>>(emptyList()) }
    var quickSection by rememberSaveable { mutableStateOf("navigation") }
    var navigationDestination by rememberSaveable { mutableStateOf("") }
    BackHandler(enabled = showWebFeatures) { showWebFeatures = false }
    val context = LocalContext.current
    var voiceFeedback by rememberSaveable { mutableStateOf("Oto, komutunu söyle") }
    var speechReady by remember { mutableStateOf(false) }
    val tts = remember {
        TextToSpeech(context.applicationContext) { status ->
            speechReady = status == TextToSpeech.SUCCESS
        }
    }
    DisposableEffect(tts) {
        onDispose {
            tts.stop()
            tts.shutdown()
        }
    }
    var hasVoiceResult by remember { mutableStateOf(false) }
    LaunchedEffect(voiceFeedback, speechReady, hasVoiceResult) {
        if (hasVoiceResult && speechReady) {
            tts.language = Locale.forLanguageTag("tr-TR")
            tts.speak(voiceFeedback, TextToSpeech.QUEUE_FLUSH, null, "auto-voice-feedback")
        }
    }
    val contactsPermissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted && pendingContact.isNotBlank()) {
            contactCandidates = findContactNumbers(context, pendingContact)
            voiceFeedback = if (contactCandidates.isEmpty()) "Rehberde kişi bulunamadı." else "Aranacak kişiyi seç."
        } else voiceFeedback = "Rehber izni verilmedi."
    }
    fun requestCall(name: String) {
        pendingContact = name.trim()
        if (pendingContact.isBlank()) { voiceFeedback = "Kimi aramak istediğini söyle."; return }
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) {
            contactsPermissionLauncher.launch(Manifest.permission.READ_CONTACTS)
        } else {
            contactCandidates = findContactNumbers(context, pendingContact)
            voiceFeedback = if (contactCandidates.isEmpty()) "Rehberde kişi bulunamadı." else "Aranacak kişiyi seç."
        }
    }
    val voiceLauncher = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val spoken = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
            ?.firstOrNull()?.trim().orEmpty()
        hasVoiceResult = true
        val command = spoken.replaceFirst(Regex("(?i)^(oto|auto)[ ,!]*"), "").trim()
        when {
            spoken.isBlank() -> voiceFeedback = "Ses algılanamadı."
            !spoken.startsWith("oto", ignoreCase = true) && !spoken.startsWith("auto", ignoreCase = true) -> voiceFeedback = "Önce Oto de."
            command.isBlank() -> voiceFeedback = "Dinliyorum."
            Regex("(?i)(?:atv|kanal d|show tv|star tv|now tv|tv8|trt 1|trt haber|kanal 7|halk tv|habertürk|cnn türk|ntv|teve2|a haber|beyaz tv)").find(command) != null -> {
                val channel = Regex("(?i)(?:atv|kanal d|show tv|star tv|now tv|tv8|trt 1|trt haber|kanal 7|halk tv|habertürk|cnn türk|ntv|teve2|a haber|beyaz tv)").find(command)!!.value
                selectedTab = CockpitTab.TV
                if (driveState == VehicleDriveState.PARKED) {
                    viewModel.playChannelByVoice(channel)
                    voiceFeedback = "$channel kanalı aranıyor."
                } else voiceFeedback = "Kanalı açmak için önce park onayı gerekli."
            }
            command.contains("hatim", ignoreCase = true) || command.contains("hatme", ignoreCase = true) -> {
                val opened = openInstalledApp(context, listOf("com.automusic", "com.automusic.app"))
                val resume = listOf("devam", "sürdür", "kaldığım", "kaldığın").any { command.contains(it, ignoreCase = true) }
                if (opened && resume) {
                    try {
                        val audio = context.getSystemService(Context.AUDIO_SERVICE) as android.media.AudioManager
                        audio.dispatchMediaKeyEvent(android.view.KeyEvent(android.view.KeyEvent.ACTION_DOWN, android.view.KeyEvent.KEYCODE_MEDIA_PLAY))
                        audio.dispatchMediaKeyEvent(android.view.KeyEvent(android.view.KeyEvent.ACTION_UP, android.view.KeyEvent.KEYCODE_MEDIA_PLAY))
                    } catch (_: Exception) { }
                }
                voiceFeedback = when {
                    !opened -> "AutoMusic bulunamadı."
                    resume -> "AutoMusic açıldı, oynatmaya devam etmesi istendi. Hatim bölümüne otomatik geçiş henüz desteklenmiyor."
                    else -> "AutoMusic açıldı. Hatim bölümüne otomatik geçiş henüz desteklenmiyor."
                }
            }
            command.contains("automusic", ignoreCase = true) || command.contains("oto müzik", ignoreCase = true) -> {
                val opened = openInstalledApp(context, listOf("com.automusic", "com.automusic.app"))
                if (opened) {
                    val resume = listOf("devam", "sürdür", "oynat", "çal").any { command.contains(it, ignoreCase = true) }
                    if (resume) {
                        try {
                            val audio = context.getSystemService(Context.AUDIO_SERVICE) as android.media.AudioManager
                            audio.dispatchMediaKeyEvent(android.view.KeyEvent(android.view.KeyEvent.ACTION_DOWN, android.view.KeyEvent.KEYCODE_MEDIA_PLAY))
                            audio.dispatchMediaKeyEvent(android.view.KeyEvent(android.view.KeyEvent.ACTION_UP, android.view.KeyEvent.KEYCODE_MEDIA_PLAY))
                        } catch (_: Exception) { }
                    }
                    voiceFeedback = if (resume) "AutoMusic açıldı; oynatmaya devam etmesi istendi." else "AutoMusic açılıyor."
                } else voiceFeedback = "AutoMusic bulunamadı."
            }
            OtoCommands.match(context, command) != null -> {
                val custom = OtoCommands.match(context, command)!!
                when (custom.action) {
                    "RADIO" -> selectedTab = CockpitTab.RADIO
                    "TV" -> selectedTab = CockpitTab.TV
                    "TRT" -> { selectedTab = CockpitTab.TV; viewModel.playChannelByVoice("TRT Haber") }
                    "MAPS" -> launchNavigation(context)
                    "WAZE" -> launchNavigation(context, waze = true)
                    "PAUSE" -> viewModel.togglePlayPause()
                    "WHATSAPP" -> voiceFeedback = if (openInstalledApp(context, listOf("com.whatsapp", "com.whatsapp.w4b"))) "WhatsApp açılıyor." else "WhatsApp bulunamadı."
                    "AUTOMUSIC" -> voiceFeedback = if (openInstalledApp(context, listOf("com.automusic", "com.automusic.app"))) "AutoMusic açılıyor." else "AutoMusic bulunamadı."
                    "CALL" -> requestCall(command.removeSuffix("ara").trim())
                    "YOUTUBE" -> {
                        voiceFeedback = if (driveState == VehicleDriveState.PARKED && launchYouTube(context)) "YouTube açılıyor." else "YouTube yalnızca park halinde açılabilir veya uygulama bulunamadı."
                    }
                    "GEMINI" -> {
                        if (driveState == VehicleDriveState.PARKED) {
                            try { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://gemini.google.com/app"))) }
                            catch (_: Exception) { voiceFeedback = "Gemini açılamadı." }
                        } else voiceFeedback = "Gemini yalnızca park halinde açılabilir."
                    }
                }
                if (custom.action !in setOf("GEMINI", "YOUTUBE", "WHATSAPP", "AUTOMUSIC", "CALL")) {
                    voiceFeedback = custom.reply.ifBlank { "Komut uygulandı." }
                }
            }
            command.endsWith(" ara", ignoreCase = true) -> requestCall(command.dropLast(4))
            command.contains("whatsapp", ignoreCase = true) || command.contains("vatsap", ignoreCase = true) ->
                voiceFeedback = if (openInstalledApp(context, listOf("com.whatsapp", "com.whatsapp.w4b"))) "WhatsApp açılıyor." else "WhatsApp bulunamadı."
            command.contains("automusic", ignoreCase = true) || command.contains("oto müzik", ignoreCase = true) ->
                voiceFeedback = if (openInstalledApp(context, listOf("com.automusic", "com.automusic.app"))) "AutoMusic açılıyor." else "AutoMusic bulunamadı."
            command.contains("trt haber", ignoreCase = true) -> {
                selectedTab = CockpitTab.TV
                viewModel.playChannelByVoice("TRT Haber")
                voiceFeedback = "TRT Haber oynatılmaya çalışılıyor (park halinde)."
            }
            command.contains("radyo", ignoreCase = true) -> {
                selectedTab = CockpitTab.RADIO
                val stationName = command.substringAfter("radyo", "").trim()
                    .removePrefix("yu").removePrefix("yu ").trim()
                if (stationName.isNotBlank() && stationName != "aç" && stationName != "açık") {
                    val cleaned = stationName.removeSuffix("aç").trim()
                    if (cleaned.isNotBlank()) viewModel.playRadioByVoice(cleaned)
                }
                voiceFeedback = "Radyo komutu alındı."
            }
            command.contains("televizyon", ignoreCase = true) ||
                command.contains("tv", ignoreCase = true) -> {
                selectedTab = CockpitTab.TV
                voiceFeedback = "TV ekranı açıldı."
            }
            command.contains("youtube", ignoreCase = true) || command.contains("yutub", ignoreCase = true) -> {
                voiceFeedback = if (driveState == VehicleDriveState.PARKED && launchYouTube(context)) "YouTube açılıyor." else "YouTube yalnızca park halinde açılabilir veya uygulama bulunamadı."
            }
            command.contains("gemini", ignoreCase = true) ||
                command.contains("yapay zeka", ignoreCase = true) -> {
                if (driveState == VehicleDriveState.PARKED) {
                    selectedTab = CockpitTab.HOME
                    try {
                        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://gemini.google.com/app")))
                        voiceFeedback = "Gemini tarayıcıda açılıyor."
                    } catch (_: Exception) {
                        voiceFeedback = "Gemini açılamadı."
                    }
                } else voiceFeedback = "Gemini ekranı park halinde kullanılabilir."
            }
            command.contains("navigasyon", ignoreCase = true) ||
                command.contains("yol tarifi", ignoreCase = true) ||
                command.contains("harita", ignoreCase = true) -> {
                val destination = command
                    .replace(Regex("(?i)navigasyon|yol tarifi|harita|aç|başlat|götür|git"), "")
                    .trim()
                val waze = command.contains("waze", ignoreCase = true)
                val cleaned = destination.replace(Regex("(?i)waze|google maps|maps"), "").trim()
                voiceFeedback = if (launchNavigation(context, cleaned.ifEmpty { null }, waze)) {
                    "Navigasyon açılıyor."
                } else "Navigasyon uygulaması açılamadı."
            }
            command.contains("duraklat", ignoreCase = true) -> {
                viewModel.togglePlayPause()
                voiceFeedback = "Oynatma kontrolü uygulandı."
            }
            else -> voiceFeedback = "Bu komut henüz desteklenmiyor."
        }
    }
    val isLandscape = LocalConfiguration.current.orientation == Configuration.ORIENTATION_LANDSCAPE

    if (contactCandidates.isNotEmpty()) {
        AlertDialog(
            onDismissRequest = { contactCandidates = emptyList() },
            title = { Text("Aranacak kişiyi doğrula") },
            text = {
                Column {
                    contactCandidates.take(8).forEach { (name, phone) ->
                        TextButton(onClick = {
                            try { context.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(phone)))) }
                            catch (_: Exception) { voiceFeedback = "Telefon uygulaması açılamadı." }
                            contactCandidates = emptyList()
                        }) { Text(name + " • " + phone) }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { contactCandidates = emptyList() }) { Text("İptal") } }
        )
    }
    Scaffold(
        topBar = {
            CockpitTopBar(
                driveState = driveState,
                isDark = isDark,
                onToggleThemeMode = onToggleTheme,
                onToggleParkConfirm = onTogglePark
            )
        },
        bottomBar = {
            if (!isLandscape) {
                Column(modifier = Modifier.fillMaxWidth()) {
                    if (selectedTab == CockpitTab.HOME && !showWebFeatures && showQuickActions) {
                        val context = LocalContext.current
                        Column(
                            modifier = Modifier.fillMaxWidth()
                                .background(Color(0xFF211B38), RoundedCornerShape(18.dp))
                                .padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Button(onClick = { showQuickActions = !showQuickActions }, modifier = Modifier.fillMaxWidth(), colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF51417D), contentColor = Color.White)) {
                                Text("Araçları gizle")
                            }
                            if (showQuickActions) {
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    listOf("navigation" to "Harita", "media" to "Medya", "help" to "Komutlar").forEach { (id, label) ->
                                        Button(
                                            onClick = { quickSection = if (quickSection == id) "" else id },
                                            modifier = Modifier.weight(1f),
                                            colors = ButtonDefaults.buttonColors(
                                                containerColor = if (quickSection == id) Color(0xFF18C9E3) else Color(0xFF51417D),
                                                contentColor = if (quickSection == id) Color(0xFF08131B) else Color.White
                                            )
                                        ) { Text(label) }
                                    }
                                }
                                if (quickSection == "navigation") {
                                    OutlinedTextField(value = navigationDestination, onValueChange = { navigationDestination = it }, label = { Text("Nereye gidelim?") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        OutlinedButton(onClick = { voiceFeedback = if (launchNavigation(context, navigationDestination)) "Harita açılıyor." else "Harita açılamadı." }, modifier = Modifier.weight(1f)) { Text("Maps") }
                                        OutlinedButton(onClick = { voiceFeedback = if (launchNavigation(context, navigationDestination, waze = true)) "Waze açılıyor." else "Waze açılamadı." }, modifier = Modifier.weight(1f)) { Text("Waze") }
                                    }
                                }
                                if (quickSection == "media") {
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        OutlinedButton(onClick = { selectedTab = CockpitTab.RADIO; showQuickActions = false }, modifier = Modifier.weight(1f)) { Text("Radyo") }
                                        OutlinedButton(onClick = { selectedTab = CockpitTab.TV; showQuickActions = false }, modifier = Modifier.weight(1f)) { Text("TV") }
                                    }
                                    OutlinedButton(onClick = {
                                        viewModel.importM3uPlaylist("https://iptv-org.github.io/iptv/countries/tr.m3u")
                                        selectedTab = CockpitTab.TV
                                        showQuickActions = false
                                    }, modifier = Modifier.fillMaxWidth()) { Text("TR TV listesini yenile") }
                                }
                                if (quickSection == "help") {
                                    Text("Oto, navigasyon aç • Oto, radyo TRT FM • Oto, TRT Haber aç • Oto, duraklat", color = Color.White, style = MaterialTheme.typography.bodySmall)
                                }
                                Text(voiceFeedback, style = MaterialTheme.typography.bodySmall, color = Color.White)
                            }
                        }
                    }
                NavigationBar {
                    CockpitTab.entries.forEach { tab ->
                        NavigationBarItem(
                            selected = selectedTab == tab,
                            onClick = { selectedTab = tab; showOtoCommands = false },
                            icon = { Icon(tab.icon, contentDescription = tab.label) },
                            label = { Text(tab.label) }
                        )
                    }
                }
                }
            }
        }
    ) { innerPadding ->
        Row(
            modifier = Modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.background)
                .padding(innerPadding)
        ) {
            if (isLandscape) {
                NavigationRail(modifier = Modifier.fillMaxHeight()) {
                    CockpitTab.entries.forEach { tab ->
                        NavigationRailItem(
                            selected = selectedTab == tab,
                            onClick = { selectedTab = tab; showOtoCommands = false },
                            icon = { Icon(tab.icon, contentDescription = tab.label) },
                            label = { Text(tab.label) }
                        )
                    }
                }
            }

            Column(modifier = Modifier.weight(1f).fillMaxHeight()) {
                Box(modifier = Modifier.fillMaxSize()) {
                    if (showWebFeatures && driveState == VehicleDriveState.PARKED) {
                        AndroidView(
                            factory = { context ->
                                WebView(context).apply {
                                    settings.javaScriptEnabled = true
                                    settings.domStorageEnabled = true
                                    webChromeClient = object : WebChromeClient() {
                                        override fun onPermissionRequest(request: PermissionRequest) {
                                            val isTrustedOrigin = request.origin.scheme == "https" &&
                                                request.origin.host == "autovision-5r0.pages.dev"
                                            val microphoneRequested = request.resources.contains(
                                                PermissionRequest.RESOURCE_AUDIO_CAPTURE
                                            )
                                            val microphoneGranted = ContextCompat.checkSelfPermission(
                                                context, Manifest.permission.RECORD_AUDIO
                                            ) == PackageManager.PERMISSION_GRANTED
                                            if (isTrustedOrigin && microphoneRequested && microphoneGranted) {
                                                request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                                            } else {
                                                request.deny()
                                            }
                                        }
                                    }
                                    webViewClient = object : WebViewClient() {
                                        override fun shouldOverrideUrlLoading(
                                            view: WebView,
                                            request: WebResourceRequest
                                        ): Boolean {
                                            val uri = request.url
                                            if (uri.scheme == "https" && uri.host == "autovision-5r0.pages.dev") {
                                                return false
                                            }
                                            if (uri.scheme == "https" || uri.scheme == "http") {
                                                try {
                                                    context.startActivity(Intent(Intent.ACTION_VIEW, uri))
                                                } catch (_: Exception) {
                                                    // No compatible browser installed.
                                                }
                                            }
                                            return true
                                        }
                                    }
                                    loadUrl("https://autovision-5r0.pages.dev")
                                }
                            },
                            modifier = Modifier.fillMaxSize()
                        )
                    } else if (showOtoCommands) {
                        OtoCommandEditor(onClose = { showOtoCommands = false })
                    } else if (selectedTab == CockpitTab.HOME) {
                        ModernCockpitHome(
                            parked = driveState == VehicleDriveState.PARKED,
                            playing = null,
                            onNavigation = { launchNavigation(context) },
                            onPlayPause = { viewModel.togglePlayPause() },
                            onYouTube = {
                                voiceFeedback = if (driveState == VehicleDriveState.PARKED && launchYouTube(context))
                                    "YouTube açılıyor." else "YouTube yalnızca park halinde açılabilir."
                            },
                            onTv = { selectedTab = CockpitTab.TV },
                            onRadio = { selectedTab = CockpitTab.RADIO },
                            onObd = { selectedTab = CockpitTab.OBD },
                            onWhatsApp = {
                                voiceFeedback = if (openInstalledApp(context, listOf("com.whatsapp", "com.whatsapp.w4b")))
                                    "WhatsApp açılıyor." else "WhatsApp bulunamadı."
                            },
                            onCall = {
                                try { context.startActivity(Intent(Intent.ACTION_DIAL)) }
                                catch (_: Exception) { voiceFeedback = "Telefon uygulaması açılamadı." }
                            },
                            onAutoMusic = {
                                voiceFeedback = if (openInstalledApp(context, listOf("com.automusic", "com.automusic.app")))
                                    "AutoMusic açılıyor." else "AutoMusic bulunamadı."
                            },
                            onSpeak = {
                                val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                                    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                                    putExtra(RecognizerIntent.EXTRA_LANGUAGE, "tr-TR")
                                    putExtra(RecognizerIntent.EXTRA_PROMPT, "Oto, komutunu söyle")
                                }
                                try { voiceLauncher.launch(intent) }
                                catch (_: Exception) { voiceFeedback = "Ses tanıma kullanılamıyor." }
                            },
                            onCommands = { showOtoCommands = true }
                        )
                    } else {
                        content(selectedTab) { selectedTab = it }
                    }

                }
            }
        }
    }
}
