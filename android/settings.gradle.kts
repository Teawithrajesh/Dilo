// DILO DreamLive Android app (plan step 5). The founder's phone never compiles: GitHub Actions builds the APK.
// `core` is plain Kotlin (rules, pack checks, countdown) and is tested anywhere; `app` needs the Android SDK,
// so it is only included where an SDK exists (CI sets ANDROID_HOME).
val hasSdk = System.getenv("ANDROID_HOME") != null || System.getenv("ANDROID_SDK_ROOT") != null || file("local.properties").exists()
dependencyResolutionManagement {
    repositories {
        if (hasSdk) google()
        mavenCentral()
    }
}
rootProject.name = "dreamlive"
include(":core")
if (hasSdk) include(":app")
