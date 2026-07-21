using EmployeeMgmt.Application.Employees.DTOs;
using EmployeeMgmt.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Employees.Queries;

// ─── GET ALL ──────────────────────────────────────────────────────────────────
public record GetEmployeesQuery(string? Search, Guid? DepartmentId, bool? IsActive) : IRequest<List<EmployeeDto>>;

public class GetEmployeesQueryHandler : IRequestHandler<GetEmployeesQuery, List<EmployeeDto>>
{
    private readonly IAppDbContext _db;
    public GetEmployeesQueryHandler(IAppDbContext db) => _db = db;

    public async Task<List<EmployeeDto>> Handle(GetEmployeesQuery request, CancellationToken cancellationToken)
    {
        var query = _db.Employees
            .Include(e => e.User)
            .Include(e => e.Department)
            .Include(e => e.Designation)
            .Include(e => e.ReportingManager).ThenInclude(m => m!.User)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Search))
            query = query.Where(e => e.User.FirstName.Contains(request.Search)
                || e.User.LastName.Contains(request.Search)
                || e.User.Email.Contains(request.Search)
                || e.EmployeeCode.Contains(request.Search));

        if (request.DepartmentId.HasValue)
            query = query.Where(e => e.DepartmentId == request.DepartmentId);

        if (request.IsActive.HasValue)
            query = query.Where(e => e.User.IsActive == request.IsActive);

        return await query.Select(e => new EmployeeDto(
            e.Id, e.EmployeeCode, e.User.FirstName, e.User.LastName, e.User.Email,
            e.Phone, e.ProfilePhotoUrl, e.Department.Name, e.Designation.Title,
            e.ReportingManager != null ? e.ReportingManager.User.FirstName + " " + e.ReportingManager.User.LastName : null,
            e.JoiningDate, e.Salary, e.Skills, e.User.IsActive
        )).ToListAsync(cancellationToken);
    }
}

// ─── GET BY ID ────────────────────────────────────────────────────────────────
public record GetEmployeeByIdQuery(Guid EmployeeId) : IRequest<EmployeeDto>;

public class GetEmployeeByIdQueryHandler : IRequestHandler<GetEmployeeByIdQuery, EmployeeDto>
{
    private readonly IAppDbContext _db;
    public GetEmployeeByIdQueryHandler(IAppDbContext db) => _db = db;

    public async Task<EmployeeDto> Handle(GetEmployeeByIdQuery request, CancellationToken cancellationToken)
    {
        var e = await _db.Employees
            .Include(e => e.User)
            .Include(e => e.Department)
            .Include(e => e.Designation)
            .Include(e => e.ReportingManager).ThenInclude(m => m!.User)
            .FirstOrDefaultAsync(e => e.Id == request.EmployeeId, cancellationToken)
            ?? throw new KeyNotFoundException("Employee not found.");

        return new EmployeeDto(
            e.Id, e.EmployeeCode, e.User.FirstName, e.User.LastName, e.User.Email,
            e.Phone, e.ProfilePhotoUrl, e.Department.Name, e.Designation.Title,
            e.ReportingManager != null ? e.ReportingManager.User.FirstName + " " + e.ReportingManager.User.LastName : null,
            e.JoiningDate, e.Salary, e.Skills, e.User.IsActive);
    }
}
