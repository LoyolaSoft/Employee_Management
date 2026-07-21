using System;
using System.Collections.Generic;
using EmployeeMgmt.Domain.Enums;

namespace EmployeeMgmt.Domain.Entities;

public class ChatChannel : BaseEntity
{
    public string? Name { get; set; }
    public ChatType Type { get; set; }
    public Guid? ProjectId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public Project? Project { get; set; }
    public ICollection<ChannelMember> ChannelMembers { get; set; } = new List<ChannelMember>();
    public ICollection<ChatMessage> ChatMessages { get; set; } = new List<ChatMessage>();
}
