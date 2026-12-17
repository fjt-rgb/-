# 微信开发者工具：本项目所有对话共用

需要在此小程序上测试时，优先使用本机微信开发者工具 MCP。已有的对话若没自动加载本文件，可先读取根目录 `AGENTS.md`。不要并行控制同一模拟器；确认没有其他对话在操作，保留用户未保存的表单。

1. 使用 Windows PowerShell 7，在仓库根目录运行 `& ./tools/verify/wechat-mcp.ps1`。它会在 `127.0.0.1:43239/mcp` 建立新会话并列出工具。微信开发者工具需已启动、已打开当前项目、设置 → 安全 → 服务端口已开启。端口改变时加 `-Port 新端口`。
2. `& ./tools/verify/wechat-mcp.ps1 -Tool automation_runtime_info -Arguments @{project=$PWD.Path; action='pageStack'}` 检查页面。用 `-Tool 工具名 -Schema` 看参数。只操作本项目，避免打印账号、请求头、登录信息或业务数据。
3. 底栏页面加载完成后，`& ./tools/verify/wechat-mcp.ps1 -Smoke` 逐项执行 41、42、43、44、45、49、52，也可加 `-Issues 41,52`。执行期间不要切页面；看每项 `results` 为 `true` 及 `returned` 为 `true`，不能仅凭 `success` 判断通过。脚本通过开发者工具自带的 esbuild 转换 JS。真实发布、上传、修改标签、分组等写操作不属于默认回归范围。
4. `& ./tools/verify/wechat-mcp.ps1 -Isolated` 在模拟器运行第 46、47、48、50、51 项的源码级测试，使用模拟接口，不等同于页面或真实后端验收。
5. 已使用当前 Windows 用户的 DPAPI 保存加密凭据，仓库无令牌。若凭据失效、换用户或刷新令牌，请用户在本机交互式 PowerShell 运行 `& ./tools/verify/wechat-mcp.ps1 -Setup`，按提示粘贴 MCP Token，若有授权提示确认客户端 `local-check` 后重试。不要将令牌写在命令、源码、仓库配置或对话中。不要关闭开发者工具的鉴权。
