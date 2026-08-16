param(
  [Parameter(Mandatory = $true)]
  [string]$GitHubRemote
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath '.git')) {
  git init -b main
}

git add .
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
  git commit -m "feat: add explorer opener"
}

$origin = git remote get-url origin 2>$null
if ($LASTEXITCODE -ne 0) {
  git remote add origin $GitHubRemote
} elseif ($origin.Trim() -ne $GitHubRemote) {
  throw "origin already points to '$($origin.Trim())', not '$GitHubRemote'"
}

git push -u origin main
