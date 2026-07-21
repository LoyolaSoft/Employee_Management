using EmployeeMgmt.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Common.Interfaces;

public interface IAppDbContext
{
    DbSet<Role> Roles { get; }
    DbSet<User> Users { get; }
    DbSet<Permission> Permissions { get; }
    DbSet<RolePermission> RolePermissions { get; }
    DbSet<MenuItem> MenuItems { get; }
    DbSet<RefreshToken> RefreshTokens { get; }
    DbSet<Department> Departments { get; }
    DbSet<Designation> Designations { get; }
    DbSet<Employee> Employees { get; }
    DbSet<EmployeeMgmt.Domain.Entities.Attendance> Attendances { get; }
    DbSet<LeaveType> LeaveTypes { get; }
    DbSet<LeaveRequest> LeaveRequests { get; }
    DbSet<Project> Projects { get; }
    DbSet<ProjectMember> ProjectMembers { get; }
    DbSet<Sprint> Sprints { get; }
    DbSet<ProjectTask> Tasks { get; }
    DbSet<TaskComment> TaskComments { get; }
    DbSet<TimeLog> TimeLogs { get; }
    DbSet<TaskTimer> TaskTimers { get; }
    DbSet<ChatChannel> ChatChannels { get; }
    DbSet<ChannelMember> ChannelMembers { get; }
    DbSet<ChatMessage> ChatMessages { get; }
    DbSet<AuditLog> AuditLogs { get; }
    DbSet<Notification> Notifications { get; }
    DbSet<PushSubscription> PushSubscriptions { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
