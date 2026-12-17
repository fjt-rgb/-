#requires -Version 7.0
param(
    [switch]$Setup,
    [switch]$Smoke,
    [switch]$Isolated,
    [int[]]$Issues = @(41,42,43,44,45,49,52),
    [ValidateRange(1,65535)][int]$Port = 43239,
    [string]$Tool,
    [hashtable]$Arguments = @{},
    [switch]$Schema
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$credentialPath = Join-Path $env:LOCALAPPDATA 'feibing-neo-miniapp-connect.wechat-mcp.dpapi'
$processIds = (Get-NetTCPConnection -LocalPort $Port -State Listen).OwningProcess
foreach ($processId in $processIds) {
    if ((Get-Process -Id $processId).ProcessName -ne '微信开发者工具') {
        throw 'Unexpected listener. Check the WeChat DevTools service port.'
    }
}
if ($Smoke -or $Isolated) {
    $ide = Split-Path (Get-Process -Id @($processIds)[0]).Path
    $compiler = Join-Path $ide 'resources/app.asar.unpacked/js/common/tutorial-framework/tutorial-manager/compiler/esbuild/esbuild.exe'
    $source = & $compiler (Join-Path $PSScriptRoot 'wechat-smoke.js') --target=es2016 --minify-whitespace | Out-String
    if ($LASTEXITCODE -ne 0 -or !$source) { throw 'Unable to build smoke script.' }
    $Tool = 'automation_evaluate'
    $Arguments = @{project=(Resolve-Path "$PSScriptRoot/../..").Path; action='evaluate'}
    $runSource = "function(issue,key){${source};const app=getApp();app[key]={pending:true};smoke(issue).then(value=>{app[key]=value},()=>{app[key]={failed:true}});return true}"
    if ($Isolated) {
        if ($Smoke) { throw 'Use one test mode at a time.' }
        $modules = @{
            template='subpages/ip/ip-template-edit/index'; department='subpages/management/manage-rule/index'
            image='components/image-upload/index'; picker='components/offline-member-picker/index'
            util='utils/util'; feed='components/trends-feed/index'
        }
        $factories = foreach ($entry in $modules.GetEnumerator()) {
            $code = Get-Content -Raw -LiteralPath "$PSScriptRoot/../../miniprogram/$($entry.Value).js"
            "$($entry.Key):function(Page,Component,require,wx,setTimeout,module){`n$code`n}"
        }
        $tests = Get-Content -Raw -LiteralPath "$PSScriptRoot/wechat-isolated.js"
        $source = "const sources={ $($factories -join ',') };`n$tests" | & $compiler --target=es2016 --minify-whitespace | Out-String
        if ($LASTEXITCODE -ne 0 -or !$source) { throw 'Unable to build isolated tests.' }
        $Arguments.fnSource = "function(){${source};return isolated()}"
    }
}
if ($Setup) {
    $secret = Read-Host 'WeChat DevTools MCP Token' -AsSecureString
} elseif (Test-Path -LiteralPath $credentialPath) {
    $secret = Get-Content -LiteralPath $credentialPath | ConvertTo-SecureString
} else {
    throw 'Run with -Setup in an interactive PowerShell first.'
}
$headers = @{
    Accept = 'application/json, text/event-stream'
    Authorization = 'Bearer ' + [System.Net.NetworkCredential]::new('', $secret).Password
}

function Invoke-LocalMcp([string]$Method, [hashtable]$Params, [int]$RequestId) {
    $request = @{jsonrpc='2.0'; method=$Method; params=$Params}
    if ($RequestId) { $request.id = $RequestId }
    $response = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/mcp" -Method Post -Headers $headers `
        -Body ($request | ConvertTo-Json -Depth 60 -Compress) -ContentType 'application/json; charset=utf-8' `
        -TimeoutSec 90 -NoProxy -MaximumRedirection 0 -SkipHttpErrorCheck
    if ($response.Headers['Mcp-Session-Id']) { $headers['Mcp-Session-Id'] = $response.Headers['Mcp-Session-Id'][0] }
    $text = [string]$response.Content
    if ($text -match '(?m)^data:') {
        $text = ($text -split '\r?\n' | Where-Object { $_ -match '^data:' } | Select-Object -Last 1) -replace '^data:\s*',''
    }
    $message = $text | ConvertFrom-Json -Depth 80
    if ($message.error.data.status -eq 'pending') {
        throw 'Approve local-check in WeChat DevTools, then retry.'
    }
    if ($response.StatusCode -ge 400 -or $message.error) { throw "MCP $Method HTTP $($response.StatusCode): $($message.error.message)" }
    if ($RequestId -and $message.id -ne $RequestId) { throw 'Invalid MCP response.' }
    $message.result
}

$server = Invoke-LocalMcp 'initialize' @{protocolVersion='2025-03-26'; capabilities=@{}; clientInfo=@{name='local-check';version='1.0'}} 1
if (!$server.serverInfo) { throw 'MCP initialization failed.' }
if ($Setup) { $secret | ConvertFrom-SecureString | Set-Content -LiteralPath $credentialPath -Encoding ascii }
$headers['MCP-Protocol-Version'] = $server.protocolVersion
$null = Invoke-LocalMcp 'notifications/initialized' @{} 0
if ($Smoke) {
    $requestId = 1
    foreach ($issue in $Issues) {
        $Arguments.args = @($issue, ('wechatSmoke' + [guid]::NewGuid().ToString('N')))
        $Arguments.fnSource = $runSource
        $requestId++
        $reply = Invoke-LocalMcp 'tools/call' @{name=$Tool; arguments=$Arguments} $requestId
        if ($reply.isError -or !(($reply.content.text | ConvertFrom-Json).success)) { throw $reply.content.text }
        $Arguments.fnSource = 'function(issue,key){const app=getApp();const result=app[key];if(!result||!result.pending)delete app[key];return result||{interrupted:true}}'
        for ($attempt = 0; $attempt -lt 20; $attempt++) {
            Start-Sleep -Milliseconds 900
            $requestId++
            $reply = Invoke-LocalMcp 'tools/call' @{name=$Tool; arguments=$Arguments} $requestId
            $outcome = ($reply.content.text | ConvertFrom-Json).result.result
            if (!$outcome.pending) { break }
        }
        $reply.content.text
        if (!$outcome.returned) { break }
    }
} elseif (!$Tool -or $Schema) {
    $tools = (Invoke-LocalMcp 'tools/list' @{} 2).tools
    if (!$Tool) { $tools.name } else { $tools | Where-Object name -eq $Tool }
} else {
    $result = Invoke-LocalMcp 'tools/call' @{name=$Tool; arguments=$Arguments} 2
    if ($result.isError) { throw ($result.content.text -join "`n") }
    $result.content.text
}
