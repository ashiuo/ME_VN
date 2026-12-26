# Keep WebView JS interface & AppCompat classes if minification is enabled for release builds
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
