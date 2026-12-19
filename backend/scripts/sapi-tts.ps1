param([string]$TextFile, [string]$OutFile, [string]$Voice, [int]$Rate = 0)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$speech = New-Object System.Speech.Synthesis.SpeechSynthesizer
$speech.SelectVoice($Voice)
$speech.Rate = $Rate
$speech.SetOutputToWaveFile($OutFile)
$speech.Speak([System.IO.File]::ReadAllText($TextFile, [System.Text.Encoding]::UTF8))
$speech.Dispose()
