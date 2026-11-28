package com.autovisionx.app

import androidx.car.app.hardware.common.CarValue
import com.autovisionx.app.car.VehicleParkStateMonitor
import com.autovisionx.app.core.model.MediaEngineType
import com.autovisionx.app.core.model.StarterMediaCatalog
import com.autovisionx.app.core.model.VehicleDriveState
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PlaybackAndSafetyTest {

    @Test
    fun `unverified or missing car speed defaults safely to UNKNOWN`() {
        assertEquals(
            VehicleDriveState.UNKNOWN,
            VehicleParkStateMonitor.classifySpeedToDriveState(CarValue.STATUS_UNIMPLEMENTED, 0f)
        )
        assertEquals(
            VehicleDriveState.UNKNOWN,
            VehicleParkStateMonitor.classifySpeedToDriveState(CarValue.STATUS_UNKNOWN, null)
        )
    }

    @Test
    fun `stationary speed classifies as PARKED and moving speed classifies as DRIVING`() {
        assertEquals(
            VehicleDriveState.PARKED,
            VehicleParkStateMonitor.classifySpeedToDriveState(CarValue.STATUS_SUCCESS, 0.0f)
        )
        assertEquals(
            VehicleDriveState.DRIVING,
            VehicleParkStateMonitor.classifySpeedToDriveState(CarValue.STATUS_SUCCESS, 2.5f)
        )
    }

    @Test
    fun `starter radio and media catalog exposes valid HTTPS streams and dual engines`() {
        assertTrue(StarterMediaCatalog.starterRadioStations.all { it.streamUrl.startsWith("https://") })
        assertTrue(StarterMediaCatalog.starterChannels.all { it.streamUrl.startsWith("https://") })
        assertEquals(2, MediaEngineType.entries.size)
    }
}
