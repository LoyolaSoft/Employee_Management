using EmployeeMgmt.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace EmployeeMgmt.Application.Auth.Commands;

public record RegisterFaceCommand(Guid UserId, float[] FaceDescriptor) : IRequest<bool>;

public class RegisterFaceCommandHandler : IRequestHandler<RegisterFaceCommand, bool>
{
    private readonly IAppDbContext _context;

    public RegisterFaceCommandHandler(IAppDbContext context)
    {
        _context = context;
    }

    public async Task<bool> Handle(RegisterFaceCommand request, CancellationToken cancellationToken)
    {
        var user = await _context.Users.FindAsync(new object[] { request.UserId }, cancellationToken);

        if (user == null)
            throw new Exception("User not found.");

        user.FaceDescriptor = JsonSerializer.Serialize(request.FaceDescriptor);
        
        await _context.SaveChangesAsync(cancellationToken);
        
        return true;
    }
}
