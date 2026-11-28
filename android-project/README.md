# AutoVision X — Native Android Projesi (Kotlin + Jetpack Compose)

Bu klasör, **Opel Astra K 2016 Dynamic 1.6 CDTI AT (R 4.0 IntelliLink 7")** ve **Xiaomi Redmi Note 13 4G (Snapdragon 685, Android 15, HyperOS 2.0.212.0, Android Auto 18.1.664444)** hedef donanımı için hazırlanmış modüler Android Studio proje iskeletini içerir.

> **Önemli Not:** Bu projedeki kodlar Google AI Studio web ortamında derlenmemiştir. Derleme ve APK üretimi için projeyi Android Studio (Ladybug / Meerkat+) üzerinde açmanız gerekir.

## 1. Teknik Özellikler

- **Dil & Arayüz:** Kotlin 2.1, Jetpack Compose, Material 3
- **Mimari:** MVVM + Clean Architecture + Hilt DI
- **Medya:** AndroidX Media3 (`ExoPlayer`, `MediaLibraryService`, `MediaSession`, HLS)
- **Araç Entegrasyonu:** AndroidX Car App Library (`CarAppService` + `automotive_app_desc.xml`)
- **Min SDK:** 29 (Android 10) | **Target SDK:** 35 (Android 15) | **ABI:** `arm64-v8a`

## 2. Kurulum ve Derleme

1. Bu klasörü (`android-project`) bilgisayarınıza indirin ve Android Studio ile **Open** diyerek açın.
2. Gradle Sync işleminin tamamlanmasını bekleyin (`JDK 17` önerilir).
3. Debug APK oluşturmak için:
   ```bash
   ./gradlew assembleDebug
   ```
4. Birim testlerini çalıştırmak için:
   ```bash
   ./gradlew testDebugUnitTest
   ```

## 3. Desktop Head Unit (DHU) ile Android Auto Testi

1. Android SDK Manager üzerinden **Android Auto Desktop Head Unit emulator** paketini kurun.
2. Telefonda **Geliştirici Seçenekleri > USB Hata Ayıklama** ayarını açın ve USB-A / USB-C kablosuyla bilgisayara bağlayın.
3. Android Auto uygulamasında **Başlatıcı > Ayarlar > Sürüm** üzerine 10 kez dokunup geliştirici modunu açın ve sağ üst menüden **Ana ünite sunucusunu başlat** seçeneğini etkinleştirin.
4. Bilgisayarda port yönlendirmesini yapıp DHU'yu başlatın:
   ```bash
   adb forward tcp:5277 tcp:5277
   $ANDROID_HOME/extras/google/auto/desktop-head-unit
   ```

## 4. HyperOS 2 & Pil Optimizasyonu Notları

Xiaomi Redmi Note 13 4G (HyperOS 2.0.212.0) cihazında arka plan medya servisinin (`AutoVisionMediaLibraryService`) kesilmemesi için:
- **Ayarlar > Uygulamalar > AutoVision X > Pil Tasarrufu:** *Kısıtlama yok* seçilmelidir.
- **Otomatik Başlatma:** Arka plan ses servisi için kullanıcı onayı önerilir.

## 5. Açık Kaynak Araştırma ve Lisans Atfı

Bu projenin Android Auto medya ve servis mimarisi araştırılırken Andrey Pavlenko tarafından geliştirilen açık kaynaklı **Fermata** (`https://github.com/AndreyPavlenko/Fermata`, GNU GPL v3.0) projesinin resmi Android `MediaBrowserService` / `MediaSession` yaklaşımları incelenmiştir. AutoVision X sıfırdan temiz bir şekilde yazılmış olup root, değiştirilmiş Android Auto veya platform kısıtlamalarını aşan yöntemler kullanmaz; Android Auto'nun izin vermediği tam ekran video yansıtma/sürüş esnasında video özelliklerini sunmaz.
