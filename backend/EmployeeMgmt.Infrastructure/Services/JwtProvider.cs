using System.Security.Claims;
using System.Text;
using EmployeeMgmt.Application.Common.Interfaces;
using EmployeeMgmt.Application.Common.Interfaces.Authentication;
using EmployeeMgmt.Domain.Entities;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Cryptography;
using System.Linq;

namespace EmployeeMgmt.Infrastructure.Services;

public class JwtProvider : IJwtProvider
{
    private readonly IConfiguration _configuration;
    private readonly IAppDbContext _db;

    public JwtProvider(IConfiguration configuration, IAppDbContext db)
    {
        _configuration = configuration;
        _db = db;
    }

    public string GenerateToken(User user)
    {
        var jwtSettings = _configuration.GetSection("JwtSettings");
        var secretKey = Encoding.UTF8.GetBytes(jwtSettings["Secret"]!);
        var expiryMinutes = int.Parse(jwtSettings["ExpiryMinutes"]!);

        var permissions = _db.RolePermissions
            .Where(rp => rp.RoleId == user.RoleId)
            .Select(rp => rp.Permission.Name)
            .ToList();

        var claimsList = new List<Claim>
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role?.Name ?? "Employee"),
            new Claim("firstName", user.FirstName),
            new Claim("lastName", user.LastName),
        };

        foreach (var perm in permissions)
        {
            claimsList.Add(new Claim("permission", perm));
        }

        var token = new JwtSecurityToken(
            issuer: jwtSettings["Issuer"],
            audience: jwtSettings["Audience"],
            claims: claimsList,
            expires: DateTime.UtcNow.AddMinutes(expiryMinutes),
            signingCredentials: new SigningCredentials(
                new SymmetricSecurityKey(secretKey),
                SecurityAlgorithms.HmacSha256)
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public string GenerateRefreshToken()
    {
        var randomBytes = new byte[64];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(randomBytes);
        return Convert.ToBase64String(randomBytes);
    }
}
