using EmployeeMgmt.Application.Auth.DTOs;
using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Application.Common.Interfaces.Authentication;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Auth.Commands;

public record RefreshTokenCommand(string RefreshToken) : IRequest<LoginResponse>;

public class RefreshTokenCommandHandler : IRequestHandler<RefreshTokenCommand, LoginResponse>
{
    private readonly IAppDbContext _db;
    private readonly IJwtProvider _jwtProvider;

    public RefreshTokenCommandHandler(IAppDbContext db, IJwtProvider jwtProvider)
    {
        _db = db;
        _jwtProvider = jwtProvider;
    }

    public async Task<LoginResponse> Handle(RefreshTokenCommand request, CancellationToken cancellationToken)
    {
        var token = await _db.RefreshTokens
            .Include(t => t.User).ThenInclude(u => u.Role)
            .FirstOrDefaultAsync(t => t.Token == request.RefreshToken && !t.IsRevoked && t.ExpiresAt > DateTime.UtcNow, cancellationToken)
            ?? throw new UnauthorizedAccessException("Invalid or expired refresh token.");

        token.IsRevoked = true;

        var newRefreshValue = _jwtProvider.GenerateRefreshToken();
        var newRefresh = new Domain.Entities.RefreshToken
        {
            UserId = token.UserId,
            Token = newRefreshValue,
            ExpiresAt = DateTime.UtcNow.AddDays(7)
        };

        _db.RefreshTokens.Add(newRefresh);
        await _db.SaveChangesAsync(cancellationToken);

        var permissions = await _db.RolePermissions
            .Where(rp => rp.RoleId == token.User.RoleId)
            .Select(rp => rp.Permission.Name)
            .ToListAsync(cancellationToken);

        var allMenus = await _db.MenuItems
            .OrderBy(m => m.DisplayOrder)
            .ToListAsync(cancellationToken);

        var allowedMenus = allMenus
            .Where(m => string.IsNullOrEmpty(m.PermissionRequired) || permissions.Contains(m.PermissionRequired))
            .Select(m => new MenuItemResponseDto(m.Name, m.Path, m.Icon, m.DisplayOrder, m.PermissionRequired))
            .ToList();

        var accessToken = _jwtProvider.GenerateToken(token.User);
        return new LoginResponse(
            accessToken,
            newRefreshValue,
            token.User.Email,
            token.User.FirstName,
            token.User.LastName,
            token.User.Role.Name,
            permissions,
            allowedMenus);
    }
}
