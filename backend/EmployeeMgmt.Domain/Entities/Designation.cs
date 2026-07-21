using System;

namespace EmployeeMgmt.Domain.Entities;

public class Designation : BaseEntity
{
    public string Title { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
