using System;
using System.Threading;
using System.Threading.Tasks;
using EmployeeMgmt.Application.Projects.DTOs;
using EmployeeMgmt.Domain.Entities;
using EmployeeMgmt.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Projects.Commands;

public record StartTimerCommand(Guid TaskId, Guid EmployeeId) : IRequest;
public record PauseTimerCommand(Guid TaskId, Guid EmployeeId) : IRequest;
public record StopTimerCommand(Guid TaskId, Guid EmployeeId, string? Description) : IRequest;

public class StartTimerCommandHandler : IRequestHandler<StartTimerCommand>
{
    private readonly IAppDbContext _db;
    public StartTimerCommandHandler(IAppDbContext db) => _db = db;

    public async Task Handle(StartTimerCommand command, CancellationToken cancellationToken)
    {
        // Verify task exists and is assigned to this employee
        var task = await _db.Tasks.FirstOrDefaultAsync(t => t.Id == command.TaskId, cancellationToken)
            ?? throw new KeyNotFoundException("Task not found.");

        if (task.AssigneeId != command.EmployeeId)
        {
            throw new InvalidOperationException("You can only start the timer for tasks assigned to you.");
        }

        // Check if there is any running timer for this employee
        var runningTimer = await _db.TaskTimers
            .Include(t => t.Task)
            .FirstOrDefaultAsync(t => t.EmployeeId == command.EmployeeId && t.IsRunning, cancellationToken);

        if (runningTimer != null)
        {
            if (runningTimer.TaskId != command.TaskId)
            {
                throw new InvalidOperationException($"A timer is already running on task {runningTimer.Task.TaskCode}. Please stop or pause it first.");
            }
            // Same task and already running, do nothing
            return;
        }

        // Find existing timer (paused)
        var timer = await _db.TaskTimers
            .FirstOrDefaultAsync(t => t.EmployeeId == command.EmployeeId && t.TaskId == command.TaskId, cancellationToken);

        if (timer != null)
        {
            timer.StartTime = DateTime.UtcNow;
            timer.IsRunning = true;
            timer.UpdatedAt = DateTime.UtcNow;
        }
        else
        {

            timer = new TaskTimer
            {
                TaskId = command.TaskId,
                EmployeeId = command.EmployeeId,
                StartTime = DateTime.UtcNow,
                IsRunning = true,
                AccumulatedSeconds = 0
            };
            _db.TaskTimers.Add(timer);
        }

        await _db.SaveChangesAsync(cancellationToken);
    }
}

public class PauseTimerCommandHandler : IRequestHandler<PauseTimerCommand>
{
    private readonly IAppDbContext _db;
    public PauseTimerCommandHandler(IAppDbContext db) => _db = db;

    public async Task Handle(PauseTimerCommand command, CancellationToken cancellationToken)
    {
        var timer = await _db.TaskTimers
            .FirstOrDefaultAsync(t => t.EmployeeId == command.EmployeeId && t.TaskId == command.TaskId, cancellationToken)
            ?? throw new KeyNotFoundException("Active timer not found for this task.");

        if (!timer.IsRunning || !timer.StartTime.HasValue)
        {
            return; // Already paused
        }

        var elapsedSeconds = (int)(DateTime.UtcNow - timer.StartTime.Value).TotalSeconds;
        timer.AccumulatedSeconds += elapsedSeconds;
        timer.StartTime = null;
        timer.IsRunning = false;
        timer.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);
    }
}

public class StopTimerCommandHandler : IRequestHandler<StopTimerCommand>
{
    private readonly IAppDbContext _db;
    public StopTimerCommandHandler(IAppDbContext db) => _db = db;

    public async Task Handle(StopTimerCommand command, CancellationToken cancellationToken)
    {
        var timer = await _db.TaskTimers
            .FirstOrDefaultAsync(t => t.EmployeeId == command.EmployeeId && t.TaskId == command.TaskId, cancellationToken)
            ?? throw new KeyNotFoundException("Active timer not found for this task.");

        var totalSeconds = timer.AccumulatedSeconds;
        if (timer.IsRunning && timer.StartTime.HasValue)
        {
            totalSeconds += (int)(DateTime.UtcNow - timer.StartTime.Value).TotalSeconds;
        }

        // Convert to decimal hours rounded to 2 decimal places
        decimal hours = Math.Round((decimal)totalSeconds / 3600m, 2);

        // Ensure we log at least 0.01 hours if any seconds are tracked
        if (totalSeconds > 0 && hours == 0)
        {
            hours = 0.01m;
        }

        if (hours > 0)
        {
            // Update Task actual hours
            var task = await _db.Tasks.FindAsync([command.TaskId], cancellationToken)
                ?? throw new KeyNotFoundException("Task not found.");
            
            task.ActualHours += hours;
            task.UpdatedAt = DateTime.UtcNow;

            // Create TimeLog entry
            var timeLog = new TimeLog
            {
                TaskId = command.TaskId,
                EmployeeId = command.EmployeeId,
                Date = DateTime.Today,
                Hours = hours,
                Description = command.Description ?? "Logged via timer",
                StartTime = timer.CreatedAt,
                EndTime = DateTime.UtcNow
            };
            _db.TimeLogs.Add(timeLog);
        }

        // Remove timer
        _db.TaskTimers.Remove(timer);
        await _db.SaveChangesAsync(cancellationToken);
    }
}
