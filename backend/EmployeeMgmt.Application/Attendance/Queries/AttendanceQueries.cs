using EmployeeMgmt.Application.Attendance.DTOs;
using EmployeeMgmt.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Attendance.Queries;

public record GetAttendanceQuery(Guid? EmployeeId, DateTime? From, DateTime? To) : IRequest<List<AttendanceDto>>;

public class GetAttendanceQueryHandler : IRequestHandler<GetAttendanceQuery, List<AttendanceDto>>
{
    private readonly IAppDbContext _db;
    public GetAttendanceQueryHandler(IAppDbContext db) => _db = db;

    public async Task<List<AttendanceDto>> Handle(GetAttendanceQuery request, CancellationToken cancellationToken)
    {
        var query = _db.Attendances
            .Include(a => a.Employee).ThenInclude(e => e.User)
            .AsQueryable();

        if (request.EmployeeId.HasValue)
            query = query.Where(a => a.EmployeeId == request.EmployeeId);

        if (request.From.HasValue)
            query = query.Where(a => a.Date >= request.From.Value.Date);

        if (request.To.HasValue)
            query = query.Where(a => a.Date <= request.To.Value.Date);

        return await query.OrderByDescending(a => a.Date).Select(a => new AttendanceDto(
            a.Id, a.EmployeeId,
            a.Employee.User.FirstName + " " + a.Employee.User.LastName,
            a.Employee.EmployeeCode, a.Date,
            a.CheckInTime, a.CheckOutTime, a.Status.ToString(),
            a.WorkHours, a.OvertimeHours, a.CheckInGps, a.CheckInIp,
            a.CheckOutGps, a.CheckOutIp
        )).ToListAsync(cancellationToken);
    }
}

public record GetTodayAttendanceSummaryQuery : IRequest<AttendanceSummaryDto>;

public class GetTodayAttendanceSummaryQueryHandler : IRequestHandler<GetTodayAttendanceSummaryQuery, AttendanceSummaryDto>
{
    private readonly IAppDbContext _db;
    public GetTodayAttendanceSummaryQueryHandler(IAppDbContext db) => _db = db;

    public async Task<AttendanceSummaryDto> Handle(GetTodayAttendanceSummaryQuery request, CancellationToken cancellationToken)
    {
        var today = DateTime.UtcNow.Date;
        var records = await _db.Attendances.Where(a => a.Date == today).ToListAsync(cancellationToken);

        return new AttendanceSummaryDto(
            records.Count(a => a.Status == Domain.Enums.AttendanceStatus.Present),
            records.Count(a => a.Status == Domain.Enums.AttendanceStatus.Absent),
            records.Count(a => a.Status == Domain.Enums.AttendanceStatus.HalfDay),
            records.Count(a => a.Status == Domain.Enums.AttendanceStatus.OnLeave),
            records.Sum(a => a.WorkHours),
            records.Sum(a => a.OvertimeHours));
    }
}
