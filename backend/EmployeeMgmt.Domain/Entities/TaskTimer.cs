using System;

namespace EmployeeMgmt.Domain.Entities;

public class TaskTimer : BaseEntity
{
    public Guid TaskId { get; set; }
    public Guid EmployeeId { get; set; }
    public DateTime? StartTime { get; set; }
    public int AccumulatedSeconds { get; set; }
    public bool IsRunning { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public ProjectTask Task { get; set; } = null!;
    public Employee Employee { get; set; } = null!;
}
