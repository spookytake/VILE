param([string[]]$Names=@('release','assets','hub','test','inspector','tracker','vault','ai','audit','lab','format'))
$exe=(Resolve-Path dist/win-unpacked/VILE.exe).Path
$failed=@()
foreach($name in $Names){
 node "$name.cjs" $exe *> "../verify-$name.log"
 if($LASTEXITCODE -ne 0){$failed+=$name; Write-Warning "$name failed"}else{Write-Host "$name passed"}
}
if($failed.Count){throw ($failed -join ', ')}
