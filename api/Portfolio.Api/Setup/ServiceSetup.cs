using System.Text;
using System.Threading.RateLimiting;
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Portfolio.Api.Data;
using Portfolio.Api.Features.Auth;
using Portfolio.Api.Features.Publishing;
using Portfolio.Api.Storage;

namespace Portfolio.Api.Setup;

/// <summary>All dependency-injection setup, grouped by concern so Program.cs stays short.</summary>
internal static class ServiceSetup
{
    public const string CorsPolicy = "web";
    public const string LoginRateLimit = "login";
    public const string ContactRateLimit = "contact";

    public static IServiceCollection AddPortfolioData(this IServiceCollection services, IConfiguration config)
    {
        var connectionString = config.GetConnectionString("Portfolio");
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new InvalidOperationException("ConnectionStrings:Portfolio is not set.");

        services.AddDbContext<PortfolioDbContext>(options =>
            // Retries cover the free Azure SQL tier waking up from auto-pause.
            options.UseSqlServer(connectionString, sql => sql.EnableRetryOnFailure(maxRetryCount: 6)));

        services.AddScoped<SnapshotPublisher>();
        return services;
    }

    public static IServiceCollection AddPortfolioAuth(this IServiceCollection services, IConfiguration config)
    {
        services.AddOptions<AdminOptions>()
            .Bind(config.GetSection(AdminOptions.Section))
            .Validate(o => !string.IsNullOrWhiteSpace(o.PasswordHash),
                "Admin:PasswordHash is not set. Run: dotnet run -- hash-password \"your-password\"")
            .ValidateOnStart();

        services.AddOptions<JwtOptions>()
            .Bind(config.GetSection(JwtOptions.Section))
            .Validate(o => o.Key.Length >= 32, "Jwt:Key must be at least 32 characters. Run: dotnet run -- new-jwt-key")
            .ValidateOnStart();

        services.AddSingleton(TimeProvider.System);
        services.AddSingleton<TokenService>();

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer();

        // Configured lazily (after the options above are validated), so a missing key gives a clear message.
        services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IOptions<JwtOptions>>((bearer, jwtOptions) =>
            {
                var jwt = jwtOptions.Value;
                bearer.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidIssuer = jwt.Issuer,
                    ValidAudience = jwt.Audience,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ClockSkew = TimeSpan.FromMinutes(1)
                };
            });

        services.AddAuthorization();
        return services;
    }

    public static IServiceCollection AddPortfolioStorage(this IServiceCollection services, IConfiguration config)
    {
        services.Configure<StorageOptions>(config.GetSection(StorageOptions.Section));
        var storage = config.GetSection(StorageOptions.Section).Get<StorageOptions>() ?? new StorageOptions();

        if (string.Equals(storage.Mode, "Blob", StringComparison.OrdinalIgnoreCase))
        {
            services.AddSingleton(_ =>
            {
                var container = new BlobContainerClient(storage.BlobConnectionString, storage.BlobContainer);
                container.CreateIfNotExists(PublicAccessType.Blob);
                return container;
            });
            services.AddSingleton<IFileStorage, BlobFileStorage>();
        }
        else
        {
            services.AddSingleton<IFileStorage, LocalFileStorage>();
        }
        return services;
    }

    public static IServiceCollection AddPortfolioWeb(this IServiceCollection services, IConfiguration config)
    {
        var origins = config.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
        services.AddCors(options => options.AddPolicy(CorsPolicy, policy =>
            policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod()));

        // Azure App Service sits behind a proxy: trust X-Forwarded-* so rate limiting sees the real client IP.
        services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
            options.KnownIPNetworks.Clear();
            options.KnownProxies.Clear();
        });

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy(LoginRateLimit, context => PerIp(context, permits: 5, window: TimeSpan.FromMinutes(5)));
            options.AddPolicy(ContactRateLimit, context => PerIp(context, permits: 5, window: TimeSpan.FromMinutes(30)));
        });

        services.AddProblemDetails();
        services.AddOpenApi();
        return services;
    }

    private static RateLimitPartition<string> PerIp(HttpContext context, int permits, TimeSpan window) =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = permits, Window = window, QueueLimit = 0 });
}