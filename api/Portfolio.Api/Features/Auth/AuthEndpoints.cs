using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.Extensions.Options;
using Portfolio.Api.Setup;

namespace Portfolio.Api.Features.Auth;

internal static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/auth/login", Login)
            .RequireRateLimiting(ServiceSetup.LoginRateLimit)
            .WithTags("Auth");
    }

    private static async Task<Results<Ok<LoginResponse>, UnauthorizedHttpResult>> Login(
        LoginRequest request, IOptions<AdminOptions> admin, TokenService tokens)
    {
        if (!PasswordTool.Verify(admin.Value.PasswordHash, request.Password ?? ""))
        {
            await Task.Delay(Random.Shared.Next(300, 700)); // slows down guessing
            return TypedResults.Unauthorized();
        }
        return TypedResults.Ok(tokens.CreateOwnerToken());
    }
}