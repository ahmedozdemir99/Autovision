package com.autovisionx.app.data.preferences

import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

data class UserPreferences(
    val themeId: String = "ocean-blue",
    val isDarkTheme: Boolean = true,
    val bufferSeconds: Int = 20,
    val preferredEngine: String = "libvlc",
    val hardwareAccelEnabled: Boolean = true
)

@Singleton
class UserPreferencesRepository @Inject constructor(
    private val dataStore: DataStore<Preferences>
) {
    private object Keys {
        val THEME_ID = stringPreferencesKey("theme_id")
        val IS_DARK = booleanPreferencesKey("is_dark")
        val BUFFER_SEC = intPreferencesKey("buffer_sec")
        val ENGINE = stringPreferencesKey("preferred_engine")
        val HW_ACCEL = booleanPreferencesKey("hw_accel")
    }

    val preferences: Flow<UserPreferences> = dataStore.data.map { prefs ->
        UserPreferences(
            themeId = prefs[Keys.THEME_ID] ?: "ocean-blue",
            isDarkTheme = prefs[Keys.IS_DARK] ?: true,
            bufferSeconds = prefs[Keys.BUFFER_SEC] ?: 20,
            preferredEngine = prefs[Keys.ENGINE] ?: "libvlc",
            hardwareAccelEnabled = prefs[Keys.HW_ACCEL] ?: true
        )
    }

    suspend fun setTheme(themeId: String, isDark: Boolean) {
        dataStore.edit {
            it[Keys.THEME_ID] = themeId
            it[Keys.IS_DARK] = isDark
        }
    }

    suspend fun setPlaybackConfig(bufferSeconds: Int, engine: String, hwAccel: Boolean) {
        dataStore.edit {
            it[Keys.BUFFER_SEC] = bufferSeconds.coerceIn(10, 60)
            it[Keys.ENGINE] = engine
            it[Keys.HW_ACCEL] = hwAccel
        }
    }
}
