using EmployeeMgmt.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Employees.Queries;

public record GetProfileInfoQuery(Guid UserId) : IRequest<ProfileInfoDto>;

public record ProfileInfoDto(string FirstName, string LastName, string? Phone);

public class GetProfileInfoQueryHandler : IRequestHandler<GetProfileInfoQuery, ProfileInfoDto>
{
    private readonly IAppDbContext _db;

    public GetProfileInfoQueryHandler(IAppDbContext db)
    {
        _db = db;
    }

    public async Task<ProfileInfoDto> Handle(GetProfileInfoQuery request, CancellationToken cancellationToken)
    {
        var user = await _db.Users
            .Include(u => u.Employee)
            .FirstOrDefaultAsync(u => u.Id == request.UserId, cancellationToken);

        if (user == null)
            throw new KeyNotFoundException("User not found.");

        return new ProfileInfoDto(user.FirstName, user.LastName, user.Employee?.Phone);
    }
}
