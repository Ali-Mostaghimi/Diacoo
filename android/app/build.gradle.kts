plugins {
    alias(libs.plugins.android.application)
}

// CI passes these as -P properties; local builds fall back to the defaults.
val appVersionCode = providers.gradleProperty("versionCode").orNull?.toInt() ?: 1
val appVersionName = providers.gradleProperty("versionName").orNull ?: "1.0"
val releaseWebAppUrl = providers.gradleProperty("webAppUrl").orNull ?: "https://diacooapp.ir/"

// Release signing comes from the environment, never from the repository.
val releaseKeystore = System.getenv("DIACOO_KEYSTORE_FILE")?.takeIf { it.isNotBlank() }

android {
    namespace = "ir.diacooapp"
    compileSdk {
        version = release(36)
    }

    defaultConfig {
        applicationId = "ir.diacooapp"
        minSdk = 21
        targetSdk = 36
        versionCode = appVersionCode
        versionName = appVersionName

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    signingConfigs {
        if (releaseKeystore != null) {
            create("release") {
                storeFile = file(releaseKeystore)
                storePassword = System.getenv("DIACOO_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("DIACOO_KEY_ALIAS")
                keyPassword = System.getenv("DIACOO_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        debug {
            // The web app from docker compose, as the emulator sees the host.
            buildConfigField("String", "WEB_APP_URL", "\"http://10.0.2.2:8686/\"")
            manifestPlaceholders["usesCleartextTraffic"] = "true"
        }
        release {
            buildConfigField("String", "WEB_APP_URL", "\"$releaseWebAppUrl\"")
            if (releaseKeystore != null) signingConfig = signingConfigs.getByName("release")
            manifestPlaceholders["usesCleartextTraffic"] = "false"
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
    buildFeatures {
        buildConfig = true
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.activity.ktx)
    testImplementation(libs.junit)
    androidTestImplementation(libs.androidx.junit)
    androidTestImplementation(libs.androidx.espresso.core)
}
