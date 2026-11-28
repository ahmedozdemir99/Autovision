package com.autovisionx.app.obd

/**
 * Salt-okunur Bluetooth ELM327 OBD-II istemcisi.
 * Güvenlik gereği ECU yazma, kodlama veya arıza kodu silme (Mode 04) komutları kesinlikle yasaktır.
 */
object ObdReadOnlyClient {

    private val allowedReadOnlyPrefixes = setOf("01", "03", "09", "ATRV", "ATZ", "ATE0", "ATSP0")

    fun isCommandAllowed(rawCommand: String): Boolean {
        val normalized = rawCommand.trim().uppercase()
        if (normalized.startsWith("04") || normalized.startsWith("08") || normalized.startsWith("2E") || normalized.startsWith("3B")) {
            return false
        }
        return allowedReadOnlyPrefixes.any { normalized.startsWith(it) }
    }

    fun parseRpmResponse(hexResponse: String): Int? {
        val clean = hexResponse.replace(" ", "").uppercase()
        val idx = clean.indexOf("410C")
        if (idx == -1 || clean.length < idx + 8) return null
        val a = clean.substring(idx + 4, idx + 6).toIntOrNull(16) ?: return null
        val b = clean.substring(idx + 6, idx + 8).toIntOrNull(16) ?: return null
        return ((a * 256) + b) / 4
    }

    fun parseSpeedResponse(hexResponse: String): Int? {
        val clean = hexResponse.replace(" ", "").uppercase()
        val idx = clean.indexOf("410D")
        if (idx == -1 || clean.length < idx + 6) return null
        return clean.substring(idx + 4, idx + 6).toIntOrNull(16)
    }

    fun parseCoolantTempResponse(hexResponse: String): Int? {
        val clean = hexResponse.replace(" ", "").uppercase()
        val idx = clean.indexOf("4105")
        if (idx == -1 || clean.length < idx + 6) return null
        val raw = clean.substring(idx + 4, idx + 6).toIntOrNull(16) ?: return null
        return raw - 40
    }
}
