package com.autovisionx.app

import com.autovisionx.app.obd.ObdReadOnlyClient
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ObdReadOnlyClientTest {

    @Test
    fun blocksEcuWriteAndDtcClearCommands() {
        assertFalse(ObdReadOnlyClient.isCommandAllowed("04"))
        assertFalse(ObdReadOnlyClient.isCommandAllowed("2E 12 34"))
        assertTrue(ObdReadOnlyClient.isCommandAllowed("010C"))
        assertTrue(ObdReadOnlyClient.isCommandAllowed("ATRV"))
    }

    @Test
    fun parsesRpmAndCoolantCorrectly() {
        // 41 0C 0F A0 -> ((15 * 256) + 160) / 4 = 1000 RPM
        assertEquals(1000, ObdReadOnlyClient.parseRpmResponse("41 0C 0F A0"))
        // 41 05 82 -> 130 - 40 = 90 C
        assertEquals(90, ObdReadOnlyClient.parseCoolantTempResponse("41 05 82"))
    }
}
