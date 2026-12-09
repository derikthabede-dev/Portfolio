using Microsoft.EntityFrameworkCore;
using Portfolio.Api.Features.Publishing;

namespace Portfolio.Api.Data;

internal static class DatabaseInitialiser
{
    /// <summary>Applies migrations, seeds an empty database and makes sure a public snapshot exists.</summary>
    public static async Task InitialiseDatabaseAsync(this IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<PortfolioDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("DatabaseInitialiser");

        await db.Database.MigrateAsync();

        if (await db.Nodes.AnyAsync())
            return;

        logger.LogInformation("Empty database — inserting starter content.");
        db.Profiles.Add(SeedData.Profile());
        db.Nodes.AddRange(SeedData.Nodes());
        await db.SaveChangesAsync();

        await scope.ServiceProvider.GetRequiredService<SnapshotPublisher>().PublishAsync(CancellationToken.None);
    }
}