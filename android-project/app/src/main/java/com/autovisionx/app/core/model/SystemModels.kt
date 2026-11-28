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
        "Media3 donanım çözücüsü bu akışı desteklemiyor; isteğe bağlı LibVLC motoru ile test edilebilir."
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
