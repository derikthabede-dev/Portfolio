using Microsoft.AspNetCore.Http.HttpResults;
using Portfolio.Api.Data;

namespace Portfolio.Api.Features.Graph;

internal static class GraphEndpoints
{
    public static void MapGraphEndpoints(this IEndpointRouteBuilder app, RouteGroupBuilder admin)
    {
        app.MapGet("/api/graph", (PortfolioDbContext db, CancellationToken ct) => Get(db, includeDrafts: false, ct))
            .WithTags("Public");

        admin.MapGet("/graph", (PortfolioDbContext db, CancellationToken ct) => Get(db, includeDrafts: true, ct));
    }

    private static async Task<Ok<GraphDto>> Get(PortfolioDbContext db, bool includeDrafts, CancellationToken ct) =>
        TypedResults.Ok(await GraphQuery.BuildAsync(db, includeDrafts, ct));
}