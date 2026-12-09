namespace Portfolio.Api.Features.Publishing;

public sealed record PublishResponse(string Url, DateTimeOffset PublishedAt);

internal static class PublishEndpoints
{
    public static void MapPublishEndpoints(this RouteGroupBuilder admin)
    {
        admin.MapPost("/publish", async (SnapshotPublisher publisher, CancellationToken ct) =>
            TypedResults.Ok(new PublishResponse(await publisher.PublishAsync(ct), DateTimeOffset.UtcNow)));
    }
}