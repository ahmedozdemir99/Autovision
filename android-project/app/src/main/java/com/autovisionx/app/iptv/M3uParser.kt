package com.autovisionx.app.iptv

import com.autovisionx.app.core.model.IptvChannel
import java.util.UUID

object M3uParser {

    private val attrRegex = Regex("""([a-zA-Z0-9-]+)="([^"]*)"""")

    fun parse(content: String): List<IptvChannel> {
        val lines = content.lineSequence()
            .map { it.trim() }
            .filter { it.isNotEmpty() }
            .toList()

        val channels = mutableListOf<IptvChannel>()
        var pendingAttrs: Map<String, String> = emptyMap()
        var pendingName = ""

        for (line in lines) {
            if (line.startsWith("#EXTINF:")) {
                val attrs = mutableMapOf<String, String>()
                attrRegex.findAll(line).forEach { match ->
                    attrs[match.groupValues[1].lowercase()] = match.groupValues[2]
                }
                val commaIdx = line.lastIndexOf(',')
                pendingName = if (commaIdx != -1 && commaIdx + 1 < line.length) {
                    line.substring(commaIdx + 1).trim()
                } else {
                    attrs["tvg-name"] ?: "İsimsiz Kanal"
                }
                pendingAttrs = attrs
            } else if (!line.startsWith("#") && (line.startsWith("http://") || line.startsWith("https://"))) {
                val name = pendingName.ifBlank { "Kanal ${channels.size + 1}" }
                channels.add(
                    IptvChannel(
                        id = UUID.nameUUIDFromBytes("$name|$line".toByteArray()).toString(),
                        name = name,
                        streamUrl = line,
                        logoUrl = pendingAttrs["tvg-logo"]?.takeIf { it.isNotBlank() },
                        groupTitle = pendingAttrs["group-title"]?.takeIf { it.isNotBlank() } ?: "Genel",
                        country = pendingAttrs["tvg-country"]?.takeIf { it.isNotBlank() } ?: "TR",
                        epgId = pendingAttrs["tvg-id"]?.takeIf { it.isNotBlank() }
                    )
                )
                pendingAttrs = emptyMap()
                pendingName = ""
            }
        }
        return channels
    }
}
