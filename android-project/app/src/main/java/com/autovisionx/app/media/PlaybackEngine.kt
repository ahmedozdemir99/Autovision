package com.autovisionx.app.media

import android.content.Context
import android.net.Uri
import androidx.annotation.OptIn
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.DefaultLoadControl
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import com.autovisionx.app.core.model.MediaEngineType
import com.autovisionx.app.core.model.PlaybackUiState
import com.autovisionx.app.core.model.StreamErrorCategory
import com.autovisionx.app.iptv.IptvStreamClassifier
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import org.videolan.libvlc.LibVLC
import org.videolan.libvlc.Media
import org.videolan.libvlc.MediaPlayer as VlcMediaPlayer
import org.videolan.libvlc.util.VLCVideoLayout
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Dual-engine medya oynatma yöneticisi:
 * - Varsayılan: AndroidX Media3 (ExoPlayer + HLS + AudioFocus)
 * - Alternatif: LibVLC 3.6.x (Snapdragon 685 ARM64 uyumlu donanım hızlandırma seçenekli)
 */
@Singleton
class PlaybackEngine @Inject constructor(
    @ApplicationContext private val context: Context
) {
    private val _state = MutableStateFlow(PlaybackUiState())
    val state: StateFlow<PlaybackUiState> = _state.asStateFlow()

    private var exoPlayer: ExoPlayer? = null
    private var libVlc: LibVLC? = null
    private var vlcPlayer: VlcMediaPlayer? = null

    private var currentBufferSec: Int = 20
    private var currentHwAccel: Boolean = true

    @OptIn(UnstableApi::class)
    private fun ensureExoPlayer(bufferSeconds: Int): ExoPlayer {
        val existing = exoPlayer
        if (existing != null && currentBufferSec == bufferSeconds) {
            return existing
        }
        existing?.release()
        currentBufferSec = bufferSeconds.coerceIn(10, 60)

        val minBufferMs = (currentBufferSec * 500).coerceAtLeast(5_000)
        val maxBufferMs = (currentBufferSec * 1000).coerceAtLeast(15_000)
        val loadControl = DefaultLoadControl.Builder()
            .setBufferDurationsMs(
                minBufferMs,
                maxBufferMs,
                2_500,
                4_000
            )
            .build()

        val audioAttributes = AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
            .build()

        return ExoPlayer.Builder(context)
            .setLoadControl(loadControl)
            .setAudioAttributes(audioAttributes, true)
            .setHandleAudioBecomingNoisy(true)
            .build()
            .apply {
                addListener(object : Player.Listener {
                    override fun onIsPlayingChanged(isPlaying: Boolean) {
                        _state.update { it.copy(isPlaying = isPlaying) }
                    }

                    override fun onPlaybackStateChanged(playbackState: Int) {
                        _state.update {
                            it.copy(
                                isBuffering = playbackState == Player.STATE_BUFFERING,
                                isPlaying = playbackState == Player.STATE_READY && playWhenReady
                            )
                        }
                    }

                    override fun onPlayerError(error: PlaybackException) {
                        val category = IptvStreamClassifier.classifyThrowable(error)
                        _state.update {
                            it.copy(
                                isPlaying = false,
                                isBuffering = false,
                                errorCategory = category,
                                errorMessage = "${category.turkishTitle}: ${error.localizedMessage ?: category.explanation}"
                            )
                        }
                    }
                })
                exoPlayer = this
            }
    }

    private fun ensureVlcPlayer(bufferSeconds: Int, hwAccel: Boolean): VlcMediaPlayer {
        val existing = vlcPlayer
        if (existing != null && currentHwAccel == hwAccel && currentBufferSec == bufferSeconds) {
            return existing
        }
        releaseVlc()
        currentHwAccel = hwAccel
        currentBufferSec = bufferSeconds.coerceIn(10, 60)

        val options = arrayListOf(
            "--network-caching=${(currentBufferSec * 250).coerceIn(1500, 10000)}",
            "--http-reconnect"
        )
        if (hwAccel) {
            options.add("--avcodec-hw=any")
        }

        val vlc = LibVLC(context, options)
        libVlc = vlc
        return VlcMediaPlayer(vlc).apply {
            setEventListener { event ->
                when (event.type) {
                    VlcMediaPlayer.Event.Buffering -> {
                        _state.update { it.copy(isBuffering = event.buffering < 100f) }
                    }
                    VlcMediaPlayer.Event.Playing -> {
                        _state.update {
                            it.copy(
                                isPlaying = true,
                                isBuffering = false,
                                errorCategory = null,
                                errorMessage = null
                            )
                        }
                    }
                    VlcMediaPlayer.Event.Paused,
                    VlcMediaPlayer.Event.Stopped -> {
                        _state.update { it.copy(isPlaying = false, isBuffering = false) }
                    }
                    VlcMediaPlayer.Event.EncounteredError -> {
                        _state.update {
                            it.copy(
                                isPlaying = false,
                                isBuffering = false,
                                errorCategory = StreamErrorCategory.CODEC_MISMATCH,
                                errorMessage = "LibVLC akışı başlatamadı. Yayın adresini veya ağ bağlantısını kontrol edin."
                            )
                        }
                    }
                }
            }
            vlcPlayer = this
        }
    }

    fun playStream(
        url: String,
        title: String,
        subtitle: String,
        isVideo: Boolean,
        engine: MediaEngineType,
        bufferSeconds: Int = 20,
        hwAccel: Boolean = true
    ) {
        val trimmed = url.trim()
        if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
            _state.update {
                it.copy(
                    isPlaying = false,
                    errorCategory = StreamErrorCategory.NETWORK_UNAVAILABLE,
                    errorMessage = "Yalnızca http:// veya https:// akış adresleri oynatılabilir."
                )
            }
            return
        }

        stopAll()
        _state.update {
            it.copy(
                activeTitle = title,
                activeSubtitle = subtitle,
                activeUrl = trimmed,
                isVideo = isVideo,
                isBuffering = true,
                engine = engine,
                errorCategory = null,
                errorMessage = null
            )
        }

        when (engine) {
            MediaEngineType.MEDIA3 -> {
                val player = ensureExoPlayer(bufferSeconds)
                val item = MediaItem.Builder()
                    .setUri(Uri.parse(trimmed))
                    .setMediaMetadata(
                        MediaMetadata.Builder()
                            .setTitle(title)
                            .setArtist(subtitle)
                            .build()
                    )
                    .build()
                player.setMediaItem(item)
                player.prepare()
                player.playWhenReady = true
            }

            MediaEngineType.LIBVLC -> {
                val vlc = ensureVlcPlayer(bufferSeconds, hwAccel)
                val media = Media(libVlc, Uri.parse(trimmed)).apply {
                    setHWDecoderEnabled(hwAccel, false)
                }
                vlc.media = media
                media.release()
                vlc.play()
            }
        }
    }

    fun togglePlayPause() {
        when (_state.value.engine) {
            MediaEngineType.MEDIA3 -> {
                exoPlayer?.let { player ->
                    if (player.isPlaying) player.pause() else player.play()
                }
            }
            MediaEngineType.LIBVLC -> {
                vlcPlayer?.let { player ->
                    if (player.isPlaying) player.pause() else player.play()
                }
            }
        }
    }

    fun stopAll() {
        exoPlayer?.stop()
        vlcPlayer?.stop()
        _state.update { it.copy(isPlaying = false, isBuffering = false) }
    }

    fun attachMedia3View(playerView: PlayerView) {
        playerView.player = exoPlayer
    }

    fun attachLibVlcView(videoLayout: VLCVideoLayout) {
        val player = vlcPlayer ?: return
        player.detachViews()
        player.attachViews(videoLayout, null, true, false)
    }

    fun detachLibVlcView() {
        vlcPlayer?.detachViews()
    }

    private fun releaseVlc() {
        vlcPlayer?.detachViews()
        vlcPlayer?.release()
        vlcPlayer = null
        libVlc?.release()
        libVlc = null
    }

    fun release() {
        exoPlayer?.release()
        exoPlayer = null
        releaseVlc()
    }
}
