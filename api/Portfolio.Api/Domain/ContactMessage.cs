namespace Portfolio.Api.Domain;

/// <summary>A message a visitor sent through the "Contact me" form.</summary>
public sealed class ContactMessage
{
    public const int MessageMax = 500;

    public Guid Id { get; init; } = Guid.NewGuid();
    public required string FirstName { get; init; }
    public required string Surname { get; init; }
    public required string Email { get; init; }
    public required string Message { get; init; }
    public DateTimeOffset SentAt { get; init; } = DateTimeOffset.UtcNow;
    public bool IsRead { get; set; }
}