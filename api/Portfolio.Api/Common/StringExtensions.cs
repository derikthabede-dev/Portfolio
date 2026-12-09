namespace Portfolio.Api.Common;

internal static class StringExtensions
{
    /// <summary>Trims, and turns empty strings into null.</summary>
    public static string? NullIfBlank(this string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    public static string TrimOrEmpty(this string? value) => value?.Trim() ?? "";
}