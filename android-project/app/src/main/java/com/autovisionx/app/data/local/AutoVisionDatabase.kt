package com.autovisionx.app.data.local

import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "iptv_channels")
data class ChannelEntity(
    @PrimaryKey val id: String,
    val playlistId: String,
    val name: String,
    val streamUrl: String,
    val logoUrl: String?,
    val groupTitle: String,
    val country: String,
    val epgId: String?,
    val isFavorite: Boolean = false,
    val lastWatchedEpochMs: Long? = null
)

@Dao
interface ChannelDao {
    @Query("SELECT * FROM iptv_channels ORDER BY isFavorite DESC, name ASC")
    fun observeAllChannels(): Flow<List<ChannelEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(channels: List<ChannelEntity>)

    @Query("UPDATE iptv_channels SET isFavorite = :favorite WHERE id = :channelId")
    suspend fun setFavorite(channelId: String, favorite: Boolean)

    @Query("UPDATE iptv_channels SET lastWatchedEpochMs = :timestamp WHERE id = :channelId")
    suspend fun markWatched(channelId: String, timestamp: Long)
}

@Database(entities = [ChannelEntity::class], version = 1, exportSchema = false)
abstract class AutoVisionDatabase : RoomDatabase() {
    abstract fun channelDao(): ChannelDao
}
