using System;
using EmployeeMgmt.Domain.Enums;

namespace EmployeeMgmt.Domain.Entities;

public class Attendance : BaseEntity
{
    public Guid EmployeeId { get; set; }
    public DateTime Date { get; set; }
    public DateTime? CheckInTime { get; set; }
    public DateTime? CheckOutTime { get; set; }
    public AttendanceStatus Status { get; set; }
    public string? CheckInGps { get; set; }
    public string? CheckOutGps { get; set; }
    public string? CheckInIp { get; set; }
    public string? CheckOutIp { get; set; }
    public decimal WorkHours { get; set; } = 0.00m;
    public decimal OvertimeHours { get; set; } = 0.00m;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public Employee Employee { get; set; } = null!;
}
