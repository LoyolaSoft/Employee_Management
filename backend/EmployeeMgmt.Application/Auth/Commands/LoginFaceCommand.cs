using EmployeeMgmt.Application.Auth.DTOs;
using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Application.Common.Interfaces.Authentication;
using EmployeeMgmt.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace EmployeeMgmt.Application.Auth.Commands;

public record LoginFaceCommand(string Email, float[] FaceDescriptor) : IRequest<LoginResponse>;

public class LoginFaceCommandHandler : IRequestHandler<LoginFaceCommand, LoginResponse>
{
    private readonly IAppDbContext _context;
    private readonly IJwtProvider _jwtProvider;

    public LoginFaceCommandHandler(IAppDbContext context, IJwtProvider jwtProvider)
    {
        _context = context;
        _jwtProvider = jwtProvider;
    }

    public async Task<LoginResponse> Handle(LoginFaceCommand request, CancellationToken cancellationToken)
    {
        var user = await _context.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Email == request.Email, cancellationToken);

        if (user == null || string.IsNullOrEmpty(user.FaceDescriptor))
            throw new UnauthorizedAccessException("Face ID not registered for this user.");

        var storedDescriptor = JsonSerializer.Deserialize<float[]>(user.FaceDescriptor);
        if (storedDescriptor == null || storedDescriptor.Length != request.FaceDescriptor.Length)
            throw new UnauthorizedAccessException("Invalid face descriptor data.");

        // Calculate Euclidean distance
        double distance = 0;
        for (int i = 0; i < storedDescriptor.Length; i++)
        {
            distance += Math.Pow(storedDescriptor[i] - request.FaceDescriptor[i], 2);
        }
        distance = Math.Sqrt(distance);

        // Threshold for face matching (usually around 0.45 to 0.5 for face-api.js)
        if (distance > 0.45)
            throw new UnauthorizedAccessException("Face recognition failed.");

        var token = _jwtProvider.GenerateToken(user);
        var refreshToken = _jwtProvider.GenerateRefreshToken();

        _context.RefreshTokens.Add(new RefreshToken
        {
            Token = refreshToken,
            UserId = user.Id,
            ExpiresAt = DateTime.UtcNow.AddDays(7)
        });

        await _context.SaveChangesAsync(cancellationToken);

        var permissions = await _context.RolePermissions
            .Where(rp => rp.RoleId == user.RoleId)
            .Select(rp => rp.Permission.Name)
            .ToListAsync(cancellationToken);

        var allMenus = await _context.MenuItems
            .OrderBy(m => m.DisplayOrder)
            .ToListAsync(cancellationToken);

        var allowedMenus = allMenus
            .Where(m => string.IsNullOrEmpty(m.PermissionRequired) || permissions.Contains(m.PermissionRequired))
            .Select(m => new MenuItemResponseDto(m.Name, m.Path, m.Icon, m.DisplayOrder, m.PermissionRequired))
            .ToList();

        return new LoginResponse(
            token,
            refreshToken,
            user.Email,
            user.FirstName,
            user.LastName,
            user.Role.Name,
            permissions,
            allowedMenus
        );
    }
}
