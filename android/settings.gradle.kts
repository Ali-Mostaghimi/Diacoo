// Optional Maven mirrors for networks where the official repositories are
// unreachable. Enable with `-PuseIranianMirrors=true` or by adding
// `useIranianMirrors=true` to ~/.gradle/gradle.properties.
val iranianMirrors = listOf(
    "https://maven.myket.ir",
    "https://maven.devneeds.ir",
    "https://gradle.iranrepo.ir",
    "https://gradle.jamko.ir",
    "https://en-mirror.ir",
    "https://archive.ito.gov.ir/gradle/maven-plugin/",
)
val useIranianMirrors = providers.gradleProperty("useIranianMirrors").orNull == "true"

pluginManagement {
    repositories {
        if (providers.gradleProperty("useIranianMirrors").orNull == "true") {
            listOf(
                "https://maven.myket.ir",
                "https://maven.devneeds.ir",
                "https://gradle.iranrepo.ir",
                "https://gradle.jamko.ir",
                "https://en-mirror.ir",
                "https://archive.ito.gov.ir/gradle/maven-plugin/",
            ).forEach { maven { url = uri(it) } }
        }
        google {
            content {
                includeGroupByRegex("com\\.android.*")
                includeGroupByRegex("com\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        if (useIranianMirrors) {
            iranianMirrors.forEach { maven { url = uri(it) } }
        }
        google()
        mavenCentral()
        maven { url = uri("https://jitpack.io") }
    }
}

rootProject.name = "Diacoo"
include(":app")
