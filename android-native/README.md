# OrahAI Native v0.1
An Android client for the existing OrahAI website, with a separate private Android shell and optional authenticated Termux RUN_COMMAND integration. The web page has no JavaScript-to-shell bridge. Local commands run under the app UID, without root, with 60 second timeout. Termux commands require explicit approval and the Termux permission; enable allow-external-apps=true in ~/.termux/termux.properties in Termux only if you want this integration. Termux is installed separately from F-Droid. No existing services are modified automatically. This is not yet an embedded GNU/Linux package distribution or an AI tool-calling bridge. Debug APK is for testing only.
Build with JDK 17, Gradle 8.9 and Android SDK 35: gradle -p android-native :app:assembleDebug :app:lintDebug.

