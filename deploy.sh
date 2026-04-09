#!/bin/bash

# Scroll2Jobs Backend - Deploy Script
# Run this from the backend folder

echo "📦 Scroll2Jobs Backend Setup"
echo "============================"

# Get the directory where script is located
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# Check if node_modules exists
if [ -d "node_modules" ]; then
    echo "⚠️  node_modules found - will be ignored by git"
fi

# Check if .gitignore exists
if [ -f ".gitignore" ]; then
    echo "✅ .gitignore found"
else
    echo "Creating .gitignore..."
    cat > .gitignore << 'EOF'
node_modules/
.env
.env.example
.git/
.gitignore
README.md
*.md
dist/
.cache/
EOF
fi

# Check if already a git repo
if [ -d ".git" ]; then
    echo "⚠️  Already a git repository"
    echo ""
    echo "Run these commands to push:"
    echo "  git add ."
    echo "  git commit -m 'Scroll2Jobs backend'"
    echo "  git push"
else
    echo ""
    echo "📋 Create a new GitHub repo named: scroll2jobs-backend"
    echo "   Then run these commands:"
    echo ""
    echo "   git init"
    echo "   git add ."
    echo "   git commit -m 'Scroll2Jobs backend with Telegram bot'"
    echo "   git branch -M main"
    echo "   git remote add origin https://github.com/YOUR_USERNAME/scroll2jobs-backend.git"
    echo "   git push -u origin main"
    echo ""
    echo "   (Replace YOUR_USERNAME with your GitHub username)"
fi
