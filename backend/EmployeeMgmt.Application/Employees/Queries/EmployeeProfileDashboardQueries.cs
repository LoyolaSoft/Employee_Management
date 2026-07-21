using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace EmployeeMgmt.Application.Employees.Queries;

public record ProfilePerformanceDto(string Name, int Completed, int Assigned);
public record ProfileTaskDto(Guid Id, string Title, string Project, string Status);

public record EmployeeProfileDashboardDto(
    Guid Id,
    string Name,
    string Role,
    string Department,
    string Email,
    string Phone,
    string Location,
    string Status,
    string JoinDate,
    string Tenure,
    string Performance,
    List<ProfilePerformanceDto> RecentPerformance,
    List<ProfileTaskDto> CurrentTasks
);

public record GetEmployeeProfileDashboardQuery(Guid EmployeeId) : IRequest<EmployeeProfileDashboardDto>;

public class GetEmployeeProfileDashboardQueryHandler : IRequestHandler<GetEmployeeProfileDashboardQuery, EmployeeProfileDashboardDto>
{
    private readonly IAppDbContext _db;
    public GetEmployeeProfileDashboardQueryHandler(IAppDbContext db) => _db = db;

    public async Task<EmployeeProfileDashboardDto> Handle(GetEmployeeProfileDashboardQuery request, CancellationToken cancellationToken)
    {
        var employee = await _db.Employees
            .Include(e => e.User)
            .Include(e => e.Department)
            .Include(e => e.Designation)
            .FirstOrDefaultAsync(e => e.Id == request.EmployeeId, cancellationToken);

        if (employee == null) throw new Exception("Employee not found.");

        var today = DateTime.UtcNow.Date;
        var attendanceToday = await _db.Attendances
            .FirstOrDefaultAsync(a => a.EmployeeId == employee.Id && a.Date == today, cancellationToken);
            
        string status = attendanceToday != null && attendanceToday.Status == AttendanceStatus.Present && attendanceToday.CheckOutTime == null 
            ? "Checked In" : "Checked Out";

        var tenureSpan = today - employee.JoiningDate.Date;
        double years = tenureSpan.TotalDays / 365.25;
        string tenureStr = years >= 1 ? $"{years:F1} yrs" : $"{(int)(tenureSpan.TotalDays / 30)} mos";

        var perfList = new List<ProfilePerformanceDto>();
        for (int i = 3; i >= 0; i--) {
            var weekStart = today.AddDays(-(i * 7 + (int)today.DayOfWeek));
            var weekEnd = weekStart.AddDays(6);
            var completed = await _db.Tasks.CountAsync(t => t.AssigneeId == employee.Id && t.Status == TaskStatusFlow.Done && t.UpdatedAt >= weekStart && t.UpdatedAt <= weekEnd, cancellationToken);
            var assigned = await _db.Tasks.CountAsync(t => t.AssigneeId == employee.Id && t.DueDate >= weekStart && t.DueDate <= weekEnd, cancellationToken);
            perfList.Add(new ProfilePerformanceDto($"Week {4-i}", completed, assigned));
        }

        var currentTasks = await _db.Tasks
            .Include(t => t.Project)
            .Where(t => t.AssigneeId == employee.Id && t.Status != TaskStatusFlow.Done)
            .OrderByDescending(t => t.Priority)
            .Take(5)
            .Select(t => new ProfileTaskDto(t.Id, t.Title, t.Project.Name, t.Status.ToString()))
            .ToListAsync(cancellationToken);

        int totalAssigned = await _db.Tasks.CountAsync(t => t.AssigneeId == employee.Id, cancellationToken);
        int totalCompleted = await _db.Tasks.CountAsync(t => t.AssigneeId == employee.Id && t.Status == TaskStatusFlow.Done, cancellationToken);
        string overallPerf = totalAssigned > 0 ? $"{(int)Math.Round((double)totalCompleted / totalAssigned * 100)}%" : "100%";

        return new EmployeeProfileDashboardDto(
            employee.Id,
            $"{employee.User.FirstName} {employee.User.LastName}",
            employee.Designation?.Title ?? "N/A",
            employee.Department?.Name ?? "N/A",
            employee.User.Email,
            employee.Phone ?? "N/A",
            "Head Office", // Mocking Location as it's not in entity
            status,
            employee.JoiningDate.ToString("MMM dd, yyyy"),
            tenureStr,
            overallPerf,
            perfList,
            currentTasks
        );
    }
}
