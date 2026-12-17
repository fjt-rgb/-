#requires -Version 7.0
# 查询失败后旧任务仍显示且可操作（截图 issue 1）：源码级验证，经 MCP 在微信开发者工具模拟器执行
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path

$port = 43239
$processIds = (Get-NetTCPConnection -LocalPort $port -State Listen).OwningProcess
$ide = Split-Path (Get-Process -Id @($processIds)[0]).Path
$compiler = Join-Path $ide 'resources/app.asar.unpacked/js/common/tutorial-framework/tutorial-manager/compiler/esbuild/esbuild.exe'
if (!(Test-Path $compiler)) { throw "esbuild not found: $compiler" }

$behaviorSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/behaviors/paged-list.js')
$pageSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/task/task-list/index.js')
$factories = "behavior:function(Page,Component,require,wx,setTimeout,module){`n$behaviorSrc`n},page:function(Page,Component,require,wx,setTimeout,module){`n$pageSrc`n}"
$testSrc = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'wechat-task-list.js')
$combined = "var Behavior=function(d){return d;};`nconst sources={ $factories };`n$testSrc"
$compiled = $combined | & $compiler --target=es2016 --minify-whitespace | Out-String
if ($LASTEXITCODE -ne 0 -or !$compiled) { throw 'Unable to build verification script.' }

$fnSource = "function(){${compiled};return verifyTaskList()}"
& (Join-Path $PSScriptRoot 'wechat-mcp.ps1') -Tool automation_evaluate -Arguments @{
  project = $root
  action = 'evaluate'
  fnSource = $fnSource
}
