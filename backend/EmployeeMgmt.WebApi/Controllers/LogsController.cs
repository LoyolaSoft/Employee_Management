using EmployeeMgmt.Application.Common.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace EmployeeMgmt.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LogsController : ControllerBase
{
    private readonly ILogger<LogsController> _logger;

    public LogsController(ILogger<LogsController> logger)
    {
        _logger = logger;
    }

    [HttpPost("error")]
    public IActionResult LogFrontendError([FromBody] ClientErrorDto errorDto)
    {
        // Log the frontend error as an Error level log. 
        // Serilog will pick this up and write it to the configured file sink.
        _logger.LogError(
            "Frontend Error [{Url}]: {Message}\nSource: {Source}:{LineNo}:{ColNo}\nStack Trace:\n{Error}",
            errorDto.Url ?? "Unknown URL",
            errorDto.Message ?? "No message",
            errorDto.Source ?? "Unknown source",
            errorDto.LineNo,
            errorDto.ColNo,
            errorDto.Error ?? "No stack trace"
        );

        return NoContent(); // 204 No Content
    }
}
