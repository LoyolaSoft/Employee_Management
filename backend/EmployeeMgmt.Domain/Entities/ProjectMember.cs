using System;
using EmployeeMgmt.Domain.Enums;

namespace EmployeeMgmt.Domain.Entities;

public class ProjectMember
{
    public Guid ProjectId { get; set; }
    public Guid EmployeeId { get; set; }
    public ProjectRole Role { get; set; }
    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public Project Project { get; set; } = null!;
    public Employee Employee { get; set; } = null!;
}
