# Project Info: WorkDesk

## 1. Project Information
**Name**: WorkDesk (formerly Antigravity / EmployeeMgmt)
**Description**: A full-stack web application tailored for internal organization management. It provides a centralized platform for managing employee tasks, tracking attendance, handling leave applications, and facilitating team communication through real-time chat and notifications.
**Architecture Strategy**: Decoupled Client-Server model. Next.js handles the user interface and frontend routing, while a .NET Web API serves as the backend logic provider utilizing a Clean Architecture structure.

## 2. Version
- **Frontend Version**: 0.1.0
- **Backend Version**: 1.0.0
- **API Versioning**: v1 (Default route prefix `/api/v1/`)

## 3. Features
- **Task Management**: Create, assign, track status, and log time for various project tasks.
- **Attendance Tracking**: Real-time clock-in and clock-out functionality with timezone-aware capabilities.
- **Leave Management**: Employees can apply for leaves, and managers can approve or reject them. Users can view their leave balances and applied leaves history.
- **Real-Time Chat**: Integrated messaging system allowing direct communication, file attachments, and emojis.
- **Push Notifications**: Real-time alerts for task assignments, leave approvals, and new messages to ensure users stay informed even when away from the main dashboard.
- **Modern UI/UX**: Premium, responsive interface built with Tailwind CSS, featuring interactive elements, dynamic modals, and smooth animations.

## 4. Project Structure

The repository is organized into two primary directories, effectively separating the frontend and backend ecosystems.

```text
e:/Task management/
├── backend/                              # .NET Core Backend Solution
│   ├── EmployeeMgmt.Domain/              # Core business entities, enums, exceptions
│   ├── EmployeeMgmt.Application/         # Use cases, interfaces, DTOs, business logic
│   ├── EmployeeMgmt.Infrastructure/      # DB Context, Entity Framework, Repositories, SignalR
│   ├── EmployeeMgmt.WebApi/              # Controllers, API endpoints, Middleware, Program.cs
│   └── EmployeeMgmt.slnx                 # Visual Studio Solution File
│
├── frontend/                             # Next.js Frontend Project
│   ├── components/                       # Reusable React components (UI elements, modals)
│   ├── pages/                            # Next.js page routing (Dashboard, Tasks, Chat)
│   ├── public/                           # Static assets (images, icons)
│   ├── styles/                           # Global stylesheets and Tailwind directives
│   ├── store/                            # Redux Toolkit slices and configuration
│   ├── package.json                      # NPM dependencies and scripts
│   └── tailwind.config.js                # Tailwind CSS configuration
│
└── database_schema.sql                   # SQL script for database creation and seeding
```

## 5. Start Guide

Follow these steps to get the WorkDesk application up and running on your local machine.

### Prerequisites
- **Node.js** (v14 or higher) & **npm**
- **.NET SDK** (v6.0 or higher)
- **SQL Server** (LocalDB or a dedicated instance)

### Step 1: Database Setup
1. Open your SQL Server Management Tool (e.g., SSMS or Azure Data Studio).
2. Execute the `database_schema.sql` file located in the root directory. This will create the necessary database, tables, and relationships required for the backend.

### Step 2: Backend Setup (.NET)
1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Open the solution (`EmployeeMgmt.slnx`) in Visual Studio or use the .NET CLI.
3. Ensure your `appsettings.json` in the `EmployeeMgmt.WebApi` project points to your newly created local SQL database.
4. Restore dependencies and run the project:
   ```bash
   dotnet restore
   dotnet run --project EmployeeMgmt.WebApi
   ```
5. The API should now be running (typically at `https://localhost:5001` or `http://localhost:5000`).

### Step 3: Frontend Setup (Next.js)
1. Open a new terminal and navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install the necessary Node packages:
   ```bash
   npm install
   ```
3. If necessary, create a `.env.local` file to set the backend API URL (e.g., `NEXT_PUBLIC_API_URL=http://localhost:5000`).
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open your browser and navigate to `http://localhost:3000`. The WorkDesk application should now be fully operational.
