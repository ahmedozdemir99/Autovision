# AutoVision X — Native Android Projesi (Kotlin + Jetpack Compose)

Bu klasör, **Opel Astra K 2016 Dynamic 1.6 CDTI AT (R 4.0 IntelliLink 7")** ve **Xiaomi Redmi Note 13 4G (Snapdragon 685, Android 15, HyperOS 2.0.212.0, Android Auto 18.1.664444)** hedef donanımı için hazırlanmış modüler Android Studio projesidir.

> **Derleme Durumu Beyanı:** Bu projedeki Kotlin/Gradle dosyaları web tarayıcı önizleme ortamında derlenmez; APK ve birim testleri **GitHub Actions CI (`.github/workflows/android-ci.yml`)** veya **Android Studio (JDK 17)** üzerinde derlenir.

## 1. Teknik Özellikler

- **Dil & Arayüz:** Kotlin 2.1, Jetpack Compose, Material 3 (9 özel otomotiv teması)
- **Mimari:** MVVM + Clean Architecture + Hilt DI
- **Çift Oynatma Motoru:** AndroidX Media3 (`ExoPlayer`, `HLS`, `MediaLibraryService`, `MediaSession`) + **LibVLC 3.6.5** (`org.videolan.android:libvlc-all`, `arm64-v8a`)
- **Araç Entegrasyonu:** AndroidX Car App Library (`CarAppService` + `CarHardwareManager.carInfo` hız/park doğrulama + `automotive_app_desc.xml`)
- **Veri & Ayarlar:** Room Database + DataStore Preferences + OkHttp
- **Min SDK:** 29 (Android 10) | **Target SDK:** 35 (Android 15) | **ABI:** `arm64-v8a`

## 2. GitHub Actions ile Otomatik APK Derleme

Depoya her `push` veya `pull_request` gönderildiğinde `.github/workflows/android-ci.yml` otomatik olarak:
1. JDK 17 ve Gradle 8.10.2 ortamını kurar (gerekirse `gradle-wrapper.jar` üretir),
2. `./gradlew testDebugUnitTest` birim testlerini çalıştırır,
3. `./gradlew assembleDebug` ile APK üretir ve **`AutoVisionX-debug.apk`** artifact olarak yayınlar.

## 3. Yerel Android Studio Kurulumu ve Derleme

1. `android-project` klasörünü Android Studio (Ladybug / Meerkat+) ile açın.
2. Gradle Sync işleminin tamamlanmasını bekleyin (`JDK 17`).
3. Debug APK ve testleri çalıştırmak için:
   ```bash
   ./gradlew testDebugUnitTest assembleDebug
   ```

## 4. Desktop Head Unit (DHU) ile Android Auto Testi

1. Android SDK Manager üzerinden **Android Auto Desktop Head Unit emulator** paketini kurun.
2. Redmi Note 13 4G cihazında **Geliştirici Seçenekleri > USB Hata Ayıklama** ayarını açın.
3. Android Auto uygulamasında **Başlatıcı > Ayarlar > Sürüm** üzerine 10 kez dokunup geliştirici modunu açın ve sağ üst menüden **Ana ünite sunucusunu başlat** seçeneğini etkinleştirin.
4. Port yönlendirmesini yapıp DHU'yu başlatın:
   ```bash
   adb forward tcp:5277 tcp:5277
   $ANDROID_HOME/extras/google/auto/desktop-head-unit
   ```

## 5. HyperOS 2 & Pil Optimizasyonu Notları

Xiaomi Redmi Note 13 4G (HyperOS 2.0.212.0) cihazında arka plan medya servisinin (`AutoVisionMediaLibraryService`) kesilmemesi için:
- **Ayarlar > Uygulamalar > AutoVision X > Pil Tasarrufu:** *Kısıtlama yok* seçilmelidir.
- **Otomatik Başlatma:** Arka plan ses servisi için kullanıcı onayı önerilir.

## 6. Açık Kaynak Araştırma ve Lisans Atfı

Andrey Pavlenko tarafından geliştirilen açık kaynaklı **Fermata** (`https://github.com/AndreyPavlenko/Fermata`, GNU GPL v3.0) projesinin medya tarama servisi mimarisi referans olarak incelenmiştir. Ayrıntılı lisans ve atıf bilgisi `NOTICE` dosyasında yer almaktadır. AutoVision X sıfırdan yazılmıştır; root, değiştirilmiş Android Auto APK'sı veya platform kısıtlamalarını aşan yansıtma yöntemleri içermez.
