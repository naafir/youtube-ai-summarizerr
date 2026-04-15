Set-Location -Path 'C:\Users\HP\Desktop\yt-summarizer\StudyTube-AI\backend'
Write-Output 'ENV FILE:'
Get-Content .env
Write-Output 'TESTING BACKEND RESPONSE:'
$body = @{ url = 'https://youtu.be/dQw4w9WgXcQ'; format = '5'; language = 'English' } | ConvertTo-Json
try {
  Invoke-RestMethod -Uri 'http://localhost:5000/summarize' -Method Post -ContentType 'application/json' -Body $body
} catch {
  $_.Exception.Response.Content | Out-String
}
