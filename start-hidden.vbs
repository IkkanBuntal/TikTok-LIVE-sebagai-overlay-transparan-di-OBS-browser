Option Explicit

Dim shell, fileSystem, folder, batchPath, command
Set shell = CreateObject("WScript.Shell")
Set fileSystem = CreateObject("Scripting.FileSystemObject")

folder = fileSystem.GetParentFolderName(WScript.ScriptFullName)
batchPath = fileSystem.BuildPath(folder, "start.bat")
shell.CurrentDirectory = folder
command = "cmd.exe /c " & Chr(34) & Chr(34) & batchPath & Chr(34) & " --hidden" & Chr(34)
shell.Run command, 0, False
