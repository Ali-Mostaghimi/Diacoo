plugins {
    alias(libs.plugins.android.application)
}

// CI passes these as -P properties; local builds fall back to the defaults.
val appVersionCode = providers.gradleProperty("versionCode").orNull?.toInt() ?: 1
val appVersionName = providers.gradleProperty("versionName").orNull ?: "1.0"
val releaseWebAppUrl = providers.gradleProperty("webAppUrl").orNull ?: "https://diacooapp.ir/"
// Describes the newest release; written by .github/workflows/android-release.yml.
val releaseUpdateUrl = "https://github.com/Ali-Mostaghimi/Diacoo/releases/latest/download/latest.json"
// Debug builds have another signing key, so they only update when testing that.
val debugUpdateUrl = providers.gradleProperty("updateUrl").orNull ?: ""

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
            buildConfigField("String", "UPDATE_URL", "\"$debugUpdateUrl\"")
            manifestPlaceholders["usesCleartextTraffic"] = "true"
        }
        release {
            buildConfigField("String", "WEB_APP_URL", "\"$releaseWebAppUrl\"")
            buildConfigField("String", "UPDATE_URL", "\"$releaseUpdateUrl\"")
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
    testOptions {
        // Robolectric runs the Android code in plain JVM unit tests.
        unitTests.isIncludeAndroidResources = true
        // Robolectric downloads Android itself while testing; use the same mirror.
        if (providers.gradleProperty("useIranianMirrors").orNull == "true") {
            unitTests.all { it.systemProperty("robolectric.dependency.repo.url", "https://maven.myket.ir") }
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.activity.ktx)
    implementation(libs.androidx.work.runtime)
    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.androidx.test.core)
    testImplementation(libs.androidx.junit)
    testImplementation(libs.androidx.work.testing)
    testImplementation(libs.mockwebserver)
    androidTestImplementation(libs.androidx.junit)
    androidTestImplementation(libs.androidx.espresso.core)
}
