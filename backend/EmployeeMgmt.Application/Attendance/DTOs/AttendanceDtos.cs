namespace EmployeeMgmt.Application.Attendance.DTOs;

public record AttendanceDto(
    Guid Id,
    Guid EmployeeId,
    string EmployeeName,
    string EmployeeCode,
    DateTime Date,
    DateTime? CheckInTime,
    DateTime? CheckOutTime,
    string Status,
    decimal WorkHours,
    decimal OvertimeHours,
    string? CheckInGps,
    string? CheckInIp,
    string? CheckOutGps,
    string? CheckOutIp);

public record CheckInRequest(
    Guid EmployeeId,
    string? Gps,
    string? IpAddress);

public record CheckOutRequest(
    Guid EmployeeId,
    string? Gps,
    string? IpAddress);

public record AttendanceSummaryDto(
    int TotalPresent,
    int TotalAbsent,
    int TotalHalfDay,
    int TotalOnLeave,
    decimal TotalWorkHours,
    decimal TotalOvertimeHours);
