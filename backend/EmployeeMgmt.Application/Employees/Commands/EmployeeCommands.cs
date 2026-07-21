using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Application.Common.Interfaces.Authentication;
using EmployeeMgmt.Application.Employees.DTOs;
using EmployeeMgmt.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Employees.Commands;

// ─── CREATE ───────────────────────────────────────────────────────────────────
public record CreateEmployeeCommand(CreateEmployeeRequest Request) : IRequest<Guid>;

public class CreateEmployeeCommandHandler : IRequestHandler<CreateEmployeeCommand, Guid>
{
    private readonly IAppDbContext _db;
    private readonly IPasswordHasher _passwordHasher;

    public CreateEmployeeCommandHandler(IAppDbContext db, IPasswordHasher passwordHasher)
    {
        _db = db;
        _passwordHasher = passwordHasher;
    }

    public async Task<Guid> Handle(CreateEmployeeCommand command, CancellationToken cancellationToken)
    {
        var req = command.Request;

        if (await _db.Users.AnyAsync(u => u.Email == req.Email, cancellationToken))
            throw new InvalidOperationException("Email already exists.");

        var employeeRole = await _db.Roles.FirstOrDefaultAsync(r => r.Name == "Employee", cancellationToken)
            ?? throw new InvalidOperationException("Employee role not found. Please seed roles first.");

        var user = new User
        {
            Email = req.Email,
            PasswordHash = _passwordHasher.Hash(req.Password),
            FirstName = req.FirstName,
            LastName = req.LastName,
            RoleId = employeeRole.Id
        };
        _db.Users.Add(user);

        var lastCode = await _db.Employees
            .OrderByDescending(e => e.EmployeeCode)
            .Select(e => e.EmployeeCode)
            .FirstOrDefaultAsync(cancellationToken);

        int nextNum = 1;
        if (lastCode != null && lastCode.StartsWith("EMP") && int.TryParse(lastCode[3..], out int parsed))
            nextNum = parsed + 1;

        var employee = new Employee
        {
            UserId = user.Id,
            EmployeeCode = $"EMP{nextNum:D4}",
            Phone = req.Phone,
            DepartmentId = req.DepartmentId,
            DesignationId = req.DesignationId,
            ReportingManagerId = req.ReportingManagerId,
            JoiningDate = req.JoiningDate,
            Salary = req.Salary,
            Skills = req.Skills
        };
        _db.Employees.Add(employee);
        await _db.SaveChangesAsync(cancellationToken);

        return employee.Id;
    }
}

// ─── UPDATE ───────────────────────────────────────────────────────────────────
public record UpdateEmployeeCommand(Guid EmployeeId, UpdateEmployeeRequest Request) : IRequest;

public class UpdateEmployeeCommandHandler : IRequestHandler<UpdateEmployeeCommand>
{
    private readonly IAppDbContext _db;

    public UpdateEmployeeCommandHandler(IAppDbContext db) => _db = db;

    public async Task Handle(UpdateEmployeeCommand command, CancellationToken cancellationToken)
    {
        var employee = await _db.Employees
            .Include(e => e.User)
            .FirstOrDefaultAsync(e => e.Id == command.EmployeeId, cancellationToken)
            ?? throw new KeyNotFoundException("Employee not found.");

        var req = command.Request;
        employee.User.FirstName = req.FirstName;
        employee.User.LastName = req.LastName;
        employee.User.IsActive = req.IsActive;
        employee.User.UpdatedAt = DateTime.UtcNow;
        employee.Phone = req.Phone;
        employee.DepartmentId = req.DepartmentId;
        employee.DesignationId = req.DesignationId;
        employee.ReportingManagerId = req.ReportingManagerId;
        employee.Salary = req.Salary;
        employee.Skills = req.Skills;
        employee.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);
    }
}

// ─── DELETE ───────────────────────────────────────────────────────────────────
public record DeleteEmployeeCommand(Guid EmployeeId) : IRequest;

public class DeleteEmployeeCommandHandler : IRequestHandler<DeleteEmployeeCommand>
{
    private readonly IAppDbContext _db;

    public DeleteEmployeeCommandHandler(IAppDbContext db) => _db = db;

    public async Task Handle(DeleteEmployeeCommand command, CancellationToken cancellationToken)
    {
        var employee = await _db.Employees.FindAsync([command.EmployeeId], cancellationToken)
            ?? throw new KeyNotFoundException("Employee not found.");

        _db.Employees.Remove(employee);
        await _db.SaveChangesAsync(cancellationToken);
    }
}
