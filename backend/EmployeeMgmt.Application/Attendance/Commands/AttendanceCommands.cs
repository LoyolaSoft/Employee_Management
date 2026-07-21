using EmployeeMgmt.Application.Attendance.DTOs;
using EmployeeMgmt.Domain.Entities;
using EmployeeMgmt.Domain.Enums;
using EmployeeMgmt.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Attendance.Commands;

// ─── CHECK IN ─────────────────────────────────────────────────────────────────
public record CheckInCommand(Guid EmployeeId, string? Gps, string? IpAddress) : IRequest<Guid>;

public class CheckInCommandHandler : IRequestHandler<CheckInCommand, Guid>
{
    private readonly IAppDbContext _db;
    public CheckInCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Guid> Handle(CheckInCommand request, CancellationToken cancellationToken)
    {
        var today = DateTime.UtcNow.Date;
        var existing = await _db.Attendances
            .FirstOrDefaultAsync(a => a.EmployeeId == request.EmployeeId && a.Date == today, cancellationToken);

        if (existing != null)
            throw new InvalidOperationException("Already checked in today.");

        var attendance = new Domain.Entities.Attendance
        {
            EmployeeId = request.EmployeeId,
            Date = today,
            CheckInTime = DateTime.UtcNow,
            Status = AttendanceStatus.Present,
            CheckInGps = request.Gps,
            CheckInIp = request.IpAddress
        };

        _db.Attendances.Add(attendance);
        await _db.SaveChangesAsync(cancellationToken);
        return attendance.Id;
    }
}

// ─── CHECK OUT ────────────────────────────────────────────────────────────────
public record CheckOutCommand(Guid EmployeeId, string? Gps, string? IpAddress) : IRequest;

public class CheckOutCommandHandler : IRequestHandler<CheckOutCommand>
{
    private readonly IAppDbContext _db;
    public CheckOutCommandHandler(IAppDbContext db) => _db = db;

    public async Task Handle(CheckOutCommand request, CancellationToken cancellationToken)
    {
        var attendance = await _db.Attendances
            .OrderByDescending(a => a.Date)
            .FirstOrDefaultAsync(a => a.EmployeeId == request.EmployeeId && a.CheckOutTime == null, cancellationToken)
            ?? throw new KeyNotFoundException("No active check-in found for this employee.");

        if (attendance.CheckOutTime != null)
            throw new InvalidOperationException("Already checked out today.");

        attendance.CheckOutTime = DateTime.UtcNow;
        attendance.CheckOutGps = request.Gps;
        attendance.CheckOutIp = request.IpAddress;
        attendance.UpdatedAt = DateTime.UtcNow;

        if (attendance.CheckInTime.HasValue)
        {
            var hours = (decimal)(attendance.CheckOutTime.Value - attendance.CheckInTime.Value).TotalHours;
            attendance.WorkHours = Math.Round(hours, 2);
            attendance.OvertimeHours = Math.Round(Math.Max(0, hours - 8), 2);
        }

        await _db.SaveChangesAsync(cancellationToken);
    }
}
