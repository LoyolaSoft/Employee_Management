namespace EmployeeMgmt.Application.Projects.DTOs;

public record ProjectDto(
    Guid Id, string Name, string? Description, string Code,
    string Status, decimal? Budget, DateTime? StartDate, DateTime? EndDate,
    string ProjectManager, int MemberCount, int SprintCount, DateTime CreatedAt);

public record CreateProjectRequest(
    string Name, string? Description, string Code,
    decimal? Budget, DateTime? StartDate, DateTime? EndDate, Guid ProjectManagerId);

public record UpdateProjectRequest(
    string Name, string? Description, string Status,
    decimal? Budget, DateTime? StartDate, DateTime? EndDate);

public record AddProjectMemberRequest(Guid EmployeeId, string Role);

// ─── Sprint ───────────────────────────────────────────────────────────────────
public record SprintDto(
    Guid Id, Guid ProjectId, string Name, string? Goal,
    DateTime? StartDate, DateTime? EndDate, string Status,
    int TotalTasks, int CompletedTasks);

public record CreateSprintRequest(
    string Name, string? Goal, DateTime? StartDate, DateTime? EndDate);

public record UpdateSprintRequest(
    string Name, string? Goal, DateTime? StartDate, DateTime? EndDate, string Status);

// ─── Task ─────────────────────────────────────────────────────────────────────
public record TaskDto(
    Guid Id, string TaskCode, string Title, string? Description,
    string Type, string Priority, string Status,
    string? Assignee, Guid? AssigneeId, string Reporter,
    Guid ProjectId, Guid? SprintId, Guid? ParentTaskId,
    DateTime? DueDate, decimal EstimatedHours, decimal ActualHours, DateTime CreatedAt);

public record CreateTaskRequest(
    Guid ProjectId, Guid? SprintId, Guid? ParentTaskId,
    string Title, string? Description, string Type, string Priority,
    Guid? AssigneeId, DateTime? DueDate, decimal EstimatedHours);

public record UpdateTaskRequest(
    string Title, string? Description, string Type, string Priority, string Status,
    Guid? AssigneeId, Guid? SprintId, DateTime? DueDate, decimal EstimatedHours);

public record MoveTaskRequest(string Status);
