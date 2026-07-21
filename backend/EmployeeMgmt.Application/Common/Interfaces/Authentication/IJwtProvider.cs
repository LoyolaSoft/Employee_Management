using EmployeeMgmt.Domain.Entities;

namespace EmployeeMgmt.Application.Common.Interfaces.Authentication;

public interface IJwtProvider
{
    string GenerateToken(User user);
    string GenerateRefreshToken();
}
