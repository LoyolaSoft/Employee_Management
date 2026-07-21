using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DepartmentsController : ControllerBase
{
    private readonly IAppDbContext _db;
    public DepartmentsController(IAppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var depts = await _db.Departments
            .Include(d => d.Manager)
            .Select(d => new
            {
                d.Id,
                d.Name,
                d.Description,
                d.ManagerId,
                ManagerName = d.Manager != null ? $"{d.Manager.FirstName} {d.Manager.LastName}" : null
            })
            .ToListAsync();
        return Ok(depts);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var dept = await _db.Departments
            .Include(d => d.Manager)
            .FirstOrDefaultAsync(d => d.Id == id);

        if (dept == null)
            return NotFound(new { message = "Department not found." });

        return Ok(new
        {
            dept.Id,
            dept.Name,
            dept.Description,
            dept.ManagerId,
            ManagerName = dept.Manager != null ? $"{dept.Manager.FirstName} {dept.Manager.LastName}" : null
        });
    }

    [HttpPost]
    [Authorize(Policy = "department:write")]
    public async Task<IActionResult> Create([FromBody] CreateDepartmentRequest request)
    {
        if (await _db.Departments.AnyAsync(d => d.Name == request.Name))
            return BadRequest(new { message = "Department name already exists." });

        var dept = new Department
        {
            Name = request.Name,
            Description = request.Description,
            ManagerId = request.ManagerId
        };

        _db.Departments.Add(dept);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = dept.Id }, dept);
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "department:write")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateDepartmentRequest request)
    {
        var dept = await _db.Departments.FindAsync(id);
        if (dept == null)
            return NotFound(new { message = "Department not found." });

        if (await _db.Departments.AnyAsync(d => d.Name == request.Name && d.Id != id))
            return BadRequest(new { message = "Department name already exists." });

        dept.Name = request.Name;
        dept.Description = request.Description;
        dept.ManagerId = request.ManagerId;
        dept.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = "department:write")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var dept = await _db.Departments.FindAsync(id);
        if (dept == null)
            return NotFound(new { message = "Department not found." });

        _db.Departments.Remove(dept);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public record CreateDepartmentRequest(string Name, string? Description, Guid? ManagerId);
public record UpdateDepartmentRequest(string Name, string? Description, Guid? ManagerId);
