#requires -Version 7.0
# 门店/激活码 5 个新问题源码级验证
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path

$port = 43239
$processIds = (Get-NetTCPConnection -LocalPort $port -State Listen).OwningProcess
$ide = Split-Path (Get-Process -Id @($processIds)[0]).Path
$compiler = Join-Path $ide 'resources/app.asar.unpacked/js/common/tutorial-framework/tutorial-manager/compiler/esbuild/esbuild.exe'
if (!(Test-Path $compiler)) { throw "esbuild not found: $compiler" }

$shopSvcSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/services/shop.js')
$requestSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/utils/request.js')
$shopDetailSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/shop/shop-detail/index.js')
$shopListSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/shop/components/shop-list/index.js')
$staffListSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/shop/shop-staff-list/index.js')
$shopEditSrc = Get-Content -Raw -LiteralPath (Join-Path $root 'miniprogram/subpages/shop/shop-edit/index.js')

$factories = @"
shopSvc:function(Page,Component,require,wx,setTimeout,module){`n$shopSvcSrc`n},
request:function(Page,Component,require,wx,setTimeout,module){`n$requestSrc`n},
shopDetail:function(Page,Component,require,wx,setTimeout,module){`n$shopDetailSrc`n},
shopList:function(Page,Component,require,wx,setTimeout,module){`n$shopListSrc`n},
staffList:function(Page,Component,require,wx,setTimeout,module){`n$staffListSrc`n},
shopEdit:function(Page,Component,require,wx,setTimeout,module){`n$shopEditSrc`n}
"@
$testSrc = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'wechat-shop-five.js')
$snip = @{ a1 = [regex]::Match($shopSvcSrc, 'async activateCode[\s\S]{0,600}').Value; a2 = [regex]::Match($shopSvcSrc, 'create: \(data\) => shops\.post\(data\),').Value; r = [regex]::Match($requestSrc, "e\.message === 'timeout'[\s\S]{0,120}").Value; d = [regex]::Match($shopDetailSrc, '  onRemove\(\) \{[\s\S]{0,900}').Value; l = [regex]::Match($shopListSrc, 'onBatchRemove[\s\S]{0,400}').Value; s = [regex]::Match($staffListSrc, 'onSwitch\(e\)[\s\S]{0,400}').Value; e = [regex]::Match($shopEditSrc, 'async loadCodes[\s\S]{0,900}').Value } | ConvertTo-Json -Depth 5
$combined = "const sources={ $factories };`nvar SRC=$snip;`n$testSrc"
$compiled = $combined | & $compiler --target=es2016 --minify-whitespace | Out-String
if ($LASTEXITCODE -ne 0 -or !$compiled) { throw 'Unable to build verification script.' }

$fnSource = "function(){${compiled};return verifyShopFive()}"
& (Join-Path $PSScriptRoot 'wechat-mcp.ps1') -Tool automation_evaluate -Arguments @{
  project = $root
  action = 'evaluate'
  fnSource = $fnSource
}



