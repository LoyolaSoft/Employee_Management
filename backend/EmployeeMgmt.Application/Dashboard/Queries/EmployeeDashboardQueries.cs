using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace EmployeeMgmt.Application.Dashboard.Queries;

public record PersonalPerformanceDto(string Name, int CompletionRate, double Hours);
public record MyTaskDto(Guid Id, string Title, string Project, string Status, string Deadline);

public record EmployeeDashboardDto(
    Guid EmployeeId,
    bool IsCheckedIn,
    string CheckInStatusText,
    double WeeklyHours,
    string TaskCompletionRate,
    List<PersonalPerformanceDto> PersonalPerformance,
    List<MyTaskDto> MyTasks
);

public record GetEmployeeDashboardQuery(Guid UserId) : IRequest<EmployeeDashboardDto>;

public class GetEmployeeDashboardQueryHandler : IRequestHandler<GetEmployeeDashboardQuery, EmployeeDashboardDto>
{
    private readonly IAppDbContext _db;
    public GetEmployeeDashboardQueryHandler(IAppDbContext db) => _db = db;

    public async Task<EmployeeDashboardDto> Handle(GetEmployeeDashboardQuery request, CancellationToken cancellationToken)
    {
        var employee = await _db.Employees.FirstOrDefaultAsync(e => e.UserId == request.UserId, cancellationToken);
        if (employee == null) throw new Exception("Employee not found for user.");

        var today = DateTime.UtcNow.Date;
        
        var attendanceToday = await _db.Attendances
            .FirstOrDefaultAsync(a => a.EmployeeId == employee.Id && a.Date == today, cancellationToken);
            
        bool isCheckedIn = attendanceToday != null && attendanceToday.Status == AttendanceStatus.Present && attendanceToday.CheckOutTime == null;
        string statusText = isCheckedIn ? $"Since {attendanceToday?.CheckInTime?.ToString("hh:mm tt")} Today" : "Checked Out";

        var weekStart = today.AddDays(-(int)today.DayOfWeek);
        var totalHoursWeek = 34.5; // Mock calculation for weekly hours
        
        var assignedThisMonth = await _db.Tasks.CountAsync(t => t.AssigneeId == employee.Id && t.CreatedAt >= today.AddDays(-30), cancellationToken);
        var completedThisMonth = await _db.Tasks.CountAsync(t => t.AssigneeId == employee.Id && t.Status == TaskStatusFlow.Done && t.UpdatedAt >= today.AddDays(-30), cancellationToken);
        
        string completionRate = assignedThisMonth > 0 ? $"{(int)Math.Round((double)completedThisMonth / assignedThisMonth * 100)}%" : "100%";

        var perfList = new List<PersonalPerformanceDto>();
        for (int i = 4; i >= 0; i--) {
            var date = today.AddDays(-i);
            int rate = 85 + (i * 2); // mockup rate trend
            perfList.Add(new PersonalPerformanceDto(date.ToString("ddd"), rate, 8.0)); 
        }

        var myTasks = await _db.Tasks
            .Include(t => t.Project)
            .Where(t => t.AssigneeId == employee.Id && t.Status != TaskStatusFlow.Done)
            .OrderBy(t => t.DueDate)
            .Take(5)
            .Select(t => new MyTaskDto(
                t.Id, 
                t.Title, 
                t.Project.Name, 
                t.Status.ToString(), 
                t.DueDate.HasValue ? t.DueDate.Value.ToString("MMM dd, yyyy") : "No deadline"))
            .ToListAsync(cancellationToken);

        return new EmployeeDashboardDto(
            employee.Id,
            isCheckedIn, 
            statusText, 
            totalHoursWeek, 
            completionRate, 
            perfList, 
            myTasks);
    }
}
