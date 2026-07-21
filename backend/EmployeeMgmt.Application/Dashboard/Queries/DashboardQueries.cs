using EmployeeMgmt.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Dashboard.Queries;

public record DashboardSummaryDto(
    int TotalEmployees,
    int ActiveEmployees,
    int PresentToday,
    int AbsentToday,
    int PendingLeaveRequests,
    int ActiveProjects,
    int ActiveSprints,
    int TasksDueToday,
    int CompletedTasksThisWeek);

public record GetDashboardSummaryQuery : IRequest<DashboardSummaryDto>;

public class GetDashboardSummaryQueryHandler : IRequestHandler<GetDashboardSummaryQuery, DashboardSummaryDto>
{
    private readonly IAppDbContext _db;
    public GetDashboardSummaryQueryHandler(IAppDbContext db) => _db = db;

    public async Task<DashboardSummaryDto> Handle(GetDashboardSummaryQuery request, CancellationToken cancellationToken)
    {
        var today = DateTime.UtcNow.Date;
        var weekStart = today.AddDays(-(int)today.DayOfWeek);

        var totalEmployees = await _db.Employees.CountAsync(cancellationToken);
        var activeEmployees = await _db.Employees.CountAsync(e => e.User.IsActive, cancellationToken);
        var presentToday = await _db.Attendances.CountAsync(a => a.Date == today && a.Status == Domain.Enums.AttendanceStatus.Present, cancellationToken);
        var absentToday = totalEmployees - presentToday;
        var pendingLeaves = await _db.LeaveRequests.CountAsync(l => l.Status == Domain.Enums.LeaveStatus.Pending, cancellationToken);
        var activeProjects = await _db.Projects.CountAsync(p => p.Status == Domain.Enums.ProjectStatus.Active, cancellationToken);
        var activeSprints = await _db.Sprints.CountAsync(s => s.Status == Domain.Enums.SprintStatus.Active, cancellationToken);
        var tasksDueToday = await _db.Tasks.CountAsync(t => t.DueDate != null && t.DueDate.Value.Date == today && t.Status != Domain.Enums.TaskStatusFlow.Done, cancellationToken);
        var completedThisWeek = await _db.Tasks.CountAsync(t => t.Status == Domain.Enums.TaskStatusFlow.Done && t.UpdatedAt >= weekStart, cancellationToken);

        return new DashboardSummaryDto(
            totalEmployees, activeEmployees, presentToday, absentToday,
            pendingLeaves, activeProjects, activeSprints, tasksDueToday, completedThisWeek);
    }
}
