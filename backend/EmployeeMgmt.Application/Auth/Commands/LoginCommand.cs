using EmployeeMgmt.Application.Auth.DTOs;
using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Application.Common.Interfaces.Authentication;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace EmployeeMgmt.Application.Auth.Commands;

public record LoginCommand(string Email, string Password) : IRequest<LoginResponse>;

public class LoginCommandHandler : IRequestHandler<LoginCommand, LoginResponse>
{
    private readonly IAppDbContext _db;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtProvider _jwtProvider;

    public LoginCommandHandler(IAppDbContext db, IPasswordHasher passwordHasher, IJwtProvider jwtProvider)
    {
        _db = db;
        _passwordHasher = passwordHasher;
        _jwtProvider = jwtProvider;
    }

    public async Task<LoginResponse> Handle(LoginCommand request, CancellationToken cancellationToken)
    {
        var user = await _db.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Email == request.Email && u.IsActive, cancellationToken)
            ?? throw new UnauthorizedAccessException("Invalid credentials.");

        if (!_passwordHasher.Verify(request.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("Invalid credentials.");

        var accessToken = _jwtProvider.GenerateToken(user);
        var refreshTokenValue = _jwtProvider.GenerateRefreshToken();

        var refreshToken = new Domain.Entities.RefreshToken
        {
            UserId = user.Id,
            Token = refreshTokenValue,
            ExpiresAt = DateTime.UtcNow.AddDays(7)
        };

        _db.RefreshTokens.Add(refreshToken);
        await _db.SaveChangesAsync(cancellationToken);

        var permissions = await _db.RolePermissions
            .Where(rp => rp.RoleId == user.RoleId)
            .Select(rp => rp.Permission.Name)
            .ToListAsync(cancellationToken);

        var allMenus = await _db.MenuItems
            .OrderBy(m => m.DisplayOrder)
            .ToListAsync(cancellationToken);

        var allowedMenus = allMenus
            .Where(m => string.IsNullOrEmpty(m.PermissionRequired) || permissions.Contains(m.PermissionRequired))
            .Select(m => new MenuItemResponseDto(m.Name, m.Path, m.Icon, m.DisplayOrder, m.PermissionRequired))
            .ToList();

        return new LoginResponse(
            accessToken,
            refreshTokenValue,
            user.Email,
            user.FirstName,
            user.LastName,
            user.Role.Name,
            permissions,
            allowedMenus);
    }
}
