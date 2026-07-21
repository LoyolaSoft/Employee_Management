using System.Collections.Generic;

namespace EmployeeMgmt.Application.Common.Security;

public static class SystemPermissions
{
    public const string TaskRead = "task:read";
    public const string TaskCreate = "task:create";
    public const string TaskEdit = "task:edit";
    public const string TaskDelete = "task:delete";

    public const string SprintRead = "sprint:read";
    public const string SprintCreate = "sprint:create";
    public const string SprintEdit = "sprint:edit";
    public const string SprintDelete = "sprint:delete";

    public const string AttendanceRead = "attendance:read";
    public const string AttendanceManage = "attendance:manage";

    public const string LeaveRead = "leave:read";
    public const string LeaveCreate = "leave:create";
    public const string LeaveManage = "leave:manage";

    public const string EmployeeRead = "employee:read";
    public const string EmployeeWrite = "employee:write";

    public const string DepartmentRead = "department:read";
    public const string DepartmentWrite = "department:write";

    public const string DesignationRead = "designation:read";
    public const string DesignationWrite = "designation:write";

    public const string ProjectRead = "project:read";
    public const string ProjectWrite = "project:write";

    public const string ReportRead = "report:read";

    public const string PermissionsManage = "permissions:manage";

    public static List<string> All => new()
    {
        TaskRead, TaskCreate, TaskEdit, TaskDelete,
        SprintRead, SprintCreate, SprintEdit, SprintDelete,
        AttendanceRead, AttendanceManage,
        LeaveRead, LeaveCreate, LeaveManage,
        EmployeeRead, EmployeeWrite,
        DepartmentRead, DepartmentWrite,
        DesignationRead, DesignationWrite,
        ProjectRead, ProjectWrite,
        ReportRead,
        PermissionsManage
    };
}
