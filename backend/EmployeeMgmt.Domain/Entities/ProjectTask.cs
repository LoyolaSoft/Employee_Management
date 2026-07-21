using System;
using System.Collections.Generic;
using EmployeeMgmt.Domain.Enums;

namespace EmployeeMgmt.Domain.Entities;

public class ProjectTask : BaseEntity
{
    public Guid ProjectId { get; set; }
    public Guid? SprintId { get; set; }
    public Guid? EpicId { get; set; }
    public Guid? ParentTaskId { get; set; }
    public string TaskCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public TaskType Type { get; set; }
    public TaskPriority Priority { get; set; } = TaskPriority.Medium;
    public TaskStatusFlow Status { get; set; } = TaskStatusFlow.Backlog;
    public Guid? AssigneeId { get; set; }
    public Guid ReporterId { get; set; }
    public DateTime? DueDate { get; set; }
    public decimal EstimatedHours { get; set; } = 0.00m;
    public decimal ActualHours { get; set; } = 0.00m;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public Project Project { get; set; } = null!;
    public Sprint? Sprint { get; set; }
    public ProjectTask? ParentTask { get; set; }
    public Employee? Assignee { get; set; }
    public Employee Reporter { get; set; } = null!;

    public ICollection<ProjectTask> Subtasks { get; set; } = new List<ProjectTask>();
    public ICollection<TaskComment> Comments { get; set; } = new List<TaskComment>();
    public ICollection<TimeLog> TimeLogs { get; set; } = new List<TimeLog>();
}
