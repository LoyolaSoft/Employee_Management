# WorkDesk Workflow Guide

This guide outlines the standard workflows for adding new features or modifying existing ones in both the frontend and backend of the WorkDesk application.

## 1. Frontend Workflow (Next.js + React)

The frontend is built with Next.js, React, Tailwind CSS, and Redux Toolkit.

### Project Structure
- `pages/`: Contains Next.js page components. File routing is used (e.g., `pages/tasks/index.tsx` maps to `/tasks`).
- `components/`: Reusable React components (buttons, modals, layout elements).
- `store/` or `redux/`: Redux slices and store configuration.
- `styles/`: Global CSS and Tailwind configurations.
- `services/` or `api/`: Axios instances and API call definitions.

### Adding a New Feature (Frontend)

1. **State Management (Redux)**:
   - Create a new slice in the `store/` directory if the feature requires global state.
   - Define async thunks for API calls.
   - Export actions and selectors.

2. **API Integration**:
   - Add new API endpoints to the relevant service file in `services/`.
   - Ensure you handle authorization headers if required.

3. **Component Creation**:
   - Create granular components in the `components/` directory.
   - Use Tailwind CSS for styling. Ensure responsive design principles are followed.
   - Utilize Lucide React for consistent iconography.

4. **Page Creation**:
   - Create the necessary page(s) in the `pages/` directory.
   - Dispatch Redux actions to fetch data on component mount (using `useEffect` or Next.js data fetching methods).
   - Integrate your components.

5. **Real-Time Integration (SignalR)**:
   - If the feature requires real-time updates (e.g., chat, notifications), connect to the appropriate SignalR hub.
   - Listen to events and update local state or dispatch Redux actions accordingly.

---

## 2. Backend Workflow (.NET Core Clean Architecture)

The backend is structured using Clean Architecture to maintain separation of concerns.

### Project Structure
- `EmployeeMgmt.Domain`: Core entities, enums, exceptions, and interfaces. No dependencies on other layers.
- `EmployeeMgmt.Application`: Business logic, use cases (CQRS pattern often used here), and DTOs. Depends on Domain.
- `EmployeeMgmt.Infrastructure`: Database context (Entity Framework Core or Dapper), repositories, external services (e.g., SignalR Hubs). Depends on Application.
- `EmployeeMgmt.WebApi`: Controllers, middleware, and dependency injection setup. The entry point of the application.

### Adding a New Feature (Backend)

1. **Domain Layer**:
   - Create or update entities (e.g., `Task`, `LeaveRequest`).
   - Define domain logic and validation rules within the entities.

2. **Application Layer**:
   - Create Data Transfer Objects (DTOs) for request and response.
   - Implement interfaces for the repositories or services needed.
   - Create Application Services or Handlers to orchestrate the business logic.

3. **Infrastructure Layer**:
   - Implement the repository interfaces defined in the Application layer.
   - Update the database context and run migrations if the schema has changed.
   - Implement any external integrations (e.g., push notification providers).

4. **WebApi Layer**:
   - Create a new Controller (e.g., `TasksController`).
   - Inject the necessary Application services.
   - Define HTTP endpoints (GET, POST, PUT, DELETE) and map them to service methods.
   - Implement SignalR Hub methods if real-time broadcasting is required.

### Database Updates
- Modify `database_schema.sql` if you are adding new tables or columns.
- Ensure any raw SQL or Entity Framework configurations are updated to reflect these changes.
