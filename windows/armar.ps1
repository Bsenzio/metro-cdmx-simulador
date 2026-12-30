# Desde la raíz del repositorio, powershell -File windows/armar.ps1
$ErrorActionPreference = 'Stop'
$base = Split-Path $PSScriptRoot -Parent
Set-Location $base
$dest = Join-Path $base 'work\Windows\MetroCDMX'
$env:TEMP = $env:TMP = Join-Path $base 'work\tmp'
$null = New-Item -ItemType Directory -Path $dest,"$dest\juego",$env:TEMP -Force
$nuget = Join-Path $base 'work\nuget'
if (!(Test-Path "$nuget\lib\net462\Microsoft.Web.WebView2.Core.dll")) {
    $version = '1.0.4402.50'
    Invoke-WebRequest -UseBasicParsing -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile 'work\sdk.zip'
    Expand-Archive -LiteralPath 'work\sdk.zip' -DestinationPath $nuget -Force
}
Copy-Item "$nuget\lib\net462\Microsoft.Web.WebView2.Core.dll","$nuget\lib\net462\Microsoft.Web.WebView2.WinForms.dll","$nuget\runtimes\win-x64\native\WebView2Loader.dll" -Destination $dest -Force
Copy-Item "$nuget\LICENSE.txt" -Destination "$dest\WebView2-LICENSE.txt" -Force
Copy-Item -LiteralPath 'windows\LEEME.txt','FUENTES.md','README.md','REFERENCIAS.md' -Destination $dest -Force
Copy-Item -LiteralPath 'index.html','atlas.html','barrio.css','estilo.css','panel.css','src','vendor','assets','datos','capturas' -Destination "$dest\juego" -Recurse -Force
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ "/out:$dest\MetroCDMX.exe" "/reference:$dest\Microsoft.Web.WebView2.Core.dll" "/reference:$dest\Microsoft.Web.WebView2.WinForms.dll" /reference:System.Drawing.dll /reference:System.Windows.Forms.dll windows\Metro.cs
if($LASTEXITCODE -ne 0){throw 'Falló la compilación de MetroCDMX'}
Compress-Archive -Path $dest -DestinationPath 'work\Metro-CDMX-Windows-x64.zip' -Force
