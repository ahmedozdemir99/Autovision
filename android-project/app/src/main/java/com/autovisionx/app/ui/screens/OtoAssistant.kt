package com.autovisionx.app.ui.screens

import android.content.Context
import android.content.SharedPreferences
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import org.json.JSONArray
import org.json.JSONObject

data class OtoCommand(val phrase: String, val action: String, val reply: String, val enabled: Boolean = true)

object OtoCommands {
    val actions = listOf("RADIO" to "Radyo", "TV" to "Canlı TV", "TRT" to "TRT Haber", "MAPS" to "Harita", "WAZE" to "Waze", "PAUSE" to "Oynat / duraklat", "GEMINI" to "Gemini (tarayıcı)", "YOUTUBE" to "YouTube", "WHATSAPP" to "WhatsApp", "AUTOMUSIC" to "AutoMusic", "CALL" to "Rehberden ara")
    private val defaults = listOf(
        OtoCommand("radyoyu aç", "RADIO", "Radyoyu açıyorum."),
        OtoCommand("radyo aç", "RADIO", "Radyoyu açıyorum."),
        OtoCommand("televizyonu aç", "TV", "Televizyon ekranını açıyorum."),
        OtoCommand("trt haber aç", "TRT", "TRT Haber açılıyor."),
        OtoCommand("haritayı aç", "MAPS", "Haritayı açıyorum."),
        OtoCommand("waze aç", "WAZE", "Waze açılıyor."),
        OtoCommand("duraklat", "PAUSE", "Oynatmayı kontrol ediyorum."),
        OtoCommand("gemini aç", "GEMINI", "Gemini tarayıcıda açılıyor."),
        OtoCommand("youtube aç", "YOUTUBE", "YouTube açılıyor."),
        OtoCommand("youtube\'u aç", "YOUTUBE", "YouTube açılıyor."),
        OtoCommand("whatsapp aç", "WHATSAPP", "WhatsApp açılıyor."),
        OtoCommand("automusic aç", "AUTOMUSIC", "AutoMusic açılıyor.")
    )
    fun load(context: Context): List<OtoCommand> = try {
        val raw = context.getSharedPreferences("oto_commands", Context.MODE_PRIVATE).getString("items", null)
        if (raw == null) defaults else {
            val array = JSONArray(raw)
            val saved = (0 until array.length()).map { i ->
                val o = array.getJSONObject(i)
                OtoCommand(o.getString("phrase"), o.getString("action"), o.optString("reply"), o.optBoolean("enabled", true))
            }
            saved + defaults.filter { default -> default.action in setOf("YOUTUBE", "WHATSAPP", "AUTOMUSIC") && saved.none { it.phrase == default.phrase } }
        }
    } catch (_: Exception) { defaults }
    fun save(context: Context, commands: List<OtoCommand>) {
        val arr = JSONArray()
        commands.forEach { c ->
            arr.put(JSONObject().put("phrase", c.phrase).put("action", c.action).put("reply", c.reply).put("enabled", c.enabled))
        }
        context.getSharedPreferences("oto_commands", Context.MODE_PRIVATE).edit().putString("items", arr.toString()).apply()
    }
    fun reset(context: Context) { context.getSharedPreferences("oto_commands", Context.MODE_PRIVATE).edit().remove("items").apply() }
    fun match(context: Context, speech: String): OtoCommand? {
        val normalized = speech.lowercase(java.util.Locale.forLanguageTag("tr-TR")).trim()
        return load(context).filter { it.enabled && it.phrase.isNotBlank() }
            .sortedByDescending { it.phrase.length }
            .firstOrNull { normalized.contains(it.phrase.lowercase(java.util.Locale.forLanguageTag("tr-TR")).trim()) }
    }
}

@Composable
fun OtoRobot(modifier: Modifier = Modifier, speaking: Boolean, onSpeak: () -> Unit, onCommands: () -> Unit) {
    Column(modifier = modifier.fillMaxWidth().background(Color(0xFF211B38), RoundedCornerShape(22.dp)).padding(horizontal = 12.dp, vertical = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text("OTO • Sesli Yardımcı", color = Color.White, fontWeight = FontWeight.Bold)
        Canvas(Modifier.size(width = 110.dp, height = 86.dp)) {
            val cyan = Color(0xFF18C9E3)
            drawRoundRect(color = Color(0xFF51417D), topLeft = Offset(size.width * .1f, size.height * .13f),
                size = androidx.compose.ui.geometry.Size(size.width * .8f, size.height * .72f),
                cornerRadius = androidx.compose.ui.geometry.CornerRadius(42f))
            drawCircle(cyan, radius = size.width * .085f, center = Offset(size.width * .35f, size.height * .43f))
            drawCircle(cyan, radius = size.width * .085f, center = Offset(size.width * .65f, size.height * .43f))
            if (speaking) {
                drawOval(color = cyan, topLeft = Offset(size.width * .43f, size.height * .61f),
                    size = androidx.compose.ui.geometry.Size(size.width * .14f, size.height * .14f))
            } else {
                drawArc(color = cyan, startAngle = 12f, sweepAngle = 156f, useCenter = false,
                    topLeft = Offset(size.width * .36f, size.height * .55f),
                    size = androidx.compose.ui.geometry.Size(size.width * .28f, size.height * .16f),
                    style = Stroke(width = 5f))
            }
            drawLine(cyan, Offset(size.width * .5f, size.height * .13f), Offset(size.width * .5f, size.height * .03f), strokeWidth = 5f)
            drawCircle(cyan, radius = 7f, center = Offset(size.width * .5f, size.height * .03f))
        }
        Text(if (speaking) "Oto konuşuyor..." else "Hazırım. Bana Oto diye seslen.", color = Color.White)
        Button(onClick = onSpeak, modifier = Modifier.fillMaxWidth(),
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF18C9E3), contentColor = Color(0xFF08131B))) {
            Text("🎙 Oto ile Konuş")
        }
        OutlinedButton(onClick = onCommands, modifier = Modifier.fillMaxWidth()) { Text("⚙ Komutları Düzenle", color = Color.White) }
    }
}

@Composable
fun OtoCommandEditor(onClose: () -> Unit) {
    val context = LocalContext.current
    var commands by remember { mutableStateOf(OtoCommands.load(context)) }
    var phrase by remember { mutableStateOf("") }
    var reply by remember { mutableStateOf("") }
    var action by remember { mutableStateOf("RADIO") }
    var editing by remember { mutableIntStateOf(-1) }
    fun persist(items: List<OtoCommand>) { commands = items; OtoCommands.save(context, items) }
    LazyColumn(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Oto • Komutlarım", style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
                TextButton(onClick = onClose) { Text("Kapat") }
            }
            Text("Komutlar telefonunda saklanır. 'Oto' dedikten sonra cümleni söyle.")
            OutlinedTextField(value = phrase, onValueChange = { phrase = it }, label = { Text("Komut cümlesi") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = reply, onValueChange = { reply = it }, label = { Text("Oto'nun cevabı") }, modifier = Modifier.fillMaxWidth())
            Text("Yapılacak işlem")
            OtoCommands.actions.forEach { (id, title) ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    RadioButton(selected = action == id, onClick = { action = id })
                    Text(title)
                }
            }
            Button(onClick = {
                if (phrase.isNotBlank()) {
                    val item = OtoCommand(phrase.trim(), action, reply.trim())
                    persist(if (editing >= 0 && editing < commands.size) commands.toMutableList().apply { set(editing, item) } else commands + item)
                    phrase = ""; reply = ""; editing = -1
                }
            }, enabled = phrase.isNotBlank(), modifier = Modifier.fillMaxWidth()) { Text(if (editing >= 0) "Değişiklikleri Kaydet" else "Yeni Komut Ekle") }
        }
        itemsIndexed(commands) { index, command ->
            Card {
                Column(Modifier.fillMaxWidth().padding(12.dp)) {
                    Text(command.phrase, fontWeight = FontWeight.Bold)
                    Text(OtoCommands.actions.firstOrNull { it.first == command.action }?.second.orEmpty() + " • " + command.reply)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Switch(checked = command.enabled, onCheckedChange = { checked ->
                            persist(commands.toMutableList().apply { set(index, command.copy(enabled = checked)) })
                        })
                        TextButton(onClick = { editing = index; phrase = command.phrase; reply = command.reply; action = command.action }) { Text("Düzenle") }
                        TextButton(onClick = { persist(commands.toMutableList().apply { removeAt(index) }); if (editing == index) editing = -1 }) { Text("Sil") }
                    }
                }
            }
        }
        item {
            OutlinedButton(onClick = { OtoCommands.reset(context); commands = OtoCommands.load(context); editing = -1; phrase = ""; reply = "" },
                modifier = Modifier.fillMaxWidth()) { Text("Varsayılan Komutları Geri Yükle") }
        }
    }
}
