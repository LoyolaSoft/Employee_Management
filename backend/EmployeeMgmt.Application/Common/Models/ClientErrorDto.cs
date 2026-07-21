namespace EmployeeMgmt.Application.Common.Models;

public class ClientErrorDto
{
    public string? Message { get; set; }
    public string? Source { get; set; }
    public int? LineNo { get; set; }
    public int? ColNo { get; set; }
    public string? Error { get; set; }
    public string? Url { get; set; }
}
