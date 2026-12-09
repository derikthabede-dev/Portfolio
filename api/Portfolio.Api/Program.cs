using Portfolio.Api.Data;
using Portfolio.Api.Features.Auth;
using Portfolio.Api.Setup;

// One-off helpers (run from the api/Portfolio.Api folder):
//   dotnet run -- hash-password "your-password"   → value for Admin:PasswordHash
//   dotnet run -- new-jwt-key                     → value for Jwt:Key
switch (args)
{
    case ["hash-password", var password]:
        Console.WriteLine(PasswordTool.Hash(password));
        return;
    case ["new-jwt-key"]:
        Console.WriteLine(Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(48)));
        return;
}

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddPortfolioData(builder.Configuration)
    .AddPortfolioAuth(builder.Configuration)
    .AddPortfolioStorage(builder.Configuration)
    .AddPortfolioWeb(builder.Configuration);

var app = builder.Build();

app.UseForwardedHeaders();
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseCors(ServiceSetup.CorsPolicy);   // before static files so the local snapshot/media are CORS-enabled
app.UseStaticFiles();                    // serves wwwroot/snapshot, wwwroot/images, wwwroot/cvs in Local mode
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
    app.MapOpenApi();                    // http://localhost:5080/openapi/v1.json

app.MapPortfolioEndpoints();

await app.Services.InitialiseDatabaseAsync();
await app.RunAsync();