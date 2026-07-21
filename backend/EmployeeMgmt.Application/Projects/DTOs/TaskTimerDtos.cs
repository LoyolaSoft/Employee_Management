using System;

namespace EmployeeMgmt.Application.Projects.DTOs;

public record TaskTimerDto(
    Guid Id,
    Guid TaskId,
    string TaskTitle,
    string TaskCode,
    Guid EmployeeId,
    DateTime? StartTime,
    int AccumulatedSeconds,
    bool IsRunning,
    int TotalElapsedSeconds
);

public record StartTimerRequest(Guid EmployeeId);
public record PauseTimerRequest(Guid EmployeeId);
public record StopTimerRequest(Guid EmployeeId, string? Description);
