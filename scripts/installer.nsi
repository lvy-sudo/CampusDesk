Unicode true
!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"

!ifndef APP_VERSION
  !define APP_VERSION "0.1.0"
!endif
!ifndef SOURCE_DIR
  !define SOURCE_DIR "release\win-unpacked"
!endif
!ifndef OUTPUT_FILE
  !define OUTPUT_FILE "release\CampusDesk-Setup-${APP_VERSION}.exe"
!endif
!ifndef ICON_FILE
  !define ICON_FILE "assets\icons\campusdesk.ico"
!endif

!define APP_NAME "CampusDesk"
!define APP_DISPLAY_NAME "CampusDesk 校园工作台"
!define APP_PUBLISHER "CampusDesk"
!define APP_EXE "CampusDesk.exe"
!define APP_REG_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\CampusDesk"

Name "${APP_DISPLAY_NAME}"
OutFile "${OUTPUT_FILE}"
InstallDir "$LOCALAPPDATA\Programs\CampusDesk"
InstallDirRegKey HKCU "Software\CampusDesk" "InstallLocation"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 32
VIProductVersion "${APP_VERSION}.0"
VIAddVersionKey /LANG=2052 "ProductName" "CampusDesk"
VIAddVersionKey /LANG=2052 "FileDescription" "CampusDesk 校园工作台安装程序"
VIAddVersionKey /LANG=2052 "FileVersion" "${APP_VERSION}.0"
VIAddVersionKey /LANG=2052 "ProductVersion" "${APP_VERSION}"
VIAddVersionKey /LANG=2052 "CompanyName" "${APP_PUBLISHER}"
VIAddVersionKey /LANG=2052 "LegalCopyright" "Copyright © 2026 CampusDesk"

Icon "${ICON_FILE}"
UninstallIcon "${ICON_FILE}"

!define MUI_ABORTWARNING
!define MUI_ICON "${ICON_FILE}"
!define MUI_UNICON "${ICON_FILE}"
!define MUI_WELCOMEPAGE_TITLE "安装 ${APP_DISPLAY_NAME}"
!define MUI_WELCOMEPAGE_TEXT "CampusDesk 是一款本地优先的校园桌面工作台。安装程序会在桌面和开始菜单创建快捷方式，所有学习数据保存在本机。"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${APP_EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "启动 CampusDesk"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"

Section "CampusDesk 主程序" SecMain
  SectionIn RO
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r "${SOURCE_DIR}\*.*"

  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\CampusDesk" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${APP_REG_KEY}" "DisplayName" "${APP_DISPLAY_NAME}"
  WriteRegStr HKCU "${APP_REG_KEY}" "DisplayVersion" "${APP_VERSION}"
  WriteRegStr HKCU "${APP_REG_KEY}" "Publisher" "${APP_PUBLISHER}"
  WriteRegStr HKCU "${APP_REG_KEY}" "DisplayIcon" "$INSTDIR\campusdesk.ico"
  WriteRegStr HKCU "${APP_REG_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${APP_REG_KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${APP_REG_KEY}" "QuietUninstallString" '"$INSTDIR\Uninstall.exe" /S'
  WriteRegDWORD HKCU "${APP_REG_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${APP_REG_KEY}" "NoRepair" 1

  CreateShortcut "$DESKTOP\CampusDesk.lnk" "$INSTDIR\${APP_EXE}" "" "$INSTDIR\campusdesk.ico" 0
  CreateDirectory "$SMPROGRAMS\CampusDesk"
  CreateShortcut "$SMPROGRAMS\CampusDesk\CampusDesk.lnk" "$INSTDIR\${APP_EXE}" "" "$INSTDIR\campusdesk.ico" 0
  CreateShortcut "$SMPROGRAMS\CampusDesk\卸载 CampusDesk.lnk" "$INSTDIR\Uninstall.exe" "" "$INSTDIR\campusdesk.ico" 0
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  Delete "$DESKTOP\CampusDesk.lnk"
  Delete "$SMPROGRAMS\CampusDesk\CampusDesk.lnk"
  Delete "$SMPROGRAMS\CampusDesk\卸载 CampusDesk.lnk"
  RMDir "$SMPROGRAMS\CampusDesk"

  DeleteRegKey HKCU "${APP_REG_KEY}"
  DeleteRegKey HKCU "Software\CampusDesk"

  RMDir /r "$INSTDIR"
SectionEnd
