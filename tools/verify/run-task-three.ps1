#requires -Version 7.0
# 任务模块 3 个问题（修改误走新增 / 分组带回旧数据 / 子任务失败显示为空）：源码级验证，经 MCP 在微信开发者工具模拟器执行
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path

$port = 43239
$processIds = (Get-NetTCPConnection -LocalPort $port -State Listen).OwningProcess
$ide = Split-Path (Get-Process -Id @($processIds)[0]).Path
$compiler = Join-Path $ide 'resources/app.asar.unpacked/js/common/tutorial-framework/tutorial-manager/compiler/esbuild/esbuild.exe'
if (!(Test-Path $compiler)) { throw "esbuild not found: $compiler" }

$inspectionSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/task/inspection/index.js')
$detailSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/task/task-detail/index.js')
$openCreatedSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/task/utils/open-created.js')
$factories = "inspection:function(Page,Component,require,wx,setTimeout,module){`n$inspectionSrc`n},detail:function(Page,Component,require,wx,setTimeout,module){`n$detailSrc`n},'open-created':function(Page,Component,require,wx,setTimeout,module){`n$openCreatedSrc`n}"
$testSrc = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'wechat-task-three.js')
$combined = "const sources={ $factories };`n$testSrc"
$compiled = $combined | & $compiler --target=es2016 --minify-whitespace | Out-String
if ($LASTEXITCODE -ne 0 -or !$compiled) { throw 'Unable to build verification script.' }

$fnSource = "function(){${compiled};return verifyTaskThree()}"
& (Join-Path $PSScriptRoot 'wechat-mcp.ps1') -Tool automation_evaluate -Arguments @{
  project = $root
  action = 'evaluate'
  fnSource = $fnSource
}