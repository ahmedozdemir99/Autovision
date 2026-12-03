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
import androidx.media3.session.SessionError
import androidx.media3.common.util.UnstableApi
import com.autovisionx.app.core.model.StarterMediaCatalog
import com.autovisionx.app.data.local.ChannelDao
import com.autovisionx.app.data.local.ChannelEntity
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
import kotlinx.coroutines.withContext
import java.text.Normalizer
import java.util.Locale
import javax.inject.Inject

/**
 * Android Auto ve Bluetooth direksiyon medya kontrolleri için resmî Media3 MediaLibraryService.
 * Android Auto üzerinde yalnızca ses (radyo / favori ses akışları / yerel müzik) taraması ve kontrolü sunar.
 */
@AndroidEntryPoint
@androidx.annotation.OptIn(UnstableApi::class)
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
                                browsableFolder("tv_audio_root", "TV Sesi"),
                                browsableFolder("favorites_root", "Favori Kanallar · Ses"),
                                browsableFolder("local_music_root", "Telefon Müziği")
                            ),
                            params
                        )
                    )
                }

                "radio_root" -> Futures.immediateFuture(
                    LibraryResult.ofItemList(pageItems(radioItems(), page, pageSize), params)
                )

                "tv_audio_root" -> {
                    val items = listOf(browsableFolder("saved_tv_root", "Telefondaki TV Listeleri")) + tvAudioItems()
                    Futures.immediateFuture(LibraryResult.ofItemList(pageItems(items, page, pageSize), params))
                }

                "saved_tv_root" -> serviceScope.future {
                    val groups = savedTvChannels().groupBy(::tvGroup).toSortedMap()
                    val items = groups.map { (group, channels) ->
                        browsableFolder("saved-tv-group:$group", group, "${channels.size} kanal")
                    }
                    LibraryResult.ofItemList(pageItems(items, page, pageSize), params)
                }

                "favorites_root" -> serviceScope.future {
                    val channels = favoriteAudioItems()
                    LibraryResult.ofItemList(pageItems(channels, page, pageSize), params)
                }

                "local_music_root" -> serviceScope.future {
                    try {
                        if (!PhoneMusicLibrary.hasPermission(this@AutoVisionMediaLibraryService)) {
                            throw SecurityException()
                        }
                        val songs = readLocalMusicItems()
                        LibraryResult.ofItemList(pageItems(songs, page, pageSize), params)
                    } catch (_: SecurityException) {
                        LibraryResult.ofError(SessionError(
                            SessionError.ERROR_PERMISSION_DENIED,
                            "Telefonda AutoVision X → Bağlantı → Müzik erişimi ver."
                        ))
                    }
                }

                else -> if (parentId.startsWith("saved-tv-group:")) {
                    serviceScope.future {
                        val group = parentId.removePrefix("saved-tv-group:")
                        val channels = savedTvChannels().filter { tvGroup(it) == group }.map(::savedTvItem)
                        LibraryResult.ofItemList(pageItems(channels, page, pageSize), params)
                    }
                } else {
                    Futures.immediateFuture(LibraryResult.ofItemList(ImmutableList.of(), params))
                }
            }
        }

        override fun onSearch(
            session: MediaLibrarySession,
            browser: MediaSession.ControllerInfo,
            query: String,
            params: LibraryParams?
        ): ListenableFuture<LibraryResult<Void>> = serviceScope.future {
            val matches = searchAudio(query)
            withContext(Dispatchers.Main.immediate) {
                session.notifySearchResultChanged(browser, query, matches.size, params)
            }
            LibraryResult.ofVoid(params)
        }

        override fun onGetSearchResult(
            session: MediaLibrarySession,
            browser: MediaSession.ControllerInfo,
            query: String,
            page: Int,
            pageSize: Int,
            params: LibraryParams?
        ): ListenableFuture<LibraryResult<ImmutableList<MediaItem>>> = serviceScope.future {
            LibraryResult.ofItemList(pageItems(searchAudio(query), page, pageSize), params)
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
                val savedTv = if (mediaItems.any { it.mediaId.startsWith("saved-tv:") }) {
                    savedTvChannels().map(::savedTvItem).associateBy { it.mediaId }
                } else emptyMap()
                mediaItems.mapNotNull { item ->
                    val searchQuery = item.requestMetadata.searchQuery
                    when {
                        searchQuery != null -> searchAudio(searchQuery).firstOrNull()
                        item.mediaId.startsWith("channel:") -> favorites[item.mediaId]
                        item.mediaId.startsWith("saved-tv:") -> savedTv[item.mediaId]
                        item.mediaId.startsWith("tv:") -> tvAudioItems().firstOrNull { it.mediaId == item.mediaId }
                        item.mediaId.startsWith("music:") -> item.mediaId.substringAfter(':')
                            .toLongOrNull()?.let { localMusicItems(it).firstOrNull() }
                        else -> radioItems().firstOrNull { it.mediaId == item.mediaId }
                    }
                }.toMutableList()
            }
        }
    }

    private fun radioItems(): List<MediaItem> = StarterMediaCatalog.starterRadioStations.map { station ->
        playableItem("radio:${station.id}", station.name, station.genre, Uri.parse(station.streamUrl))
    }

    private fun tvAudioItems(): List<MediaItem> = StarterMediaCatalog.starterChannels.map { channel ->
        playableItem("tv:${channel.id}", channel.name, channel.groupTitle, Uri.parse(channel.streamUrl))
    }

    private suspend fun searchAudio(query: String): List<MediaItem> {
        val commandWords = setOf("ac", "oynat", "cal", "dinle", "dinlet", "lutfen")
        val words = searchableText(query).split(Regex("""\s+"""))
            .filter { it.isNotEmpty() && it !in commandWords }
        val items = (radioItems() + tvAudioItems() + favoriteAudioItems() +
            savedTvChannels().map(::savedTvItem) + localMusicItems())
            .distinctBy { it.localConfiguration?.uri }
        return items.filter { item ->
            val metadata = item.mediaMetadata
            val text = searchableText("${metadata.title ?: ""} ${metadata.artist ?: ""}")
            words.all { word -> word in text }
        }
    }

    private fun searchableText(text: CharSequence): String = Normalizer.normalize(
        text.toString().lowercase(Locale.forLanguageTag("tr")).replace('ı', 'i'),
        Normalizer.Form.NFD
    ).replace(Regex("""\p{M}+"""), "").trim()

    private fun pageItems(items: List<MediaItem>, page: Int, pageSize: Int): ImmutableList<MediaItem> {
        val from = (page.toLong() * pageSize).coerceIn(0, items.size.toLong()).toInt()
        val to = (from.toLong() + pageSize).coerceIn(from.toLong(), items.size.toLong()).toInt()
        return ImmutableList.copyOf(items.subList(from, to))
    }

    private suspend fun favoriteAudioItems(): List<MediaItem> =
        channelDao.observeAllChannels().first()
            .filter { it.isFavorite && supportsCarAudio(it.streamUrl) }
            .map { channel ->
                playableItem("channel:${channel.id}", channel.name, channel.groupTitle, Uri.parse(channel.streamUrl))
            }

    private suspend fun savedTvChannels(): List<ChannelEntity> {
        val starterUrls = StarterMediaCatalog.starterChannels.mapTo(mutableSetOf()) { it.streamUrl }
        return channelDao.observeAllChannels().first().filter { channel ->
            channel.playlistId != "starter" && channel.streamUrl !in starterUrls &&
                supportsCarAudio(channel.streamUrl)
        }.distinctBy { it.streamUrl }
    }

    private fun supportsCarAudio(url: String): Boolean {
        val uri = Uri.parse(url)
        return uri.scheme == "https" && !uri.host.isNullOrBlank()
    }

    private fun tvGroup(channel: ChannelEntity): String = channel.groupTitle.trim().ifEmpty { "Genel" }

    private fun savedTvItem(channel: ChannelEntity): MediaItem =
        playableItem("saved-tv:${channel.id}", channel.name, tvGroup(channel), Uri.parse(channel.streamUrl))

    private fun readLocalMusicItems(id: Long? = null): List<MediaItem> =
        PhoneMusicLibrary.tracks(this, id).map { track ->
            playableItem("music:${track.id}", track.title, track.artist, track.uri)
        }

    private fun localMusicItems(id: Long? = null): List<MediaItem> = try {
        if (PhoneMusicLibrary.hasPermission(this)) readLocalMusicItems(id) else emptyList()
    } catch (_: SecurityException) {
        emptyList()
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

    private fun browsableFolder(id: String, title: String, subtitle: String? = null): MediaItem {
        return MediaItem.Builder()
            .setMediaId(id)
            .setMediaMetadata(
                MediaMetadata.Builder()
                    .setTitle(title)
                    .setSubtitle(subtitle)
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
