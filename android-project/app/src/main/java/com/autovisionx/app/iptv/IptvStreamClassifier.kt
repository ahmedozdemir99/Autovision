package com.autovisionx.app.iptv

import com.autovisionx.app.core.model.StreamErrorCategory
import java.net.SocketTimeoutException
import java.net.UnknownHostException

object IptvStreamClassifier {

    fun classifyHttpStatus(statusCode: Int): StreamErrorCategory? {
        return when {
            statusCode == 401 || statusCode == 403 -> StreamErrorCategory.ACCESS_DENIED
            statusCode in 500..599 -> StreamErrorCategory.SERVER_ERROR
            statusCode == 408 || statusCode == 504 -> StreamErrorCategory.TIMEOUT
            else -> null
        }
    }

    fun classifyThrowable(error: Throwable): StreamErrorCategory {
        return when (error) {
            is SocketTimeoutException -> StreamErrorCategory.TIMEOUT
            is UnknownHostException -> StreamErrorCategory.NETWORK_UNAVAILABLE
            else -> {
                val msg = error.message.orEmpty().lowercase()
                when {
                    "403" in msg || "401" in msg || "forbidden" in msg -> StreamErrorCategory.ACCESS_DENIED
                    "codec" in msg || "decoder" in msg || "unsupported" in msg -> StreamErrorCategory.CODEC_MISMATCH
                    "timeout" in msg -> StreamErrorCategory.TIMEOUT
                    else -> StreamErrorCategory.NETWORK_UNAVAILABLE
                }
            }
        }
    }
}
