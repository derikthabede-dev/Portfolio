using Portfolio.Api.Domain;

namespace Portfolio.Api.Features.Graph;

public sealed record GraphDto(ProfileDto Profile, string Theme, IReadOnlyList<NodeDto> Nodes, DateTimeOffset GeneratedAt);

public sealed record ProfileDto(
    string FirstName, string Surname, string Email,
    string? GithubUrl, string? LinkedinUrl, string? CvUrl, string? CvFileName)
{
    public static ProfileDto From(Profile p) =>
        new(p.FirstName, p.Surname, p.Email, p.GithubUrl, p.LinkedinUrl, p.CvUrl, p.CvFileName);
}

public sealed record NodeDto(
    Guid Id, Guid? ParentId, string Type, string Title, string Subtitle, string Body,
    IReadOnlyList<string> Tags, string? MediaUrl, string? LinkUrl,
    int SortOrder, bool IsPublished, DateTimeOffset UpdatedAt)
{
    public static NodeDto From(Node n) =>
        new(n.Id, n.ParentId, n.Type.ToString(), n.Title, n.Subtitle, n.Body,
            n.Tags, n.MediaUrl, n.LinkUrl, n.SortOrder, n.IsPublished, n.UpdatedAt);
}