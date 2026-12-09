using System.Text.Json;
using Microsoft.AspNetCore.Http.Json;
using Microsoft.Extensions.Options;
using Portfolio.Api.Data;
using Portfolio.Api.Features.Graph;
using Portfolio.Api.Storage;

namespace Portfolio.Api.Features.Publishing;

/// <summary>
/// Writes the published portfolio to storage as snapshot/portfolio.json.
/// Visitors load this file first, so the public site stays fast and keeps
/// working even while the free database is paused or asleep.
/// </summary>
public sealed class SnapshotPublisher(
    PortfolioDbContext db, IFileStorage storage, IOptions<JsonOptions> json, ILogger<SnapshotPublisher> logger)
{
    public const string SnapshotPath = "snapshot/portfolio.json";

    public async Task<string> PublishAsync(CancellationToken ct)
    {
        var graph = await GraphQuery.BuildAsync(db, includeDrafts: false, ct);
        using var stream = new MemoryStream(JsonSerializer.SerializeToUtf8Bytes(graph, json.Value.SerializerOptions));

        var url = await storage.SaveAsync(SnapshotPath, stream, "application/json", cacheControl: "no-cache", ct);
        logger.LogInformation("Published snapshot with {Count} nodes to {Url}", graph.Nodes.Count, url);
        return url;
    }
}