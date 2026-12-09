using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace Portfolio.Api.Features.Auth;

public sealed record LoginRequest(string Password);
public sealed record LoginResponse(string Token, DateTimeOffset ExpiresAt);

/// <summary>Issues short-lived JWTs for the single site owner.</summary>
public sealed class TokenService(IOptions<JwtOptions> options, TimeProvider clock)
{
    private readonly JsonWebTokenHandler handler = new();

    public LoginResponse CreateOwnerToken()
    {
        var jwt = options.Value;
        var expiresAt = clock.GetUtcNow().AddHours(jwt.LifetimeHours);

        var token = handler.CreateToken(new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity([new Claim(ClaimTypes.Name, "owner"), new Claim(ClaimTypes.Role, "Owner")]),
            Issuer = jwt.Issuer,
            Audience = jwt.Audience,
            Expires = expiresAt.UtcDateTime,
            SigningCredentials = new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)), SecurityAlgorithms.HmacSha256)
        });

        return new LoginResponse(token, expiresAt);
    }
}