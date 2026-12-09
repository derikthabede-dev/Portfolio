namespace Portfolio.Api.Domain;

/// <summary>Single-row table with the owner's public details and site settings.</summary>
public sealed class Profile
{
    public const int SingletonId = 1;
    public const int NameMax = 50;
    public const int EmailMax = 120;

    public int Id { get; init; } = SingletonId;

    public required string FirstName { get; set; }
    public required string Surname { get; set; }
    public required string Email { get; set; }

    public string? GithubUrl { get; set; }
    public string? LinkedinUrl { get; set; }

    public string? CvUrl { get; set; }
    public string? CvFileName { get; set; }

    /// <summary>The look visitors see (one of <see cref="ThemeKeys.All"/>).</summary>
    public string Theme { get; set; } = ThemeKeys.Default;

    public string FullName => $"{FirstName} {Surname}".Trim();
}

public static class ThemeKeys
{
    public const string Default = "quantum";
    public static readonly IReadOnlySet<string> All =
        new HashSet<string> { "quantum", "constellation", "orbital", "holo", "circuit" };
}