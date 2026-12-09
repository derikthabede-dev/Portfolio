using Microsoft.AspNetCore.Http.HttpResults;
using Portfolio.Api.Storage;

namespace Portfolio.Api.Features.Media;

public sealed record MediaResponse(string Url, string FileName);

/// <summary>Uploads node pictures and the CV to storage (admin only).</summary>
internal static class MediaEndpoints
{
    private const long MaxBytes = 5 * 1024 * 1024;

    private static readonly Dictionary<string, string> ImageTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".jpg"] = "image/jpeg", [".jpeg"] = "image/jpeg", [".png"] = "image/png", [".webp"] = "image/webp", [".gif"] = "image/gif"
    };

    private static readonly Dictionary<string, string> CvTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".pdf"] = "application/pdf",
        [".doc"] = "application/msword",
        [".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    };

    public static void MapMediaEndpoints(this RouteGroupBuilder admin)
    {
        admin.MapPost("/media/{kind}", Upload)
            .DisableAntiforgery(); // JWT bearer auth (no cookies), so antiforgery tokens are not needed
    }

    private static async Task<Results<Ok<MediaResponse>, ValidationProblem>> Upload(
        string kind, IFormFile file, IFileStorage storage, CancellationToken ct)
    {
        var allowed = kind switch
        {
            "image" => ImageTypes,
            "cv" => CvTypes,
            _ => null
        };
        var extension = Path.GetExtension(file.FileName);

        if (allowed is null) return Invalid("kind", "Use 'image' or 'cv'.");
        if (file.Length is 0 or > MaxBytes) return Invalid("file", "Files must be between 1 byte and 5 MB.");
        if (!allowed.TryGetValue(extension, out var contentType))
            return Invalid("file", $"Allowed types: {string.Join(", ", allowed.Keys)}.");

        var path = $"{kind}s/{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
        await using var stream = file.OpenReadStream();
        var url = await storage.SaveAsync(path, stream, contentType, "public, max-age=31536000, immutable", ct);

        return TypedResults.Ok(new MediaResponse(url, Path.GetFileName(file.FileName)));
    }

    private static ValidationProblem Invalid(string field, string message) =>
        TypedResults.ValidationProblem(new Dictionary<string, string[]> { [field] = [message] });
}
