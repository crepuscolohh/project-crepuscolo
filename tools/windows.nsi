; The Windows installer (tools/pack.js runs this). For the current user only: no administrator needed.
Unicode true
!include "MUI2.nsh"

!define NAME "Crepuscolo Desktop"
!define EXE "Crepuscolo Desktop.exe"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\CrepuscoloDesktop"

Name "${NAME}"
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Crepuscolo Desktop"
SetCompressor /SOLID lzma
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${NAME}"
VIAddVersionKey "FileDescription" "${NAME} Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" ""

!define MUI_ICON "..\assets\icon.ico"
!define MUI_UNICON "..\assets\icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Italian"
LangString RUNNING ${LANG_ENGLISH} "Crepuscolo Desktop is open. Close it from its icon near the clock, then try again."
LangString RUNNING ${LANG_ITALIAN} "Crepuscolo Desktop è aperto. Chiudilo dalla sua icona vicino all'orologio e riprova."

; Windows doesn't let a running program's file be written.
!macro CLOSED
  IfFileExists "$INSTDIR\${EXE}" 0 closed
  again:
    ClearErrors
    FileOpen $0 "$INSTDIR\${EXE}" a
    IfErrors 0 free
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(RUNNING)" /SD IDCANCEL IDRETRY again
    SetErrorLevel 2
    Quit
  free:
    FileClose $0
  closed:
!macroend

Section
  !insertmacro CLOSED
  SetOutPath "$INSTDIR"
  File /r "${FROM}\*"
  WriteUninstaller "$INSTDIR\uninstall.exe"
  CreateShortcut "$SMPROGRAMS\${NAME}.lnk" "$INSTDIR\${EXE}"
  CreateShortcut "$DESKTOP\${NAME}.lnk" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${KEY}" "DisplayName" "${NAME}"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${KEY}" "Publisher" "crepuscolohh"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\uninstall.exe"'
  WriteRegStr HKCU "${KEY}" "QuietUninstallString" '"$INSTDIR\uninstall.exe" /S'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd

; The settings and the login stay in %APPDATA%\crepuscolo-desktop.
Section "Uninstall"
  !insertmacro CLOSED
  ; Only a folder that is ours goes away with all that's in it.
  IfFileExists "$INSTDIR\resources\app.asar" 0 +2
  RMDir /r "$INSTDIR"
  Delete "$SMPROGRAMS\${NAME}.lnk"
  Delete "$DESKTOP\${NAME}.lnk"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "io.github.crepuscolohh.crepuscolo-desktop"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
