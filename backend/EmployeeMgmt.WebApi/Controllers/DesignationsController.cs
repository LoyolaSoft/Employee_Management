using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DesignationsController : ControllerBase
{
    private readonly IAppDbContext _db;
    public DesignationsController(IAppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var list = await _db.Designations
            .Select(d => new { d.Id, d.Title, d.CreatedAt })
            .ToListAsync();
        return Ok(list);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var item = await _db.Designations.FindAsync(id);
        if (item == null)
            return NotFound(new { message = "Designation not found." });
        return Ok(item);
    }

    [HttpPost]
    [Authorize(Policy = "designation:write")]
    public async Task<IActionResult> Create([FromBody] CreateDesignationRequest request)
    {
        if (await _db.Designations.AnyAsync(d => d.Title == request.Title))
            return BadRequest(new { message = "Designation title already exists." });

        var item = new Designation { Title = request.Title };
        _db.Designations.Add(item);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "designation:write")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateDesignationRequest request)
    {
        var item = await _db.Designations.FindAsync(id);
        if (item == null)
            return NotFound(new { message = "Designation not found." });

        if (await _db.Designations.AnyAsync(d => d.Title == request.Title && d.Id != id))
            return BadRequest(new { message = "Designation title already exists." });

        item.Title = request.Title;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = "designation:write")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var item = await _db.Designations.FindAsync(id);
        if (item == null)
            return NotFound(new { message = "Designation not found." });

        _db.Designations.Remove(item);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public record CreateDesignationRequest(string Title);
public record UpdateDesignationRequest(string Title);
