Set-Location c:\Users\faiza\madrasa-frontend
$output = node node_modules/typescript/bin/tsc --noEmit 2>&1
$exitCode = $LASTEXITCODE
if ($output) {
    $output | Out-File -FilePath tsc_result.txt -Encoding utf8
} else {
    "NO_ERRORS" | Out-File -FilePath tsc_result.txt -Encoding utf8
}
"EXIT:$exitCode" | Out-File -FilePath tsc_exit.txt -Encoding utf8
