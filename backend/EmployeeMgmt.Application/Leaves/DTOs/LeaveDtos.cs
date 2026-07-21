namespace EmployeeMgmt.Application.Leaves.DTOs;

public record LeaveRequestDto(
    Guid Id,
    string EmployeeName,
    string EmployeeCode,
    string LeaveType,
    DateTime StartDate,
    DateTime EndDate,
    decimal TotalDays,
    string Reason,
    string Status,
    string? ApprovedBy,
    DateTime CreatedAt);

public record CreateLeaveRequest(
    Guid LeaveTypeId,
    DateTime StartDate,
    DateTime EndDate,
    string Reason);

public record ApproveLeaveRequest(bool Approve, Guid ApproverId);
