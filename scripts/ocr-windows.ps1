# Windows PowerShell 5.1. Local WinRT only. One input path and one result per image.
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Globalization, ContentType=WindowsRuntime]
$method = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
} | Select-Object -First 1
function Wait-WinRtResult($operation, [Type]$resultType) {
    $task = $method.MakeGenericMethod($resultType).Invoke($null, @($operation))
    return $task.GetAwaiter().GetResult()
}
$engine = if ($env:COURSE_STUDIO_OCR_LANG) {
    [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new($env:COURSE_STUDIO_OCR_LANG))
} else {
    [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
}
if (!$engine) { throw 'No installed OCR language' }
$paths = [Console]::In.ReadToEnd() | ConvertFrom-Json
$items = foreach ($file in $paths) {
    $stream = $image = $null
    try {
        $item = Wait-WinRtResult ([Windows.Storage.StorageFile]::GetFileFromPathAsync($file)) ([Windows.Storage.StorageFile])
        $stream = Wait-WinRtResult ($item.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
        $decoder = Wait-WinRtResult ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
        $max = [Windows.Media.Ocr.OcrEngine]::MaxImageDimension
        if ($decoder.PixelWidth -gt $max -or $decoder.PixelHeight -gt $max -or
            $decoder.PixelWidth * [long]$decoder.PixelHeight -gt 16000000) { throw 'Image too large' }
        $image = Wait-WinRtResult ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
        $result = Wait-WinRtResult ($engine.RecognizeAsync($image)) ([Windows.Media.Ocr.OcrResult])
        @{ lines = @($result.Lines | ForEach-Object { $_.Text }) }
    } catch {
        @{ failed = $true }
    } finally {
        if ($image) { $image.Dispose() }
        if ($stream) { $stream.Dispose() }
    }
}
[Console]::Write((ConvertTo-Json -Compress -Depth 5 -InputObject @{ items = @($items); lang = $engine.RecognizerLanguage.LanguageTag }))
