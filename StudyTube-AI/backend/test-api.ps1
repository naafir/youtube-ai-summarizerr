$body = @{url='https://www.youtube.com/watch?v=dQw4w9WgXcQ'; format='2'; language='English'} | ConvertTo-Json
$result = Invoke-RestMethod -Uri 'http://localhost:5000/summarize' -Method Post -Body $body -ContentType 'application/json'
$result | ConvertTo-Json