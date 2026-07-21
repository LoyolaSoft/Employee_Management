using EmployeeMgmt.Application.Projects.DTOs;
using EmployeeMgmt.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Projects.Queries;

// ─── PROJECTS ─────────────────────────────────────────────────────────────────
public record GetProjectsQuery(string? Status) : IRequest<List<ProjectDto>>;

public class GetProjectsQueryHandler : IRequestHandler<GetProjectsQuery, List<ProjectDto>>
{
    private readonly IAppDbContext _db;
    public GetProjectsQueryHandler(IAppDbContext db) => _db = db;

    public async Task<List<ProjectDto>> Handle(GetProjectsQuery request, CancellationToken cancellationToken)
    {
        var query = _db.Projects
            .Include(p => p.ProjectManager)
            .Include(p => p.ProjectMembers)
            .Include(p => p.Sprints)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Status) && Enum.TryParse<Domain.Enums.ProjectStatus>(request.Status, out var status))
            query = query.Where(p => p.Status == status);

        return await query.OrderByDescending(p => p.CreatedAt).Select(p => new ProjectDto(
            p.Id, p.Name, p.Description, p.Code, p.Status.ToString(), p.Budget,
            p.StartDate, p.EndDate,
            p.ProjectManager.FirstName + " " + p.ProjectManager.LastName,
            p.ProjectMembers.Count, p.Sprints.Count, p.CreatedAt
        )).ToListAsync(cancellationToken);
    }
}

// ─── SPRINTS ──────────────────────────────────────────────────────────────────
public record GetSprintsQuery(Guid ProjectId) : IRequest<List<SprintDto>>;

public class GetSprintsQueryHandler : IRequestHandler<GetSprintsQuery, List<SprintDto>>
{
    private readonly IAppDbContext _db;
    public GetSprintsQueryHandler(IAppDbContext db) => _db = db;

    public async Task<List<SprintDto>> Handle(GetSprintsQuery request, CancellationToken cancellationToken)
    {
        return await _db.Sprints
            .Include(s => s.Tasks)
            .Where(s => s.ProjectId == request.ProjectId)
            .OrderByDescending(s => s.CreatedAt)
            .Select(s => new SprintDto(
                s.Id, s.ProjectId, s.Name, s.Goal, s.StartDate, s.EndDate, s.Status.ToString(),
                s.Tasks.Count, s.Tasks.Count(t => t.Status == Domain.Enums.TaskStatusFlow.Done)
            )).ToListAsync(cancellationToken);
    }
}

// ─── TASKS ────────────────────────────────────────────────────────────────────
public record GetTasksQuery(Guid ProjectId, Guid? SprintId, string? Status, Guid? AssigneeId) : IRequest<List<TaskDto>>;

public class GetTasksQueryHandler : IRequestHandler<GetTasksQuery, List<TaskDto>>
{
    private readonly IAppDbContext _db;
    public GetTasksQueryHandler(IAppDbContext db) => _db = db;

    public async Task<List<TaskDto>> Handle(GetTasksQuery request, CancellationToken cancellationToken)
    {
        var query = _db.Tasks
            .Include(t => t.Assignee).ThenInclude(e => e!.User)
            .Include(t => t.Reporter).ThenInclude(e => e.User)
            .Where(t => t.ProjectId == request.ProjectId)
            .AsQueryable();

        if (request.SprintId.HasValue)
            query = query.Where(t => t.SprintId == request.SprintId);

        if (!string.IsNullOrWhiteSpace(request.Status) && Enum.TryParse<Domain.Enums.TaskStatusFlow>(request.Status, out var status))
            query = query.Where(t => t.Status == status);

        if (request.AssigneeId.HasValue)
            query = query.Where(t => t.AssigneeId == request.AssigneeId);

        return await query.OrderByDescending(t => t.CreatedAt).Select(t => new TaskDto(
            t.Id, t.TaskCode, t.Title, t.Description,
            t.Type.ToString(), t.Priority.ToString(), t.Status.ToString(),
            t.Assignee != null ? t.Assignee.User.FirstName + " " + t.Assignee.User.LastName : null,
            t.AssigneeId,
            t.Reporter.User.FirstName + " " + t.Reporter.User.LastName,
            t.ProjectId, t.SprintId, t.ParentTaskId,
            t.DueDate, t.EstimatedHours, t.ActualHours, t.CreatedAt
        )).ToListAsync(cancellationToken);
    }
}

public record GetTaskByIdQuery(Guid TaskId) : IRequest<TaskDto>;

public class GetTaskByIdQueryHandler : IRequestHandler<GetTaskByIdQuery, TaskDto>
{
    private readonly IAppDbContext _db;
    public GetTaskByIdQueryHandler(IAppDbContext db) => _db = db;

    public async Task<TaskDto> Handle(GetTaskByIdQuery request, CancellationToken cancellationToken)
    {
        var t = await _db.Tasks
            .Include(t => t.Assignee).ThenInclude(e => e!.User)
            .Include(t => t.Reporter).ThenInclude(e => e.User)
            .FirstOrDefaultAsync(t => t.Id == request.TaskId, cancellationToken)
            ?? throw new KeyNotFoundException("Task not found.");

        return new TaskDto(
            t.Id, t.TaskCode, t.Title, t.Description,
            t.Type.ToString(), t.Priority.ToString(), t.Status.ToString(),
            t.Assignee != null ? t.Assignee.User.FirstName + " " + t.Assignee.User.LastName : null,
            t.AssigneeId,
            t.Reporter.User.FirstName + " " + t.Reporter.User.LastName,
            t.ProjectId, t.SprintId, t.ParentTaskId,
            t.DueDate, t.EstimatedHours, t.ActualHours, t.CreatedAt);
    }
}
