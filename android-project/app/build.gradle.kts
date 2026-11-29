plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.hilt.android)
    alias(libs.plugins.ksp)
}

android {
    namespace = "com.autovisionx.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.autovisionx.app"
        minSdk = 29 // Android 10
        targetSdk = 35 // Android 15 (Xiaomi Redmi Note 13 4G / HyperOS 2)
        versionCode = 2
        versionName = "1.1.0-alpha"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"

        ndk {
            // Snapdragon 685 ARM64 optimizasyonu
            abiFilters += listOf("arm64-v8a")
        }
    }

    // Optional persistent signing for upgradeable debug APKs.
    // Configure the four environment variables in a trusted CI secret store.
    val signingPath = System.getenv("AUTOVISION_KEYSTORE_PATH")
    val signingPassword = System.getenv("AUTOVISION_KEYSTORE_PASSWORD")
    val signingAlias = System.getenv("AUTOVISION_KEY_ALIAS")
    val signingKeyPassword = System.getenv("AUTOVISION_KEY_PASSWORD")
    val hasSigning = listOf(signingPath, signingPassword, signingAlias, signingKeyPassword)
        .all { !it.isNullOrBlank() }

    signingConfigs {
        if (hasSigning) {
            create("persistentDebug") {
                storeFile = file(signingPath!!)
                storePassword = signingPassword
                keyAlias = signingAlias
                keyPassword = signingKeyPassword
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            applicationIdSuffix = ".debug"
            isDebuggable = true
            if (hasSigning) signingConfig = signingConfigs.getByName("persistentDebug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons)
    implementation(libs.androidx.navigation.compose)

    // Hilt DI
    implementation(libs.hilt.android)
    ksp(libs.hilt.compiler)
    implementation(libs.androidx.hilt.navigation.compose)

    // Media3 (ExoPlayer + HLS + MediaLibraryService)
    implementation(libs.androidx.media3.exoplayer)
    implementation(libs.androidx.media3.exoplayer.hls)
    implementation(libs.androidx.media3.session)
    implementation(libs.androidx.media3.ui)

    // AndroidX Car App Library (Projected / Android Auto)
    implementation(libs.androidx.car.app)
    implementation(libs.androidx.car.app.projected)

    // Room + DataStore
    implementation(libs.androidx.room.runtime)
    implementation(libs.androidx.room.ktx)
    ksp(libs.androidx.room.compiler)
    implementation(libs.androidx.datastore.preferences)

    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.kotlinx.coroutines.guava)
    implementation(libs.okhttp)

    // Alternatif LibVLC motoru (ARM64 uyumlu)
    implementation(libs.libvlc.all)

    // Real XML pull parser for JVM tests; Android framework stubs cannot parse XML.
    testImplementation("net.sf.kxml:kxml2:2.3.0")
    testImplementation(libs.junit)
    testImplementation(libs.kotlinx.coroutines.test)
    androidTestImplementation(libs.androidx.junit)
}
