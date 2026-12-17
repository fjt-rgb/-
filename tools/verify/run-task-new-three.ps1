#requires -Version 7.0
# 任务模块 3 项新问题（删除分组部分移出 / 添加任务静默改分组 / 无 ID 重复提示）：源码级验证
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path

$port = 43239
$processIds = (Get-NetTCPConnection -LocalPort $port -State Listen).OwningProcess
$ide = Split-Path (Get-Process -Id @($processIds)[0]).Path
$compiler = Join-Path $ide 'resources/app.asar.unpacked/js/common/tutorial-framework/tutorial-manager/compiler/esbuild/esbuild.exe'
if (!(Test-Path $compiler)) { throw "esbuild not found: $compiler" }

$behaviorSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/behaviors/paged-list.js')
$planGroupSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/task/plan-group/index.js')
$inspectionSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/task/inspection/index.js')
$openCreatedSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/task/utils/open-created.js')

$factories = "behavior:function(Page,Component,require,wx,setTimeout,module){`n$behaviorSrc`n},planGroup:function(Page,Component,require,wx,setTimeout,module){`n$planGroupSrc`n},inspection:function(Page,Component,require,wx,setTimeout,module){`n$inspectionSrc`n},'open-created':function(Page,Component,require,wx,setTimeout,module){`n$openCreatedSrc`n}"
$testSrc = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'wechat-task-new-three.js')
$combined = "var Behavior=function(d){return d;};`nconst sources={ $factories };`n$testSrc"
$compiled = $combined | & $compiler --target=es2016 --minify-whitespace | Out-String
if ($LASTEXITCODE -ne 0 -or !$compiled) { throw 'Unable to build verification script.' }

$fnSource = "function(){${compiled};return verifyTaskNewThree()}"
& (Join-Path $PSScriptRoot 'wechat-mcp.ps1') -Tool automation_evaluate -Arguments @{
  project = $root
  action = 'evaluate'
  fnSource = $fnSource
}