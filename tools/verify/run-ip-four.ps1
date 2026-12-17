#requires -Version 7.0
# 门店号四项（标签 / 备用员工 / 模板竞态 / 批量全选）源码级验证
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path

$port = 43239
$processIds = (Get-NetTCPConnection -LocalPort $port -State Listen).OwningProcess
$ide = Split-Path (Get-Process -Id @($processIds)[0]).Path
$compiler = Join-Path $ide 'resources/app.asar.unpacked/js/common/tutorial-framework/tutorial-manager/compiler/esbuild/esbuild.exe'
if (!(Test-Path $compiler)) { throw "esbuild not found: $compiler" }

$behaviorSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/behaviors/paged-list.js')
$detailSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/ip/ip-detail/index.js')
$listSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/ip/ip-all-list/index.js')

$factories = "behavior:function(Page,Component,require,wx,setTimeout,module){`n$behaviorSrc`n},detail:function(Page,Component,require,wx,setTimeout,module){`n$detailSrc`n},allList:function(Page,Component,require,wx,setTimeout,module){`n$listSrc`n}"
$testSrc = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'wechat-ip-four.js')
$combined = "var Behavior=function(d){return d;};`nconst sources={ $factories };`n$testSrc"
$compiled = $combined | & $compiler --target=es2016 --minify-whitespace | Out-String
if ($LASTEXITCODE -ne 0 -or !$compiled) { throw 'Unable to build verification script.' }

$fnSource = "function(){${compiled};return verifyIpFour()}"
& (Join-Path $PSScriptRoot 'wechat-mcp.ps1') -Tool automation_evaluate -Arguments @{
  project = $root
  action = 'evaluate'
  fnSource = $fnSource
}