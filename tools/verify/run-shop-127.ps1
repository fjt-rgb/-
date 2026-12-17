#requires -Version 7.0
# 门店创建提交一致性验证（issues 127-129）：源码级隔离测试，经 MCP 在微信开发者工具模拟器执行
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path

# 复用官方脚本里的 esbuild 定位方式
$port = 43239
$processIds = (Get-NetTCPConnection -LocalPort $port -State Listen).OwningProcess
$ide = Split-Path (Get-Process -Id @($processIds)[0]).Path
$compiler = Join-Path $ide 'resources/app.asar.unpacked/js/common/tutorial-framework/tutorial-manager/compiler/esbuild/esbuild.exe'
if (!(Test-Path $compiler)) { throw "esbuild not found: $compiler" }

$shopSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/shop/shop-edit/index.js')
$factory = "shopEdit:function(Page,Component,require,wx,setTimeout,module){`n$shopSrc`n}"
$testSrc = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'wechat-shop-127.js')
$combined = "const sources={ $factory };`n$testSrc"
$compiled = $combined | & $compiler --target=es2016 --minify-whitespace | Out-String
if ($LASTEXITCODE -ne 0 -or !$compiled) { throw 'Unable to build verification script.' }

$fnSource = "function(){${compiled};return verify127()}"
& (Join-Path $PSScriptRoot 'wechat-mcp.ps1') -Tool automation_evaluate -Arguments @{
  project = $root
  action = 'evaluate'
  fnSource = $fnSource
}
