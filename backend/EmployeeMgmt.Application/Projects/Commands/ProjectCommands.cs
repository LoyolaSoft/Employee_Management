using EmployeeMgmt.Application.Projects.DTOs;
using EmployeeMgmt.Domain.Entities;
using EmployeeMgmt.Domain.Enums;
using EmployeeMgmt.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Projects.Commands;

// ─── PROJECT COMMANDS ─────────────────────────────────────────────────────────
public record CreateProjectCommand(CreateProjectRequest Request) : IRequest<Guid>;

public class CreateProjectCommandHandler : IRequestHandler<CreateProjectCommand, Guid>
{
    private readonly IAppDbContext _db;
    public CreateProjectCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Guid> Handle(CreateProjectCommand command, CancellationToken cancellationToken)
    {
        var req = command.Request;
        if (await _db.Projects.AnyAsync(p => p.Code == req.Code, cancellationToken))
            throw new InvalidOperationException("Project code already exists.");

        var managerId = req.ProjectManagerId;
        // Check if the managerId corresponds to a User ID. If not, resolve the associated User ID if it is an Employee ID.
        var userExists = await _db.Users.AnyAsync(u => u.Id == managerId, cancellationToken);
        if (!userExists)
        {
            var employee = await _db.Employees.FirstOrDefaultAsync(e => e.Id == managerId, cancellationToken);
            if (employee != null)
            {
                managerId = employee.UserId;
            }
            else
            {
                throw new InvalidOperationException("Project Manager not found as User or Employee.");
            }
        }

        var project = new Project
        {
            Name = req.Name, Description = req.Description, Code = req.Code.ToUpper(),
            Budget = req.Budget, StartDate = req.StartDate, EndDate = req.EndDate,
            ProjectManagerId = managerId
        };
        _db.Projects.Add(project);
        await _db.SaveChangesAsync(cancellationToken);
        return project.Id;
    }
}

public record UpdateProjectCommand(Guid ProjectId, UpdateProjectRequest Request) : IRequest;

public class UpdateProjectCommandHandler : IRequestHandler<UpdateProjectCommand>
{
    private readonly IAppDbContext _db;
    public UpdateProjectCommandHandler(IAppDbContext db) => _db = db;

    public async Task Handle(UpdateProjectCommand command, CancellationToken cancellationToken)
    {
        var project = await _db.Projects.FindAsync([command.ProjectId], cancellationToken)
            ?? throw new KeyNotFoundException("Project not found.");
        var req = command.Request;
        project.Name = req.Name; project.Description = req.Description;
        project.Status = Enum.Parse<ProjectStatus>(req.Status);
        project.Budget = req.Budget; project.StartDate = req.StartDate; project.EndDate = req.EndDate;
        project.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);
    }
}

public record AddProjectMemberCommand(Guid ProjectId, AddProjectMemberRequest Request) : IRequest;

public class AddProjectMemberCommandHandler : IRequestHandler<AddProjectMemberCommand>
{
    private readonly IAppDbContext _db;
    public AddProjectMemberCommandHandler(IAppDbContext db) => _db = db;

    public async Task Handle(AddProjectMemberCommand command, CancellationToken cancellationToken)
    {
        if (await _db.ProjectMembers.AnyAsync(m => m.ProjectId == command.ProjectId && m.EmployeeId == command.Request.EmployeeId, cancellationToken))
            throw new InvalidOperationException("Employee is already a member of this project.");
        _db.ProjectMembers.Add(new ProjectMember
        {
            ProjectId = command.ProjectId, EmployeeId = command.Request.EmployeeId,
            Role = Enum.Parse<ProjectRole>(command.Request.Role)
        });
        await _db.SaveChangesAsync(cancellationToken);
    }
}

// ─── SPRINT COMMANDS ──────────────────────────────────────────────────────────
public record CreateSprintCommand(Guid ProjectId, CreateSprintRequest Request) : IRequest<Guid>;

public class CreateSprintCommandHandler : IRequestHandler<CreateSprintCommand, Guid>
{
    private readonly IAppDbContext _db;
    public CreateSprintCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Guid> Handle(CreateSprintCommand command, CancellationToken cancellationToken)
    {
        var sprint = new Sprint
        {
            ProjectId = command.ProjectId, Name = command.Request.Name,
            Goal = command.Request.Goal, StartDate = command.Request.StartDate,
            EndDate = command.Request.EndDate
        };
        _db.Sprints.Add(sprint);
        await _db.SaveChangesAsync(cancellationToken);
        return sprint.Id;
    }
}

public record UpdateSprintCommand(Guid SprintId, UpdateSprintRequest Request) : IRequest;

public class UpdateSprintCommandHandler : IRequestHandler<UpdateSprintCommand>
{
    private readonly IAppDbContext _db;
    public UpdateSprintCommandHandler(IAppDbContext db) => _db = db;

    public async Task Handle(UpdateSprintCommand command, CancellationToken cancellationToken)
    {
        var sprint = await _db.Sprints.FindAsync([command.SprintId], cancellationToken)
            ?? throw new KeyNotFoundException("Sprint not found.");
        sprint.Name = command.Request.Name; sprint.Goal = command.Request.Goal;
        sprint.StartDate = command.Request.StartDate; sprint.EndDate = command.Request.EndDate;
        sprint.Status = Enum.Parse<SprintStatus>(command.Request.Status);
        sprint.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);
    }
}

// ─── TASK COMMANDS ────────────────────────────────────────────────────────────
public record CreateTaskCommand(CreateTaskRequest Request, Guid ReporterId) : IRequest<Guid>;

public class CreateTaskCommandHandler : IRequestHandler<CreateTaskCommand, Guid>
{
    private readonly IAppDbContext _db;
    private readonly IPushNotificationService _pushService;

    public CreateTaskCommandHandler(IAppDbContext db, IPushNotificationService pushService)
    {
        _db = db;
        _pushService = pushService;
    }

    public async Task<Guid> Handle(CreateTaskCommand command, CancellationToken cancellationToken)
    {
        var req = command.Request;
        var project = await _db.Projects.FindAsync([req.ProjectId], cancellationToken)
            ?? throw new KeyNotFoundException("Project not found.");

        var taskCount = await _db.Tasks.CountAsync(t => t.ProjectId == req.ProjectId, cancellationToken) + 1;
        var taskCode = $"{project.Code}-{taskCount}";

        var task = new ProjectTask
        {
            ProjectId = req.ProjectId, SprintId = req.SprintId, ParentTaskId = req.ParentTaskId,
            TaskCode = taskCode, Title = req.Title, Description = req.Description,
            Type = Enum.Parse<Domain.Enums.TaskType>(req.Type),
            Priority = Enum.Parse<Domain.Enums.TaskPriority>(req.Priority),
            AssigneeId = req.AssigneeId, ReporterId = command.ReporterId,
            DueDate = req.DueDate, EstimatedHours = req.EstimatedHours
        };
        _db.Tasks.Add(task);
        await _db.SaveChangesAsync(cancellationToken);

        if (task.AssigneeId.HasValue)
        {
            var assignee = await _db.Employees.FindAsync([task.AssigneeId.Value], cancellationToken);
            if (assignee != null)
            {
                await _pushService.SendNotificationAsync(
                    assignee.UserId,
                    "Task Assigned",
                    $"A new task '{task.Title}' ({task.TaskCode}) has been created and assigned to you.",
                    $"/projects?taskId={task.Id}",
                    cancellationToken
                );
            }
        }

        return task.Id;
    }
}

public record UpdateTaskCommand(Guid TaskId, UpdateTaskRequest Request) : IRequest;

public class UpdateTaskCommandHandler : IRequestHandler<UpdateTaskCommand>
{
    private readonly IAppDbContext _db;
    private readonly IPushNotificationService _pushService;

    public UpdateTaskCommandHandler(IAppDbContext db, IPushNotificationService pushService)
    {
        _db = db;
        _pushService = pushService;
    }

    public async Task Handle(UpdateTaskCommand command, CancellationToken cancellationToken)
    {
        var task = await _db.Tasks.FindAsync([command.TaskId], cancellationToken)
            ?? throw new KeyNotFoundException("Task not found.");
        var req = command.Request;
        var oldAssigneeId = task.AssigneeId;

        task.Title = req.Title; task.Description = req.Description;
        task.Type = Enum.Parse<Domain.Enums.TaskType>(req.Type);
        task.Priority = Enum.Parse<Domain.Enums.TaskPriority>(req.Priority);
        task.Status = Enum.Parse<Domain.Enums.TaskStatusFlow>(req.Status);
        task.AssigneeId = req.AssigneeId; task.SprintId = req.SprintId;
        task.DueDate = req.DueDate; task.EstimatedHours = req.EstimatedHours;
        task.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);

        if (task.AssigneeId.HasValue && task.AssigneeId != oldAssigneeId)
        {
            var assignee = await _db.Employees.FindAsync([task.AssigneeId.Value], cancellationToken);
            if (assignee != null)
            {
                await _pushService.SendNotificationAsync(
                    assignee.UserId,
                    "Task Assigned",
                    $"Task '{task.Title}' ({task.TaskCode}) has been assigned to you.",
                    $"/projects?taskId={task.Id}",
                    cancellationToken
                );
            }
        }
    }
}

public record MoveTaskCommand(Guid TaskId, string Status) : IRequest;

public class MoveTaskCommandHandler : IRequestHandler<MoveTaskCommand>
{
    private readonly IAppDbContext _db;
    public MoveTaskCommandHandler(IAppDbContext db) => _db = db;

    public async Task Handle(MoveTaskCommand command, CancellationToken cancellationToken)
    {
        var task = await _db.Tasks.FindAsync([command.TaskId], cancellationToken)
            ?? throw new KeyNotFoundException("Task not found.");
        task.Status = Enum.Parse<Domain.Enums.TaskStatusFlow>(command.Status);
        task.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);
    }
}
