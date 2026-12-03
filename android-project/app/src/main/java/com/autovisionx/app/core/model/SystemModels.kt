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
        ),
        IptvChannel("pub-trt-belgesel", "TRT Belgesel",
            "https://tv-trtbelgesel.medya.trt.com.tr/master.m3u8", groupTitle = "Belgesel"),
        IptvChannel("pub-trt-muzik", "TRT Müzik",
            "https://tv-trtmuzik.medya.trt.com.tr/master.m3u8", groupTitle = "Müzik"),
        IptvChannel("pub-trt-avaz", "TRT Avaz",
            "https://tv-trtavaz.medya.trt.com.tr/master.m3u8", groupTitle = "Kültür"),
        IptvChannel("pub-trt-world", "TRT World",
            "https://tv-trtworld.medya.trt.com.tr/master.m3u8", groupTitle = "Haber"),
        IptvChannel("pub-trt-kurdi", "TRT Kurdî",
            "https://tv-trtkurdi.medya.trt.com.tr/master.m3u8", groupTitle = "Ulusal"),
        IptvChannel("pub-trt-2", "TRT 2",
            "https://tv-trt2.medya.trt.com.tr/master.m3u8", groupTitle = "Kültür"),
        IptvChannel("pub-trt-turk", "TRT Türk",
            "https://tv-trtturk.medya.trt.com.tr/master.m3u8", groupTitle = "Ulusal"),
        IptvChannel("pub-trt-cocuk", "TRT Çocuk",
            "https://tv-trtcocuk.medya.trt.com.tr/master.m3u8", groupTitle = "Çocuk"),
        IptvChannel("pub-trt-arabi", "TRT Arabi",
            "https://tv-trtarabi.medya.trt.com.tr/master.m3u8", groupTitle = "Haber"),
        IptvChannel("pub-trt-spor-yildiz", "TRT Spor Yıldız",
            "https://tv-trtspor2.medya.trt.com.tr/master.m3u8", groupTitle = "Spor")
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
            id = "radio-trt-radyo3",
            name = "TRT Radyo 3",
            streamUrl = "https://rd-trtradyo3.medya.trt.com.tr/master.m3u8",
            genre = "Klasik & Caz",
            country = "TR"
        ),
        RadioStation(
            id = "radio-trt-turku",
            name = "TRT Türkü",
            streamUrl = "https://rd-trtturku.medya.trt.com.tr/master.m3u8",
            genre = "Türk Halk Müziği",
            country = "TR"
        ),
        RadioStation(
            id = "radio-trt-haber",
            name = "TRT Radyo Haber",
            streamUrl = "https://rd-trtradyohaber.medya.trt.com.tr/master.m3u8",
            genre = "Haber",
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
