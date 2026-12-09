namespace Portfolio.Api.Domain;

/// <summary>
/// One circle in the graph. Nodes form a tree through <see cref="ParentId"/>
/// (self-referencing), so any depth is supported: Profile → Year → Chapter → Entry → …
/// </summary>
public sealed class Node
{
    public const int TitleMax = 60;
    public const int SubtitleMax = 80;
    public const int BodyMax = 4000;
    public const int UrlMax = 500;
    public const int MaxTags = 12;
    public const int TagMax = 40;

    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid? ParentId { get; set; }
    public NodeType Type { get; set; }

    public required string Title { get; set; }
    public string Subtitle { get; set; } = "";
    public string Body { get; set; } = "";
    public List<string> Tags { get; set; } = [];

    public string? MediaUrl { get; set; }
    public string? LinkUrl { get; set; }

    public int SortOrder { get; set; }
    public bool IsPublished { get; set; } = true;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    public bool IsRoot => ParentId is null;

    public static NodeType TypeForDepth(int depth) => depth switch
    {
        0 => NodeType.Profile,
        1 => NodeType.Year,
        2 => NodeType.Chapter,
        _ => NodeType.Entry
    };
}

public enum NodeType
{
    Profile,
    Year,
    Chapter,
    Entry
}