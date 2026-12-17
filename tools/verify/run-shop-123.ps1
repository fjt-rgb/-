#requires -Version 7.0
# 修改门店名称导致其他数据被覆盖（issue 123）：源码级双客户端验证，经 MCP 在微信开发者工具模拟器执行
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path

$port = 43239
$processIds = (Get-NetTCPConnection -LocalPort $port -State Listen).OwningProcess
$ide = Split-Path (Get-Process -Id @($processIds)[0]).Path
$compiler = Join-Path $ide 'resources/app.asar.unpacked/js/common/tutorial-framework/tutorial-manager/compiler/esbuild/esbuild.exe'
if (!(Test-Path $compiler)) { throw "esbuild not found: $compiler" }

$shopSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/services/shop.js')
$pageSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/shop/shop-edit/index.js')
$factories = "shop:function(Page,Component,require,wx,setTimeout,module){`n$shopSrc`n},page:function(Page,Component,require,wx,setTimeout,module){`n$pageSrc`n}"
$testSrc = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'wechat-shop-123.js')
$combined = "const sources={ $factories };`n$testSrc"
$compiled = $combined | & $compiler --target=es2016 --minify-whitespace | Out-String
if ($LASTEXITCODE -ne 0 -or !$compiled) { throw 'Unable to build verification script.' }

$fnSource = "function(){${compiled};return verify123()}"
& (Join-Path $PSScriptRoot 'wechat-mcp.ps1') -Tool automation_evaluate -Arguments @{
  project = $root
  action = 'evaluate'
  fnSource = $fnSource
}
