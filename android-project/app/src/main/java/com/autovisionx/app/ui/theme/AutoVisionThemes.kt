package com.autovisionx.app.ui.theme

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.graphics.Color

data class AutoVisionThemeSpec(
    val id: String,
    val displayName: String,
    val accent: Color,
    val darkBg: Color,
    val darkSurface: Color
)

object AutoVisionThemes {
    val allThemes = listOf(
        AutoVisionThemeSpec("ocean-blue", "Ocean Blue", Color(0xFF22D3EE), Color(0xFF080C12), Color(0xFF111824)),
        AutoVisionThemeSpec("midnight-black", "Midnight Black", Color(0xFF38BDF8), Color(0xFF05070B), Color(0xFF0D1117)),
        AutoVisionThemeSpec("carbon-sport", "Carbon Sport", Color(0xFFF43F5E), Color(0xFF0A0A0C), Color(0xFF141519)),
        AutoVisionThemeSpec("german-luxury", "German Luxury", Color(0xFFF59E0B), Color(0xFF0B0D10), Color(0xFF15181E)),
        AutoVisionThemeSpec("electric-minimal", "Electric Minimal", Color(0xFF10B981), Color(0xFF070B0E), Color(0xFF10161B)),
        AutoVisionThemeSpec("classic-opel", "Classic Opel", Color(0xFFEAB308), Color(0xFF090B0E), Color(0xFF12151B)),
        AutoVisionThemeSpec("neon-ambient", "Neon Ambient", Color(0xFF60A5FA), Color(0xFF070A14), Color(0xFF0F1526)),
        AutoVisionThemeSpec("titanium-silver", "Titanium Silver", Color(0xFF94A3B8), Color(0xFF0C0E12), Color(0xFF161920)),
        AutoVisionThemeSpec("amoled-black", "AMOLED Black", Color(0xFF06B6D4), Color(0xFF000000), Color(0xFF090B0E))
    )

    fun colorSchemeFor(themeId: String, isDark: Boolean): ColorScheme {
        val spec = allThemes.firstOrNull { it.id == themeId } ?: allThemes.first()
        return if (isDark) {
            darkColorScheme(
                primary = spec.accent,
                background = spec.darkBg,
                surface = spec.darkSurface,
                onBackground = Color(0xFFF1F5F9),
                onSurface = Color(0xFFF1F5F9)
            )
        } else {
            lightColorScheme(
                primary = spec.accent,
                background = Color(0xFFF1F5F9),
                surface = Color(0xFFFFFFFF),
                onBackground = Color(0xFF0F172A),
                onSurface = Color(0xFF0F172A)
            )
        }
    }
}
