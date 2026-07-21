using EmployeeMgmt.Application.Attendance.Commands;
using EmployeeMgmt.Application.Attendance.DTOs;
using EmployeeMgmt.Application.Attendance.Queries;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using EmployeeMgmt.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AttendanceController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly IAppDbContext _db;

    public AttendanceController(IMediator mediator, IAppDbContext db)
    {
        _mediator = mediator;
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAttendance([FromQuery] Guid? employeeId, [FromQuery] DateTime? from, [FromQuery] DateTime? to)
    {
        var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value 
                     ?? User.FindFirst("sub")?.Value;

        if (!User.HasClaim("permission", "attendance:manage"))
        {
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
                return Unauthorized();

            var employee = await _db.Employees.FirstOrDefaultAsync(e => e.UserId == userId);
            if (employee == null)
                return Forbid();

            employeeId = employee.Id;
        }

        return Ok(await _mediator.Send(new GetAttendanceQuery(employeeId, from, to)));
    }

    [HttpGet("today-summary")]
    [Authorize(Policy = "attendance:manage")]
    public async Task<IActionResult> GetTodaySummary()
        => Ok(await _mediator.Send(new GetTodayAttendanceSummaryQuery()));

    [HttpPost("check-in")]
    public async Task<IActionResult> CheckIn([FromBody] CheckInRequest request)
    {
        try
        {
            if (!await IsValidEmployeeOrAdmin(request.EmployeeId))
                return Forbid();

            var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
            var id = await _mediator.Send(new CheckInCommand(request.EmployeeId, request.Gps, request.IpAddress ?? ip));
            return Ok(new { id, message = "Checked in successfully." });
        }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPost("check-out")]
    public async Task<IActionResult> CheckOut([FromBody] CheckOutRequest request)
    {
        try
        {
            if (!await IsValidEmployeeOrAdmin(request.EmployeeId))
                return Forbid();

            var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
            await _mediator.Send(new CheckOutCommand(request.EmployeeId, request.Gps, request.IpAddress ?? ip));
            return Ok(new { message = "Checked out successfully." });
        }
        catch (Exception ex) { return BadRequest(new { message = ex.Message }); }
    }

    private async Task<bool> IsValidEmployeeOrAdmin(Guid employeeId)
    {
        if (User.HasClaim("permission", "attendance:manage"))
            return true;

        var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value 
                     ?? User.FindFirst("sub")?.Value;
        if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
            return false;

        var employee = await _db.Employees.FirstOrDefaultAsync(e => e.UserId == userId);
        return employee != null && employee.Id == employeeId;
    }
}
