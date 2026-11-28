package com.autovisionx.app.car

import android.content.Intent
import android.content.pm.ApplicationInfo
import androidx.car.app.CarAppService
import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.Session
import androidx.car.app.hardware.common.OnCarDataAvailableListener
import androidx.car.app.hardware.info.Speed
import androidx.car.app.model.Action
import androidx.car.app.model.ItemList
import androidx.car.app.model.ListTemplate
import androidx.car.app.model.Row
import androidx.car.app.model.Template
import androidx.car.app.validation.HostValidator
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import com.autovisionx.app.core.model.StarterMediaCatalog
import com.autovisionx.app.core.model.VehicleDriveState

/**
 * AndroidX Car App Library tabanlı resmî araç ekranı servisi.
 * Android Auto sürüş kısıtlamalarına tam uyumludur:
 * - Park durumu CarInfo hız verisiyle doğrulanmadıkça video özellikleri kesinlikle kilitlidir.
 * - Araç ekranında yalnızca platform tarafından desteklenen şablonlar sunulur.
 */
class AutoVisionCarAppService : CarAppService() {

    override fun createHostValidator(): HostValidator {
        return if ((applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            HostValidator.ALLOW_ALL_HOSTS_VALIDATOR
        } else {
            HostValidator.Builder(applicationContext).build()
        }
    }

    override fun onCreateSession(): Session {
        return object : Session() {
            override fun onCreateScreen(intent: Intent): Screen {
                return AutoVisionCarHomeScreen(carContext)
            }
        }
    }
}

class AutoVisionCarHomeScreen(carContext: CarContext) : Screen(carContext) {

    private var driveState: VehicleDriveState = VehicleDriveState.UNKNOWN
    private var speedListener: OnCarDataAvailableListener<Speed>? = null

    init {
        lifecycle.addObserver(object : DefaultLifecycleObserver {
            override fun onStart(owner: LifecycleOwner) {
                speedListener = VehicleParkStateMonitor.attachToCarContext(carContext) { nextState ->
                    if (driveState != nextState) {
                        driveState = nextState
                        invalidate()
                    }
                }
            }

            override fun onStop(owner: LifecycleOwner) {
                VehicleParkStateMonitor.detachFromCarContext(carContext, speedListener)
                speedListener = null
            }
        })
    }

    override fun onGetTemplate(): Template {
        val safetyText = when (driveState) {
            VehicleDriveState.PARKED -> "Araç sabit doğrulandı (Park). Araç ekranında yine de yalnızca resmî ses/şablon deneyimi sunulur."
            VehicleDriveState.DRIVING -> "Araç hareket halinde: tüm video akışları kilitlidir."
            VehicleDriveState.UNKNOWN -> "Park durumu henüz doğrulanmadı: güvenlik gereği video oynatma kilitlidir."
        }

        val listBuilder = ItemList.Builder()
            .addItem(
                Row.Builder()
                    .setTitle("İnternet Radyosu ve Ses Merkezi")
                    .addText("Resmî Android Auto MediaLibraryService istasyonlarını görüntüle")
                    .setOnClickListener {
                        screenManager.push(AutoVisionCarRadioScreen(carContext))
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Sürüş & Park Güvenliği")
                    .addText(safetyText)
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Opel Astra K (R 4.0 IntelliLink)")
                    .addText("USB veri bağlantısı · Yalnızca desteklenen Car App şablonları")
                    .build()
            )

        return ListTemplate.Builder()
            .setSingleList(listBuilder.build())
            .setTitle("AutoVision X")
            .setHeaderAction(Action.APP_ICON)
            .build()
    }
}

class AutoVisionCarRadioScreen(carContext: CarContext) : Screen(carContext) {
    override fun onGetTemplate(): Template {
        val listBuilder = ItemList.Builder()
        StarterMediaCatalog.starterRadioStations.forEach { station ->
            listBuilder.addItem(
                Row.Builder()
                    .setTitle(station.name)
                    .addText("${station.genre} · Android Auto Medya Sekmesinden Oynatılabilir")
                    .build()
            )
        }

        return ListTemplate.Builder()
            .setSingleList(listBuilder.build())
            .setTitle("İnternet Radyosu")
            .setHeaderAction(Action.BACK)
            .build()
    }
}
