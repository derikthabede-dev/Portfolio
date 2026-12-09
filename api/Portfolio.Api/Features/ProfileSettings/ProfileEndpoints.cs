using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Portfolio.Api.Common;
using Portfolio.Api.Data;
using Portfolio.Api.Domain;
using Portfolio.Api.Features.Graph;

namespace Portfolio.Api.Features.ProfileSettings;

public sealed record ProfileInput(
    string FirstName, string Surname, string Email,
    string? GithubUrl, string? LinkedinUrl, string? CvUrl, string? CvFileName)
{
    public InputValidator Validate() => new InputValidator()
        .Required(nameof(FirstName), FirstName, Profile.NameMax)
        .Required(nameof(Surname), Surname, Profile.NameMax)
        .Email(nameof(Email), Email)
        .MaxLength(nameof(Email), Email, Profile.EmailMax)
        .OptionalHttpUrl(nameof(GithubUrl), GithubUrl)
        .OptionalHttpUrl(nameof(LinkedinUrl), LinkedinUrl)
        .OptionalHttpUrl(nameof(CvUrl), CvUrl)
        .MaxLength(nameof(CvFileName), CvFileName, 200);
}

public sealed record ThemeRequest(string Theme);

/// <summary>Owner details shown on the centre node, plus the site look.</summary>
internal static class ProfileEndpoints
{
    public static void MapProfileEndpoints(this RouteGroupBuilder admin)
    {
        admin.MapPut("/profile", Update);
        admin.MapPut("/theme", SetTheme);
    }

    private static async Task<Results<Ok<ProfileDto>, ValidationProblem>> Update(
        ProfileInput input, PortfolioDbContext db, CancellationToken ct)
    {
        var validation = input.Validate();
        if (!validation.IsValid) return TypedResults.ValidationProblem(validation.Errors);

        var profile = await db.Profiles.SingleAsync(p => p.Id == Profile.SingletonId, ct);
        profile.FirstName = input.FirstName.Trim();
        profile.Surname = input.Surname.Trim();
        profile.Email = input.Email.Trim();
        profile.GithubUrl = input.GithubUrl.NullIfBlank();
        profile.LinkedinUrl = input.LinkedinUrl.NullIfBlank();
        profile.CvUrl = input.CvUrl.NullIfBlank();
        profile.CvFileName = profile.CvUrl is null ? null : input.CvFileName.NullIfBlank();

        // The centre node always shows the owner's name.
        var root = await db.Nodes.SingleAsync(n => n.ParentId == null, ct);
        root.Title = profile.FullName;
        root.UpdatedAt = DateTimeOffset.UtcNow;

        await db.SaveChangesAsync(ct);
        return TypedResults.Ok(ProfileDto.From(profile));
    }

    private static async Task<Results<NoContent, ValidationProblem>> SetTheme(
        ThemeRequest request, PortfolioDbContext db, CancellationToken ct)
    {
        if (!ThemeKeys.All.Contains(request.Theme))
            return TypedResults.ValidationProblem(new Dictionary<string, string[]>
            {
                ["theme"] = [$"Use one of: {string.Join(", ", ThemeKeys.All)}."]
            });

        var profile = await db.Profiles.SingleAsync(p => p.Id == Profile.SingletonId, ct);
        profile.Theme = request.Theme;
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }
}