using System;
using System.Collections.Generic;

namespace EmployeeMgmt.Domain.Entities;

public class Department : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public Guid? ManagerId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public User? Manager { get; set; }
    public ICollection<Employee> Employees { get; set; } = new List<Employee>();
}
