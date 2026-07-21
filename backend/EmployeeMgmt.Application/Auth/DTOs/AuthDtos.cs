using System.Collections.Generic;

namespace EmployeeMgmt.Application.Auth.DTOs;

public record LoginRequest(string Email, string Password);

public record LoginFaceRequest(string Email, float[] FaceDescriptor);

public record RegisterFaceRequest(float[] FaceDescriptor);

public record MenuItemResponseDto(
    string Name,
    string Path,
    string Icon,
    int DisplayOrder,
    string? PermissionRequired);

public record LoginResponse(
    string AccessToken,
    string RefreshToken,
    string Email,
    string FirstName,
    string LastName,
    string Role,
    List<string> Permissions,
    List<MenuItemResponseDto> MenuItems);

public record RefreshTokenRequest(string RefreshToken);
