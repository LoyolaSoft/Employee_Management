using System;
using System.Linq;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using EmployeeMgmt.Application.Common.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly IAppDbContext _db;
    private readonly IPushNotificationService _pushService;

    public NotificationsController(IAppDbContext db, IPushNotificationService pushService)
    {
        _db = db;
        _pushService = pushService;
    }

    private Guid GetCurrentUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier) ?? User.FindFirst("sub");
        if (claim == null || !Guid.TryParse(claim.Value, out var userId))
            throw new UnauthorizedAccessException("User is not authorized.");
        return userId;
    }

    [HttpPost("subscribe")]
    public async Task<IActionResult> Subscribe([FromBody] SubscribeRequest request, CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        await _pushService.SubscribeAsync(userId, request.Endpoint, request.P256dh, request.Auth, cancellationToken);
        return Ok(new { message = "Subscribed successfully." });
    }

    [HttpGet]
    public async Task<IActionResult> GetNotifications(CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        var notifications = await _db.Notifications
            .Where(n => n.UserId == userId)
            .OrderByDescending(n => n.CreatedAt)
            .Take(30)
            .Select(n => new
            {
                n.Id,
                n.Title,
                n.Message,
                n.Url,
                n.IsRead,
                n.CreatedAt
            })
            .ToListAsync(cancellationToken);

        var unreadCount = await _db.Notifications
            .CountAsync(n => n.UserId == userId && !n.IsRead, cancellationToken);

        return Ok(new { notifications, unreadCount });
    }

    [HttpPut("{id}/read")]
    public async Task<IActionResult> MarkAsRead(Guid id, CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        var notification = await _db.Notifications
            .FirstOrDefaultAsync(n => n.Id == id && n.UserId == userId, cancellationToken);

        if (notification == null)
            return NotFound();

        notification.IsRead = true;
        await _db.SaveChangesAsync(cancellationToken);

        return Ok(new { message = "Notification marked as read." });
    }

    [HttpPut("read-all")]
    public async Task<IActionResult> MarkAllAsRead(CancellationToken cancellationToken)
    {
        var userId = GetCurrentUserId();
        var notifications = await _db.Notifications
            .Where(n => n.UserId == userId && !n.IsRead)
            .ToListAsync(cancellationToken);

        foreach (var n in notifications)
        {
            n.IsRead = true;
        }

        await _db.SaveChangesAsync(cancellationToken);
        return Ok(new { message = "All notifications marked as read." });
    }
}

public record SubscribeRequest(string Endpoint, string P256dh, string Auth);
