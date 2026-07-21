using System;

namespace EmployeeMgmt.Domain.Entities;

public class LeaveType : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public int DefaultDaysPerYear { get; set; } = 0;
}
