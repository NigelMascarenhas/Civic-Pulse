@echo off
REM Fix React Native 0.81.0 std::format bug in Gradle cache
REM This script patches the Gradle cached React Native header file

echo.
echo ============================================
echo   Fixing React Native 0.81.0 Build Bug
echo ============================================
echo.

set "CACHE_FILE=C:\Users\hp\.gradle\caches\8.14.3\transforms\76755c6bcbe9d48a7cd4680b546d725c\transformed\react-android-0.81.0-debug\prefab\modules\reactnative\include\react\renderer\core\graphicsConversions.h"

if not exist "%CACHE_FILE%" (
    echo [ERROR] Cache file not found!
    echo Please run a build first to generate the Gradle cache.
    echo.
    pause
    exit /b 1
)

echo [INFO] Found cache file
echo [INFO] Applying patch...

powershell -Command "(Get-Content '%CACHE_FILE%') -replace 'return std::format\(\"{}%%\", dimension\.value\);', 'return std::to_string(static_cast<int>(dimension.value)) + \"%%\";' | Set-Content '%CACHE_FILE%'"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo [SUCCESS] Patch applied successfully!
    echo You can now run: npx react-native run-android
    echo.
) else (
    echo.
    echo [ERROR] Failed to apply patch
    echo.
)

pause
