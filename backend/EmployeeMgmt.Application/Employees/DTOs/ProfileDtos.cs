namespace EmployeeMgmt.Application.Employees.DTOs;

public record UpdateProfileInfoRequest(string FirstName, string LastName, string? Phone);

public record ChangePasswordRequest(string CurrentPassword, string NewPassword);
