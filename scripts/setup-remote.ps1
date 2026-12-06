$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
  Write-Host "Install the GitHub CLI first: winget install --id GitHub.cli" -ForegroundColor Yellow
  exit 1
}
gh auth status 2>$null
if ($LASTEXITCODE -ne 0) { gh auth login --web --git-protocol https }

$envValues = @{}
Get-Content .env.local | Where-Object { $_ -match '^\s*([A-Z0-9_]+)\s*=\s*(.*)$' } | ForEach-Object {
  $envValues[$Matches[1]] = $Matches[2].Trim().Trim('"')
}

Write-Host "1/4 Creating Vercel project and syncing environment variables" -ForegroundColor Cyan
node scripts/sync-vercel-env.mjs
Get-Content .env.local | Where-Object { $_ -match '^VERCEL_PROJECT_ID=(.+)$' } | ForEach-Object { $envValues["VERCEL_PROJECT_ID"] = $Matches[1].Trim() }

Write-Host "2/4 Creating GitHub repo hadiarts-gallery and pushing main" -ForegroundColor Cyan
$owner = gh api user --jq .login
gh repo view "$owner/hadiarts-gallery" 2>$null
if ($LASTEXITCODE -ne 0) {
  gh repo create hadiarts-gallery --private --source . --remote origin --push
} else {
  if (-not (git remote | Select-String -Quiet origin)) { git remote add origin "https://github.com/$owner/hadiarts-gallery.git" }
  git push -u origin main
}

Write-Host "3/4 Setting GitHub Actions secrets" -ForegroundColor Cyan
foreach ($name in "VERCEL_TOKEN", "VERCEL_ORG_ID", "VERCEL_PROJECT_ID") {
  if ($envValues[$name]) { $envValues[$name] | gh secret set $name --repo "$owner/hadiarts-gallery" }
  else { Write-Host "  $name is empty in .env.local, skipped" -ForegroundColor Yellow }
}

Write-Host "4/4 Protecting main (pull requests + green CI)" -ForegroundColor Cyan
$protection = @'
{"required_status_checks":{"strict":true,"contexts":["build"]},"enforce_admins":false,"required_pull_request_reviews":{"required_approving_review_count":0},"restrictions":null}
'@
$protection | gh api -X PUT "repos/$owner/hadiarts-gallery/branches/main/protection" --input - 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
  Write-Host "  Branch protection was refused. Private repos need GitHub Pro for it; make the repo public or add a ruleset later." -ForegroundColor Yellow
}

Write-Host "Done: https://github.com/$owner/hadiarts-gallery" -ForegroundColor Green
