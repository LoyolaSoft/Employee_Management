using System.Security.Claims;
using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Domain.Entities;
using EmployeeMgmt.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ReportsController : ControllerBase
{
    private readonly IAppDbContext _db;

    public ReportsController(IAppDbContext db)
    {
        _db = db;
    }

    private Guid GetCurrentUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier) ?? User.FindFirst("sub");
        if (claim == null || !Guid.TryParse(claim.Value, out var userId))
            throw new UnauthorizedAccessException("User is not authorized.");
        return userId;
    }

    private async Task<(Guid? EmployeeId, bool HasReportAccess)> GetCurrentUserContext()
    {
        var userId = GetCurrentUserId();
        var employee = await _db.Employees.FirstOrDefaultAsync(e => e.UserId == userId);
        var hasReportAccess = User.HasClaim("permission", "report:read");
        return (employee?.Id, hasReportAccess);
    }

    [HttpGet("tasks")]
    public async Task<IActionResult> GetTasksReport(
        [FromQuery] Guid? employeeId,
        [FromQuery] Guid? projectId,
        [FromQuery] DateTime? startDate,
        [FromQuery] DateTime? endDate)
    {
        var (currentEmpId, hasReportAccess) = await GetCurrentUserContext();
        if (!hasReportAccess)
        {
            employeeId = currentEmpId; // Employees can only see their own tasks
        }

        var query = _db.Tasks
            .Include(t => t.Project)
            .Include(t => t.Assignee).ThenInclude(e => e!.User)
            .Include(t => t.Reporter).ThenInclude(e => e.User)
            .AsQueryable();

        if (employeeId.HasValue)
        {
            query = query.Where(t => t.AssigneeId == employeeId.Value);
        }

        if (projectId.HasValue)
        {
            query = query.Where(t => t.ProjectId == projectId.Value);
        }

        if (startDate.HasValue)
        {
            query = query.Where(t => t.DueDate >= startDate.Value || t.CreatedAt >= startDate.Value);
        }

        if (endDate.HasValue)
        {
            query = query.Where(t => (t.DueDate <= endDate.Value) || t.CreatedAt <= endDate.Value);
        }

        var data = await query.OrderByDescending(t => t.CreatedAt)
            .Select(t => new
            {
                t.Id,
                t.TaskCode,
                t.Title,
                t.Description,
                Type = t.Type.ToString(),
                Priority = t.Priority.ToString(),
                Status = t.Status.ToString(),
                Assignee = t.Assignee != null ? $"{t.Assignee.User.FirstName} {t.Assignee.User.LastName}" : "Unassigned",
                Reporter = $"{t.Reporter.User.FirstName} {t.Reporter.User.LastName}",
                Project = t.Project.Name,
                t.DueDate,
                t.EstimatedHours,
                t.ActualHours,
                t.CreatedAt
            })
            .ToListAsync();

        return Ok(data);
    }

    [HttpGet("attendance")]
    public async Task<IActionResult> GetAttendanceReport(
        [FromQuery] Guid? employeeId,
        [FromQuery] Guid? departmentId,
        [FromQuery] DateTime? startDate,
        [FromQuery] DateTime? endDate)
    {
        var (currentEmpId, hasReportAccess) = await GetCurrentUserContext();
        if (!hasReportAccess)
        {
            employeeId = currentEmpId; // Employees can only see their own attendance
            departmentId = null;
        }

        var query = _db.Attendances
            .Include(a => a.Employee).ThenInclude(e => e.User)
            .Include(a => a.Employee).ThenInclude(e => e.Department)
            .AsQueryable();

        if (employeeId.HasValue)
        {
            query = query.Where(a => a.EmployeeId == employeeId.Value);
        }

        if (departmentId.HasValue)
        {
            query = query.Where(a => a.Employee.DepartmentId == departmentId.Value);
        }

        if (startDate.HasValue)
        {
            var start = startDate.Value.Date;
            query = query.Where(a => a.Date >= start);
        }

        if (endDate.HasValue)
        {
            var end = endDate.Value.Date;
            query = query.Where(a => a.Date <= end);
        }

        var data = await query.OrderByDescending(a => a.Date)
            .Select(a => new
            {
                a.Id,
                EmployeeName = $"{a.Employee.User.FirstName} {a.Employee.User.LastName}",
                EmployeeCode = a.Employee.EmployeeCode,
                Department = a.Employee.Department.Name,
                Date = a.Date.ToString("yyyy-MM-dd"),
                CheckInTime = a.CheckInTime,
                CheckOutTime = a.CheckOutTime,
                Status = a.Status.ToString(),
                a.WorkHours,
                a.OvertimeHours,
                CheckInLocation = string.IsNullOrEmpty(a.CheckInGps) ? a.CheckInIp : a.CheckInGps,
                CheckOutLocation = string.IsNullOrEmpty(a.CheckOutGps) ? a.CheckOutIp : a.CheckOutGps
            })
            .ToListAsync();

        return Ok(data);
    }

    [HttpGet("leaves")]
    public async Task<IActionResult> GetLeavesReport(
        [FromQuery] Guid? employeeId,
        [FromQuery] Guid? departmentId,
        [FromQuery] DateTime? startDate,
        [FromQuery] DateTime? endDate)
    {
        var (currentEmpId, hasReportAccess) = await GetCurrentUserContext();
        if (!hasReportAccess)
        {
            employeeId = currentEmpId; // Employees can only see their own leaves
            departmentId = null;
        }

        var query = _db.LeaveRequests
            .Include(l => l.Employee).ThenInclude(e => e.User)
            .Include(l => l.Employee).ThenInclude(e => e.Department)
            .Include(l => l.LeaveType)
            .AsQueryable();

        if (employeeId.HasValue)
        {
            query = query.Where(l => l.EmployeeId == employeeId.Value);
        }

        if (departmentId.HasValue)
        {
            query = query.Where(l => l.Employee.DepartmentId == departmentId.Value);
        }

        if (startDate.HasValue)
        {
            query = query.Where(l => l.StartDate >= startDate.Value);
        }

        if (endDate.HasValue)
        {
            query = query.Where(l => l.EndDate <= endDate.Value);
        }

        var data = await query.OrderByDescending(l => l.StartDate)
            .Select(l => new
            {
                l.Id,
                EmployeeName = $"{l.Employee.User.FirstName} {l.Employee.User.LastName}",
                EmployeeCode = l.Employee.EmployeeCode,
                Department = l.Employee.Department.Name,
                LeaveType = l.LeaveType.Name,
                StartDate = l.StartDate.ToString("yyyy-MM-dd"),
                EndDate = l.EndDate.ToString("yyyy-MM-dd"),
                l.TotalDays,
                Status = l.Status.ToString(),
                l.Reason
            })
            .ToListAsync();

        return Ok(data);
    }

    [HttpGet("employees")]
    public async Task<IActionResult> GetEmployeesReport(
        [FromQuery] Guid? departmentId,
        [FromQuery] Guid? designationId)
    {
        var (currentEmpId, hasReportAccess) = await GetCurrentUserContext();
        if (!hasReportAccess)
        {
            return Forbid();
        }

        var query = _db.Employees
            .Include(e => e.User)
            .Include(e => e.Department)
            .Include(e => e.Designation)
            .AsQueryable();

        if (departmentId.HasValue)
        {
            query = query.Where(e => e.DepartmentId == departmentId.Value);
        }

        if (designationId.HasValue)
        {
            query = query.Where(e => e.DesignationId == designationId.Value);
        }

        var data = await query.OrderBy(e => e.EmployeeCode)
            .Select(e => new
            {
                e.Id,
                e.EmployeeCode,
                Name = $"{e.User.FirstName} {e.User.LastName}",
                e.User.Email,
                Department = e.Department.Name,
                Designation = e.Designation.Title,
                e.Phone,
                JoiningDate = e.JoiningDate.ToString("yyyy-MM-dd"),
                Salary = e.Salary.HasValue ? e.Salary.Value : 0,
                IsActive = e.User.IsActive ? "Active" : "Inactive"
            })
            .ToListAsync();

        return Ok(data);
    }

    [HttpGet("timesheets")]
    public async Task<IActionResult> GetTimesheetsReport(
        [FromQuery] Guid? employeeId,
        [FromQuery] Guid? projectId,
        [FromQuery] DateTime? startDate,
        [FromQuery] DateTime? endDate)
    {
        var (currentEmpId, hasReportAccess) = await GetCurrentUserContext();
        if (!hasReportAccess)
        {
            employeeId = currentEmpId; // Employees can only see their own timesheets
        }

        var query = _db.TimeLogs
            .Include(l => l.Employee).ThenInclude(e => e.User)
            .Include(l => l.Employee).ThenInclude(e => e.Department)
            .Include(l => l.Task).ThenInclude(t => t.Project)
            .AsQueryable();

        if (employeeId.HasValue)
        {
            query = query.Where(l => l.EmployeeId == employeeId.Value);
        }

        if (projectId.HasValue)
        {
            query = query.Where(l => l.Task.ProjectId == projectId.Value);
        }

        if (startDate.HasValue)
        {
            query = query.Where(l => l.Date >= startDate.Value.Date);
        }

        if (endDate.HasValue)
        {
            query = query.Where(l => l.Date <= endDate.Value.Date);
        }

        var data = await query.OrderByDescending(l => l.Date)
            .ThenByDescending(l => l.CreatedAt)
            .Select(l => new
            {
                l.Id,
                EmployeeName = $"{l.Employee.User.FirstName} {l.Employee.User.LastName}",
                EmployeeCode = l.Employee.EmployeeCode,
                Department = l.Employee.Department.Name,
                ProjectName = l.Task.Project.Name,
                ProjectCode = l.Task.Project.Code,
                TaskCode = l.Task.TaskCode,
                TaskTitle = l.Task.Title,
                Date = l.Date.ToString("yyyy-MM-dd"),
                Hours = l.Hours,
                Description = l.Description ?? "No description",
                CreatedAt = l.CreatedAt
            })
            .ToListAsync();

        return Ok(data);
    }
}
