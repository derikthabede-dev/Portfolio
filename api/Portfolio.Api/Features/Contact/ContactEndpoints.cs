using Microsoft.AspNetCore.Http.HttpResults;
using Portfolio.Api.Common;
using Portfolio.Api.Data;
using Portfolio.Api.Domain;
using Portfolio.Api.Setup;

namespace Portfolio.Api.Features.Contact;

/// <param name="Website">Honeypot: hidden in the form. Humans leave it empty; bots fill it in.</param>
public sealed record ContactRequest(string FirstName, string Surname, string Email, string Message, string? Website);

internal static class ContactEndpoints
{
    public static void MapContactEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/contact", Send)
            .RequireRateLimiting(ServiceSetup.ContactRateLimit)
            .WithTags("Public");
    }

    private static async Task<Results<Accepted, ValidationProblem>> Send(
        ContactRequest request, PortfolioDbContext db, ILogger<ContactRequest> logger, CancellationToken ct)
    {
        if (!string.IsNullOrEmpty(request.Website))
        {
            logger.LogInformation("Contact honeypot triggered — message ignored.");
            return TypedResults.Accepted((string?)null); // look successful so bots learn nothing
        }

        var validation = new InputValidator()
            .Required(nameof(request.FirstName), request.FirstName, Profile.NameMax)
            .Required(nameof(request.Surname), request.Surname, Profile.NameMax)
            .Email(nameof(request.Email), request.Email)
            .MaxLength(nameof(request.Email), request.Email, Profile.EmailMax)
            .Required(nameof(request.Message), request.Message, ContactMessage.MessageMax)
                        .Must((request.Message ?? "").Trim().Length >= 5, nameof(request.Message), "Please write at least 5 characters.");
        if (!validation.IsValid) return TypedResults.ValidationProblem(validation.Errors);

        db.ContactMessages.Add(new ContactMessage
        {
            FirstName = request.FirstName.Trim(),
            Surname = request.Surname.Trim(),
            Email = request.Email.Trim(),
            Message = request.Message.Trim()
        });
        await db.SaveChangesAsync(ct);
        return TypedResults.Accepted((string?)null);
    }
}