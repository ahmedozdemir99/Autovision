package com.autovisionx.app.ui.viewmodel

import android.content.Context
import dagger.hilt.android.qualifiers.ApplicationContext
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.autovisionx.app.car.VehicleParkStateMonitor
import com.autovisionx.app.core.model.MediaEngineType
import com.autovisionx.app.core.model.ObdReadOnlySnapshot
import com.autovisionx.app.core.model.PlaybackUiState
import com.autovisionx.app.core.model.RadioStation
import com.autovisionx.app.core.model.StarterMediaCatalog
import com.autovisionx.app.core.model.VehicleDriveState
import com.autovisionx.app.data.local.ChannelDao
import com.autovisionx.app.data.local.ChannelEntity
import com.autovisionx.app.data.preferences.UserPreferences
import com.autovisionx.app.data.preferences.UserPreferencesRepository
import com.autovisionx.app.iptv.M3uParser
import com.autovisionx.app.media.PlaybackEngine
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.util.UUID
import org.json.JSONArray
import javax.inject.Inject

@HiltViewModel
class MainViewModel @Inject constructor(
    private val channelDao: ChannelDao,
    private val preferencesRepository: UserPreferencesRepository,
    val playbackEngine: PlaybackEngine,
    private val okHttpClient: OkHttpClient,
    @ApplicationContext private val appContext: Context
) : ViewModel() {

    val preferences: StateFlow<UserPreferences> = preferencesRepository.preferences
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), UserPreferences())

    val channels: StateFlow<List<ChannelEntity>> = channelDao.observeAllChannels()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val playbackState: StateFlow<PlaybackUiState> = playbackEngine.state

    private val _radioStations = MutableStateFlow(StarterMediaCatalog.starterRadioStations)
    val radioStations: StateFlow<List<RadioStation>> = _radioStations.asStateFlow()
    private val _radioDirectoryStatus = MutableStateFlow<String?>(null)
    val radioDirectoryStatus: StateFlow<String?> = _radioDirectoryStatus.asStateFlow()

    fun refreshRadioStations() {
        viewModelScope.launch {
            _radioDirectoryStatus.value = "Türkçe radyo istasyonları yükleniyor..."
            try {
                val discovered = withContext(Dispatchers.IO) {
                    val request = Request.Builder()
                        .url("https://de1.api.radio-browser.info/json/stations/bycountrycodeexact/TR?hidebroken=true&order=clickcount&reverse=true&limit=100")
                        .header("User-Agent", "AutoVisionX/1.1")
                        .build()
                    okHttpClient.newCall(request).execute().use { response ->
                        if (!response.isSuccessful) error("Radyo dizini HTTP ${response.code}")
                        val body = response.body?.string().orEmpty()
                        val items = JSONArray(body)
                        val template = StarterMediaCatalog.starterRadioStations.first()
                        buildList {
                            for (i in 0 until items.length()) {
                                val item = items.getJSONObject(i)
                                val url = item.optString("url_resolved")
                                val name = item.optString("name").trim()
                                if (!url.startsWith("https://") || name.isBlank()) continue
                                add(template.copy(
                                    id = "rb-" + item.optString("stationuuid", i.toString()),
                                    name = name,
                                    streamUrl = url,
                                    genre = item.optString("tags").take(60)
                                ))
                            }
                        }
                    }
                }
                _radioStations.value = (StarterMediaCatalog.starterRadioStations + discovered)
                    .distinctBy { it.streamUrl }
                _radioDirectoryStatus.value = "${_radioStations.value.size} istasyon listelendi. Yayınlar değişebilir."
            } catch (_: Exception) {
                _radioDirectoryStatus.value = "Radyo dizinine ulaşılamadı; başlangıç istasyonları kullanılabilir."
            }
        }
    }

    // Güvenli varsayılan: araç hız sensörü PARKED veya kullanıcı parkta olduğunu onaylamadıkça UNKNOWN kalır
    private val _manualParkConfirmed = MutableStateFlow(false)

    val driveState: StateFlow<VehicleDriveState> = combine(
        VehicleParkStateMonitor.carDriveState,
        _manualParkConfirmed
    ) { carSensorState, manualConfirmed ->
        when {
            carSensorState == VehicleDriveState.DRIVING -> VehicleDriveState.DRIVING
            carSensorState == VehicleDriveState.PARKED -> VehicleDriveState.PARKED
            manualConfirmed -> VehicleDriveState.PARKED
            else -> VehicleDriveState.UNKNOWN
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), VehicleDriveState.UNKNOWN)

    private val _obdSnapshot = MutableStateFlow(ObdReadOnlySnapshot(connected = false))
    val obdSnapshot: StateFlow<ObdReadOnlySnapshot> = _obdSnapshot.asStateFlow()

    private val _importStatus = MutableStateFlow<String?>(null)
    val importStatus: StateFlow<String?> = _importStatus.asStateFlow()

    init {
        refreshRadioStations()
        viewModelScope.launch {
            val existingIds = channelDao.observeAllChannels().first().map { it.id }.toSet()
            val missingStarterChannels = StarterMediaCatalog.starterChannels.filter { it.id !in existingIds }
            if (missingStarterChannels.isNotEmpty()) {
                val starterEntities = missingStarterChannels.map { ch ->
                    ChannelEntity(
                        id = ch.id,
                        playlistId = "starter",
                        name = ch.name,
                        streamUrl = ch.streamUrl,
                        logoUrl = ch.logoUrl,
                        groupTitle = ch.groupTitle,
                        country = ch.country,
                        epgId = ch.epgId,
                        isFavorite = ch.id == "pub-trt-haber"
                    )
                }
                channelDao.upsertAll(starterEntities)
            }
            // Add the public Turkish channel directory once, without replacing existing favorites.
            val flags = appContext.getSharedPreferences("autovision_tv_catalog", Context.MODE_PRIVATE)
            if (!flags.getBoolean("tr_public_v1", false)) {
                importM3uPlaylist("https://iptv-org.github.io/iptv/countries/tr.m3u", autoCatalog = true)
            }
        }
    }

    fun setManualParkConfirmed(confirmed: Boolean) {
        _manualParkConfirmed.value = confirmed
        if (!confirmed || VehicleParkStateMonitor.carDriveState.value == VehicleDriveState.DRIVING) {
            if (playbackState.value.isVideo) {
                playbackEngine.stopAll()
            }
        }
    }

    fun playIptvChannel(channel: ChannelEntity) {
        if (driveState.value != VehicleDriveState.PARKED) {
            _importStatus.value = "Güvenlik kilidi: Park durumu doğrulanmadan video oynatılamaz."
            return
        }
        val prefs = preferences.value
        val engine = if (prefs.preferredEngine == "libvlc") MediaEngineType.LIBVLC else MediaEngineType.MEDIA3
        playbackEngine.playStream(
            url = channel.streamUrl,
            title = channel.name,
            subtitle = channel.groupTitle,
            isVideo = true,
            engine = engine,
            bufferSeconds = prefs.bufferSeconds,
            hwAccel = prefs.hardwareAccelEnabled
        )
        viewModelScope.launch {
            channelDao.markWatched(channel.id, System.currentTimeMillis())
        }
    }

    fun playRadioStation(station: RadioStation) {
        val prefs = preferences.value
        val engine = if (prefs.preferredEngine == "libvlc") MediaEngineType.LIBVLC else MediaEngineType.MEDIA3
        playbackEngine.playStream(
            url = station.streamUrl,
            title = station.name,
            subtitle = station.genre,
            isVideo = false,
            engine = engine,
            bufferSeconds = prefs.bufferSeconds,
            hwAccel = prefs.hardwareAccelEnabled
        )
    }

    fun playChannelByVoice(query: String) {
        viewModelScope.launch {
            val normalized = query.lowercase(java.util.Locale.forLanguageTag("tr-TR"))
            val channel = channelDao.observeAllChannels().first().firstOrNull {
                it.name.lowercase(java.util.Locale.forLanguageTag("tr-TR")).contains(normalized)
            }
            if (channel == null) {
                _importStatus.value = "Sesli komut: '$query' kanalı bulunamadı."
            } else {
                playIptvChannel(channel)
            }
        }
    }

    fun playRadioByVoice(query: String) {
        val normalized = query.lowercase(java.util.Locale.forLanguageTag("tr-TR"))
        val station = radioStations.value.firstOrNull {
            it.name.lowercase(java.util.Locale.forLanguageTag("tr-TR")).contains(normalized)
        }
        if (station == null) {
            _importStatus.value = "Sesli komut: '$query' radyosu bulunamadı."
        } else {
            playRadioStation(station)
        }
    }

    fun togglePlayPause() {
        playbackEngine.togglePlayPause()
    }

    fun selectEngine(engine: MediaEngineType) {
        val prefs = preferences.value
        val key = if (engine == MediaEngineType.LIBVLC) "libvlc" else "media3"
        viewModelScope.launch {
            preferencesRepository.setPlaybackConfig(prefs.bufferSeconds, key, prefs.hardwareAccelEnabled)
        }
    }

    fun setBufferSeconds(seconds: Int) {
        val prefs = preferences.value
        viewModelScope.launch {
            preferencesRepository.setPlaybackConfig(seconds, prefs.preferredEngine, prefs.hardwareAccelEnabled)
        }
    }

    fun importM3uPlaylist(rawUrl: String, autoCatalog: Boolean = false) {
        val trimmed = rawUrl.trim()
        if (!trimmed.startsWith("https://") && !trimmed.startsWith("http://")) {
            _importStatus.value = "Yalnızca geçerli http:// veya https:// M3U adresleri desteklenir."
            return
        }
        _importStatus.value = "Liste indiriliyor..."
        viewModelScope.launch {
            val resultMessage = withContext(Dispatchers.IO) {
                try {
                    val request = Request.Builder()
                        .url(trimmed)
                        .header("User-Agent", "AutoVisionX-Android/1.0")
                        .build()
                    okHttpClient.newCall(request).execute().use { response ->
                        if (!response.isSuccessful) {
                            return@withContext "Liste indirilemedi (HTTP ${response.code})."
                        }
                        val body = response.body?.charStream()?.use { reader ->
                            val buffer = CharArray(8192)
                            val out = StringBuilder()
                            while (true) {
                                val count = reader.read(buffer)
                                if (count < 0) break
                                if (out.length + count > 4 * 1024 * 1024) {
                                    return@withContext "Liste 4 MB sınırını aşıyor."
                                }
                                out.append(buffer, 0, count)
                            }
                            out.toString()
                        }.orEmpty()
                        if (body.length > 4 * 1024 * 1024) {
                            return@withContext "Liste 4 MB sınırını aşıyor."
                        }
                        val parsed = M3uParser.parse(body)
                        if (parsed.isEmpty()) {
                            return@withContext "Listede geçerli kanal bulunamadı."
                        }
                        val playlistId = UUID.nameUUIDFromBytes(trimmed.toByteArray()).toString()
                        val existing = channelDao.observeAllChannels().first().map { it.id }.toSet()
                        val entities = parsed.filter { it.id !in existing }.map { ch ->
                            ChannelEntity(
                                id = ch.id,
                                playlistId = playlistId,
                                name = ch.name,
                                streamUrl = ch.streamUrl,
                                logoUrl = ch.logoUrl,
                                groupTitle = ch.groupTitle,
                                country = ch.country,
                                epgId = ch.epgId
                            )
                        }
                        if (entities.isNotEmpty()) channelDao.upsertAll(entities)
                        if (autoCatalog) appContext.getSharedPreferences("autovision_tv_catalog", Context.MODE_PRIVATE)
                            .edit().putBoolean("tr_public_v1", true).apply()
                        "${entities.size} yeni kanal başarıyla içe aktarıldı."
                    }
                } catch (e: Exception) {
                    "İçe aktarma hatası: ${e.localizedMessage ?: "Ağ hatası"}"
                }
            }
            _importStatus.value = resultMessage
        }
    }

    fun selectTheme(themeId: String, isDark: Boolean) {
        viewModelScope.launch {
            preferencesRepository.setTheme(themeId, isDark)
        }
    }

    fun toggleChannelFavorite(channelId: String, favorite: Boolean) {
        viewModelScope.launch {
            channelDao.setFavorite(channelId, favorite)
        }
    }

    override fun onCleared() {
        playbackEngine.release()
        super.onCleared()
    }
}
