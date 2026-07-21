using EmployeeMgmt.Application.Leaves.Commands;
using EmployeeMgmt.Application.Leaves.DTOs;
using EmployeeMgmt.Application.Leaves.Queries;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EmployeeMgmt.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class LeavesController : ControllerBase
{
    private readonly IMediator _mediator;
    public LeavesController(IMediator mediator) => _mediator = mediator;

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] Guid? employeeId, [FromQuery] string? status)
        => Ok(await _mediator.Send(new GetLeaveRequestsQuery(employeeId, status)));

    [HttpPost("apply")]
    public async Task<IActionResult> Apply([FromQuery] Guid employeeId, [FromBody] CreateLeaveRequest request)
    {
        var id = await _mediator.Send(new ApplyLeaveCommand(employeeId, request));
        return Ok(new { id, message = "Leave request submitted." });
    }

    [HttpPost("{id}/process")]
    [Authorize(Policy = "leave:manage")]
    public async Task<IActionResult> Process(Guid id, [FromBody] ApproveLeaveRequest request)
    {
        try
        {
            await _mediator.Send(new ProcessLeaveCommand(id, request.Approve, request.ApproverId));
            return Ok(new { message = request.Approve ? "Leave approved." : "Leave rejected." });
        }
        catch (Exception ex) { return BadRequest(new { message = ex.Message }); }
    }
}
