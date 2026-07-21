using EmployeeMgmt.Application.Leaves.DTOs;
using EmployeeMgmt.Domain.Entities;
using EmployeeMgmt.Domain.Enums;
using EmployeeMgmt.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Leaves.Commands;

// ─── APPLY LEAVE ──────────────────────────────────────────────────────────────
public record ApplyLeaveCommand(Guid EmployeeId, CreateLeaveRequest Request) : IRequest<Guid>;

public class ApplyLeaveCommandHandler : IRequestHandler<ApplyLeaveCommand, Guid>
{
    private readonly IAppDbContext _db;
    private readonly IPushNotificationService _pushService;

    public ApplyLeaveCommandHandler(IAppDbContext db, IPushNotificationService pushService)
    {
        _db = db;
        _pushService = pushService;
    }

    public async Task<Guid> Handle(ApplyLeaveCommand command, CancellationToken cancellationToken)
    {
        var req = command.Request;
        var totalDays = (decimal)(req.EndDate.Date - req.StartDate.Date).TotalDays + 1;

        var leave = new LeaveRequest
        {
            EmployeeId = command.EmployeeId,
            LeaveTypeId = req.LeaveTypeId,
            StartDate = req.StartDate.Date,
            EndDate = req.EndDate.Date,
            TotalDays = totalDays,
            Reason = req.Reason,
            Status = LeaveStatus.Pending
        };

        _db.LeaveRequests.Add(leave);
        await _db.SaveChangesAsync(cancellationToken);

        // Fetch employee details to find reporting manager
        var employee = await _db.Employees
            .Include(e => e.ReportingManager)
            .Include(e => e.User)
            .FirstOrDefaultAsync(e => e.Id == command.EmployeeId, cancellationToken);

        if (employee != null)
        {
            var notifierId = employee.ReportingManager?.UserId;
            if (notifierId == null)
            {
                var hrRole = await _db.Roles.FirstOrDefaultAsync(r => r.Name == "HRManager" || r.Name == "Manager", cancellationToken);
                if (hrRole != null)
                {
                    var hrUser = await _db.Users.FirstOrDefaultAsync(u => u.RoleId == hrRole.Id, cancellationToken);
                    if (hrUser != null)
                    {
                        notifierId = hrUser.Id;
                    }
                }
            }

            if (notifierId.HasValue)
            {
                await _pushService.SendNotificationAsync(
                    notifierId.Value,
                    "Leave Request Applied",
                    $"{employee.User.FirstName} {employee.User.LastName} has applied for leave from {leave.StartDate:yyyy-MM-dd} to {leave.EndDate:yyyy-MM-dd}.",
                    "/leaves",
                    cancellationToken
                );
            }
        }

        return leave.Id;
    }
}

// ─── APPROVE/REJECT LEAVE ─────────────────────────────────────────────────────
public record ProcessLeaveCommand(Guid LeaveId, bool Approve, Guid ApproverId) : IRequest;

public class ProcessLeaveCommandHandler : IRequestHandler<ProcessLeaveCommand>
{
    private readonly IAppDbContext _db;
    private readonly IPushNotificationService _pushService;

    public ProcessLeaveCommandHandler(IAppDbContext db, IPushNotificationService pushService)
    {
        _db = db;
        _pushService = pushService;
    }

    public async Task Handle(ProcessLeaveCommand command, CancellationToken cancellationToken)
    {
        var leave = await _db.LeaveRequests.FindAsync([command.LeaveId], cancellationToken)
            ?? throw new KeyNotFoundException("Leave request not found.");

        if (leave.Status != LeaveStatus.Pending)
            throw new InvalidOperationException("Leave is already processed.");

        var approverUserId = command.ApproverId;
        var userExists = await _db.Users.AnyAsync(u => u.Id == approverUserId, cancellationToken);
        if (!userExists)
        {
            var approverEmployee = await _db.Employees.FirstOrDefaultAsync(e => e.Id == approverUserId, cancellationToken);
            if (approverEmployee != null)
            {
                approverUserId = approverEmployee.UserId;
            }
            else
            {
                throw new InvalidOperationException("Approver not found as User or Employee.");
            }
        }

        leave.Status = command.Approve ? LeaveStatus.Approved : LeaveStatus.Rejected;
        leave.ApprovedById = approverUserId;
        leave.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);

        var employee = await _db.Employees.FindAsync([leave.EmployeeId], cancellationToken);
        if (employee != null)
        {
            var statusStr = command.Approve ? "Approved" : "Rejected";
            await _pushService.SendNotificationAsync(
                employee.UserId,
                $"Leave Request {statusStr}",
                $"Your leave request from {leave.StartDate:yyyy-MM-dd} to {leave.EndDate:yyyy-MM-dd} has been {statusStr.ToLower()}.",
                "/leaves",
                cancellationToken
            );
        }
    }
}
