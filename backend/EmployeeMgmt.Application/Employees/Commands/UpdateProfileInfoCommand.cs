using EmployeeMgmt.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Employees.Commands;

public record UpdateProfileInfoCommand(Guid UserId, string FirstName, string LastName, string? Phone) : IRequest;

public class UpdateProfileInfoCommandHandler : IRequestHandler<UpdateProfileInfoCommand>
{
    private readonly IAppDbContext _context;

    public UpdateProfileInfoCommandHandler(IAppDbContext context)
    {
        _context = context;
    }

    public async Task Handle(UpdateProfileInfoCommand request, CancellationToken cancellationToken)
    {
        var user = await _context.Users.Include(u => u.Employee).FirstOrDefaultAsync(u => u.Id == request.UserId, cancellationToken);
        if (user == null) throw new KeyNotFoundException("User not found.");

        user.FirstName = request.FirstName;
        user.LastName = request.LastName;

        if (user.Employee != null)
        {
            user.Employee.Phone = request.Phone;
        }

        await _context.SaveChangesAsync(cancellationToken);
    }
}
