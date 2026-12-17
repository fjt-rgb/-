#requires -Version 7.0
# 「备用员工修复只覆盖两条入口，其余入口仍走原生企业微信通讯录」五项检查
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path

$port = 43239
$processIds = (Get-NetTCPConnection -LocalPort $port -State Listen).OwningProcess
$ide = Split-Path (Get-Process -Id @($processIds)[0]).Path
$compiler = Join-Path $ide 'resources/app.asar.unpacked/js/common/tutorial-framework/tutorial-manager/compiler/esbuild/esbuild.exe'
if (!(Test-Path $compiler)) { throw "esbuild not found: $compiler" }

$files = @{
  ipDetail    = 'miniprogram/subpages/ip/ip-detail/index.js'
  ipEdit      = 'miniprogram/subpages/ip/ip-edit/index.js'
  staffPicker = 'miniprogram/compon/staff-picker/index.js'
  contacts    = 'miniprogram/subpages/task/utils/contacts.js'
  shopLib     = 'miniprogram/subpages/shop/lib.js'
  ipUtils     = 'miniprogram/subpages/ip/utils.js'
}
$parts = @()
foreach ($k in $files.Keys) {
  $src = Get-Content -Raw -LiteralPath (Join-Path $root $files[$k])
  $parts += "$k`:function(Page,Component,require,wx,setTimeout,module){`n$src`n}"
}
$factories = ($parts -join ',')
$testSrc = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'wechat-staff-entries.js')
$combined = "const sources={ $factories };`n$testSrc"
$compiled = $combined | & $compiler --target=es2016 --minify-whitespace | Out-String
if ($LASTEXITCODE -ne 0 -or !$compiled) { throw 'Unable to build verification script.' }

$fnSource = "function(){${compiled};return verifyStaffEntries()}"
& (Join-Path $PSScriptRoot 'wechat-mcp.ps1') -Tool automation_evaluate -Arguments @{
  project = $root
  action = 'evaluate'
  fnSource = $fnSource
}