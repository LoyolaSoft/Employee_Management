using System;
using System.Threading;
using System.Threading.Tasks;
using EmployeeMgmt.Application.Projects.DTOs;
using EmployeeMgmt.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Projects.Queries;

public record GetActiveTimerQuery(Guid EmployeeId) : IRequest<TaskTimerDto?>;
public record GetTaskTimerQuery(Guid TaskId, Guid EmployeeId) : IRequest<TaskTimerDto?>;

public class GetActiveTimerQueryHandler : IRequestHandler<GetActiveTimerQuery, TaskTimerDto?>
{
    private readonly IAppDbContext _db;
    public GetActiveTimerQueryHandler(IAppDbContext db) => _db = db;

    public async Task<TaskTimerDto?> Handle(GetActiveTimerQuery request, CancellationToken cancellationToken)
    {
        var timer = await _db.TaskTimers
            .Include(t => t.Task)
            .FirstOrDefaultAsync(t => t.EmployeeId == request.EmployeeId && t.IsRunning, cancellationToken);

        if (timer == null)
            return null;

        var totalSeconds = timer.AccumulatedSeconds;
        if (timer.IsRunning && timer.StartTime.HasValue)
        {
            totalSeconds += (int)(DateTime.UtcNow - timer.StartTime.Value).TotalSeconds;
        }

        return new TaskTimerDto(
            timer.Id,
            timer.TaskId,
            timer.Task.Title,
            timer.Task.TaskCode,
            timer.EmployeeId,
            timer.StartTime,
            timer.AccumulatedSeconds,
            timer.IsRunning,
            totalSeconds
        );
    }
}

public class GetTaskTimerQueryHandler : IRequestHandler<GetTaskTimerQuery, TaskTimerDto?>
{
    private readonly IAppDbContext _db;
    public GetTaskTimerQueryHandler(IAppDbContext db) => _db = db;

    public async Task<TaskTimerDto?> Handle(GetTaskTimerQuery request, CancellationToken cancellationToken)
    {
        var timer = await _db.TaskTimers
            .Include(t => t.Task)
            .FirstOrDefaultAsync(t => t.EmployeeId == request.EmployeeId && t.TaskId == request.TaskId, cancellationToken);

        if (timer == null)
            return null;

        var totalSeconds = timer.AccumulatedSeconds;
        if (timer.IsRunning && timer.StartTime.HasValue)
        {
            totalSeconds += (int)(DateTime.UtcNow - timer.StartTime.Value).TotalSeconds;
        }

        return new TaskTimerDto(
            timer.Id,
            timer.TaskId,
            timer.Task.Title,
            timer.Task.TaskCode,
            timer.EmployeeId,
            timer.StartTime,
            timer.AccumulatedSeconds,
            timer.IsRunning,
            totalSeconds
        );
    }
}
