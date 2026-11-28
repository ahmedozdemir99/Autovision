package com.autovisionx.app.car

import android.content.Intent
import android.content.pm.ApplicationInfo
import androidx.car.app.CarAppService
import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.Session
import androidx.car.app.model.Action
import androidx.car.app.model.ItemList
import androidx.car.app.model.ListTemplate
import androidx.car.app.model.Row
import androidx.car.app.model.Template
import androidx.car.app.validation.HostValidator

/**
 * AndroidX Car App Library tabanlı resmi araç ekranı servisi.
 * Android Auto sürüş kısıtlamalarına tam uyumludur: desteklenmeyen video/yansıtma özellikleri sunulmaz.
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

    override fun onGetTemplate(): Template {
        val listBuilder = ItemList.Builder()
            .addItem(
                Row.Builder()
                    .setTitle("İnternet Radyosu ve Müzik")
                    .addText("Resmî Android Auto MediaLibraryService üzerinden ses oynatma")
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Sürüş Güvenliği Politikası")
                    .addText("Video ve Canlı TV sürüş esnasında araç ekranında kilitlidir.")
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Opel Astra K (R 4.0 IntelliLink)")
                    .addText("USB veri bağlantısı ve ses kontrolleri için hazır")
                    .build()
            )

        return ListTemplate.Builder()
            .setSingleList(listBuilder.build())
            .setTitle("AutoVision X")
            .setHeaderAction(Action.APP_ICON)
            .build()
    }
}
