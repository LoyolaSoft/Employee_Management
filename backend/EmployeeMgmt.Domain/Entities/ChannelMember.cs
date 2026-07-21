using System;

namespace EmployeeMgmt.Domain.Entities;

public class ChannelMember
{
    public Guid ChannelId { get; set; }
    public Guid UserId { get; set; }
    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public ChatChannel Channel { get; set; } = null!;
    public User User { get; set; } = null!;
}
