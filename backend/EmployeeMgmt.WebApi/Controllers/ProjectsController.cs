using EmployeeMgmt.Application.Projects.Commands;
using EmployeeMgmt.Application.Projects.DTOs;
using EmployeeMgmt.Application.Projects.Queries;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using EmployeeMgmt.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ProjectsController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly IAppDbContext _db;
    public ProjectsController(IMediator mediator, IAppDbContext db)
    {
        _mediator = mediator;
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? status)
        => Ok(await _mediator.Send(new GetProjectsQuery(status)));

    [HttpPost]
    [Authorize(Policy = "project:write")]
    public async Task<IActionResult> Create([FromBody] CreateProjectRequest request)
    {
        try
        {
            var id = await _mediator.Send(new CreateProjectCommand(request));
            return Ok(new { id });
        }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "project:write")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateProjectRequest request)
    {
        try { await _mediator.Send(new UpdateProjectCommand(id, request)); return NoContent(); }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpPost("{id}/members")]
    [Authorize(Policy = "project:write")]
    public async Task<IActionResult> AddMember(Guid id, [FromBody] AddProjectMemberRequest request)
    {
        try { await _mediator.Send(new AddProjectMemberCommand(id, request)); return Ok(new { message = "Member added." }); }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpGet("{projectId}/members")]
    public async Task<IActionResult> GetMembers(Guid projectId)
    {
        var members = await _db.ProjectMembers
            .Include(m => m.Employee).ThenInclude(e => e.User)
            .Where(m => m.ProjectId == projectId)
            .Select(m => new
            {
                EmployeeId = m.EmployeeId,
                EmployeeCode = m.Employee.EmployeeCode,
                FirstName = m.Employee.User.FirstName,
                LastName = m.Employee.User.LastName,
                Email = m.Employee.User.Email,
                Role = m.Role.ToString()
            })
            .ToListAsync();
        return Ok(members);
    }

    // ── Sprints ────────────────────────────────────────────────────────────────
    [HttpGet("{projectId}/sprints")]
    public async Task<IActionResult> GetSprints(Guid projectId)
        => Ok(await _mediator.Send(new GetSprintsQuery(projectId)));

    [HttpPost("{projectId}/sprints")]
    [Authorize(Policy = "sprint:create")]
    public async Task<IActionResult> CreateSprint(Guid projectId, [FromBody] CreateSprintRequest request)
    {
        var id = await _mediator.Send(new CreateSprintCommand(projectId, request));
        return Ok(new { id });
    }

    [HttpPut("sprints/{sprintId}")]
    [Authorize(Policy = "sprint:edit")]
    public async Task<IActionResult> UpdateSprint(Guid sprintId, [FromBody] UpdateSprintRequest request)
    {
        try { await _mediator.Send(new UpdateSprintCommand(sprintId, request)); return NoContent(); }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    // ── Tasks ─────────────────────────────────────────────────────────────────
    [HttpGet("{projectId}/tasks")]
    public async Task<IActionResult> GetTasks(Guid projectId, [FromQuery] Guid? sprintId, [FromQuery] string? status, [FromQuery] Guid? assigneeId)
        => Ok(await _mediator.Send(new GetTasksQuery(projectId, sprintId, status, assigneeId)));

    [HttpGet("tasks/{taskId}")]
    public async Task<IActionResult> GetTask(Guid taskId)
    {
        try { return Ok(await _mediator.Send(new GetTaskByIdQuery(taskId))); }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpPost("tasks")]
    public async Task<IActionResult> CreateTask([FromBody] CreateTaskRequest request, [FromQuery] Guid? reporterId)
    {
        try
        {
            var userIdStr = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value 
                         ?? User.FindFirst("sub")?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userGuid))
                return Unauthorized();

            var employee = await _db.Employees.FirstOrDefaultAsync(e => e.UserId == userGuid);
            if (employee == null)
            {
                return Forbid();
            }

            Guid resolvedReporterId;
            if (!User.HasClaim("permission", "project:write"))
            {
                resolvedReporterId = employee.Id;
            }
            else
            {
                resolvedReporterId = reporterId ?? employee.Id;
            }

            if (!await UserHasProjectAccess(request.ProjectId))
                return Forbid();

            var id = await _mediator.Send(new CreateTaskCommand(request, resolvedReporterId));
            return Ok(new { id });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpPut("tasks/{taskId}")]
    public async Task<IActionResult> UpdateTask(Guid taskId, [FromBody] UpdateTaskRequest request)
    {
        try 
        { 
            var task = await _db.Tasks.FindAsync(taskId);
            if (task == null) return NotFound(new { message = "Task not found." });

            if (!await UserHasProjectAccess(task.ProjectId))
                return Forbid();

            await _mediator.Send(new UpdateTaskCommand(taskId, request)); 
            return NoContent(); 
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpPatch("tasks/{taskId}/move")]
    public async Task<IActionResult> MoveTask(Guid taskId, [FromBody] MoveTaskRequest request)
    {
        try 
        { 
            var task = await _db.Tasks.FindAsync(taskId);
            if (task == null) return NotFound(new { message = "Task not found." });

            if (!await UserHasProjectAccess(task.ProjectId))
                return Forbid();

            await _mediator.Send(new MoveTaskCommand(taskId, request.Status)); 
            return Ok(new { message = "Task moved." }); 
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    // ── Task Timers ────────────────────────────────────────────────────────────
    [HttpGet("tasks/active-timer")]
    public async Task<IActionResult> GetActiveTimer([FromQuery] Guid employeeId)
    {
        var timer = await _mediator.Send(new GetActiveTimerQuery(employeeId));
        return Ok(timer);
    }

    [HttpGet("tasks/{taskId}/timer")]
    public async Task<IActionResult> GetTaskTimer(Guid taskId, [FromQuery] Guid employeeId)
    {
        var timer = await _mediator.Send(new GetTaskTimerQuery(taskId, employeeId));
        return Ok(timer);
    }

    [HttpPost("tasks/{taskId}/timer/start")]
    public async Task<IActionResult> StartTimer(Guid taskId, [FromBody] StartTimerRequest request)
    {
        try
        {
            await _mediator.Send(new StartTimerCommand(taskId, request.EmployeeId));
            return Ok(new { message = "Timer started successfully." });
        }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpPost("tasks/{taskId}/timer/pause")]
    public async Task<IActionResult> PauseTimer(Guid taskId, [FromBody] PauseTimerRequest request)
    {
        try
        {
            await _mediator.Send(new PauseTimerCommand(taskId, request.EmployeeId));
            return Ok(new { message = "Timer paused successfully." });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpPost("tasks/{taskId}/timer/stop")]
    public async Task<IActionResult> StopTimer(Guid taskId, [FromBody] StopTimerRequest request)
    {
        try
        {
            await _mediator.Send(new StopTimerCommand(taskId, request.EmployeeId, request.Description));
            return Ok(new { message = "Timer stopped and time logged successfully." });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpGet("tasks/{taskId}/time-logs")]
    public async Task<IActionResult> GetTaskTimeLogs(Guid taskId)
    {
        var logs = await _db.TimeLogs
            .Include(l => l.Employee).ThenInclude(e => e.User)
            .Where(l => l.TaskId == taskId)
            .OrderByDescending(l => l.CreatedAt)
            .Select(l => new
            {
                l.Id,
                l.Date,
                l.Hours,
                l.Description,
                EmployeeName = $"{l.Employee.User.FirstName} {l.Employee.User.LastName}",
                l.CreatedAt
            })
            .ToListAsync();
        return Ok(logs);
    }

    [HttpGet("time-logs")]
    public async Task<IActionResult> GetTimeLogs([FromQuery] Guid? employeeId, [FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate)
    {
        var query = _db.TimeLogs
            .Include(l => l.Employee).ThenInclude(e => e.User)
            .Include(l => l.Task)
            .AsQueryable();

        if (employeeId.HasValue)
        {
            query = query.Where(l => l.EmployeeId == employeeId.Value);
        }

        if (startDate.HasValue)
        {
            query = query.Where(l => l.Date >= startDate.Value.Date);
        }

        if (endDate.HasValue)
        {
            query = query.Where(l => l.Date <= endDate.Value.Date);
        }

        var logs = await query
            .OrderByDescending(l => l.Date)
            .ThenByDescending(l => l.CreatedAt)
            .Select(l => new
            {
                l.Id,
                l.TaskId,
                TaskTitle = l.Task.Title,
                TaskCode = l.Task.TaskCode,
                ProjectId = l.Task.ProjectId,
                l.EmployeeId,
                EmployeeName = $"{l.Employee.User.FirstName} {l.Employee.User.LastName}",
                l.Date,
                l.Hours,
                l.Description,
                l.CreatedAt
            })
            .ToListAsync();

        return Ok(logs);
    }

    [HttpPost("tasks/{taskId}/time-logs")]
    public async Task<IActionResult> LogTime(Guid taskId, [FromBody] LogTimeRequest request)
    {
        try
        {
            var task = await _db.Tasks.FindAsync(taskId);
            if (task == null) return NotFound(new { message = "Task not found." });

            if (!await UserHasProjectAccess(task.ProjectId))
                return Forbid();

            var timeLog = new EmployeeMgmt.Domain.Entities.TimeLog
            {
                Id = Guid.NewGuid(),
                TaskId = taskId,
                EmployeeId = request.EmployeeId,
                Date = request.Date.Date,
                Hours = request.Hours,
                Description = request.Description ?? "Logged manually",
                CreatedAt = DateTime.UtcNow
            };

            task.ActualHours += request.Hours;
            task.UpdatedAt = DateTime.UtcNow;

            _db.TimeLogs.Add(timeLog);
            await _db.SaveChangesAsync();

            return Ok(new { message = "Time logged successfully." });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    private async Task<bool> UserHasProjectAccess(Guid projectId)
    {
        if (User.IsInRole("SuperAdmin") || 
            User.IsInRole("ProjectManager") || 
            User.HasClaim("permission", "project:write") ||
            User.HasClaim("permission", "task:edit") ||
            User.HasClaim(c => c.Type.EndsWith("role") && (c.Value == "SuperAdmin" || c.Value == "ProjectManager")) ||
            User.HasClaim(c => c.Type.EndsWith("permission") && c.Value == "task:edit"))
            return true;

        var userIdStr = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value 
                     ?? User.FindFirst("sub")?.Value;
        if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            return false;

        // Check if the user is the Project Manager of this project
        var project = await _db.Projects.FindAsync(projectId);
        if (project != null && project.ProjectManagerId == userId)
            return true;

        var employee = await _db.Employees.FirstOrDefaultAsync(e => e.UserId == userId);
        if (employee == null)
            return false;

        // Check if the user is a member of the project
        if (await _db.ProjectMembers.AnyAsync(m => m.ProjectId == projectId && m.EmployeeId == employee.Id))
            return true;

        // Check if the user is assigned to any task in this project
        if (await _db.Tasks.AnyAsync(t => t.ProjectId == projectId && t.AssigneeId == employee.Id))
            return true;

        // Check if the user is the reporter of any task in this project
        if (await _db.Tasks.AnyAsync(t => t.ProjectId == projectId && t.ReporterId == employee.Id))
            return true;

        return false;
    }
}

public class LogTimeRequest
{
    public Guid EmployeeId { get; set; }
    public DateTime Date { get; set; }
    public decimal Hours { get; set; }
    public string? Description { get; set; }
}
