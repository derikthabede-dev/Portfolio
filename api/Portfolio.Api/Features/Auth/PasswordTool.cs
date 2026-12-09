using Microsoft.AspNetCore.Identity;

namespace Portfolio.Api.Features.Auth;

/// <summary>Hashes and verifies the owner password with ASP.NET Core Identity's PBKDF2 hasher.</summary>
public static class PasswordTool
{
    private const string OwnerUser = "owner";
    private static readonly PasswordHasher<string> Hasher = new();

    public static string Hash(string password) => Hasher.HashPassword(OwnerUser, password);

    public static bool Verify(string hash, string password) =>
        !string.IsNullOrEmpty(hash)
        && Hasher.VerifyHashedPassword(OwnerUser, hash, password) != PasswordVerificationResult.Failed;
}