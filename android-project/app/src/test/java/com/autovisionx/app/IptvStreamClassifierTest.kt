package com.autovisionx.app

import com.autovisionx.app.core.model.StreamErrorCategory
import com.autovisionx.app.iptv.IptvStreamClassifier
import org.junit.Assert.assertEquals
import org.junit.Test
import java.net.SocketTimeoutException

class IptvStreamClassifierTest {

    @Test
    fun mapsHttpErrorsAndTimeoutsCorrectly() {
        assertEquals(StreamErrorCategory.ACCESS_DENIED, IptvStreamClassifier.classifyHttpStatus(403))
        assertEquals(StreamErrorCategory.SERVER_ERROR, IptvStreamClassifier.classifyHttpStatus(502))
        assertEquals(StreamErrorCategory.TIMEOUT, IptvStreamClassifier.classifyThrowable(SocketTimeoutException()))
    }
}
