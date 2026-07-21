using EmployeeMgmt.Application.Dashboard.Queries;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EmployeeMgmt.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly IMediator _mediator;
    public DashboardController(IMediator mediator) => _mediator = mediator;

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary()
        => Ok(await _mediator.Send(new GetDashboardSummaryQuery()));

    [HttpGet("admin")]
    public async Task<IActionResult> GetAdminDashboard()
        => Ok(await _mediator.Send(new GetAdminDashboardQuery()));

    [HttpGet("employee/me")]
    public async Task<IActionResult> GetEmployeeDashboard()
    {
        var userIdStr = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value 
                     ?? User.FindFirst("sub")?.Value 
                     ?? User.Claims.FirstOrDefault(c => c.Type == "id" || c.Type == "uid")?.Value;
        if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId)) 
            return Unauthorized(new { message = "User ID not found in token claims." });
        return Ok(await _mediator.Send(new GetEmployeeDashboardQuery(userId)));
    }
}
