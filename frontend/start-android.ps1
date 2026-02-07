$adbPath = "C:\Users\PARV\AppData\Local\Android\Sdk\platform-tools"
if ($env:Path -notlike "*$adbPath*") {
    Write-Host "Adding ADB to PATH..."
    $env:Path += ";$adbPath"
}

Write-Host "Checking for connected devices..."
adb devices

Write-Host "Starting Expo Android app..."
pnpm run android
