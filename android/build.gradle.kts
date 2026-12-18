// The Android Gradle plugin comes from Google's Maven, which only CI can reach (with the Android SDK).
// So it is put on the classpath only where an SDK exists; `core` builds and tests everywhere.
val hasSdk = System.getenv("ANDROID_HOME") != null || System.getenv("ANDROID_SDK_ROOT") != null || file("local.properties").exists()
buildscript {
    val sdk = System.getenv("ANDROID_HOME") != null || System.getenv("ANDROID_SDK_ROOT") != null || file("local.properties").exists()
    repositories {
        if (sdk) google()
        mavenCentral()
        gradlePluginPortal()
    }
    dependencies {
        classpath("org.jetbrains.kotlin:kotlin-gradle-plugin:2.0.21")
        classpath("org.jetbrains.kotlin:kotlin-serialization:2.0.21")
        if (sdk) classpath("com.android.tools.build:gradle:8.7.3")
    }
}
check(hasSdk || findProject(":app") == null)
