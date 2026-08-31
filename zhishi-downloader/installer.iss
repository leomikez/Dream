#define MyAppName "之视下载"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "yong"
#define MyProject "C:\Users\COLORFUL\Documents\Codex\2026-08-28\yong\outputs\zhishi-downloader"
#define MyVenv "C:\Users\COLORFUL\Documents\Codex\2026-08-28\yong\work\zhiyin-venv"
#define MyOutDir "C:\Users\COLORFUL\Documents\Codex\2026-08-28\yong\outputs"

[Setup]
AppId={{2C6A9F1E-5D4B-4B8A-9E3D-7F0C1B2A4D6E}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\{#MyAppName}
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
OutputDir={#MyOutDir}
OutputBaseFilename=zhishi-downloader-setup
SetupIconFile={#MyProject}\app.ico
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
UninstallDisplayIcon={app}\app.ico

[Languages]
Name: "chinesesimplified"; MessagesFile: "compiler:Languages\ChineseSimplified.isl"

[Tasks]
Name: "desktopicon"; Description: "创建桌面快捷方式"; GroupDescription: "附加快捷方式:"; Flags: checkedonce
Name: "startmenu"; Description: "创建开始菜单快捷方式"; GroupDescription: "附加快捷方式:"; Flags: checkedonce

[Files]
Source: "{#MyVenv}\*"; DestDir: "{app}\.venv"; Flags: recursesubdirs createallsubdirs ignoreversion
Source: "{#MyProject}\vendor\*"; DestDir: "{app}\vendor"; Flags: recursesubdirs createallsubdirs ignoreversion
Source: "{#MyProject}\tools\*"; DestDir: "{app}\tools"; Flags: recursesubdirs createallsubdirs ignoreversion
Source: "{#MyProject}\browser-extension\*"; DestDir: "{app}\browser-extension"; Flags: recursesubdirs createallsubdirs ignoreversion
Source: "{#MyProject}\zhishi_download.pyw"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#MyProject}\app.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#MyProject}\使用说明.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#MyProject}\启动之视下载.cmd"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#MyProject}\安装浏览器插件.cmd"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\{#MyAppName}"; Filename: "{app}\.venv\Scripts\pythonw.exe"; Parameters: """{app}\zhishi_download.pyw"""; WorkingDir: "{app}"; IconFilename: "{app}\app.ico"; Tasks: startmenu
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\.venv\Scripts\pythonw.exe"; Parameters: """{app}\zhishi_download.pyw"""; WorkingDir: "{app}"; IconFilename: "{app}\app.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\.venv\Scripts\pythonw.exe"; Parameters: """{app}\zhishi_download.pyw"""; Description: "运行 {#MyAppName}"; Flags: nowait postinstall skipifsilent
