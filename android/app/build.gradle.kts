plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.dilowish.dreamlive"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.dilowish.dreamlive"
        minSdk = 26
        targetSdk = 35
        // Each CI build gets a higher number, so a newer test APK installs over the older one.
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "0.1.$versionCode-test"
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
    lint { abortOnError = true; warningsAsErrors = false; checkReleaseBuilds = false }
}

dependencies {
    implementation(project(":core"))
}
