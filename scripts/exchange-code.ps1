$ErrorActionPreference = 'Stop'
$code = if ($args.Count -ge 1) { [string]$args[0] } else { '3922' }
$tokenPath = Join-Path $PSScriptRoot '..\.tmp-app-token.txt'
$envLocal = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path + '\.env.local'

$basic = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes('dealor_app:J2AQHSrNXMkuv70UDh2F'))
$tokenResp = Invoke-RestMethod -Uri 'https://api.iotechv.com/api/v1/apps/token' -Headers @{
  Authorization = "Basic $basic"
  Accept = 'application/json'
}
$appToken = $tokenResp.token

$body = (@{ user = @{ code = $code } } | ConvertTo-Json -Compress)
Write-Host "EXCHANGING_CODE=$code"
try {
  $resp = Invoke-WebRequest -Uri 'https://api.iotechv.com/api/v1/users/login/code' -Method POST -Headers @{
    'X-APP-TOKEN' = "Bearer $appToken"
    Accept = 'application/json'
  } -ContentType 'application/json; charset=utf-8' -Body $body
} catch {
  Write-Host "FAIL: $($_.Exception.Message)"
  if ($_.ErrorDetails.Message) { Write-Host $_.ErrorDetails.Message }
  elseif ($_.Exception.Response) {
    $sr = [IO.StreamReader]::new($_.Exception.Response.GetResponseStream())
    Write-Host $sr.ReadToEnd()
  }
  exit 1
}

$login = $resp.Content | ConvertFrom-Json
$jwt = $login.jwt
if (-not $jwt) { $jwt = $login.jwtToken }

Write-Host 'LOGIN_OK'
Write-Host ("USER_ID={0}" -f $login.user.id)
Write-Host ("USER_NAME={0}" -f $login.user.name)
Write-Host ("USER_MOBILE={0}" -f $login.user.mobile)

$parts = $jwt.Split('.')
$payload = $parts[1]
$pad = (4 - ($payload.Length % 4)) % 4
if ($pad -ne 0) { $payload += ('=' * $pad) }
$payload = $payload.Replace('-', '+').Replace('_', '/')
$json = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($payload))
Write-Host "CLAIMS=$json"
$claims = $json | ConvertFrom-Json
$exp = [DateTimeOffset]::FromUnixTimeSeconds([int64]$claims.exp)
$now = [DateTimeOffset]::UtcNow
$days = ($exp - $now).TotalDays
Write-Host ("EXPIRES_UTC={0:u}" -f $exp.UtcDateTime)
Write-Host ("EXPIRES_LOCAL={0}" -f $exp.ToLocalTime().ToString('yyyy-MM-dd HH:mm:ss zzz'))
Write-Host ("VALID_FOR_DAYS={0:N1}" -f $days)
if ($claims.iat) {
  $iat = [DateTimeOffset]::FromUnixTimeSeconds([int64]$claims.iat)
  Write-Host ("ISSUED_LOCAL={0}" -f $iat.ToLocalTime().ToString('yyyy-MM-dd HH:mm:ss zzz'))
  Write-Host ("TOTAL_LIFETIME_DAYS={0:N1}" -f (($exp - $iat).TotalDays))
}

$userId = $login.user.id
$name = $login.user.name
$lines = @(
  'VITE_API_BASE_URL=https://api.iotechv.com/'
  'VITE_MQTT_URL=ws://vernemq.iotechv.com:9001'
  'VITE_APP_BASIC_USER=dealor_app'
  'VITE_APP_BASIC_PASS=J2AQHSrNXMkuv70UDh2F'
  'VITE_SKIP_SMS_AUTH=true'
  "VITE_USER_JWT=$jwt"
  "VITE_USER_ID=$userId"
  "VITE_USER_UUID=$userId"
  "VITE_USER_NAME=$name"
)
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllLines($envLocal, $lines, $utf8NoBom)
Write-Host "WROTE $envLocal"

if (Test-Path $tokenPath) { Remove-Item $tokenPath -Force }