using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class LeaveTypesController : ControllerBase
{
    private readonly IAppDbContext _db;
    public LeaveTypesController(IAppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var list = await _db.LeaveTypes
            .Select(l => new { l.Id, l.Name, l.DefaultDaysPerYear })
            .ToListAsync();
        return Ok(list);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var item = await _db.LeaveTypes.FindAsync(id);
        if (item == null)
            return NotFound(new { message = "Leave type not found." });
        return Ok(item);
    }

    [HttpPost]
    [Authorize(Policy = "leave:manage")]
    public async Task<IActionResult> Create([FromBody] CreateLeaveTypeRequest request)
    {
        if (await _db.LeaveTypes.AnyAsync(l => l.Name == request.Name))
            return BadRequest(new { message = "Leave type name already exists." });

        var item = new LeaveType { Name = request.Name, DefaultDaysPerYear = request.DefaultDaysPerYear };
        _db.LeaveTypes.Add(item);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "leave:manage")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateLeaveTypeRequest request)
    {
        var item = await _db.LeaveTypes.FindAsync(id);
        if (item == null)
            return NotFound(new { message = "Leave type not found." });

        if (await _db.LeaveTypes.AnyAsync(l => l.Name == request.Name && l.Id != id))
            return BadRequest(new { message = "Leave type name already exists." });

        item.Name = request.Name;
        item.DefaultDaysPerYear = request.DefaultDaysPerYear;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = "leave:manage")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var item = await _db.LeaveTypes.FindAsync(id);
        if (item == null)
            return NotFound(new { message = "Leave type not found." });

        _db.LeaveTypes.Remove(item);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public record CreateLeaveTypeRequest(string Name, int DefaultDaysPerYear);
public record UpdateLeaveTypeRequest(string Name, int DefaultDaysPerYear);
