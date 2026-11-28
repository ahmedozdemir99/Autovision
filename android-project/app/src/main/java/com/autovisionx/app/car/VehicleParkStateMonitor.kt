package com.autovisionx.app.car

import androidx.car.app.CarContext
import androidx.car.app.hardware.CarHardwareManager
import androidx.car.app.hardware.common.CarValue
import androidx.car.app.hardware.common.OnCarDataAvailableListener
import androidx.car.app.hardware.info.Speed
import com.autovisionx.app.core.model.VehicleDriveState
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Güvenilir park/sürüş durumu izleyici.
 * Araç hız verisi alınamıyorsa veya belirsizse her zaman güvenli varsayılan olarak
 * [VehicleDriveState.UNKNOWN] döner ve araç/telefon video yüzeyleri kapalı kalır.
 */
object VehicleParkStateMonitor {

    private const val PARKED_SPEED_THRESHOLD_MPS = 0.15f
    private const val DRIVING_SPEED_THRESHOLD_MPS = 0.50f

    private val _carDriveState = MutableStateFlow(VehicleDriveState.UNKNOWN)
    val carDriveState: StateFlow<VehicleDriveState> = _carDriveState.asStateFlow()

    private val _lastSpeedKmh = MutableStateFlow<Int?>(null)
    val lastSpeedKmh: StateFlow<Int?> = _lastSpeedKmh.asStateFlow()

    fun classifySpeedToDriveState(speedStatus: Int, speedMps: Float?): VehicleDriveState {
        if (speedStatus != CarValue.STATUS_SUCCESS || speedMps == null) {
            return VehicleDriveState.UNKNOWN
        }
        val absSpeed = kotlin.math.abs(speedMps)
        return when {
            absSpeed <= PARKED_SPEED_THRESHOLD_MPS -> VehicleDriveState.PARKED
            absSpeed >= DRIVING_SPEED_THRESHOLD_MPS -> VehicleDriveState.DRIVING
            else -> VehicleDriveState.DRIVING
        }
    }

    fun attachToCarContext(
        carContext: CarContext,
        onStateChanged: (VehicleDriveState) -> Unit
    ): OnCarDataAvailableListener<Speed>? {
        val manager = runCatching {
            carContext.getCarService(CarHardwareManager::class.java)
        }.getOrNull() ?: run {
            _carDriveState.value = VehicleDriveState.UNKNOWN
            onStateChanged(VehicleDriveState.UNKNOWN)
            return null
        }

        val listener = OnCarDataAvailableListener<Speed> { speed ->
            val speedValue = speed.displaySpeedMetersPerSecond
            val nextState = classifySpeedToDriveState(speedValue.status, speedValue.value)
            _lastSpeedKmh.value = if (speedValue.status == CarValue.STATUS_SUCCESS && speedValue.value != null) {
                kotlin.math.round(kotlin.math.abs(speedValue.value!!) * 3.6f).toInt()
            } else {
                null
            }
            _carDriveState.value = nextState
            onStateChanged(nextState)
        }

        return try {
            manager.carInfo.addSpeedListener(carContext.mainExecutor, listener)
            listener
        } catch (_: SecurityException) {
            _carDriveState.value = VehicleDriveState.UNKNOWN
            onStateChanged(VehicleDriveState.UNKNOWN)
            null
        }
    }

    fun detachFromCarContext(carContext: CarContext, listener: OnCarDataAvailableListener<Speed>?) {
        if (listener == null) return
        runCatching {
            val manager = carContext.getCarService(CarHardwareManager::class.java)
            manager.carInfo.removeSpeedListener(listener)
        }
        _carDriveState.value = VehicleDriveState.UNKNOWN
    }
}
