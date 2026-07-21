# Developer Guide

Welcome to the WorkDesk development team! This guide provides the necessary information for contributing to the project, including coding standards, Git workflow, and testing conventions.

## 1. Getting Started

Before contributing, ensure you have set up the project locally. Refer to the [README.md](./README.md) for detailed setup instructions.

## 2. Coding Standards

Maintaining a consistent codebase is crucial for collaboration and maintainability.

### Frontend Conventions (React/Next.js)
- **Functional Components**: Use functional components with React Hooks. Avoid class components.
- **TypeScript**: The project utilizes TypeScript. Ensure all components, props, and functions have proper type definitions. Avoid using `any` unless absolutely necessary.
- **File Naming**: 
  - React components should be in PascalCase (e.g., `TaskList.tsx`).
  - Utility files and custom hooks should be in camelCase (e.g., `useAuth.ts`, `dateFormatter.ts`).
- **Styling**: Use Tailwind CSS utility classes. Extract complex or reused class strings into constant variables or reusable components.
- **State**: Prefer local component state (`useState`) for UI state. Use Redux Toolkit for global application state (e.g., user session, global notifications).

### Backend Conventions (.NET C#)
- **Naming**: 
  - Classes, Records, and Methods: PascalCase.
  - Interfaces: Prefix with `I` and use PascalCase (e.g., `ITaskRepository`).
  - Local variables and method arguments: camelCase.
  - Private fields: Prefix with `_` and use camelCase (e.g., `_dbContext`).
- **Dependency Injection**: Utilize constructor injection for services and repositories. Avoid tightly coupling classes.
- **Asynchronous Programming**: Use `async`/`await` for all I/O bound operations (database calls, network requests). Suffix asynchronous methods with `Async` (e.g., `GetTasksAsync`).
- **Exception Handling**: Use global exception handling middleware in the WebApi layer. Avoid excessive `try-catch` blocks in the business logic unless handling specific, expected scenarios.

## 3. Git Workflow

We follow a feature-branch workflow.

1. **Main Branch**: The `main` branch contains production-ready code.
2. **Branch Naming**: Create a new branch for every feature or bug fix.
   - Feature: `feature/short-description` (e.g., `feature/add-date-picker`)
   - Bug Fix: `bugfix/issue-description` (e.g., `bugfix/fix-login-error`)
3. **Commits**: Write clear, descriptive commit messages.
   - Example: `feat: integrated new datepicker in task form`
   - Example: `fix: resolved timezone offset in attendance`
4. **Pull Requests (PRs)**:
   - Push your branch to the remote repository.
   - Create a PR targeting the `main` branch.
   - Provide a clear description of the changes in the PR.
   - Ensure all checks (linting, tests) pass before requesting a review.

## 4. Code Reviews

All code must be reviewed by at least one other developer before being merged.
- **Reviewers**: Look for code readability, adherence to conventions, potential performance issues, and edge cases.
- **Authors**: Be open to feedback and address comments promptly.

## 5. Security Best Practices

- **Authentication/Authorization**: Ensure all sensitive API endpoints are protected using JWT authorization.
- **Input Validation**: Validate all inputs on the backend, even if validated on the frontend. Use DTO validation attributes or FluentValidation.
- **Secrets Management**: Never commit connection strings, API keys, or JWT secrets to version control. Use environment variables or secure secret managers.

## 6. Troubleshooting

- **SignalR Issues**: Ensure the backend Hub is running and the frontend is pointing to the correct Hub URL. Check CORS policies if connection is refused.
- **Database Errors**: Verify that your connection string is correct and that the database schema is up-to-date with `database_schema.sql`.

Thank you for contributing to WorkDesk!
