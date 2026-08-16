param(
  [Parameter(Mandatory = $true)]
  [string]$GitHubRemote
)

$ErrorActionPreference = 'Stop'

git init -b main
git add .
git commit -m "feat: add workspace explorer opener"
git remote add origin $GitHubRemote
git push -u origin main
