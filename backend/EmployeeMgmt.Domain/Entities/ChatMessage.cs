using System;

namespace EmployeeMgmt.Domain.Entities;

public class ChatMessage : BaseEntity
{
    public Guid ChannelId { get; set; }
    public Guid SenderId { get; set; }
    public string Message { get; set; } = string.Empty;
    public string? AttachmentUrl { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Guid? ReplyToMessageId { get; set; }
    public bool IsEdited { get; set; }
    public bool IsDeleted { get; set; }

    // Navigation
    public ChatChannel Channel { get; set; } = null!;
    public User Sender { get; set; } = null!;
    public ChatMessage? ReplyToMessage { get; set; }
}
