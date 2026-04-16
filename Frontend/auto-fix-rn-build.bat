@echo off
REM Auto-fix React Native 0.81.0 Build Bug Script
REM This runs before every Android build to patch the Gradle cache

echo.
echo [INFO] Checking for React Native build bug in Gradle cache...

set "CACHE_PATTERN=C:\Users\hp\.gradle\caches\*\transforms\*\transformed\react-android-0.81.0-debug\prefab\modules\reactnative\include\react\renderer\core\graphicsConversions.h"

REM Find the file using PowerShell
for /f "delims=" %%F in ('powershell -Command "Get-ChildItem -Path 'C:\Users\hp\.gradle\caches' -Recurse -Filter 'graphicsConversions.h' -ErrorAction SilentlyContinue | Where-Object { $_.FullName -like '*react-android-0.81.0*' -and $_.FullName -like '*renderer*core*' } | Select-Object -First 1 -ExpandProperty FullName"') do set "CACHE_FILE=%%F"

if not defined CACHE_FILE (
    echo [INFO] Gradle cache file not found yet - will patch after first failed build
    echo [INFO] If build fails, run this script again, then rebuild
    exit /b 0
)

echo [INFO] Found: %CACHE_FILE%

REM Check if already patched
powershell -Command "if ((Get-Content '%CACHE_FILE%' -Raw) -match 'std::to_string') { exit 0 } else { exit 1 }"
if %ERRORLEVEL% EQU 0 (
    echo [OK] Already patched, no action needed
    exit /b 0
)

echo [INFO] Applying patch...
powershell -Command "(Get-Content '%CACHE_FILE%') -replace 'return std::format\(\"{}%%\", dimension\.value\);', 'return std::to_string(static_cast<int>(dimension.value)) + \"%%\";' | Set-Content '%CACHE_FILE%'"

if %ERRORLEVEL% EQU 0 (
    echo [SUCCESS] Patch applied!
    exit /b 0
) else (
    echo [ERROR] Patch failed
    exit /b 1
)
