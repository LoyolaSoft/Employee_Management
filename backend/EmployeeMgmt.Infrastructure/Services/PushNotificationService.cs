using System;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using WebPush;

namespace EmployeeMgmt.Infrastructure.Services;

public class PushNotificationService : IPushNotificationService
{
    private readonly IAppDbContext _db;
    private readonly IConfiguration _configuration;
    private readonly ILogger<PushNotificationService> _logger;

    public PushNotificationService(
        IAppDbContext db,
        IConfiguration configuration,
        ILogger<PushNotificationService> logger)
    {
        _db = db;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task SubscribeAsync(Guid userId, string endpoint, string p256dh, string auth, CancellationToken cancellationToken = default)
    {
        // Check if subscription already exists for this endpoint
        var existing = await _db.PushSubscriptions
            .FirstOrDefaultAsync(s => s.Endpoint == endpoint, cancellationToken);

        if (existing != null)
        {
            existing.UserId = userId;
            existing.P256dh = p256dh;
            existing.Auth = auth;
            existing.CreatedAt = DateTime.UtcNow;
        }
        else
        {
            var subscription = new EmployeeMgmt.Domain.Entities.PushSubscription
            {
                UserId = userId,
                Endpoint = endpoint,
                P256dh = p256dh,
                Auth = auth,
                CreatedAt = DateTime.UtcNow
            };
            _db.PushSubscriptions.Add(subscription);
        }

        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task SendNotificationAsync(Guid userId, string title, string message, string url, CancellationToken cancellationToken = default)
    {
        // 1. Save in-app notification in DB
        var notification = new Notification
        {
            UserId = userId,
            Title = title,
            Message = message,
            Url = url,
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        };
        _db.Notifications.Add(notification);
        await _db.SaveChangesAsync(cancellationToken);

        // 2. Fetch VAPID settings
        var subject = _configuration["VapidSettings:Subject"];
        var publicKey = _configuration["VapidSettings:PublicKey"];
        var privateKey = _configuration["VapidSettings:PrivateKey"];

        if (string.IsNullOrEmpty(subject) || string.IsNullOrEmpty(publicKey) || string.IsNullOrEmpty(privateKey))
        {
            _logger.LogWarning("VAPID settings are not fully configured. Skipping push notification sending.");
            return;
        }

        var vapidDetails = new VapidDetails(subject, publicKey, privateKey);

        // 3. Get all subscriptions for this user
        var subscriptions = await _db.PushSubscriptions
            .Where(s => s.UserId == userId)
            .ToListAsync(cancellationToken);

        if (!subscriptions.Any())
        {
            _logger.LogInformation("No push subscriptions found for user {UserId}", userId);
            return;
        }

        var webPushClient = new WebPushClient();
        var payload = JsonSerializer.Serialize(new
        {
            title = title,
            message = message,
            url = url
        });

        foreach (var sub in subscriptions)
        {
            var pushSubscription = new WebPush.PushSubscription(sub.Endpoint, sub.P256dh, sub.Auth);
            try
            {
                await webPushClient.SendNotificationAsync(pushSubscription, payload, vapidDetails);
                _logger.LogInformation("Push notification successfully sent to endpoint {Endpoint}", sub.Endpoint);
            }
            catch (WebPushException ex)
            {
                _logger.LogWarning(ex, "Failed to send push notification. Status: {StatusCode}", ex.StatusCode);
                
                // If subscription has expired or is no longer valid, delete it
                if (ex.StatusCode == System.Net.HttpStatusCode.Gone || ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                {
                    _logger.LogInformation("Deleting expired/invalid subscription {Id}", sub.Id);
                    _db.PushSubscriptions.Remove(sub);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Unexpected error sending push notification to endpoint {Endpoint}", sub.Endpoint);
            }
        }

        await _db.SaveChangesAsync(cancellationToken);
    }
}
