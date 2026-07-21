using System;

namespace EmployeeMgmt.Domain.Entities;

public class TaskComment : BaseEntity
{
    public Guid TaskId { get; set; }
    public Guid UserId { get; set; }
    public string CommentText { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public ProjectTask Task { get; set; } = null!;
    public User User { get; set; } = null!;
}
