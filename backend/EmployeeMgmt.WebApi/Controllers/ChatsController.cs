using System.Security.Claims;
using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Domain.Entities;
using EmployeeMgmt.Domain.Enums;
using EmployeeMgmt.WebApi.Hubs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ChatsController : ControllerBase
{
    private readonly IAppDbContext _db;
    private readonly IHubContext<ChatHub> _hubContext;

    public ChatsController(IAppDbContext db, IHubContext<ChatHub> hubContext)
    {
        _db = db;
        _hubContext = hubContext;
    }

    private Guid GetCurrentUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier) ?? User.FindFirst("sub");
        if (claim == null || !Guid.TryParse(claim.Value, out var userId))
            throw new UnauthorizedAccessException("User is not authorized.");
        return userId;
    }

    [HttpGet("channels")]
    public async Task<IActionResult> GetUserChannels()
    {
        var userId = GetCurrentUserId();

        var channels = await _db.ChannelMembers
            .Where(cm => cm.UserId == userId)
            .Select(cm => cm.Channel)
            .Select(c => new
            {
                c.Id,
                c.Name,
                c.Type,
                c.ProjectId,
                c.CreatedAt
            })
            .ToListAsync();

        return Ok(channels);
    }

    [HttpGet("channels/{channelId}/messages")]
    public async Task<IActionResult> GetChannelMessages(Guid channelId)
    {
        var userId = GetCurrentUserId();

        // Verify user is a member of the channel
        var isMember = await _db.ChannelMembers.AnyAsync(cm => cm.ChannelId == channelId && cm.UserId == userId);
        if (!isMember)
            return Forbid();

        var messages = await _db.ChatMessages
            .Include(m => m.Sender)
            .Include(m => m.ReplyToMessage)
                .ThenInclude(r => r!.Sender)
            .Where(m => m.ChannelId == channelId)
            .OrderBy(m => m.CreatedAt)
            .Select(m => new
            {
                m.Id,
                m.ChannelId,
                m.SenderId,
                SenderName = $"{m.Sender.FirstName} {m.Sender.LastName}",
                m.Message,
                m.AttachmentUrl,
                m.ReplyToMessageId,
                ReplyToSenderName = m.ReplyToMessage != null ? $"{m.ReplyToMessage.Sender.FirstName} {m.ReplyToMessage.Sender.LastName}" : null,
                ReplyToMessageText = m.ReplyToMessage != null ? (m.ReplyToMessage.IsDeleted ? "This message was deleted" : m.ReplyToMessage.Message) : null,
                m.IsEdited,
                m.IsDeleted,
                m.CreatedAt
            })
            .ToListAsync();

        return Ok(messages);
    }

    [HttpPost("channels")]
    public async Task<IActionResult> CreateChannel([FromBody] CreateChannelRequest request)
    {
        var userId = GetCurrentUserId();

        var channel = new ChatChannel
        {
            Name = request.Name,
            Type = Enum.Parse<ChatType>(request.Type),
            ProjectId = request.ProjectId
        };

        _db.ChatChannels.Add(channel);
        await _db.SaveChangesAsync();

        // Add creator as member
        _db.ChannelMembers.Add(new ChannelMember { ChannelId = channel.Id, UserId = userId });

        // Add additional members if any
        if (request.MemberIds != null)
        {
            var userIds = await _db.Employees
                .Where(e => request.MemberIds.Contains(e.Id))
                .Select(e => e.UserId)
                .ToListAsync();

            foreach (var uId in userIds.Where(id => id != userId))
            {
                _db.ChannelMembers.Add(new ChannelMember { ChannelId = channel.Id, UserId = uId });
            }
        }

        await _db.SaveChangesAsync();

        return Ok(new { channel.Id, channel.Name, channel.Type, channel.ProjectId });
    }

    [HttpPost("channels/{channelId}/messages")]
    public async Task<IActionResult> SendMessage(Guid channelId, [FromBody] SendMessageRequest request)
    {
        var userId = GetCurrentUserId();

        var isMember = await _db.ChannelMembers.AnyAsync(cm => cm.ChannelId == channelId && cm.UserId == userId);
        if (!isMember)
            return Forbid();

        var sender = await _db.Users.FindAsync(userId);
        if (sender == null)
            return Unauthorized();

        var message = new ChatMessage
        {
            ChannelId = channelId,
            SenderId = userId,
            Message = request.Message,
            AttachmentUrl = request.AttachmentUrl,
            ReplyToMessageId = request.ReplyToMessageId
        };

        _db.ChatMessages.Add(message);
        await _db.SaveChangesAsync();

        // Populate reply details if any
        string? replyToSenderName = null;
        string? replyToMessageText = null;
        if (message.ReplyToMessageId.HasValue)
        {
            var replyMsg = await _db.ChatMessages
                .Include(r => r.Sender)
                .FirstOrDefaultAsync(r => r.Id == message.ReplyToMessageId.Value);
            if (replyMsg != null)
            {
                replyToSenderName = $"{replyMsg.Sender.FirstName} {replyMsg.Sender.LastName}";
                replyToMessageText = replyMsg.IsDeleted ? "This message was deleted" : replyMsg.Message;
            }
        }

        var response = new
        {
            message.Id,
            message.ChannelId,
            message.SenderId,
            SenderName = $"{sender.FirstName} {sender.LastName}",
            message.Message,
            message.AttachmentUrl,
            message.ReplyToMessageId,
            ReplyToSenderName = replyToSenderName,
            ReplyToMessageText = replyToMessageText,
            message.IsEdited,
            message.IsDeleted,
            message.CreatedAt
        };

        // Notify client via SignalR
        await _hubContext.Clients.Group(channelId.ToString()).SendAsync("ReceiveMessage", response);

        return Ok(response);
    }

    [HttpPut("messages/{messageId}")]
    public async Task<IActionResult> EditMessage(Guid messageId, [FromBody] EditMessageRequest request)
    {
        var userId = GetCurrentUserId();

        var message = await _db.ChatMessages
            .Include(m => m.Sender)
            .FirstOrDefaultAsync(m => m.Id == messageId);

        if (message == null)
            return NotFound();

        if (message.SenderId != userId)
            return Forbid();

        if (message.IsDeleted)
            return BadRequest("Cannot edit a deleted message.");

        message.Message = request.Message;
        message.IsEdited = true;

        await _db.SaveChangesAsync();

        var response = new
        {
            message.Id,
            message.ChannelId,
            message.Message,
            message.IsEdited
        };

        await _hubContext.Clients.Group(message.ChannelId.ToString()).SendAsync("MessageEdited", response);

        return Ok(response);
    }

    [HttpDelete("messages/{messageId}")]
    public async Task<IActionResult> DeleteMessage(Guid messageId)
    {
        var userId = GetCurrentUserId();

        var message = await _db.ChatMessages
            .FirstOrDefaultAsync(m => m.Id == messageId);

        if (message == null)
            return NotFound();

        if (message.SenderId != userId)
            return Forbid();

        message.IsDeleted = true;
        message.Message = "This message was deleted";
        message.AttachmentUrl = null;

        await _db.SaveChangesAsync();

        var response = new
        {
            message.Id,
            message.ChannelId,
            message.IsDeleted
        };

        await _hubContext.Clients.Group(message.ChannelId.ToString()).SendAsync("MessageDeleted", response);

        return Ok(response);
    }
}

public record CreateChannelRequest(string? Name, string Type, Guid? ProjectId, List<Guid>? MemberIds);
public record SendMessageRequest(string Message, string? AttachmentUrl, Guid? ReplyToMessageId);
public record EditMessageRequest(string Message);
