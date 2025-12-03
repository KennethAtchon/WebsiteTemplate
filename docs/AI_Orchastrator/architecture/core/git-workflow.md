# Git Workflow - Core Architecture

## Overview

Version control best practices using Git.

---

## Branch Strategy

```
main (production)
  ├── develop (integration)
  │   ├── feature/user-auth
  │   ├── feature/calculator
  │   └── bugfix/login-issue
```

---

## Commit Messages

```
feat: Add calculator component
fix: Resolve login redirect issue
docs: Update API documentation
refactor: Simplify auth middleware
test: Add unit tests for calculator
chore: Update dependencies
```

---

## Best Practices

1. Commit often, push frequently
2. Write descriptive commit messages
3. Use feature branches
4. Review code before merging
5. Keep commits focused and atomic

---

*Last Updated: December 2025*

