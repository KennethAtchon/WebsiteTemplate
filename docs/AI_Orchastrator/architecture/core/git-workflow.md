# Git Workflow - Core Architecture

## Overview

Git workflow and branching strategy for collaborative development with conventional commit messages, feature branches, and automated deployments via Vercel.

---

## Branch Strategy

### GitFlow Simplified

```
main (production)
  ├── develop (integration)
  │   ├── feature/user-authentication
  │   ├── feature/calculator-enhancements
  │   ├── bugfix/login-redirect-issue
  │   └── hotfix/critical-payment-bug
```

### Branch Naming Conventions

```bash
# Features
feature/user-authentication
feature/subscription-management
feature/calculator-ui-improvements

# Bug fixes
bugfix/login-redirect
bugfix/calculator-precision

# Hotfixes (urgent production fixes)
hotfix/payment-gateway-error
hotfix/security-vulnerability

# Refactoring
refactor/auth-middleware
refactor/calculator-service

# Documentation
docs/api-documentation
docs/deployment-guide
```

---

## Commit Message Convention

### Conventional Commits Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

```bash
feat:     # New feature
fix:      # Bug fix
docs:     # Documentation only
style:    # Formatting, missing semicolons, etc (no code change)
refactor: # Code change that neither fixes a bug nor adds a feature
perf:     # Performance improvement
test:     # Adding or updating tests
chore:    # Maintenance tasks, dependencies, etc
ci:       # CI/CD configuration changes
```

### Examples

```bash
# Feature
feat(auth): add Google sign-in integration

# Bug fix
fix(calculator): correct mortgage amortization formula

# Breaking change
feat(api)!: change user profile endpoint structure

BREAKING CHANGE: /api/user/profile now returns nested object

# Multiple scopes
feat(auth,api): implement JWT refresh token mechanism

# Documentation
docs(readme): update installation instructions

# Chore
chore(deps): upgrade Next.js to 15.1.0

# Performance
perf(calculator): memoize expensive calculations

# Refactor
refactor(middleware): simplify auth middleware logic

# Test
test(orders): add unit tests for order creation

# CI
ci(vercel): add environment variable validation step
```

---

## Workflow Steps

### 1. Create Feature Branch

```bash
# Update main
git checkout main
git pull origin main

# Create feature branch
git checkout -b feature/user-dashboard

# Verify branch
git branch
```

### 2. Make Changes & Commit

```bash
# Stage changes
git add src/components/Dashboard.tsx
git add src/pages/dashboard.tsx

# Commit with conventional message
git commit -m "feat(dashboard): add user dashboard with statistics"

# Multiple commits (atomic commits preferred)
git add src/components/StatCard.tsx
git commit -m "feat(dashboard): add stat card component"

git add src/hooks/useDashboardData.ts
git commit -m "feat(dashboard): add dashboard data fetching hook"
```

### 3. Push to Remote

```bash
# First push (set upstream)
git push -u origin feature/user-dashboard

# Subsequent pushes
git push
```

### 4. Create Pull Request

```bash
# Via GitHub CLI
gh pr create --title "feat(dashboard): implement user dashboard" --body "Adds comprehensive user dashboard with statistics and charts"

# Or via GitHub web interface
# Navigate to repository > Pull Requests > New Pull Request
```

### 5. Code Review & Merge

```bash
# After approval, merge to main (via GitHub UI)
# Squash and merge (recommended) or Merge commit

# Delete branch after merge
git branch -d feature/user-dashboard
git push origin --delete feature/user-dashboard
```

---

## Best Practices

### 1. Commit Often, Push Frequently

```bash
# ✅ GOOD: Small, atomic commits
git commit -m "feat(auth): add sign-in form component"
git commit -m "feat(auth): implement sign-in logic"
git commit -m "test(auth): add sign-in integration tests"

# ❌ BAD: Large, monolithic commits
git commit -m "add entire auth system"
```

### 2. Write Descriptive Commit Messages

```bash
# ✅ GOOD: Clear and specific
feat(calculator): add mortgage amortization schedule generation

# ❌ BAD: Vague
update calculator
```

### 3. Use Feature Branches

```bash
# ✅ GOOD: Work in feature branch
git checkout -b feature/payment-integration
# ... make changes ...
git push origin feature/payment-integration

# ❌ BAD: Work directly on main
git checkout main
# ... make changes ... (risky!)
```

### 4. Keep Commits Focused

```bash
# ✅ GOOD: Single responsibility
feat(auth): add password validation

# ❌ BAD: Multiple unrelated changes
feat(auth): add password validation, update navbar, fix typo in footer
```

### 5. Rebase Before Merging (Optional)

```bash
# Update feature branch with latest main
git checkout feature/user-dashboard
git fetch origin
git rebase origin/main

# Resolve conflicts if any
# Then force push (only to your feature branch!)
git push --force-with-lease
```

---

## Common Git Commands

### Status & Inspection

```bash
# Check status
git status

# View commit history
git log --oneline --graph --decorate

# View changes
git diff
git diff --staged

# View specific file history
git log --follow src/components/Dashboard.tsx
```

### Undoing Changes

```bash
# Unstage file
git restore --staged file.ts

# Discard local changes
git restore file.ts

# Amend last commit (before push)
git commit --amend -m "feat(auth): add sign-in form component"

# Reset to previous commit (before push)
git reset --soft HEAD~1  # Keep changes staged
git reset HEAD~1         # Keep changes unstaged
git reset --hard HEAD~1  # Discard changes (DANGEROUS)
```

### Branch Management

```bash
# List branches
git branch
git branch -a  # Include remote branches

# Switch branch
git checkout main
git switch feature/new-feature  # Modern command

# Delete branch
git branch -d feature/completed-feature  # Safe delete (merged)
git branch -D feature/abandoned-feature  # Force delete

# Rename branch
git branch -m old-name new-name
```

---

## Integration with Vercel

### Automatic Deployments

```bash
# Push to main → Production deployment
git push origin main

# Push to any branch → Preview deployment
git push origin feature/new-ui
# Creates preview URL: https://your-app-git-feature-new-ui-user.vercel.app
```

### Environment-Specific Branches (Optional)

```bash
# Production
main → https://yourdomain.com

# Staging
develop → https://staging.yourdomain.com

# Feature previews
feature/* → https://your-app-git-feature-name.vercel.app
```

---

## .gitignore Configuration

```bash
# Dependencies
/node_modules
/.pnp
.pnp.*

# Testing
/coverage
test-results
playwright-report

# Next.js
/.next/
/out/
*.tsbuildinfo
next-env.d.ts

# Production
/build

# Environment variables
.env*
!.env.example

# Vercel
.vercel

# Prisma
infrastructure/database/lib/generated

# IDE
.vscode
.idea
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.pnpm-debug.log*
```

---

## Troubleshooting

### Merge Conflicts

```bash
# 1. Pull latest changes
git pull origin main

# 2. Git shows conflicts in files
# CONFLICT (content): Merge conflict in src/file.ts

# 3. Open file and resolve conflicts
# Look for:
# <<<<<<< HEAD
# Your changes
# =======
# Their changes
# >>>>>>> branch-name

# 4. Stage resolved files
git add src/file.ts

# 5. Complete merge
git commit -m "chore: resolve merge conflicts"
```

### Accidentally Committed to Wrong Branch

```bash
# On wrong branch
git log  # Note the commit SHA

# Switch to correct branch
git checkout correct-branch

# Cherry-pick the commit
git cherry-pick <commit-sha>

# Go back to wrong branch and remove commit
git checkout wrong-branch
git reset --hard HEAD~1
```

### Pushed Sensitive Data

```bash
# 1. Remove from latest commit
git rm --cached .env
git commit --amend -m "chore: remove sensitive file"
git push --force-with-lease

# 2. For older commits, use git-filter-repo or BFG Repo-Cleaner

# 3. Rotate all exposed secrets immediately!
```

---

## Related Documentation

- [Deployment Strategy](./deployment-strategy.md)
- [Code Organization](./code-organization.md)

---

*Last Updated: December 2025*
