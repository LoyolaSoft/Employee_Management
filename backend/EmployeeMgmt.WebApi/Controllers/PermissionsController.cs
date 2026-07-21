using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace EmployeeMgmt.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PermissionsController : ControllerBase
{
    private readonly IAppDbContext _db;

    public PermissionsController(IAppDbContext db)
    {
        _db = db;
    }

    [HttpGet("matrix")]
    public async Task<IActionResult> GetMatrix()
    {
        var roles = await _db.Roles
            .Select(r => new { r.Id, r.Name, r.Description, r.IsProjectRole })
            .ToListAsync();

        var permissions = await _db.Permissions
            .Select(p => new { p.Id, p.Name, p.Group, p.Description })
            .ToListAsync();

        var rolePermissions = await _db.RolePermissions
            .ToListAsync();

        // Build the matrix dictionary
        var matrix = new Dictionary<string, Dictionary<string, bool>>();

        foreach (var role in roles)
        {
            var roleMatrix = new Dictionary<string, bool>();
            foreach (var perm in permissions)
            {
                var hasPermission = rolePermissions.Any(rp => rp.RoleId == role.Id && rp.PermissionId == perm.Id);
                roleMatrix[perm.Name] = hasPermission;
            }
            matrix[role.Name] = roleMatrix;
        }

        return Ok(new
        {
            roles = roles.Select(r => new { r.Name, r.IsProjectRole }),
            permissions = permissions.Select(p => new { p.Name, p.Group, p.Description }),
            matrix = matrix
        });
    }

    [HttpPost("matrix")]
    [Authorize(Policy = "permissions:manage")]
    public async Task<IActionResult> UpdateMatrix([FromBody] Dictionary<string, Dictionary<string, bool>> matrix)
    {
        if (matrix == null)
            return BadRequest(new { message = "Matrix cannot be null." });

        var roles = await _db.Roles.ToListAsync();
        var permissions = await _db.Permissions.ToListAsync();

        // Clear existing role permissions
        var existing = await _db.RolePermissions.ToListAsync();
        _db.RolePermissions.RemoveRange(existing);
        await _db.SaveChangesAsync();

        // Create new role permissions
        foreach (var roleName in matrix.Keys)
        {
            var role = roles.FirstOrDefault(r => r.Name == roleName);
            if (role == null) continue;

            // SuperAdmin is always all true (cannot be stripped of permissions)
            if (role.Name == "SuperAdmin")
            {
                foreach (var perm in permissions)
                {
                    _db.RolePermissions.Add(new RolePermission { RoleId = role.Id, PermissionId = perm.Id });
                }
                continue;
            }

            var roleMatrix = matrix[roleName];
            foreach (var permName in roleMatrix.Keys)
            {
                if (roleMatrix[permName])
                {
                    var perm = permissions.FirstOrDefault(p => p.Name == permName);
                    if (perm != null)
                    {
                        _db.RolePermissions.Add(new RolePermission { RoleId = role.Id, PermissionId = perm.Id });
                    }
                }
            }
        }

        await _db.SaveChangesAsync();
        return Ok(new { success = true });
    }

    [HttpPost("reset")]
    [Authorize(Policy = "permissions:manage")]
    public async Task<IActionResult> Reset()
    {
        var existing = await _db.RolePermissions.ToListAsync();
        _db.RolePermissions.RemoveRange(existing);
        await _db.SaveChangesAsync();

        var dbRoles = await _db.Roles.ToListAsync();
        var dbPermissions = await _db.Permissions.ToListAsync();

        var allPermStrings = EmployeeMgmt.Application.Common.Security.SystemPermissions.All;
        var roleMappings = new Dictionary<string, List<string>>();

        roleMappings["SuperAdmin"] = allPermStrings;
        roleMappings["HRManager"] = new List<string>
        {
            "task:read", "sprint:read",
            "attendance:read", "attendance:manage",
            "leave:read", "leave:manage",
            "employee:read", "employee:write",
            "department:read", "department:write",
            "designation:read", "designation:write",
            "report:read", "permissions:manage"
        };
        roleMappings["ProjectManager"] = new List<string>
        {
            "task:read", "task:create", "task:edit", "task:delete",
            "sprint:read", "sprint:create", "sprint:edit", "sprint:delete",
            "project:read", "project:write",
            "leave:read", "leave:manage",
            "employee:read", "report:read", "permissions:manage"
        };
        roleMappings["TeamLead"] = new List<string>
        {
            "task:read", "task:create", "task:edit",
            "sprint:read", "sprint:create", "sprint:edit",
            "project:read", "employee:read", "leave:read"
        };
        roleMappings["Employee"] = new List<string>
        {
            "task:read", "task:create", "task:edit",
            "sprint:read", "project:read",
            "leave:read", "leave:create",
            "attendance:read"
        };
        roleMappings["Manager"] = new List<string>
        {
            "task:read", "task:create", "task:edit", "task:delete",
            "sprint:read", "sprint:create", "sprint:edit", "sprint:delete",
            "project:read", "project:write"
        };
        roleMappings["Lead"] = new List<string>
        {
            "task:read", "task:create", "task:edit",
            "sprint:read", "sprint:create", "sprint:edit",
            "project:read"
        };
        roleMappings["Developer"] = new List<string>
        {
            "task:read", "task:create", "task:edit",
            "sprint:read", "project:read"
        };
        roleMappings["Tester"] = new List<string>
        {
            "task:read", "task:edit",
            "sprint:read", "project:read"
        };
        roleMappings["Viewer"] = new List<string>
        {
            "task:read", "sprint:read", "project:read"
        };

        foreach (var rMap in roleMappings)
        {
            var role = dbRoles.FirstOrDefault(r => r.Name == rMap.Key);
            if (role == null) continue;

            foreach (var pName in rMap.Value)
            {
                var perm = dbPermissions.FirstOrDefault(p => p.Name == pName);
                if (perm != null)
                {
                    _db.RolePermissions.Add(new RolePermission { RoleId = role.Id, PermissionId = perm.Id });
                }
            }
        }

        await _db.SaveChangesAsync();
        return Ok(new { success = true });
    }
}
