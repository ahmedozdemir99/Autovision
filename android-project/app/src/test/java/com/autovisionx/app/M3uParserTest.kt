package com.autovisionx.app

import com.autovisionx.app.iptv.M3uParser
import org.junit.Assert.assertEquals
import org.junit.Test

class M3uParserTest {

    @Test
    fun parseValidM3uContent_extractsChannelsAndMetadata() {
        val sample = """
            #EXTM3U
            #EXTINF:-1 tvg-id="trt1.tr" tvg-logo="https://example.com/trt1.png" tvg-country="TR" group-title="Ulusal",TRT 1
            https://example.com/live/trt1.m3u8
            #EXTINF:-1 group-title="Haber",TRT Haber
            https://example.com/live/trthaber.m3u8
        """.trimIndent()

        val result = M3uParser.parse(sample)
        assertEquals(2, result.size)
        assertEquals("TRT 1", result[0].name)
        assertEquals("Ulusal", result[0].groupTitle)
        assertEquals("TR", result[0].country)
        assertEquals("trt1.tr", result[0].epgId)
        assertEquals("TRT Haber", result[1].name)
    }
}
