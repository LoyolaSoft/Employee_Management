# WorkDesk (formerly Antigravity)

Welcome to **WorkDesk**, a comprehensive employee and task management system designed to streamline productivity, communication, and human resource management within an organization.

## Features

- **Task Management**: Create, assign, track, and time tasks efficiently.
- **Real-Time Communication**: Integrated chat with file attachments, emojis, and notifications.
- **Leave Management**: Apply for leaves, track balances, and manage approvals.
- **Attendance Tracking**: Clock in/out with timezone-aware logs.
- **Real-Time Push Notifications**: Stay updated with instant alerts for assignments and approvals.

## Tech Stack

### Frontend
- **Framework**: Next.js (React)
- **State Management**: Redux Toolkit
- **Styling**: Tailwind CSS
- **Real-Time**: SignalR
- **Other**: Axios, Recharts, Lucide React

### Backend
- **Framework**: .NET (C#)
- **Architecture**: Clean Architecture (Domain, Application, Infrastructure, WebApi)
- **Real-Time**: SignalR Hubs
- **Database**: SQL Server (or relational database, refer to `database_schema.sql`)

## Getting Started

### Prerequisites
- Node.js (v14+)
- .NET SDK (v6.0+ or newer, depending on the project setup)
- SQL Server

### Setup

1. **Database Setup**: 
   - Execute the `database_schema.sql` script to create the necessary tables and relationships.

2. **Backend Setup**:
   - Navigate to the `backend` directory.
   - Open the `.slnx` solution file in Visual Studio or use the .NET CLI.
   - Restore packages and run the `EmployeeMgmt.WebApi` project.

3. **Frontend Setup**:
   - Navigate to the `frontend` directory.
   - Run `npm install` to install dependencies.
   - Run `npm run dev` to start the development server.
   - The application will be available at `http://localhost:3000`.

## Architecture Overview

WorkDesk uses a decoupled architecture where the Next.js frontend communicates with the .NET Web API backend via RESTful APIs and SignalR for real-time features. The backend follows Clean Architecture principles to ensure scalability and maintainability.
