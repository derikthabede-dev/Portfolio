using Microsoft.EntityFrameworkCore;
using Portfolio.Api.Data;
using Portfolio.Api.Domain;

namespace Portfolio.Api.Features.Graph;

/// <summary>Builds the whole portfolio in one call (the table is small, so one query is fastest).</summary>
internal static class GraphQuery
{
    public static async Task<GraphDto> BuildAsync(PortfolioDbContext db, bool includeDrafts, CancellationToken ct)
    {
        var profile = await db.Profiles.AsNoTracking().SingleAsync(p => p.Id == Profile.SingletonId, ct);
        var nodes = await db.Nodes.AsNoTracking()
            .OrderBy(n => n.ParentId).ThenBy(n => n.SortOrder)
            .ToListAsync(ct);

        var visible = includeDrafts ? nodes : WithoutDrafts(nodes);

        return new GraphDto(
            ProfileDto.From(profile),
            profile.Theme,
            visible.Select(NodeDto.From).ToList(),
            DateTimeOffset.UtcNow);
    }

    /// <summary>Drops unpublished nodes AND everything underneath them.</summary>
    private static List<Node> WithoutDrafts(List<Node> nodes)
    {
        var byId = nodes.ToDictionary(n => n.Id);
        return nodes.Where(IsVisible).ToList();

        bool IsVisible(Node node)
        {
            for (Node? current = node; current is not null;
                 current = current.ParentId is { } parentId ? byId.GetValueOrDefault(parentId) : null)
            {
                if (!current.IsPublished) return false;
            }
            return true;
        }
    }
}