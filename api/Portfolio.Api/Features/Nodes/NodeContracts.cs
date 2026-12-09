using Portfolio.Api.Common;
using Portfolio.Api.Domain;

namespace Portfolio.Api.Features.Nodes;

/// <summary>Editable fields of a node (used for both create and update).</summary>
public sealed record NodeInput(
    string Title,
    string? Subtitle,
    string? Body,
    IReadOnlyList<string>? Tags,
    string? MediaUrl,
    string? LinkUrl,
    bool IsPublished = true)
{
    public InputValidator Validate() => new InputValidator()
        .Required(nameof(Title), Title, Node.TitleMax)
        .MaxLength(nameof(Subtitle), Subtitle, Node.SubtitleMax)
        .MaxLength(nameof(Body), Body, Node.BodyMax)
        .Must((Tags?.Count ?? 0) <= Node.MaxTags, nameof(Tags), $"Use {Node.MaxTags} tags or fewer.")
        .Must(Tags?.All(t => t.Length <= Node.TagMax) ?? true, nameof(Tags), $"Each tag must be {Node.TagMax} characters or fewer.")
        .OptionalHttpUrl(nameof(MediaUrl), MediaUrl)
        .OptionalHttpUrl(nameof(LinkUrl), LinkUrl);

    public void ApplyTo(Node node)
    {
        node.Title = Title.Trim();
        node.Subtitle = Subtitle.TrimOrEmpty();
        node.Body = Body.TrimOrEmpty();
        node.Tags = (Tags ?? []).Select(t => t.Trim()).Where(t => t.Length > 0).Distinct().ToList();
        node.MediaUrl = MediaUrl.NullIfBlank();
        node.LinkUrl = LinkUrl.NullIfBlank();
        node.IsPublished = node.IsRoot || IsPublished; // the profile node is always visible
        node.UpdatedAt = DateTimeOffset.UtcNow;
    }
}

/// <summary>-1 = move up one place, +1 = move down one place.</summary>
public sealed record MoveRequest(int Direction);

public sealed record DeleteResponse(Guid ParentId, int DeletedCount);
