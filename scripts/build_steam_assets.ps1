Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = 'Stop'

$root = 'C:\Users\rockr\Desktop\Perfect Grazer'
$outBase = Join-Path $root 'steam-assets'
$wideSrc = 'C:\Users\rockr\.gemini\antigravity\brain\a393545a-6256-47f7-b53f-88beb1f8f8e9\keyart_wide_1797391830031.jpg'
$vertSrc = 'C:\Users\rockr\.gemini\antigravity\brain\a393545a-6256-47f7-b53f-88beb1f8f8e9\keyart_vertical_1797391846822.jpg'

$dirs = @(
    'source',
    'store',
    'library',
    'icons',
    'achievements\unlocked',
    'achievements\locked'
)
foreach ($d in $dirs) {
    $full = Join-Path $outBase $d
    if (-not (Test-Path $full)) { New-Item -ItemType Directory -Path $full -Force | Out-Null }
}

Copy-Item -Path $wideSrc -Destination (Join-Path $outBase 'source\keyart_wide.jpg') -Force
Copy-Item -Path $vertSrc -Destination (Join-Path $outBase 'source\keyart_vertical.jpg') -Force

function Set-HighQuality([System.Drawing.Graphics]$g) {
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
}

function Draw-CoverImage(
    [System.Drawing.Graphics]$g,
    [System.Drawing.Image]$img,
    [int]$dstW,
    [int]$dstH,
    [double]$focusX = 0.5,
    [double]$focusY = 0.5
) {
    $srcAspect = $img.Width / [double]$img.Height
    $dstAspect = $dstW / [double]$dstH

    if ($srcAspect -gt $dstAspect) {
        $cropH = $img.Height
        $cropW = [int][Math]::Round($cropH * $dstAspect)
        $cropX = [int][Math]::Round(($img.Width - $cropW) * $focusX)
        $cropY = 0
    } else {
        $cropW = $img.Width
        $cropH = [int][Math]::Round($cropW / $dstAspect)
        $cropX = 0
        $cropY = [int][Math]::Round(($img.Height - $cropH) * $focusY)
    }

    $cropX = [Math]::Max(0, [Math]::Min($img.Width - $cropW, $cropX))
    $cropY = [Math]::Max(0, [Math]::Min($img.Height - $cropH, $cropY))

    $srcRect = New-Object System.Drawing.Rectangle($cropX, $cropY, $cropW, $cropH)
    $dstRect = New-Object System.Drawing.Rectangle(0, 0, $dstW, $dstH)
    $g.DrawImage($img, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
}

function Create-NeonLogoBitmap([int]$width, [int]$height, [bool]$stacked = $true) {
    # Render at 2x supersampling then downsample for crisp edges
    $w = $width * 2
    $h = $height * 2
    $hi = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($hi)
    Set-HighQuality $g
    $g.Clear([System.Drawing.Color]::Transparent)

    $fontFamilyName = 'Arial Black'
    $family = New-Object System.Drawing.FontFamily($fontFamilyName)
    $style = [int]([System.Drawing.FontStyle]::Bold -bor [System.Drawing.FontStyle]::Italic)
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center

    # Helper to draw one glowing neon word
    $drawNeonWord = {
        param(
            [string]$text,
            [float]$emSize,
            [float]$cx,
            [float]$cy,
            [System.Drawing.Color]$topCol,
            [System.Drawing.Color]$botCol,
            [System.Drawing.Color]$glowCol,
            [System.Drawing.Color]$rimCol
        )

        $path = New-Object System.Drawing.Drawing2D.GraphicsPath
        $pt = New-Object System.Drawing.PointF($cx, $cy)
        $path.AddString($text, $family, $style, $emSize, $pt, $sf)

        $bounds = $path.GetBounds()
        if ($bounds.Width -lt 1 -or $bounds.Height -lt 1) {
            $path.Dispose()
            return $bounds
        }

        # Outer multi-pass neon glow
        $glowPasses = @(
            @{ width = $emSize * 0.28; alpha = 28 },
            @{ width = $emSize * 0.18; alpha = 52 },
            @{ width = $emSize * 0.11; alpha = 85 }
        )
        foreach ($p in $glowPasses) {
            $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb($p.alpha, $glowCol), [float]$p.width)
            $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
            $g.DrawPath($pen, $path)
            $pen.Dispose()
        }

        # Deep cyber drop shadow for contrast over busy art
        $shadowMat = New-Object System.Drawing.Drawing2D.Matrix
        $shadowMat.Translate([float]($emSize * 0.045), [float]($emSize * 0.065))
        $shadowPath = [System.Drawing.Drawing2D.GraphicsPath]$path.Clone()
        $shadowPath.Transform($shadowMat)
        $shadowPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(235, 3, 7, 18), [float]($emSize * 0.14))
        $shadowPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
        $g.DrawPath($shadowPen, $shadowPath)
        $shadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(235, 3, 7, 18))
        $g.FillPath($shadowBrush, $shadowPath)
        $shadowPen.Dispose()
        $shadowBrush.Dispose()
        $shadowPath.Dispose()
        $shadowMat.Dispose()

        # Crisp dark outline
        $darkOutline = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 6, 12, 26), [float]($emSize * 0.11))
        $darkOutline.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
        $g.DrawPath($darkOutline, $path)
        $darkOutline.Dispose()

        # Crisp neon inner rim
        $rimPen = New-Object System.Drawing.Pen($rimCol, [float]($emSize * 0.045))
        $rimPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
        $g.DrawPath($rimPen, $path)
        $rimPen.Dispose()

        # Vertical gradient metallic fill
        $gradRect = [System.Drawing.RectangleF]::new($bounds.X, ($bounds.Y - 2), $bounds.Width, ($bounds.Height + 4))
        $gradBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
            $gradRect,
            $topCol,
            $botCol,
            [System.Drawing.Drawing2D.LinearGradientMode]::Vertical
        )
        $g.FillPath($gradBrush, $path)
        $gradBrush.Dispose()

        # Top specular highlight clip
        $state = $g.Save()
        $g.SetClip($path)
        $specRect = [System.Drawing.RectangleF]::new($bounds.X, $bounds.Y, $bounds.Width, ($bounds.Height * 0.42))
        $specBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
            $specRect,
            [System.Drawing.Color]::FromArgb(145, 255, 255, 255),
            [System.Drawing.Color]::FromArgb(0, 255, 255, 255),
            [System.Drawing.Drawing2D.LinearGradientMode]::Vertical
        )
        $g.FillRectangle($specBrush, $specRect)
        $specBrush.Dispose()
        $g.Restore($state)

        $path.Dispose()
        return $bounds
    }

    if ($stacked) {
        $size1 = [float]([Math]::Min($w * 0.165, $h * 0.34))
        $size2 = [float]($size1 * 1.12)
        $cx = [float]($w * 0.5)
        $cy1 = [float]($h * 0.34)
        $cy2 = [float]($h * 0.68)

        # Cyber slash accent bar between lines
        $barW = [float]($w * 0.72)
        $barY = [float]($h * 0.515)
        $barX = [float](($w - $barW) / 2.0)
        $barTop = [float]($barY - 5.0)
        $barRect = New-Object System.Drawing.RectangleF($barX, $barTop, $barW, 10.0)
        $barBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
            $barRect,
            [System.Drawing.Color]::FromArgb(0, 34, 211, 238),
            [System.Drawing.Color]::FromArgb(220, 34, 211, 238),
            [System.Drawing.Drawing2D.LinearGradientMode]::Horizontal
        )
        $cb = New-Object System.Drawing.Drawing2D.ColorBlend
        $cb.Positions = @(0.0, 0.2, 0.5, 0.8, 1.0)
        $cb.Colors = @(
            [System.Drawing.Color]::FromArgb(0, 34, 211, 238),
            [System.Drawing.Color]::FromArgb(220, 34, 211, 238),
            [System.Drawing.Color]::FromArgb(245, 255, 255, 255),
            [System.Drawing.Color]::FromArgb(220, 250, 204, 21),
            [System.Drawing.Color]::FromArgb(0, 250, 204, 21)
        )
        $barBrush.InterpolationColors = $cb
        $g.FillRectangle($barBrush, $barRect)
        $barBrush.Dispose()

        $null = & $drawNeonWord 'PERFECT' $size1 $cx $cy1 `
            ([System.Drawing.Color]::FromArgb(255, 235, 255, 255)) `
            ([System.Drawing.Color]::FromArgb(255, 34, 211, 238)) `
            ([System.Drawing.Color]::FromArgb(255, 6, 182, 212)) `
            ([System.Drawing.Color]::FromArgb(255, 165, 243, 252))

        $null = & $drawNeonWord 'GRAZER' $size2 $cx $cy2 `
            ([System.Drawing.Color]::FromArgb(255, 255, 251, 210)) `
            ([System.Drawing.Color]::FromArgb(255, 245, 158, 11)) `
            ([System.Drawing.Color]::FromArgb(255, 249, 115, 22)) `
            ([System.Drawing.Color]::FromArgb(255, 253, 224, 71))
    }

    $g.Dispose()
    $family.Dispose()
    $sf.Dispose()

    $final = New-Object System.Drawing.Bitmap($width, $height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $gf = [System.Drawing.Graphics]::FromImage($final)
    Set-HighQuality $gf
    $gf.DrawImage($hi, 0, 0, $width, $height)
    $gf.Dispose()
    $hi.Dispose()
    return $final
}

function Save-Capsule(
    [System.Drawing.Image]$bgImg,
    [System.Drawing.Image]$logoImg,
    [int]$w,
    [int]$h,
    [double]$focusX,
    [double]$focusY,
    [double]$logoXFrac,
    [double]$logoYFrac,
    [double]$logoWFrac,
    [string]$scrimDir,
    [string]$outPath
) {
    $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    Set-HighQuality $g

    Draw-CoverImage $g $bgImg $w $h $focusX $focusY

    # Subtle directional dark scrim behind logo so title has effortless readability
    if ($scrimDir -eq 'left') {
        $rect = [System.Drawing.Rectangle]::new(0, 0, [int]($w * 0.66), $h)
        $br = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
            $rect,
            [System.Drawing.Color]::FromArgb(175, 4, 8, 22),
            [System.Drawing.Color]::FromArgb(0, 4, 8, 22),
            [System.Drawing.Drawing2D.LinearGradientMode]::Horizontal
        )
        $g.FillRectangle($br, $rect)
        $br.Dispose()
    } elseif ($scrimDir -eq 'top') {
        $rect = [System.Drawing.Rectangle]::new(0, 0, $w, [int]($h * 0.40))
        $br = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
            $rect,
            [System.Drawing.Color]::FromArgb(190, 4, 8, 22),
            [System.Drawing.Color]::FromArgb(0, 4, 8, 22),
            [System.Drawing.Drawing2D.LinearGradientMode]::Vertical
        )
        $g.FillRectangle($br, $rect)
        $br.Dispose()
    }

    # Draw logo preserving aspect ratio
    if ($null -ne $logoImg) {
        $lw = [int][Math]::Round($w * $logoWFrac)
        $lh = [int][Math]::Round($lw * ($logoImg.Height / [double]$logoImg.Width))
        $lx = [int][Math]::Round($w * $logoXFrac - $lw / 2.0)
        $ly = [int][Math]::Round($h * $logoYFrac - $lh / 2.0)
        $g.DrawImage($logoImg, $lx, $ly, $lw, $lh)
    }

    # Crisp subtle neon border hairline
    $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(75, 34, 211, 238), 2)
    $g.DrawRectangle($borderPen, 1, 1, $w - 2, $h - 2)
    $borderPen.Dispose()

    $g.Dispose()
    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

function Write-MultiResIco([System.Drawing.Bitmap]$src256, [string]$icoPath) {
    $sizes = @(16, 32, 48, 64, 128, 256)
    $pngBlobs = @()
    foreach ($sz in $sizes) {
        $b = New-Object System.Drawing.Bitmap($sz, $sz, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $g = [System.Drawing.Graphics]::FromImage($b)
        Set-HighQuality $g
        $g.DrawImage($src256, 0, 0, $sz, $sz)
        $g.Dispose()
        $ms = New-Object System.IO.MemoryStream
        $b.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
        $pngBlobs += ,($ms.ToArray())
        $ms.Dispose()
        $b.Dispose()
    }

    $fs = [System.IO.File]::Create($icoPath)
    $bw = New-Object System.IO.BinaryWriter($fs)
    # ICONDIR header (6 bytes)
    $bw.Write([UInt16]0)
    $bw.Write([UInt16]1)
    $bw.Write([UInt16]$sizes.Count)

    $offset = 6 + (16 * $sizes.Count)
    for ($i = 0; $i -lt $sizes.Count; $i++) {
        $sz = $sizes[$i]
        $blob = $pngBlobs[$i]
        $bw.Write([byte]$(if ($sz -eq 256) { 0 } else { $sz }))
        $bw.Write([byte]$(if ($sz -eq 256) { 0 } else { $sz }))
        $bw.Write([byte]0) # ColorCount
        $bw.Write([byte]0) # Reserved
        $bw.Write([UInt16]1) # Planes
        $bw.Write([UInt16]32) # BitCount
        $bw.Write([UInt32]$blob.Length)
        $bw.Write([UInt32]$offset)
        $offset += $blob.Length
    }
    for ($i = 0; $i -lt $sizes.Count; $i++) {
        $bw.Write($pngBlobs[$i])
    }
    $bw.Flush()
    $bw.Dispose()
    $fs.Dispose()
}

# Load Master Artworks
$wideImg = [System.Drawing.Image]::FromFile((Join-Path $outBase 'source\keyart_wide.jpg'))
$vertImg = [System.Drawing.Image]::FromFile((Join-Path $outBase 'source\keyart_vertical.jpg'))

# 1. Transparent Library Logo (1280x720)
Write-Host 'Generating Library Logo 1280x720...'
$logo = Create-NeonLogoBitmap 1280 720 $true
$logo.Save((Join-Path $outBase 'library\library_logo_1280x720.png'), [System.Drawing.Imaging.ImageFormat]::Png)

# 2. Store Capsules (exact Steamworks dimensions)
Write-Host 'Generating Store Capsules...'
Save-Capsule $wideImg $logo 920 430 0.85 0.48 0.30 0.44 0.56 'left' (Join-Path $outBase 'store\header_capsule_920x430.png')
Save-Capsule $wideImg $logo 462 174 0.92 0.42 0.33 0.50 0.64 'left' (Join-Path $outBase 'store\small_capsule_462x174.png')
Save-Capsule $wideImg $logo 1232 706 0.72 0.50 0.30 0.36 0.56 'left' (Join-Path $outBase 'store\main_capsule_1232x706.png')
Save-Capsule $vertImg $logo 748 896 0.50 0.20 0.50 0.135 0.78 'top' (Join-Path $outBase 'store\vertical_capsule_748x896.png')

# 3. Library Assets (exact Steamworks dimensions)
Write-Host 'Generating Library Assets...'
Save-Capsule $vertImg $logo 600 900 0.50 0.52 0.50 0.16 0.92 'top' (Join-Path $outBase 'library\library_capsule_600x900.png')
Copy-Item -Path (Join-Path $outBase 'store\header_capsule_920x430.png') -Destination (Join-Path $outBase 'library\library_header_920x430.png') -Force

# Library Hero (3840x1240, STRICTLY NO TEXT per Steamworks rules!)
$heroW = 3840
$heroH = 1240
$hero = New-Object System.Drawing.Bitmap($heroW, $heroH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$gh = [System.Drawing.Graphics]::FromImage($hero)
Set-HighQuality $gh
# Deep cyber-navy base fill
$gh.Clear([System.Drawing.Color]::FromArgb(255, 6, 11, 26))
# Draw subtle cyber grid on left panoramic side
$gridPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(28, 34, 211, 238), 2)
for ($gx = 0; $gx -lt $heroW; $gx += 96) { $gh.DrawLine($gridPen, $gx, 0, $gx, $heroH) }
for ($gy = 0; $gy -lt $heroH; $gy += 96) { $gh.DrawLine($gridPen, 0, $gy, $heroW, $gy) }
$gridPen.Dispose()
# Draw wide keyart scaled cleanly to height on right 58% of 3840px canvas, feathered seamlessly on left edge
$artW = [int][Math]::Round($heroH * ($wideImg.Width / [double]$wideImg.Height))
$artX = $heroW - $artW
$gh.DrawImage($wideImg, $artX, 0, $artW, $heroH)
# Feather seam seamlessly into dark cyber left zone
$seamRect = [System.Drawing.Rectangle]::new(($artX - 20), 0, 520, $heroH)
$seamBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
    $seamRect,
    [System.Drawing.Color]::FromArgb(255, 6, 11, 26),
    [System.Drawing.Color]::FromArgb(0, 6, 11, 26),
    [System.Drawing.Drawing2D.LinearGradientMode]::Horizontal
)
$gh.FillRectangle($seamBrush, $seamRect)
$seamBrush.Dispose()
$gh.Dispose()
$hero.Save((Join-Path $outBase 'library\library_hero_3840x1240.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$hero.Dispose()

# 4. App Icons (256x256 PNG, multi-res ICO, 184x184 Community JPG)
Write-Host 'Generating Client & Community Icons...'
$icon256 = New-Object System.Drawing.Bitmap(256, 256, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$gi = [System.Drawing.Graphics]::FromImage($icon256)
Set-HighQuality $gi
# Tight portrait crop of mascot head + cat-ear headphones from keyart_wide (right side)
$cropW = [int][Math]::Round($wideImg.Height * 0.62)
$cropH = $cropW
$cropX = [int][Math]::Round($wideImg.Width * 0.55)
$cropY = [int][Math]::Round($wideImg.Height * 0.04)
$srcRect = New-Object System.Drawing.Rectangle($cropX, $cropY, $cropW, $cropH)
$dstRect = New-Object System.Drawing.Rectangle(0, 0, 256, 256)
$gi.DrawImage($wideImg, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
# Sleek neon cyan rounded frame border
$iconPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(220, 34, 211, 238), 8)
$gi.DrawRectangle($iconPen, 4, 4, 248, 248)
$iconPen.Dispose()
$gi.Dispose()

$icon256.Save((Join-Path $outBase 'icons\app_icon_256x256.png'), [System.Drawing.Imaging.ImageFormat]::Png)
Write-MultiResIco $icon256 (Join-Path $outBase 'icons\app_icon.ico')

$comm184 = New-Object System.Drawing.Bitmap(184, 184, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$gc = [System.Drawing.Graphics]::FromImage($comm184)
Set-HighQuality $gc
$gc.DrawImage($icon256, 0, 0, 184, 184)
$gc.Dispose()
$comm184.Save((Join-Path $outBase 'icons\community_icon_184x184.jpg'), [System.Drawing.Imaging.ImageFormat]::Jpeg)
$comm184.Dispose()
$icon256.Dispose()

# 5. All 20 Steam Achievement Icons (Unlocked Color + Locked Grayscale, 256x256 PNG)
Write-Host 'Generating 40 Steam Achievement Icons (20 unlocked + 20 locked)...'
$achSpecs = @(
    @{ id = 'ACH_FIRST_DEATH';     c1 = '#ef4444'; c2 = '#7f1d1d'; sym = 'X';     tag = '01' },
    @{ id = 'ACH_FIRST_CLEAR';     c1 = '#22d3ee'; c2 = '#0e7490'; sym = 'STAR';  tag = '02' },
    @{ id = 'ACH_GRAZE_50';        c1 = '#38bdf8'; c2 = '#0369a1'; sym = 'RING';  tag = '50' },
    @{ id = 'ACH_GRAZE_200';       c1 = '#a855f7'; c2 = '#6b21a8'; sym = 'RING2'; tag = '200' },
    @{ id = 'ACH_HEAT_500';        c1 = '#f97316'; c2 = '#9a3412'; sym = 'FLAME'; tag = '500%' },
    @{ id = 'ACH_OVERLOAD_ZONE';   c1 = '#f43f5e'; c2 = '#881337'; sym = 'WARN';  tag = '900%' },
    @{ id = 'ACH_FIRST_FLASH';     c1 = '#06b6d4'; c2 = '#155e75'; sym = 'CHEV';  tag = 'FLASH' },
    @{ id = 'ACH_BEAT_FLASH_3';    c1 = '#facc15'; c2 = '#a16207'; sym = 'CHEV3'; tag = 'x3' },
    @{ id = 'ACH_METEOR_BARRAGE';  c1 = '#fb923c'; c2 = '#9a3412'; sym = 'MET';   tag = '8+' },
    @{ id = 'ACH_FIRST_PLASMA';    c1 = '#fde047'; c2 = '#854d0e'; sym = 'WAVE';  tag = 'PLASMA' },
    @{ id = 'ACH_FIRST_FREEZE';    c1 = '#7dd3fc'; c2 = '#0c4a6e'; sym = 'SNOW';  tag = 'FREEZE' },
    @{ id = 'ACH_GEAR_SHIFTER';    c1 = '#34d399'; c2 = '#065f46'; sym = 'GEAR';  tag = 'SHIFT' },
    @{ id = 'ACH_MEGA_LASER';      c1 = '#ff2a6d'; c2 = '#7f1d1d'; sym = 'BEAM';  tag = '1000%' },
    @{ id = 'ACH_FIRST_TEN_NODES'; c1 = '#2dd4bf'; c2 = '#115e59'; sym = 'TREE';  tag = '10' },
    @{ id = 'ACH_YELLOW_AGE';      c1 = '#facc15'; c2 = '#854d0e'; sym = 'CUBE';  tag = 'DATA-Y' },
    @{ id = 'ACH_RED_AGE';         c1 = '#f87171'; c2 = '#991b1b'; sym = 'PENT';  tag = 'DATA-R' },
    @{ id = 'ACH_HALF_STARMAP';    c1 = '#60a5fa'; c2 = '#1e3a8a'; sym = 'NET';   tag = '50%' },
    @{ id = 'ACH_STAGE_10_CLEAR';  c1 = '#c084fc'; c2 = '#581c87'; sym = 'DISC';  tag = 'STG-10' },
    @{ id = 'ACH_ALL_STARMAP';     c1 = '#fbbf24'; c2 = '#78350f'; sym = 'CROWN'; tag = '100%' },
    @{ id = 'ACH_STAGE_20_CLEAR';  c1 = '#e879f9'; c2 = '#4c1d95'; sym = 'EYE';   tag = 'FILE-20' }
)

function HexToColor([string]$hex, [int]$alpha = 255) {
    $c = [System.Drawing.ColorTranslator]::FromHtml($hex)
    return [System.Drawing.Color]::FromArgb($alpha, $c.R, $c.G, $c.B)
}

function Draw-BadgeSymbol([System.Drawing.Graphics]$g, [string]$sym, [System.Drawing.Color]$col) {
    $cx = 128; $cy = 112
    $glowPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(80, $col), 14)
    $glowPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $glowPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $mainPen = New-Object System.Drawing.Pen($col, 6)
    $mainPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $mainPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $whitePen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, 2.5)
    $fillBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(75, $col))
    $solidBrush = New-Object System.Drawing.SolidBrush($col)

    switch ($sym) {
        'X' {
            foreach ($p in @($glowPen, $mainPen, $whitePen)) {
                $g.DrawLine($p, $cx - 38, $cy - 38, $cx + 38, $cy + 38)
                $g.DrawLine($p, $cx + 38, $cy - 38, $cx - 38, $cy + 38)
            }
        }
        'STAR' {
            $pts = New-Object 'System.Drawing.PointF[]' 10
            for ($k = 0; $k -lt 10; $k++) {
                $ang = -([Math]::PI / 2.0) + $k * ([Math]::PI / 5.0)
                $rad = if ($k % 2 -eq 0) { 48.0 } else { 20.0 }
                $px = [float]($cx + [Math]::Cos($ang) * $rad)
                $py = [float]($cy + [Math]::Sin($ang) * $rad)
                $pts[$k] = New-Object System.Drawing.PointF($px, $py)
            }
            $g.FillPolygon($fillBrush, $pts)
            $g.DrawPolygon($glowPen, $pts); $g.DrawPolygon($mainPen, $pts); $g.DrawPolygon($whitePen, $pts)
        }
        'RING' {
            $g.DrawEllipse($glowPen, $cx - 42, $cy - 42, 84, 84)
            $g.DrawEllipse($mainPen, $cx - 42, $cy - 42, 84, 84)
            $g.FillEllipse($solidBrush, $cx - 10, $cy - 10, 20, 20)
            $g.FillEllipse([System.Drawing.Brushes]::White, $cx - 5, $cy - 5, 10, 10)
        }
        'RING2' {
            $g.DrawEllipse($glowPen, $cx - 48, $cy - 48, 96, 96)
            $g.DrawEllipse($mainPen, $cx - 48, $cy - 48, 96, 96)
            $g.DrawEllipse($mainPen, $cx - 28, $cy - 28, 56, 56)
            $g.FillEllipse([System.Drawing.Brushes]::White, $cx - 8, $cy - 8, 16, 16)
        }
        'FLAME' {
            $pts = [System.Drawing.PointF[]]@(
                [System.Drawing.PointF]::new($cx, ($cy - 50)),
                [System.Drawing.PointF]::new(($cx + 34), ($cy + 6)),
                [System.Drawing.PointF]::new(($cx + 22), ($cy + 44)),
                [System.Drawing.PointF]::new($cx, ($cy + 28)),
                [System.Drawing.PointF]::new(($cx - 22), ($cy + 44)),
                [System.Drawing.PointF]::new(($cx - 34), ($cy + 6))
            )
            $g.FillPolygon($fillBrush, $pts)
            $g.DrawPolygon($glowPen, $pts); $g.DrawPolygon($mainPen, $pts); $g.DrawPolygon($whitePen, $pts)
        }
        'WARN' {
            $pts = [System.Drawing.PointF[]]@(
                [System.Drawing.PointF]::new($cx, ($cy - 48)),
                [System.Drawing.PointF]::new(($cx + 46), ($cy + 36)),
                [System.Drawing.PointF]::new(($cx - 46), ($cy + 36))
            )
            $g.FillPolygon($fillBrush, $pts)
            $g.DrawPolygon($glowPen, $pts); $g.DrawPolygon($mainPen, $pts)
            $g.DrawLine($whitePen, $cx, ($cy - 18), $cx, ($cy + 10))
            $g.FillEllipse([System.Drawing.Brushes]::White, ($cx - 4), ($cy + 18), 8, 8)
        }
        'CHEV' {
            foreach ($ox in @(-18, 12)) {
                $pts = [System.Drawing.PointF[]]@(
                    [System.Drawing.PointF]::new(($cx + $ox - 16), ($cy - 34)),
                    [System.Drawing.PointF]::new(($cx + $ox + 18), $cy),
                    [System.Drawing.PointF]::new(($cx + $ox - 16), ($cy + 34))
                )
                $g.DrawLines($glowPen, $pts); $g.DrawLines($mainPen, $pts); $g.DrawLines($whitePen, $pts)
            }
        }
        'CHEV3' {
            foreach ($ox in @(-28, 0, 28)) {
                $pts = [System.Drawing.PointF[]]@(
                    [System.Drawing.PointF]::new(($cx + $ox - 12), ($cy - 30)),
                    [System.Drawing.PointF]::new(($cx + $ox + 14), $cy),
                    [System.Drawing.PointF]::new(($cx + $ox - 12), ($cy + 30))
                )
                $g.DrawLines($glowPen, $pts); $g.DrawLines($mainPen, $pts); $g.DrawLines($whitePen, $pts)
            }
        }
        'MET' {
            $offsets = @(
                @{ dx = -24; dy = -18 },
                @{ dx = 0;   dy = 0 },
                @{ dx = 24;  dy = 18 }
            )
            foreach ($o in $offsets) {
                $x0 = $cx + $o.dx; $y0 = $cy + $o.dy
                $g.DrawLine($glowPen, ($x0 - 26), ($y0 + 26), ($x0 + 10), ($y0 - 10))
                $g.DrawLine($mainPen, ($x0 - 26), ($y0 + 26), ($x0 + 10), ($y0 - 10))
                $g.FillEllipse([System.Drawing.Brushes]::White, ($x0 + 4), ($y0 - 16), 12, 12)
            }
        }
        'WAVE' {
            $g.FillEllipse($fillBrush, $cx - 44, $cy - 44, 88, 88)
            $g.DrawEllipse($glowPen, $cx - 44, $cy - 44, 88, 88)
            $g.DrawEllipse($mainPen, $cx - 44, $cy - 44, 88, 88)
            $g.DrawEllipse($whitePen, $cx - 22, $cy - 22, 44, 44)
        }
        'SNOW' {
            for ($k = 0; $k -lt 6; $k++) {
                $ang = $k * [Math]::PI / 3
                $x2 = [float]($cx + [Math]::Cos($ang) * 44)
                $y2 = [float]($cy + [Math]::Sin($ang) * 44)
                $g.DrawLine($glowPen, $cx, $cy, $x2, $y2)
                $g.DrawLine($mainPen, $cx, $cy, $x2, $y2)
                $g.DrawLine($whitePen, $cx, $cy, $x2, $y2)
            }
        }
        'GEAR' {
            $g.DrawArc($glowPen, $cx - 44, $cy - 44, 88, 88, 150, 240)
            $g.DrawArc($mainPen, $cx - 44, $cy - 44, 88, 88, 150, 240)
            $g.DrawLine($whitePen, $cx, $cy + 4, $cx + 28, $cy - 22)
            $g.FillEllipse([System.Drawing.Brushes]::White, $cx - 7, $cy - 3, 14, 14)
        }
        'BEAM' {
            $g.FillRectangle($fillBrush, $cx - 22, $cy - 54, 44, 108)
            $g.DrawLine($glowPen, $cx, $cy - 54, $cx, $cy + 54)
            $g.DrawLine($mainPen, $cx - 16, $cy - 54, $cx - 16, $cy + 54)
            $g.DrawLine($mainPen, $cx + 16, $cy - 54, $cx + 16, $cy + 54)
            $g.DrawLine($whitePen, $cx, $cy - 54, $cx, $cy + 54)
        }
        'TREE' {
            $g.DrawLine($mainPen, ($cx - 38), $cy, ($cx + 32), ($cy - 28))
            $g.DrawLine($mainPen, ($cx - 38), $cy, ($cx + 32), ($cy + 28))
            $tNodes = @(
                @{ x = $cx - 38; y = $cy },
                @{ x = $cx + 32; y = $cy - 28 },
                @{ x = $cx + 32; y = $cy + 28 }
            )
            foreach ($p in $tNodes) {
                $g.FillEllipse($solidBrush, ($p.x - 12), ($p.y - 12), 24, 24)
                $g.FillEllipse([System.Drawing.Brushes]::White, ($p.x - 5), ($p.y - 5), 10, 10)
            }
        }
        'CUBE' {
            $pts = [System.Drawing.PointF[]]@(
                [System.Drawing.PointF]::new($cx, ($cy - 44)),
                [System.Drawing.PointF]::new(($cx + 44), $cy),
                [System.Drawing.PointF]::new($cx, ($cy + 44)),
                [System.Drawing.PointF]::new(($cx - 44), $cy)
            )
            $g.FillPolygon($fillBrush, $pts)
            $g.DrawPolygon($glowPen, $pts); $g.DrawPolygon($mainPen, $pts); $g.DrawPolygon($whitePen, $pts)
        }
        'PENT' {
            $pts = New-Object 'System.Drawing.PointF[]' 5
            for ($k = 0; $k -lt 5; $k++) {
                $ang = -([Math]::PI / 2.0) + $k * (2.0 * [Math]::PI / 5.0)
                $px = [float]($cx + [Math]::Cos($ang) * 46.0)
                $py = [float]($cy + [Math]::Sin($ang) * 46.0)
                $pts[$k] = New-Object System.Drawing.PointF($px, $py)
            }
            $g.FillPolygon($fillBrush, $pts)
            $g.DrawPolygon($glowPen, $pts); $g.DrawPolygon($mainPen, $pts); $g.DrawPolygon($whitePen, $pts)
        }
        'NET' {
            $nodes = @(
                @{ x = $cx;      y = $cy - 40 },
                @{ x = $cx + 40; y = $cy },
                @{ x = $cx;      y = $cy + 40 },
                @{ x = $cx - 40; y = $cy },
                @{ x = $cx;      y = $cy }
            )
            for ($a = 0; $a -lt 4; $a++) {
                $b = ($a + 1) % 4
                $g.DrawLine($mainPen, $nodes[$a].x, $nodes[$a].y, $nodes[$b].x, $nodes[$b].y)
                $g.DrawLine($mainPen, $nodes[$a].x, $nodes[$a].y, $cx, $cy)
            }
            foreach ($n in $nodes) {
                $g.FillEllipse($solidBrush, ($n.x - 9), ($n.y - 9), 18, 18)
                $g.FillEllipse([System.Drawing.Brushes]::White, ($n.x - 4), ($n.y - 4), 8, 8)
            }
        }
        'DISC' {
            $g.FillEllipse($fillBrush, $cx - 46, $cy - 46, 92, 92)
            $g.DrawEllipse($glowPen, $cx - 46, $cy - 46, 92, 92)
            $g.DrawEllipse($mainPen, $cx - 46, $cy - 46, 92, 92)
            $g.DrawEllipse($whitePen, $cx - 26, $cy - 26, 52, 52)
            $g.FillEllipse([System.Drawing.Brushes]::White, $cx - 9, $cy - 9, 18, 18)
        }
        'CROWN' {
            $pts = [System.Drawing.PointF[]]@(
                [System.Drawing.PointF]::new(($cx - 44), ($cy + 30)),
                [System.Drawing.PointF]::new(($cx - 44), ($cy - 22)),
                [System.Drawing.PointF]::new(($cx - 20), ($cy + 2)),
                [System.Drawing.PointF]::new($cx, ($cy - 36)),
                [System.Drawing.PointF]::new(($cx + 20), ($cy + 2)),
                [System.Drawing.PointF]::new(($cx + 44), ($cy - 22)),
                [System.Drawing.PointF]::new(($cx + 44), ($cy + 30))
            )
            $g.FillPolygon($fillBrush, $pts)
            $g.DrawPolygon($glowPen, $pts); $g.DrawPolygon($mainPen, $pts); $g.DrawPolygon($whitePen, $pts)
        }
        'EYE' {
            $g.DrawArc($glowPen, $cx - 48, $cy - 28, 96, 56, 0, 360)
            $g.DrawEllipse($mainPen, $cx - 48, $cy - 28, 96, 56)
            $g.FillEllipse($solidBrush, $cx - 20, $cy - 20, 40, 40)
            $g.FillEllipse([System.Drawing.Brushes]::White, $cx - 8, $cy - 8, 16, 16)
        }
    }

    $glowPen.Dispose(); $mainPen.Dispose(); $whitePen.Dispose(); $fillBrush.Dispose(); $solidBrush.Dispose()
}

$tagFont = New-Object System.Drawing.Font('Consolas', 22, [System.Drawing.FontStyle]::Bold)
$tagSf = New-Object System.Drawing.StringFormat
$tagSf.Alignment = [System.Drawing.StringAlignment]::Center
$tagSf.LineAlignment = [System.Drawing.StringAlignment]::Center

$grayMatrix = New-Object System.Drawing.Imaging.ColorMatrix
$grayMatrix.Matrix00 = 0.22; $grayMatrix.Matrix01 = 0.22; $grayMatrix.Matrix02 = 0.22
$grayMatrix.Matrix10 = 0.45; $grayMatrix.Matrix11 = 0.45; $grayMatrix.Matrix12 = 0.45
$grayMatrix.Matrix20 = 0.08; $grayMatrix.Matrix21 = 0.08; $grayMatrix.Matrix22 = 0.08
$grayMatrix.Matrix33 = 1.0
$grayMatrix.Matrix44 = 1.0
$grayAttr = New-Object System.Drawing.Imaging.ImageAttributes
$grayAttr.SetColorMatrix($grayMatrix)

foreach ($spec in $achSpecs) {
    $bmp = New-Object System.Drawing.Bitmap(256, 256, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    Set-HighQuality $g

    $c1 = HexToColor $spec.c1 255
    $c2 = HexToColor $spec.c2 255

    # Dark cyberpunk radial/linear bg
    $bgRect = New-Object System.Drawing.Rectangle(0, 0, 256, 256)
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $bgRect,
        [System.Drawing.Color]::FromArgb(255, 8, 13, 28),
        [System.Drawing.Color]::FromArgb(255, 4, 6, 14),
        [System.Drawing.Drawing2D.LinearGradientMode]::ForwardDiagonal
    )
    $g.FillRectangle($bgBrush, $bgRect)
    $bgBrush.Dispose()

    # Subtle ambient glow behind icon
    $aura = New-Object System.Drawing.SolidBrush((HexToColor $spec.c1 36))
    $g.FillEllipse($aura, 28, 16, 200, 200)
    $aura.Dispose()

    # Outer & inner cyber frame
    $outerPen = New-Object System.Drawing.Pen((HexToColor $spec.c1 215), 6)
    $g.DrawRectangle($outerPen, 8, 8, 240, 240)
    $outerPen.Dispose()
    $innerPen = New-Object System.Drawing.Pen((HexToColor $spec.c2 180), 2)
    $g.DrawRectangle($innerPen, 18, 18, 220, 220)
    $innerPen.Dispose()

    # Symbol
    Draw-BadgeSymbol $g $spec.sym $c1

    # Bottom cyber tag pill
    $pillBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(190, 4, 8, 18))
    $g.FillRectangle($pillBrush, 42, 188, 172, 38)
    $pillBrush.Dispose()
    $pillPen = New-Object System.Drawing.Pen((HexToColor $spec.c1 170), 2)
    $g.DrawRectangle($pillPen, 42, 188, 172, 38)
    $pillPen.Dispose()
    $textBrush = New-Object System.Drawing.SolidBrush($c1)
    $textRect = New-Object System.Drawing.RectangleF(42.0, 188.0, 172.0, 38.0)
    $g.DrawString($spec.tag, $tagFont, $textBrush, $textRect, $tagSf)
    $textBrush.Dispose()

    $g.Dispose()
    $bmp.Save((Join-Path $outBase ("achievements\unlocked\" + $spec.id + ".png")), [System.Drawing.Imaging.ImageFormat]::Png)

    # Desaturated dimmed locked counterpart
    $locked = New-Object System.Drawing.Bitmap(256, 256, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $gl = [System.Drawing.Graphics]::FromImage($locked)
    Set-HighQuality $gl
    $gl.DrawImage($bmp, $bgRect, 0, 0, 256, 256, [System.Drawing.GraphicsUnit]::Pixel, $grayAttr)
    $gl.Dispose()
    $locked.Save((Join-Path $outBase ("achievements\locked\" + $spec.id + "_locked.png")), [System.Drawing.Imaging.ImageFormat]::Png)
    $locked.Dispose()
    $bmp.Dispose()
}

$tagFont.Dispose()
$tagSf.Dispose()
$grayAttr.Dispose()
$logo.Dispose()
$wideImg.Dispose()
$vertImg.Dispose()

Write-Host 'ALL STEAM ASSETS GENERATED SUCCESSFULLY!'
