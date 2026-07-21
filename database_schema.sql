-- ==============================================================================
-- Employee Management & Work Tracking Platform - Database Schema
-- Target Database: MySQL
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Identity & Access Management
-- ------------------------------------------------------------------------------

CREATE TABLE `Roles` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `Name` VARCHAR(50) NOT NULL UNIQUE, -- SuperAdmin, HRManager, ProjectManager, TeamLead, Employee
    `Description` VARCHAR(255) NULL,
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `UpdatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE `Users` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `Email` VARCHAR(255) NOT NULL UNIQUE,
    `PasswordHash` VARCHAR(255) NOT NULL,
    `FirstName` VARCHAR(100) NOT NULL,
    `LastName` VARCHAR(100) NOT NULL,
    `RoleId` CHAR(36) NOT NULL,
    `IsActive` BOOLEAN NOT NULL DEFAULT TRUE,
    `TwoFactorEnabled` BOOLEAN NOT NULL DEFAULT FALSE,
    `FaceDescriptor` TEXT NULL,
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `UpdatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`RoleId`) REFERENCES `Roles`(`Id`) ON DELETE RESTRICT
) ENGINE=InnoDB;
CREATE INDEX `IX_Users_Email` ON `Users`(`Email`);

CREATE TABLE `RefreshTokens` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `UserId` CHAR(36) NOT NULL,
    `Token` VARCHAR(255) NOT NULL UNIQUE,
    `ExpiresAt` DATETIME NOT NULL,
    `IsRevoked` BOOLEAN NOT NULL DEFAULT FALSE,
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`UserId`) REFERENCES `Users`(`Id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 2. Organization & Employees
-- ------------------------------------------------------------------------------

CREATE TABLE `Departments` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `Name` VARCHAR(100) NOT NULL UNIQUE,
    `Description` VARCHAR(255) NULL,
    `ManagerId` CHAR(36) NULL, -- Can be null initially
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `UpdatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`ManagerId`) REFERENCES `Users`(`Id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE `Designations` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `Title` VARCHAR(100) NOT NULL UNIQUE,
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE `Employees` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `UserId` CHAR(36) NOT NULL UNIQUE,
    `EmployeeCode` VARCHAR(50) NOT NULL UNIQUE,
    `Phone` VARCHAR(20) NULL,
    `ProfilePhotoUrl` VARCHAR(500) NULL,
    `DepartmentId` CHAR(36) NOT NULL,
    `DesignationId` CHAR(36) NOT NULL,
    `ReportingManagerId` CHAR(36) NULL,
    `JoiningDate` DATE NOT NULL,
    `Salary` DECIMAL(18, 2) NULL,
    `Skills` JSON NULL,
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `UpdatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`UserId`) REFERENCES `Users`(`Id`) ON DELETE CASCADE,
    FOREIGN KEY (`DepartmentId`) REFERENCES `Departments`(`Id`) ON DELETE RESTRICT,
    FOREIGN KEY (`DesignationId`) REFERENCES `Designations`(`Id`) ON DELETE RESTRICT,
    FOREIGN KEY (`ReportingManagerId`) REFERENCES `Employees`(`Id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE INDEX `IX_Employees_DepartmentId` ON `Employees`(`DepartmentId`);
CREATE INDEX `IX_Employees_ReportingManagerId` ON `Employees`(`ReportingManagerId`);

-- ------------------------------------------------------------------------------
-- 3. Attendance & Leaves
-- ------------------------------------------------------------------------------

CREATE TABLE `Attendances` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `EmployeeId` CHAR(36) NOT NULL,
    `Date` DATE NOT NULL,
    `CheckInTime` DATETIME NULL,
    `CheckOutTime` DATETIME NULL,
    `Status` ENUM('Present', 'Absent', 'HalfDay', 'OnLeave', 'Weekend', 'Holiday') NOT NULL,
    `CheckInGps` VARCHAR(100) NULL,
    `CheckOutGps` VARCHAR(100) NULL,
    `CheckInIp` VARCHAR(50) NULL,
    `CheckOutIp` VARCHAR(50) NULL,
    `WorkHours` DECIMAL(5, 2) DEFAULT 0.00,
    `OvertimeHours` DECIMAL(5, 2) DEFAULT 0.00,
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `UpdatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`EmployeeId`) REFERENCES `Employees`(`Id`) ON DELETE CASCADE,
    UNIQUE KEY `UQ_Attendance_Employee_Date` (`EmployeeId`, `Date`)
) ENGINE=InnoDB;
CREATE INDEX `IX_Attendances_Date` ON `Attendances`(`Date`);

CREATE TABLE `LeaveTypes` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `Name` VARCHAR(50) NOT NULL UNIQUE, -- Casual, Sick, Earned, WFH, CompOff
    `DefaultDaysPerYear` INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE `LeaveRequests` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `EmployeeId` CHAR(36) NOT NULL,
    `LeaveTypeId` CHAR(36) NOT NULL,
    `StartDate` DATE NOT NULL,
    `EndDate` DATE NOT NULL,
    `TotalDays` DECIMAL(4, 1) NOT NULL,
    `Reason` TEXT NOT NULL,
    `Status` ENUM('Pending', 'Approved', 'Rejected', 'Cancelled') NOT NULL DEFAULT 'Pending',
    `ApprovedById` CHAR(36) NULL,
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `UpdatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`EmployeeId`) REFERENCES `Employees`(`Id`) ON DELETE CASCADE,
    FOREIGN KEY (`LeaveTypeId`) REFERENCES `LeaveTypes`(`Id`) ON DELETE RESTRICT,
    FOREIGN KEY (`ApprovedById`) REFERENCES `Users`(`Id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 4. Projects & Sprints (Zoho Sprints Style)
-- ------------------------------------------------------------------------------

CREATE TABLE `Projects` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `Name` VARCHAR(255) NOT NULL,
    `Description` TEXT NULL,
    `Code` VARCHAR(20) NOT NULL UNIQUE, -- E.g. PRJ
    `Status` ENUM('Active', 'OnHold', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Active',
    `Budget` DECIMAL(18, 2) NULL,
    `StartDate` DATE NULL,
    `EndDate` DATE NULL,
    `ProjectManagerId` CHAR(36) NOT NULL,
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `UpdatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`ProjectManagerId`) REFERENCES `Users`(`Id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE `ProjectMembers` (
    `ProjectId` CHAR(36) NOT NULL,
    `EmployeeId` CHAR(36) NOT NULL,
    `Role` ENUM('Manager', 'Lead', 'Developer', 'Tester', 'Viewer') NOT NULL,
    `JoinedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`ProjectId`, `EmployeeId`),
    FOREIGN KEY (`ProjectId`) REFERENCES `Projects`(`Id`) ON DELETE CASCADE,
    FOREIGN KEY (`EmployeeId`) REFERENCES `Employees`(`Id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE `Sprints` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `ProjectId` CHAR(36) NOT NULL,
    `Name` VARCHAR(100) NOT NULL,
    `Goal` TEXT NULL,
    `StartDate` DATE NULL,
    `EndDate` DATE NULL,
    `Status` ENUM('Planning', 'Active', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Planning',
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `UpdatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`ProjectId`) REFERENCES `Projects`(`Id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE INDEX `IX_Sprints_ProjectId` ON `Sprints`(`ProjectId`);

-- ------------------------------------------------------------------------------
-- 5. Tasks & Time Tracking
-- ------------------------------------------------------------------------------

CREATE TABLE `Tasks` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `ProjectId` CHAR(36) NOT NULL,
    `SprintId` CHAR(36) NULL, -- Null if in backlog
    `EpicId` CHAR(36) NULL,
    `ParentTaskId` CHAR(36) NULL, -- For subtasks
    `TaskCode` VARCHAR(50) NOT NULL UNIQUE, -- PRJ-123
    `Title` VARCHAR(255) NOT NULL,
    `Description` TEXT NULL,
    `Type` ENUM('Epic', 'Story', 'Task', 'Bug', 'Subtask') NOT NULL,
    `Priority` ENUM('Lowest', 'Low', 'Medium', 'High', 'Highest') NOT NULL DEFAULT 'Medium',
    `Status` ENUM('Backlog', 'ToDo', 'InProgress', 'Review', 'Testing', 'Done') NOT NULL DEFAULT 'Backlog',
    `AssigneeId` CHAR(36) NULL,
    `ReporterId` CHAR(36) NOT NULL,
    `DueDate` DATE NULL,
    `EstimatedHours` DECIMAL(6, 2) DEFAULT 0.00,
    `ActualHours` DECIMAL(6, 2) DEFAULT 0.00,
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `UpdatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`ProjectId`) REFERENCES `Projects`(`Id`) ON DELETE CASCADE,
    FOREIGN KEY (`SprintId`) REFERENCES `Sprints`(`Id`) ON DELETE SET NULL,
    FOREIGN KEY (`ParentTaskId`) REFERENCES `Tasks`(`Id`) ON DELETE CASCADE,
    FOREIGN KEY (`AssigneeId`) REFERENCES `Employees`(`Id`) ON DELETE SET NULL,
    FOREIGN KEY (`ReporterId`) REFERENCES `Employees`(`Id`) ON DELETE RESTRICT
) ENGINE=InnoDB;
CREATE INDEX `IX_Tasks_ProjectId` ON `Tasks`(`ProjectId`);
CREATE INDEX `IX_Tasks_SprintId` ON `Tasks`(`SprintId`);
CREATE INDEX `IX_Tasks_AssigneeId` ON `Tasks`(`AssigneeId`);
CREATE INDEX `IX_Tasks_Status` ON `Tasks`(`Status`);

CREATE TABLE `TaskComments` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `TaskId` CHAR(36) NOT NULL,
    `UserId` CHAR(36) NOT NULL,
    `CommentText` TEXT NOT NULL,
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`TaskId`) REFERENCES `Tasks`(`Id`) ON DELETE CASCADE,
    FOREIGN KEY (`UserId`) REFERENCES `Users`(`Id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE `TimeLogs` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `TaskId` CHAR(36) NOT NULL,
    `EmployeeId` CHAR(36) NOT NULL,
    `Date` DATE NOT NULL,
    `Hours` DECIMAL(5, 2) NOT NULL,
    `Description` VARCHAR(255) NULL,
    `StartTime` DATETIME NULL,
    `EndTime` DATETIME NULL,
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`TaskId`) REFERENCES `Tasks`(`Id`) ON DELETE CASCADE,
    FOREIGN KEY (`EmployeeId`) REFERENCES `Employees`(`Id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE `TaskTimers` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `TaskId` CHAR(36) NOT NULL,
    `EmployeeId` CHAR(36) NOT NULL,
    `StartTime` DATETIME NULL,
    `AccumulatedSeconds` INT NOT NULL DEFAULT 0,
    `IsRunning` BOOLEAN NOT NULL DEFAULT FALSE,
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `UpdatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`TaskId`) REFERENCES `Tasks`(`Id`) ON DELETE CASCADE,
    FOREIGN KEY (`EmployeeId`) REFERENCES `Employees`(`Id`) ON DELETE CASCADE,
    UNIQUE KEY `UQ_TaskTimers_Employee_Task` (`EmployeeId`, `TaskId`)
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 6. Collaboration & Communication
-- ------------------------------------------------------------------------------

CREATE TABLE `ChatChannels` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `Name` VARCHAR(100) NULL,
    `Type` ENUM('Direct', 'Group', 'Project') NOT NULL,
    `ProjectId` CHAR(36) NULL,
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`ProjectId`) REFERENCES `Projects`(`Id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE `ChannelMembers` (
    `ChannelId` CHAR(36) NOT NULL,
    `UserId` CHAR(36) NOT NULL,
    `JoinedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`ChannelId`, `UserId`),
    FOREIGN KEY (`ChannelId`) REFERENCES `ChatChannels`(`Id`) ON DELETE CASCADE,
    FOREIGN KEY (`UserId`) REFERENCES `Users`(`Id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE `ChatMessages` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `ChannelId` CHAR(36) NOT NULL,
    `SenderId` CHAR(36) NOT NULL,
    `Message` TEXT NOT NULL,
    `AttachmentUrl` VARCHAR(500) NULL,
    `ReplyToMessageId` CHAR(36) NULL,
    `IsEdited` BOOLEAN NOT NULL DEFAULT FALSE,
    `IsDeleted` BOOLEAN NOT NULL DEFAULT FALSE,
    `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`ChannelId`) REFERENCES `ChatChannels`(`Id`) ON DELETE CASCADE,
    FOREIGN KEY (`SenderId`) REFERENCES `Users`(`Id`) ON DELETE CASCADE,
    FOREIGN KEY (`ReplyToMessageId`) REFERENCES `ChatMessages`(`Id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE INDEX `IX_ChatMessages_ChannelId` ON `ChatMessages`(`ChannelId`);

-- ------------------------------------------------------------------------------
-- 7. Audit & Logs
-- ------------------------------------------------------------------------------

CREATE TABLE `AuditLogs` (
    `Id` CHAR(36) NOT NULL PRIMARY KEY,
    `UserId` CHAR(36) NULL,
    `Action` VARCHAR(100) NOT NULL,
    `EntityName` VARCHAR(100) NOT NULL,
    `EntityId` VARCHAR(100) NOT NULL,
    `OldValues` JSON NULL,
    `NewValues` JSON NULL,
    `IpAddress` VARCHAR(50) NULL,
    `Timestamp` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`UserId`) REFERENCES `Users`(`Id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE INDEX `IX_AuditLogs_Entity` ON `AuditLogs`(`EntityName`, `EntityId`);
