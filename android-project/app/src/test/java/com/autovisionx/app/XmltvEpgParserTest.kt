package com.autovisionx.app

import com.autovisionx.app.iptv.XmltvEpgParser
import org.junit.Assert.assertEquals
import org.junit.Test

class XmltvEpgParserTest {

    @Test
    fun parsesProgrammeEntriesFromXmltv() {
        val xml = """
            <tv>
              <programme start="20261128180000 +0300" stop="20261128190000 +0300" channel="trthaber.tr">
                <title>Ana Haber</title>
                <desc>Günün gelişmeleri</desc>
              </programme>
            </tv>
        """.trimIndent()

        val result = XmltvEpgParser.parse(xml)
        assertEquals(1, result.size)
        assertEquals("trthaber.tr", result[0].channelId)
        assertEquals("Ana Haber", result[0].title)
    }
}
