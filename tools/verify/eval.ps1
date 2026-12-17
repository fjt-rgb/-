#requires -Version 7.0
# 通用：在微信开发者工具运行时执行一段 JS(evaluate)
param([Parameter(Mandatory = $true)][string]$Js)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$path = (Resolve-Path $Js).Path
$code = Get-Content -Raw -LiteralPath $path
& (Join-Path $PSScriptRoot 'wechat-mcp.ps1') -Tool automation_evaluate -Arguments @{
  project  = $root
  action   = 'evaluate'
  fnSource = "function(){`n$code`n}"
}