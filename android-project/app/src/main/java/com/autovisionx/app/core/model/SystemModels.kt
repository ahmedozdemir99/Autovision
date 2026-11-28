package com.autovisionx.app.core.model

enum class ModuleStatus {
    WORKING,
    UNTESTED,
    IN_DEVELOPMENT,
    UNSUPPORTED_ON_AA
}

enum class VehicleDriveState {
    PARKED,
    DRIVING,
    UNKNOWN // Güvenli varsayılan: video özellikleri kapalı
}

enum class MediaEngineType(val displayName: String) {
    MEDIA3("AndroidX Media3 (ExoPlayer)"),
    LIBVLC("LibVLC Alternatif Motor")
}

enum class StreamErrorCategory(val turkishTitle: String, val explanation: String) {
    TIMEOUT(
        "Bağlantı Zaman Aşımı",
        "Yayın sunucusu belirtilen süre içinde yanıt vermedi."
    ),
    ACCESS_DENIED(
        "Erişim Hatası (401/403)",
        "Yayın yetkisiz erişim veya coğrafi kısıtlama nedeniyle reddedildi."
    ),
    CODEC_MISMATCH(
        "Codec Uyumsuzluğu",
        "Media3 donanım çözücüsü bu akışı desteklemiyor; LibVLC alternatif motoru ile test edilebilir."
    ),
    SERVER_ERROR(
        "Sunucu Hatası (5xx)",
        "Kaynak sunucu geçici olarak hizmet dışı."
    ),
    NETWORK_UNAVAILABLE(
        "Ağ Bağlantısı Yok",
        "İnternet bağlantısı kesildi."
    )
}

data class IptvChannel(
    val id: String,
    val name: String,
    val streamUrl: String,
    val logoUrl: String? = null,
    val groupTitle: String = "Genel",
    val country: String = "TR",
    val epgId: String? = null
)

data class RadioStation(
    val id: String,
    val name: String,
    val streamUrl: String,
    val genre: String,
    val country: String = "TR"
)

data class PlaybackUiState(
    val activeTitle: String? = null,
    val activeSubtitle: String? = null,
    val activeUrl: String? = null,
    val isVideo: Boolean = false,
    val isPlaying: Boolean = false,
    val isBuffering: Boolean = false,
    val engine: MediaEngineType = MediaEngineType.MEDIA3,
    val errorCategory: StreamErrorCategory? = null,
    val errorMessage: String? = null
)

data class ObdReadOnlySnapshot(
    val connected: Boolean = false,
    val adapterName: String? = null,
    val rpm: Int? = null,
    val speedKmh: Int? = null,
    val coolantTempC: Int? = null,
    val batteryVoltage: Double? = null,
    val engineLoadPct: Int? = null,
    val dtcCodes: List<String> = emptyList(),
    val lastUpdatedEpochMs: Long? = null
)

object StarterMediaCatalog {
    val starterChannels = listOf(
        IptvChannel(
            id = "pub-trt-haber",
            name = "TRT Haber (Resmî HLS)",
            streamUrl = "https://tv-trthaber.medya.trt.com.tr/master.m3u8",
            groupTitle = "Haber",
            country = "TR",
            epgId = "TRTHaber.tr"
        ),
        IptvChannel(
            id = "pub-trt-1",
            name = "TRT 1 (Resmî HLS)",
            streamUrl = "https://tv-trt1.medya.trt.com.tr/master.m3u8",
            groupTitle = "Ulusal",
            country = "TR",
            epgId = "TRT1.tr"
        ),
        IptvChannel(
            id = "pub-trt-spor",
            name = "TRT Spor (Resmî HLS)",
            streamUrl = "https://tv-trtspor1.medya.trt.com.tr/master.m3u8",
            groupTitle = "Spor",
            country = "TR",
            epgId = "TRTSpor.tr"
        )
    )

    val starterRadioStations = listOf(
        RadioStation(
            id = "radio-trt-radyo1",
            name = "TRT Radyo 1",
            streamUrl = "https://rd-trtradyo1.medya.trt.com.tr/master.m3u8",
            genre = "Haber & Kültür",
            country = "TR"
        ),
        RadioStation(
            id = "radio-trt-fm",
            name = "TRT FM",
            streamUrl = "https://rd-trtfm.medya.trt.com.tr/master.m3u8",
            genre = "Pop & Türkçe",
            country = "TR"
        ),
        RadioStation(
            id = "radio-trt-nagme",
            name = "TRT Nağme",
            streamUrl = "https://rd-trtnagme.medya.trt.com.tr/master.m3u8",
            genre = "Türk Sanat Müziği",
            country = "TR"
        ),
        RadioStation(
            id = "radio-somafm-groove",
            name = "SomaFM Groove Salad",
            streamUrl = "https://ice1.somafm.com/groovesalad-128-mp3",
            genre = "Ambient / Lounge",
            country = "US"
        )
    )
}
