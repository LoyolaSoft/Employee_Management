namespace EmployeeMgmt.Application.Employees.DTOs;

public record EmployeeDto(
    Guid Id,
    string EmployeeCode,
    string FirstName,
    string LastName,
    string Email,
    string? Phone,
    string? ProfilePhotoUrl,
    string Department,
    string Designation,
    string? ReportingManager,
    DateTime JoiningDate,
    decimal? Salary,
    string? Skills,
    bool IsActive);

public record CreateEmployeeRequest(
    string Email,
    string Password,
    string FirstName,
    string LastName,
    string? Phone,
    Guid DepartmentId,
    Guid DesignationId,
    Guid? ReportingManagerId,
    DateTime JoiningDate,
    decimal? Salary,
    string? Skills);

public record UpdateEmployeeRequest(
    string FirstName,
    string LastName,
    string? Phone,
    Guid DepartmentId,
    Guid DesignationId,
    Guid? ReportingManagerId,
    decimal? Salary,
    string? Skills,
    bool IsActive);
