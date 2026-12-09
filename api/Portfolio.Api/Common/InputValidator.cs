using System.Net.Mail;

namespace Portfolio.Api.Common;

/// <summary>
/// Small fluent validator for request bodies. Collects errors per field and
/// returns them in the standard ValidationProblem shape.
/// </summary>
public sealed class InputValidator
{
    private readonly Dictionary<string, List<string>> errors = new(StringComparer.OrdinalIgnoreCase);

    public bool IsValid => errors.Count == 0;

    public IDictionary<string, string[]> Errors =>
        errors.ToDictionary(e => e.Key, e => e.Value.ToArray());

    public InputValidator Required(string field, string? value, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(value)) Add(field, "This field is required.");
        else MaxLength(field, value, maxLength);
        return this;
    }

    public InputValidator MaxLength(string field, string? value, int maxLength)
    {
        if (value is not null && value.Length > maxLength) Add(field, $"Must be {maxLength} characters or fewer.");
        return this;
    }

    public InputValidator Email(string field, string? value)
    {
        if (!IsEmail(value)) Add(field, "Enter a valid email address.");
        return this;
    }

    /// <summary>Empty is fine; otherwise it must be an absolute http(s) link.</summary>
    public InputValidator OptionalHttpUrl(string field, string? value, int maxLength = 500)
    {
        if (string.IsNullOrWhiteSpace(value)) return this;
        if (!IsHttpUrl(value)) Add(field, "Enter a full link starting with https://");
        return MaxLength(field, value, maxLength);
    }

    public InputValidator Must(bool condition, string field, string message)
    {
        if (!condition) Add(field, message);
        return this;
    }

    public static bool IsHttpUrl(string? value) =>
        Uri.TryCreate(value, UriKind.Absolute, out var uri) && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp);

    public static bool IsEmail(string? value) =>
        !string.IsNullOrWhiteSpace(value) && MailAddress.TryCreate(value.Trim(), out var address) && address.Address == value.Trim();

    private void Add(string field, string message)
    {
        if (!errors.TryGetValue(field, out var list)) errors[field] = list = [];
        list.Add(message);
    }
}