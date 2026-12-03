package com.autovisionx.app.media

import android.Manifest
import android.content.ContentUris
import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.MediaStore.Audio.AudioColumns
import android.provider.MediaStore.Audio.Media
import androidx.core.content.ContextCompat

internal object PhoneMusicLibrary {
    data class Track(val id: Long, val title: String, val artist: String, val uri: Uri)

    val permission: String
        get() = if (Build.VERSION.SDK_INT >= 33) Manifest.permission.READ_MEDIA_AUDIO
            else Manifest.permission.READ_EXTERNAL_STORAGE

    fun hasPermission(context: Context): Boolean =
        ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED

    fun tracks(context: Context, id: Long? = null): List<Track> {
        val audio = Media.EXTERNAL_CONTENT_URI
        val idColumn = Media._ID
        val titleColumn = Media.TITLE
        val projection = arrayOf(idColumn, titleColumn, AudioColumns.ARTIST)
        // Some recordings and downloads are indexed as audio without the IS_MUSIC flag.
        val audioSelection = listOf(AudioColumns.IS_ALARM, AudioColumns.IS_NOTIFICATION, AudioColumns.IS_RINGTONE)
            .joinToString(" AND ") { "($it = 0 OR $it IS NULL)" }
        val selection = if (id == null) audioSelection else "$audioSelection AND $idColumn = ?"
        return context.contentResolver.query(
            audio, projection, selection, id?.let { arrayOf(it.toString()) }, "$titleColumn ASC"
        )?.use { cursor ->
            buildList {
                while (cursor.moveToNext()) {
                    val trackId = cursor.getLong(0)
                    add(Track(
                        trackId,
                        cursor.getString(1).orEmpty().ifBlank { "İsimsiz kayıt" },
                        cursor.getString(2).orEmpty().takeUnless { it == "<unknown>" }.orEmpty(),
                        ContentUris.withAppendedId(audio, trackId)
                    ))
                }
            }
        }.orEmpty()
    }
}
