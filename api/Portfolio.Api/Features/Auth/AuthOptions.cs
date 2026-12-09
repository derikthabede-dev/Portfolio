namespace Portfolio.Api.Features.Auth;

public sealed class AdminOptions
{
    public const string Section = "Admin";

    /// <summary>Hashed owner password. Create it with: dotnet run -- hash-password "your-password"</summary>
    public string PasswordHash { get; set; } = "";
}

public sealed class JwtOptions
{
    public const string Section = "Jwt";

    /// <summary>Secret signing key — at least 32 random characters. Never commit it.</summary>
    public string Key { get; set; } = "";
    public string Issuer { get; set; } = "dt-portfolio-api";
    public string Audience { get; set; } = "dt-portfolio-web";
    public int LifetimeHours { get; set; } = 8;
}