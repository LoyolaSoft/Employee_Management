using System;
using System.Threading;
using System.Threading.Tasks;

namespace EmployeeMgmt.Application.Common.Interfaces;

public interface IPushNotificationService
{
    Task SubscribeAsync(Guid userId, string endpoint, string p256dh, string auth, CancellationToken cancellationToken = default);
    Task SendNotificationAsync(Guid userId, string title, string message, string url, CancellationToken cancellationToken = default);
}
