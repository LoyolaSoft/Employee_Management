using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Application.Common.Interfaces.Authentication;
using EmployeeMgmt.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Infrastructure.Persistence;

public static class DatabaseSeeder
{
    public static async Task SeedAsync(IAppDbContext db, IPasswordHasher passwordHasher)
    {
        // 1. Seed Roles
        var roles = new List<Role>
        {
            // System Roles
            new() { Id = Guid.NewGuid(), Name = "SuperAdmin", Description = "Full system administration and settings control", IsProjectRole = false },
            new() { Id = Guid.NewGuid(), Name = "HRManager", Description = "HR operations, employee directory, attendance and leave approvals", IsProjectRole = false },
            new() { Id = Guid.NewGuid(), Name = "ProjectManager", Description = "Project creation, sprint planning, task definitions and allocations", IsProjectRole = false },
            new() { Id = Guid.NewGuid(), Name = "TeamLead", Description = "Lead development teams, manage sprint boards, task updates", IsProjectRole = false },
            new() { Id = Guid.NewGuid(), Name = "Employee", Description = "Standard employee portal, daily tasks, attendance, leave application", IsProjectRole = false },

            // Project Roles
            new() { Id = Guid.NewGuid(), Name = "Manager", Description = "Full management access within a project context", IsProjectRole = true },
            new() { Id = Guid.NewGuid(), Name = "Lead", Description = "Lead developer role in a project", IsProjectRole = true },
            new() { Id = Guid.NewGuid(), Name = "Developer", Description = "Developer role in a project", IsProjectRole = true },
            new() { Id = Guid.NewGuid(), Name = "Tester", Description = "Tester role in a project", IsProjectRole = true },
            new() { Id = Guid.NewGuid(), Name = "Viewer", Description = "Read-only viewer in a project", IsProjectRole = true }
        };

        foreach (var role in roles)
        {
            var existing = await db.Roles.FirstOrDefaultAsync(r => r.Name == role.Name);
            if (existing == null)
            {
                db.Roles.Add(role);
            }
            else
            {
                existing.IsProjectRole = role.IsProjectRole;
                existing.Description = role.Description;
            }
        }
        await db.SaveChangesAsync();

        // Fetch seeded roles for reference
        var dbRoles = await db.Roles.ToListAsync();
        var superAdminRole = dbRoles.First(r => r.Name == "SuperAdmin");

        // 1.1 Seed Permissions
        var allPermStrings = EmployeeMgmt.Application.Common.Security.SystemPermissions.All;
        foreach (var permName in allPermStrings)
        {
            if (!await db.Permissions.AnyAsync(p => p.Name == permName))
            {
                var groupName = permName.Split(':')[0];
                groupName = char.ToUpper(groupName[0]) + groupName.Substring(1) + "s";

                db.Permissions.Add(new Permission
                {
                    Name = permName,
                    Group = groupName,
                    Description = $"Grants access to perform {permName.Replace(":", " ")} operations."
                });
            }
        }
        await db.SaveChangesAsync();

        var dbPermissions = await db.Permissions.ToListAsync();

        // Helper to map permissions by code
        Permission GetPerm(string name) => dbPermissions.First(p => p.Name == name);

        // 1.2 Seed RolePermissions Junction Matrix
        var roleMappings = new Dictionary<string, List<string>>();

        // SuperAdmin - All permissions
        roleMappings["SuperAdmin"] = allPermStrings;

        // HRManager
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

        // ProjectManager
        roleMappings["ProjectManager"] = new List<string>
        {
            "task:read", "task:create", "task:edit", "task:delete",
            "sprint:read", "sprint:create", "sprint:edit", "sprint:delete",
            "project:read", "project:write",
            "leave:read", "leave:manage",
            "employee:read", "report:read", "permissions:manage"
        };

        // TeamLead
        roleMappings["TeamLead"] = new List<string>
        {
            "task:read", "task:create", "task:edit",
            "sprint:read", "sprint:create", "sprint:edit",
            "project:read", "employee:read", "leave:read"
        };

        // Employee
        roleMappings["Employee"] = new List<string>
        {
            "task:read", "task:create", "task:edit",
            "sprint:read", "project:read",
            "leave:read", "leave:create",
            "attendance:read"
        };

        // Manager (Project Role)
        roleMappings["Manager"] = new List<string>
        {
            "task:read", "task:create", "task:edit", "task:delete",
            "sprint:read", "sprint:create", "sprint:edit", "sprint:delete",
            "project:read", "project:write"
        };

        // Lead (Project Role)
        roleMappings["Lead"] = new List<string>
        {
            "task:read", "task:create", "task:edit",
            "sprint:read", "sprint:create", "sprint:edit",
            "project:read"
        };

        // Developer (Project Role)
        roleMappings["Developer"] = new List<string>
        {
            "task:read", "task:create", "task:edit",
            "sprint:read", "project:read"
        };

        // Tester (Project Role)
        roleMappings["Tester"] = new List<string>
        {
            "task:read", "task:edit",
            "sprint:read", "project:read"
        };

        // Viewer (Project Role)
        roleMappings["Viewer"] = new List<string>
        {
            "task:read", "sprint:read", "project:read"
        };

        foreach (var rMap in roleMappings)
        {
            var role = dbRoles.First(r => r.Name == rMap.Key);
            foreach (var pName in rMap.Value)
            {
                var perm = GetPerm(pName);
                if (!await db.RolePermissions.AnyAsync(rp => rp.RoleId == role.Id && rp.PermissionId == perm.Id))
                {
                    db.RolePermissions.Add(new RolePermission { RoleId = role.Id, PermissionId = perm.Id });
                }
            }
        }
        await db.SaveChangesAsync();

        // 1.3 Seed Dynamic Menu Items
        var menuItems = new List<MenuItem>
        {
            new() { Id = Guid.NewGuid(), Name = "Dashboard", Path = "/", Icon = "LayoutDashboard", DisplayOrder = 1, PermissionRequired = null },
            new() { Id = Guid.NewGuid(), Name = "Employees", Path = "/employees", Icon = "Users", DisplayOrder = 2, PermissionRequired = "employee:read" },
            new() { Id = Guid.NewGuid(), Name = "Attendance", Path = "/attendance", Icon = "CalendarCheck", DisplayOrder = 3, PermissionRequired = "attendance:read" },
            new() { Id = Guid.NewGuid(), Name = "Leaves", Path = "/leaves", Icon = "CalendarDays", DisplayOrder = 4, PermissionRequired = "leave:read" },
            new() { Id = Guid.NewGuid(), Name = "Projects", Path = "/projects", Icon = "FolderKanban", DisplayOrder = 5, PermissionRequired = "project:read" },
            new() { Id = Guid.NewGuid(), Name = "Timesheets", Path = "/timesheet", Icon = "Clock", DisplayOrder = 6, PermissionRequired = null },
            new() { Id = Guid.NewGuid(), Name = "Reports", Path = "/reports", Icon = "FileSpreadsheet", DisplayOrder = 7, PermissionRequired = "report:read" },
            new() { Id = Guid.NewGuid(), Name = "Chat Channels", Path = "/chat", Icon = "MessageSquare", DisplayOrder = 8, PermissionRequired = null },
            new() { Id = Guid.NewGuid(), Name = "Permissions", Path = "/permissions", Icon = "Shield", DisplayOrder = 9, PermissionRequired = "permissions:manage" }
        };

        foreach (var menu in menuItems)
        {
            var existingMenu = await db.MenuItems.FirstOrDefaultAsync(m => m.Name == menu.Name);
            if (existingMenu == null)
            {
                db.MenuItems.Add(menu);
            }
            else
            {
                existingMenu.Path = menu.Path;
                existingMenu.Icon = menu.Icon;
                existingMenu.DisplayOrder = menu.DisplayOrder;
                existingMenu.PermissionRequired = menu.PermissionRequired;
            }
        }
        await db.SaveChangesAsync();

        // 2. Seed default Department & Designation if none exist
        var execDept = await db.Departments.FirstOrDefaultAsync(d => d.Name == "Executive Office");
        if (execDept == null)
        {
            execDept = new Department { Name = "Executive Office", Description = "Management and Leadership Board" };
            db.Departments.Add(execDept);
            await db.SaveChangesAsync();
        }

        var ceoDesig = await db.Designations.FirstOrDefaultAsync(d => d.Title == "Chief Executive Officer");
        if (ceoDesig == null)
        {
            ceoDesig = new Designation { Title = "Chief Executive Officer" };
            db.Designations.Add(ceoDesig);
            await db.SaveChangesAsync();
        }

        // 3. Seed default Leave Types
        var leaveTypes = new List<LeaveType>
        {
            new() { Name = "Annual Leave", DefaultDaysPerYear = 15 },
            new() { Name = "Sick Leave", DefaultDaysPerYear = 10 },
            new() { Name = "Casual Leave", DefaultDaysPerYear = 5 },
            new() { Name = "Maternity Leave", DefaultDaysPerYear = 90 },
            new() { Name = "Paternity Leave", DefaultDaysPerYear = 10 }
        };

        foreach (var lt in leaveTypes)
        {
            if (!await db.LeaveTypes.AnyAsync(l => l.Name == lt.Name))
            {
                db.LeaveTypes.Add(lt);
            }
        }
        await db.SaveChangesAsync();

        // 4. Seed SuperAdmin User & Employee Profile
        var adminEmail = "admin@company.com";
        var hasAdmin = await db.Users.AnyAsync(u => u.Email == adminEmail);
        if (!hasAdmin)
        {
            var adminUser = new User
            {
                Email = adminEmail,
                PasswordHash = passwordHasher.Hash("Admin123!"),
                FirstName = "Super",
                LastName = "Admin",
                RoleId = superAdminRole.Id,
                IsActive = true
            };
            db.Users.Add(adminUser);
            await db.SaveChangesAsync();

            var adminEmployee = new Employee
            {
                UserId = adminUser.Id,
                EmployeeCode = "EMP0001",
                Phone = "1234567890",
                DepartmentId = execDept.Id,
                DesignationId = ceoDesig.Id,
                JoiningDate = DateTime.UtcNow,
                Salary = 150000.00m,
                Skills = "Management, Leadership, Strategy"
            };
            db.Employees.Add(adminEmployee);
            await db.SaveChangesAsync();
        }
    }
}
