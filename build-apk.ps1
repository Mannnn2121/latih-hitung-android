$ErrorActionPreference = 'Stop'

$RootDir     = Split-Path -Parent $MyInvocation.MyCommand.Path
$AndroidDir  = Join-Path $RootDir 'android'
$BuildDir    = Join-Path $AndroidDir 'build'
$AssetsWww   = Join-Path $AndroidDir 'assets\www'
$ResDir      = Join-Path $AndroidDir 'res'
$SrcDir      = Join-Path $AndroidDir 'src'
$Manifest    = Join-Path $AndroidDir 'AndroidManifest.xml'
$Keystore    = Join-Path $AndroidDir 'latih-hitung.keystore'
$OutputApk   = Join-Path $RootDir 'LatihHitung.apk'
$DownloadsApk = 'D:\Downloads\LatihHitung.apk'

$SdkDir      = 'C:\Users\Admin\AppData\Local\Android\Sdk'
$BuildTools  = Join-Path $SdkDir 'build-tools\35.0.0'
$AndroidJar  = Join-Path $SdkDir 'platforms\android-35\android.jar'
$Aapt2       = Join-Path $BuildTools 'aapt2.exe'
$Aapt        = Join-Path $BuildTools 'aapt.exe'
$D8          = Join-Path $BuildTools 'd8.bat'
$ZipAlign    = Join-Path $BuildTools 'zipalign.exe'
$ApkSigner   = Join-Path $BuildTools 'apksigner.bat'

$JdkBin      = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.6.7-hotspot\bin'
$Javac       = Join-Path $JdkBin 'javac.exe'
$Jar         = Join-Path $JdkBin 'jar.exe'
$Keytool     = Join-Path $JdkBin 'keytool.exe'

foreach ($p in @($AndroidJar, $Aapt2, $D8, $ZipAlign, $ApkSigner, $Javac, $Jar, $Keytool)) {
    if (-not (Test-Path $p)) {
        throw "Tool tidak ditemukan: $p"
    }
}

Write-Host "==> 1. Membersihkan folder build..."
if (Test-Path $BuildDir) { Remove-Item $BuildDir -Recurse -Force }
New-Item -ItemType Directory -Path $BuildDir -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $BuildDir 'classes') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $BuildDir 'gen') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $BuildDir 'dex') -Force | Out-Null

Write-Host "==> 2. Menyiapkan aset web offline di android\assets\www..."
if (Test-Path $AssetsWww) { Remove-Item $AssetsWww -Recurse -Force }
New-Item -ItemType Directory -Path (Join-Path $AssetsWww 'js') -Force | Out-Null

# Strip Google Fonts external links for instant offline loading in APK
$html = Get-Content (Join-Path $RootDir 'index.html') -Raw -Encoding UTF8
$html = [regex]::Replace($html, '(?im)^\s*<link[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\r?\n?', '')
[System.IO.File]::WriteAllText((Join-Path $AssetsWww 'index.html'), $html, [System.Text.UTF8Encoding]::new($false))

Copy-Item (Join-Path $RootDir 'styles.css') (Join-Path $AssetsWww 'styles.css') -Force
Copy-Item (Join-Path $RootDir 'js\*.js') (Join-Path $AssetsWww 'js') -Force

Write-Host "==> 3. Membuat ikon PNG launcher untuk berbagai kepadatan layar..."
Add-Type -AssemblyName System.Drawing
$densities = [ordered]@{
    'mipmap-mdpi'    = 48
    'mipmap-hdpi'    = 72
    'mipmap-xhdpi'   = 96
    'mipmap-xxhdpi'  = 144
    'mipmap-xxxhdpi' = 192
}

foreach ($entry in $densities.GetEnumerator()) {
    $dir = Join-Path $ResDir $entry.Key
    New-Item -ItemType Directory -Path $dir -Force | Out-Null
    $size = $entry.Value
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.Clear([System.Drawing.Color]::Transparent)

    $scale = $size / 108.0
    $r = [float](24 * $scale)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $r * 2
    $pad = [float](4 * $scale)
    $w = [float]($size - $pad * 2)
    $h = [float]($size - $pad * 2)
    $path.AddArc($pad, $pad, $d, $d, 180, 90)
    $path.AddArc($pad + $w - $d, $pad, $d, $d, 270, 90)
    $path.AddArc($pad + $w - $d, $pad + $h - $d, $d, $d, 0, 90)
    $path.AddArc($pad, $pad + $h - $d, $d, $d, 90, 90)
    $path.CloseFigure()

    $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 46, 158, 91))
    $g.FillPath($bgBrush, $path)

    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, [float](7.5 * $scale))
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)

    # + (top-left)
    $g.DrawLine($pen, [float](25*$scale), [float](36*$scale), [float](46*$scale), [float](36*$scale))
    $g.DrawLine($pen, [float](35.5*$scale), [float](25.5*$scale), [float](35.5*$scale), [float](46.5*$scale))
    # - (top-right)
    $g.DrawLine($pen, [float](62*$scale), [float](36*$scale), [float](83*$scale), [float](36*$scale))
    # x (bottom-left)
    $g.DrawLine($pen, [float](27.5*$scale), [float](64.5*$scale), [float](43.5*$scale), [float](80.5*$scale))
    $g.DrawLine($pen, [float](43.5*$scale), [float](64.5*$scale), [float](27.5*$scale), [float](80.5*$scale))
    # / (bottom-right divide)
    $g.DrawLine($pen, [float](62*$scale), [float](72.5*$scale), [float](83*$scale), [float](72.5*$scale))
    $dotR = [float](4.4 * $scale)
    $g.FillEllipse($whiteBrush, [float](72.5*$scale - $dotR), [float](63*$scale - $dotR), $dotR*2, $dotR*2)
    $g.FillEllipse($whiteBrush, [float](72.5*$scale - $dotR), [float](82*$scale - $dotR), $dotR*2, $dotR*2)

    $outPng = Join-Path $dir 'ic_launcher.png'
    $bmp.Save($outPng, [System.Drawing.Imaging.ImageFormat]::Png)

    $whiteBrush.Dispose()
    $pen.Dispose()
    $bgBrush.Dispose()
    $path.Dispose()
    $g.Dispose()
    $bmp.Dispose()
}

Write-Host "==> 4. Menyiapkan keystore rilis..."
if (-not (Test-Path $Keystore)) {
    & $Keytool -genkeypair -v `
        -keystore $Keystore `
        -alias 'latihhitung' `
        -keyalg RSA -keysize 2048 -validity 10000 `
        -storepass 'latihhitung2026' -keypass 'latihhitung2026' `
        -dname 'CN=Latih Hitung, OU=App, O=LatihHitung, L=Jakarta, S=JK, C=ID'
    if ($LASTEXITCODE -ne 0) { throw "keytool gagal ($LASTEXITCODE)" }
}

Write-Host "==> 5. Kompilasi resource (aapt2 compile)..."
$ResZip = Join-Path $BuildDir 'res.zip'
& $Aapt2 compile --dir $ResDir -o $ResZip
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile gagal ($LASTEXITCODE)" }

Write-Host "==> 6. Linking resource (aapt2 link tanpa -A agar path pakai '/')..."
$UnsignedApk = Join-Path $BuildDir 'unsigned.apk'
& $Aapt2 link `
    -o $UnsignedApk `
    -I $AndroidJar `
    --manifest $Manifest `
    --java (Join-Path $BuildDir 'gen') `
    $ResZip `
    --auto-add-overlay
if ($LASTEXITCODE -ne 0) { throw "aapt2 link gagal ($LASTEXITCODE)" }

Write-Host "==> 7. Kompilasi kode Java (javac)..."
$JavaFiles = @(Get-ChildItem -Path $SrcDir, (Join-Path $BuildDir 'gen') -Recurse -Filter '*.java' | ForEach-Object { $_.FullName })
& $Javac --release 11 -cp $AndroidJar -d (Join-Path $BuildDir 'classes') $JavaFiles
if ($LASTEXITCODE -ne 0) { throw "javac gagal ($LASTEXITCODE)" }

Write-Host "==> 8. Konversi bytecode ke DEX (jar + d8)..."
$ClassesJar = Join-Path $BuildDir 'classes.jar'
& $Jar cf $ClassesJar -C (Join-Path $BuildDir 'classes') .
if ($LASTEXITCODE -ne 0) { throw "jar gagal ($LASTEXITCODE)" }

& $D8 --min-api 24 --lib $AndroidJar --output (Join-Path $BuildDir 'dex') $ClassesJar
if ($LASTEXITCODE -ne 0) { throw "d8 gagal ($LASTEXITCODE)" }

Write-Host "==> 9. Memasukkan classes.dex & assets (dengan forward slash '/') ke APK..."
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$zip = [System.IO.Compression.ZipFile]::Open($UnsignedApk, [System.IO.Compression.ZipArchiveMode]::Update)
try {
    # Add classes.dex
    $dexPath = Join-Path $BuildDir 'dex\classes.dex'
    $existingDex = $zip.GetEntry('classes.dex')
    if ($existingDex) { $existingDex.Delete() }
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $dexPath, 'classes.dex', [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null

    # Add every file under android\assets with strict POSIX forward slashes
    $assetsRoot = (Resolve-Path (Join-Path $AndroidDir 'assets')).Path.TrimEnd('\')
    $assetFiles = Get-ChildItem -Path $assetsRoot -Recurse -File
    foreach ($af in $assetFiles) {
        $rel = $af.FullName.Substring($assetsRoot.Length + 1).Replace('\', '/')
        $entryName = "assets/$rel"
        $existing = $zip.GetEntry($entryName)
        if ($existing) { $existing.Delete() }
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $af.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
} finally {
    $zip.Dispose()
}

Write-Host "==> 10. Zipalign & signing APK..."
$AlignedApk = Join-Path $BuildDir 'aligned.apk'
& $ZipAlign -p -f 4 $UnsignedApk $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "zipalign gagal ($LASTEXITCODE)" }

& $ApkSigner sign `
    --ks $Keystore `
    --ks-key-alias 'latihhitung' `
    --ks-pass 'pass:latihhitung2026' `
    --key-pass 'pass:latihhitung2026' `
    --out $OutputApk `
    $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "apksigner sign gagal ($LASTEXITCODE)" }

Write-Host "==> 11. Verifikasi tanda tangan, isi ZIP, & metadata APK..."
& $ApkSigner verify --verbose $OutputApk
if ($LASTEXITCODE -ne 0) { throw "apksigner verify gagal ($LASTEXITCODE)" }

# Verify zero backslashes and all required assets present with forward slashes
Add-Type -AssemblyName System.IO.Compression.FileSystem
$verifyZip = [System.IO.Compression.ZipFile]::OpenRead($OutputApk)
try {
    $entryNames = @($verifyZip.Entries | ForEach-Object { $_.FullName })
    $badEntries = @($entryNames | Where-Object { $_ -like '*\*' })
    if ($badEntries.Count -gt 0) {
        throw "Ditemukan path dengan backslash di dalam APK: $($badEntries -join ', ')"
    }
    $requiredEntries = @('classes.dex', 'assets/www/index.html', 'assets/www/styles.css', 'assets/www/js/app.js')
    foreach ($req in $requiredEntries) {
        if ($entryNames -notcontains $req) {
            throw "Entry wajib tidak ditemukan di APK: $req"
        }
    }
    Write-Host "Verifikasi path APK OK: 0 backslash, semua file aset ditemukan."
} finally {
    $verifyZip.Dispose()
}

if (Test-Path 'D:\Downloads') {
    Copy-Item $OutputApk $DownloadsApk -Force
    Write-Host "Disalin juga ke: $DownloadsApk"
}

$apkSizeKB = [math]::Round((Get-Item $OutputApk).Length / 1KB, 1)
Write-Host ""
Write-Host "SELESAI! APK berhasil dibuat: $OutputApk ($apkSizeKB KB)"
if (Test-Path $Aapt) {
    Write-Host "--- Badging ---"
    & $Aapt dump badging $OutputApk | Select-String '^(package:|sdkVersion:|targetSdkVersion:|application-label:|launchable-activity:)'
}
