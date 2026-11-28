package com.autovisionx.app.iptv

import org.xmlpull.v1.XmlPullParser
import org.xmlpull.v1.XmlPullParserFactory
import java.io.StringReader

data class EpgProgramme(
    val channelId: String,
    val title: String,
    val startRaw: String,
    val stopRaw: String,
    val description: String? = null
)

object XmltvEpgParser {
    fun parse(xmlContent: String): List<EpgProgramme> {
        val list = mutableListOf<EpgProgramme>()
        val factory = XmlPullParserFactory.newInstance()
        val parser = factory.newPullParser()
        parser.setInput(StringReader(xmlContent))

        var currentChannel: String? = null
        var currentStart = ""
        var currentStop = ""
        var currentTitle = ""
        var currentDesc: String? = null
        var insideProgramme = false
        var currentTag: String? = null

        var eventType = parser.eventType
        while (eventType != XmlPullParser.END_DOCUMENT) {
            when (eventType) {
                XmlPullParser.START_TAG -> {
                    currentTag = parser.name
                    if (currentTag == "programme") {
                        insideProgramme = true
                        currentChannel = parser.getAttributeValue(null, "channel")
                        currentStart = parser.getAttributeValue(null, "start") ?: ""
                        currentStop = parser.getAttributeValue(null, "stop") ?: ""
                        currentTitle = ""
                        currentDesc = null
                    }
                }
                XmlPullParser.TEXT -> {
                    if (insideProgramme) {
                        val text = parser.text?.trim().orEmpty()
                        if (text.isNotEmpty()) {
                            when (currentTag) {
                                "title" -> currentTitle = text
                                "desc" -> currentDesc = text
                            }
                        }
                    }
                }
                XmlPullParser.END_TAG -> {
                    if (parser.name == "programme" && insideProgramme) {
                        if (!currentChannel.isNullOrBlank() && currentTitle.isNotBlank()) {
                            list.add(
                                EpgProgramme(
                                    channelId = currentChannel,
                                    title = currentTitle,
                                    startRaw = currentStart,
                                    stopRaw = currentStop,
                                    description = currentDesc
                                )
                            )
                        }
                        insideProgramme = false
                    }
                    currentTag = null
                }
            }
            eventType = parser.next()
        }
        return list
    }
}
