using EmployeeMgmt.Application.Leaves.DTOs;
using EmployeeMgmt.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Leaves.Queries;

public record GetLeaveRequestsQuery(Guid? EmployeeId, string? Status) : IRequest<List<LeaveRequestDto>>;

public class GetLeaveRequestsQueryHandler : IRequestHandler<GetLeaveRequestsQuery, List<LeaveRequestDto>>
{
    private readonly IAppDbContext _db;
    public GetLeaveRequestsQueryHandler(IAppDbContext db) => _db = db;

    public async Task<List<LeaveRequestDto>> Handle(GetLeaveRequestsQuery request, CancellationToken cancellationToken)
    {
        var query = _db.LeaveRequests
            .Include(l => l.Employee).ThenInclude(e => e.User)
            .Include(l => l.LeaveType)
            .Include(l => l.ApprovedBy)
            .AsQueryable();

        if (request.EmployeeId.HasValue)
            query = query.Where(l => l.EmployeeId == request.EmployeeId);

        if (!string.IsNullOrWhiteSpace(request.Status) && Enum.TryParse<Domain.Enums.LeaveStatus>(request.Status, out var status))
            query = query.Where(l => l.Status == status);

        return await query.OrderByDescending(l => l.CreatedAt).Select(l => new LeaveRequestDto(
            l.Id,
            l.Employee.User.FirstName + " " + l.Employee.User.LastName,
            l.Employee.EmployeeCode,
            l.LeaveType.Name,
            l.StartDate, l.EndDate, l.TotalDays, l.Reason,
            l.Status.ToString(),
            l.ApprovedBy != null ? l.ApprovedBy.FirstName + " " + l.ApprovedBy.LastName : null,
            l.CreatedAt
        )).ToListAsync(cancellationToken);
    }
}
