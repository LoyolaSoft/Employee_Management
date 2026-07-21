using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using EmployeeMgmt.Application.Common.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace EmployeeMgmt.WebApi.Hubs;

[Authorize]
public class ChatHub : Hub
{
    private readonly IAppDbContext _db;

    public ChatHub(IAppDbContext db)
    {
        _db = db;
    }

    public async Task JoinChannel(string channelId)
    {
        if (!Guid.TryParse(channelId, out var channelGuid))
            throw new HubException("Invalid channel ID.");

        var userIdClaim = Context.User?.FindFirst(ClaimTypes.NameIdentifier) ?? Context.User?.FindFirst("sub");
        if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out var userId))
            throw new HubException("Unauthorized.");

        var isMember = await _db.ChannelMembers.AnyAsync(cm => cm.ChannelId == channelGuid && cm.UserId == userId);
        if (!isMember)
            throw new HubException("You do not have access to this channel.");

        await Groups.AddToGroupAsync(Context.ConnectionId, channelId);
        await Clients.Group(channelId).SendAsync("UserJoined", Context.UserIdentifier ?? Context.ConnectionId);
    }

    public async Task LeaveChannel(string channelId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, channelId);
        await Clients.Group(channelId).SendAsync("UserLeft", Context.UserIdentifier ?? Context.ConnectionId);
    }
}
