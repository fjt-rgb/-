#requires -Version 7.0
# 关联计划写分组失败（截图 issue 2）：源码级验证，经 MCP 在微信开发者工具模拟器执行
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path

$port = 43239
$processIds = (Get-NetTCPConnection -LocalPort $port -State Listen).OwningProcess
$ide = Split-Path (Get-Process -Id @($processIds)[0]).Path
$compiler = Join-Path $ide 'resources/app.asar.unpacked/js/common/tutorial-framework/tutorial-manager/compiler/esbuild/esbuild.exe'
if (!(Test-Path $compiler)) { throw "esbuild not found: $compiler" }

$detailSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/task/task-detail/index.js')
$selectorSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/task/task-select-list/index.js')
$configSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/config/index.js')
$factories = "detail:function(Page,Component,require,wx,setTimeout,module){`n$detailSrc`n},selector:function(Page,Component,require,wx,setTimeout,module){`n$selectorSrc`n},config:function(Page,Component,require,wx,setTimeout,module){`n$configSrc`n}"
$testSrc = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'wechat-plan-group.js')
$combined = "const sources={ $factories };`n$testSrc"
$compiled = $combined | & $compiler --target=es2016 --minify-whitespace | Out-String
if ($LASTEXITCODE -ne 0 -or !$compiled) { throw 'Unable to build verification script.' }

$fnSource = "function(){${compiled};return verifyPlanGroup()}"
& (Join-Path $PSScriptRoot 'wechat-mcp.ps1') -Tool automation_evaluate -Arguments @{
  project = $root
  action = 'evaluate'
  fnSource = $fnSource
}
