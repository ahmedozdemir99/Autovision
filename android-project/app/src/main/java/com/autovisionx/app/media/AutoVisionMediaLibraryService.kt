package com.autovisionx.app.media

import android.net.Uri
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
                    val radioFolder = browsableFolder("radio_root", "İnternet Radyosu")
                    val favoritesFolder = browsableFolder("favorites_root", "Favori Ses & Kanallar")
                    val localMusicFolder = browsableFolder("local_music_root", "Yerel Müzikler")
                    Futures.immediateFuture(
                        LibraryResult.ofItemList(
                            ImmutableList.of(radioFolder, favoritesFolder, localMusicFolder),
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
                    val channels = channelDao.observeAllChannels().first()
                        .filter { it.isFavorite && it.streamUrl.startsWith("https://") }
                        .map { ch ->
                            MediaItem.Builder()
                                .setMediaId("channel:${ch.id}")
                                .setUri(Uri.parse(ch.streamUrl))
                                .setMediaMetadata(
                                    MediaMetadata.Builder()
                                        .setTitle("${ch.name} (Ses)")
                                        .setSubtitle(ch.groupTitle)
                                        .setIsBrowsable(false)
                                        .setIsPlayable(true)
                                        .build()
                                )
                                .build()
                        }
                    LibraryResult.ofItemList(ImmutableList.copyOf(channels), params)
                }

                "local_music_root" -> Futures.immediateFuture(
                    LibraryResult.ofItemList(ImmutableList.of(), params)
                )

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
            val resolved = mediaItems.map { item ->
                if (item.localConfiguration != null) {
                    item
                } else {
                    val radioMatch = StarterMediaCatalog.starterRadioStations.firstOrNull {
                        "radio:${it.id}" == item.mediaId
                    }
                    if (radioMatch != null) {
                        item.buildUpon()
                            .setUri(Uri.parse(radioMatch.streamUrl))
                            .setMediaMetadata(
                                MediaMetadata.Builder()
                                    .setTitle(radioMatch.name)
                                    .setArtist(radioMatch.genre)
                                    .build()
                            )
                            .build()
                    } else {
                        item
                    }
                }
            }.toMutableList()
            return Futures.immediateFuture(resolved)
        }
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
