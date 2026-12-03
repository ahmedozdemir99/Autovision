package com.autovisionx.app.media

import android.content.ContentUris
import android.net.Uri
import android.provider.MediaStore
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.LibraryResult
import androidx.media3.session.MediaLibraryService
import androidx.media3.session.MediaSession
import com.autovisionx.app.core.model.StarterMediaCatalog
import com.autovisionx.app.data.local.ChannelDao
import com.google.common.collect.ImmutableList
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.guava.future
import javax.inject.Inject

/**
 * Android Auto ve Bluetooth direksiyon medya kontrolleri için resmî Media3 MediaLibraryService.
 * Android Auto üzerinde yalnızca ses (radyo / favori ses akışları / yerel müzik) taraması ve kontrolü sunar.
 */
@AndroidEntryPoint
class AutoVisionMediaLibraryService : MediaLibraryService() {

    @Inject
    lateinit var channelDao: ChannelDao

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var mediaLibrarySession: MediaLibrarySession? = null

    private val callback = object : MediaLibrarySession.Callback {
        override fun onGetLibraryRoot(
            session: MediaLibrarySession,
            browser: MediaSession.ControllerInfo,
            params: LibraryParams?
        ): ListenableFuture<LibraryResult<MediaItem>> {
            val rootItem = MediaItem.Builder()
                .setMediaId("root")
                .setMediaMetadata(
                    MediaMetadata.Builder()
                        .setTitle("AutoVision X Medya")
                        .setIsBrowsable(true)
                        .setIsPlayable(false)
                        .build()
                )
                .build()
            return Futures.immediateFuture(LibraryResult.ofItem(rootItem, params))
        }

        override fun onGetChildren(
            session: MediaLibrarySession,
            browser: MediaSession.ControllerInfo,
            parentId: String,
            page: Int,
            pageSize: Int,
            params: LibraryParams?
        ): ListenableFuture<LibraryResult<ImmutableList<MediaItem>>> {
            return when (parentId) {
                "root" -> {
                    Futures.immediateFuture(
                        LibraryResult.ofItemList(
                            ImmutableList.of(
                                browsableFolder("radio_root", "İnternet Radyosu"),
                                browsableFolder("favorites_root", "Favori Kanallar · Ses"),
                                browsableFolder("local_music_root", "Telefon Müziği")
                            ),
                            params
                        )
                    )
                }

                "radio_root" -> {
                    val stations = StarterMediaCatalog.starterRadioStations.map { station ->
                        MediaItem.Builder()
                            .setMediaId("radio:${station.id}")
                            .setUri(Uri.parse(station.streamUrl))
                            .setMediaMetadata(
                                MediaMetadata.Builder()
                                    .setTitle(station.name)
                                    .setSubtitle(station.genre)
                                    .setIsBrowsable(false)
                                    .setIsPlayable(true)
                                    .build()
                            )
                            .build()
                    }
                    Futures.immediateFuture(
                        LibraryResult.ofItemList(ImmutableList.copyOf(stations), params)
                    )
                }

                "favorites_root" -> serviceScope.future {
                    val channels = favoriteAudioItems()
                    LibraryResult.ofItemList(ImmutableList.copyOf(channels), params)
                }

                "local_music_root" -> serviceScope.future {
                    val songs = localMusicItems()
                    LibraryResult.ofItemList(ImmutableList.copyOf(songs), params)
                }

                else -> Futures.immediateFuture(
                    LibraryResult.ofItemList(ImmutableList.of(), params)
                )
            }
        }

        override fun onAddMediaItems(
            mediaSession: MediaSession,
            controller: MediaSession.ControllerInfo,
            mediaItems: MutableList<MediaItem>
        ): ListenableFuture<MutableList<MediaItem>> {
            return serviceScope.future {
                val favorites = if (mediaItems.any { it.mediaId.startsWith("channel:") }) {
                    favoriteAudioItems().associateBy { it.mediaId }
                } else emptyMap()
                mediaItems.mapNotNull { item ->
                    when {
                        item.mediaId.startsWith("channel:") -> favorites[item.mediaId]
                        item.mediaId.startsWith("music:") -> item.mediaId.substringAfter(':')
                            .toLongOrNull()?.let { localMusicItems(it).firstOrNull() }
                        else -> StarterMediaCatalog.starterRadioStations.firstOrNull {
                            "radio:${it.id}" == item.mediaId
                        }?.let { station ->
                            playableItem(item.mediaId, station.name, station.genre, Uri.parse(station.streamUrl))
                        }
                    }
                }.toMutableList()
            }
        }
    }

    private suspend fun favoriteAudioItems(): List<MediaItem> {
        return channelDao.observeAllChannels().first()
            .filter { channel ->
                val uri = Uri.parse(channel.streamUrl)
                channel.isFavorite && uri.scheme == "https" && !uri.host.isNullOrBlank()
            }
            .map { channel ->
                playableItem("channel:${channel.id}", channel.name, channel.groupTitle, Uri.parse(channel.streamUrl))
            }
    }

    private fun localMusicItems(id: Long? = null): List<MediaItem> {
        val audio = MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
        val idColumn = MediaStore.Audio.Media._ID
        val titleColumn = MediaStore.Audio.Media.TITLE
        val artistColumn = MediaStore.Audio.Media.ARTIST
        val projection = arrayOf(idColumn, titleColumn, artistColumn)
        val selection = if (id == null) "${MediaStore.Audio.Media.IS_MUSIC} != 0"
            else "${MediaStore.Audio.Media.IS_MUSIC} != 0 AND $idColumn = ?"
        return try {
            contentResolver.query(audio, projection, selection, id?.let { arrayOf(it.toString()) }, "$titleColumn ASC")
                ?.use { cursor ->
                    buildList {
                        while (cursor.moveToNext()) {
                            val songId = cursor.getLong(0)
                            add(playableItem(
                                "music:$songId",
                                cursor.getString(1).orEmpty().ifBlank { "İsimsiz kayıt" },
                                cursor.getString(2).orEmpty(),
                                ContentUris.withAppendedId(audio, songId)
                            ))
                        }
                    }
                }.orEmpty()
        } catch (_: SecurityException) {
            emptyList()
        }
    }

    private fun playableItem(id: String, title: String, artist: String, uri: Uri): MediaItem {
        return MediaItem.Builder()
            .setMediaId(id)
            .setUri(uri)
            .setMediaMetadata(
                MediaMetadata.Builder()
                    .setTitle(title)
                    .setArtist(artist)
                    .setIsBrowsable(false)
                    .setIsPlayable(true)
                    .build()
            )
            .build()
    }

    private fun browsableFolder(id: String, title: String): MediaItem {
        return MediaItem.Builder()
            .setMediaId(id)
            .setMediaMetadata(
                MediaMetadata.Builder()
                    .setTitle(title)
                    .setIsBrowsable(true)
                    .setIsPlayable(false)
                    .build()
            )
            .build()
    }

    override fun onCreate() {
        super.onCreate()
        val audioAttributes = AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
            .build()

        val player = ExoPlayer.Builder(this)
            .setAudioAttributes(audioAttributes, true)
            .setHandleAudioBecomingNoisy(true)
            .build()

        player.trackSelectionParameters = player.trackSelectionParameters.buildUpon()
            .setTrackTypeDisabled(C.TRACK_TYPE_VIDEO, true)
            .build()
        mediaLibrarySession = MediaLibrarySession.Builder(this, player, callback).build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaLibrarySession? {
        return mediaLibrarySession
    }

    override fun onDestroy() {
        serviceScope.cancel()
        mediaLibrarySession?.run {
            player.release()
            release()
            mediaLibrarySession = null
        }
        super.onDestroy()
    }
}
